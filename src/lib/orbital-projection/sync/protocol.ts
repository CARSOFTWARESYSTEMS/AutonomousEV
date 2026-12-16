// Display-client synchronisation protocol, version 1. JSON messages over any transport
// (BroadcastChannel between windows of one browser, WebSocket relay across devices, an in-page hub).
//
// What is synchronised: the mission configuration and the mission clock (MET, rate, running), stamped
// with the host's wall time. Each client evaluates the shared engine at the extrapolated MET. What is
// NOT synchronised: render timing, frame presentation, hardware frame-lock or genlock.
import type { EngineSnapshot } from "../engine/engine";
import type { ProfileId } from "../engine/viewports";

export const PROTOCOL = "sset13-sync";
export const PROTOCOL_VERSION = 1;

/** Host state broadcasts per second, and timing thresholds (ms) used by host and clients. */
export const TIMING = { stateHz: 20, heartbeatMs: 500, pingMs: 1000, staleMs: 1000, lostMs: 4000, clientStaleMs: 1500, clientLostMs: 5000 } as const;

export interface ClientStatus {
  profile: ProfileId;
  label: string;
  /** Last state sequence received. */
  lastSeq: number;
  /** Age of the newest state when the heartbeat was sent, ms. */
  stateAgeMs: number;
  /** Measured state updates per second over the last 2 s. */
  updateHz: number;
  /** Estimated clock offset host − client, ms, and the round-trip time of the best ping, ms. */
  offsetMs: number | null;
  rttMs: number | null;
  /** Measured render frames per second. */
  fps: number;
  /** MET the client displayed at `sent`, s. */
  shownMet: number;
  link: "ok" | "stale" | "lost";
  /** Video input of the simulated display (from the hardware connectivity model). */
  video: "ok" | "no-signal";
  width: number;
  height: number;
}

export type Message =
  | { p: typeof PROTOCOL; v: 1; type: "state"; from: "host"; seq: number; sent: number; snapshot: EngineSnapshot }
  | { p: typeof PROTOCOL; v: 1; type: "heartbeat"; from: string; seq: number; sent: number; status?: ClientStatus }
  | { p: typeof PROTOCOL; v: 1; type: "hello"; from: string; sent: number; profile: ProfileId; label: string }
  | { p: typeof PROTOCOL; v: 1; type: "bye"; from: string; sent: number }
  | { p: typeof PROTOCOL; v: 1; type: "ping"; from: string; id: number; t0: number }
  | { p: typeof PROTOCOL; v: 1; type: "pong"; from: "host"; to: string; id: number; t0: number; t1: number; t2: number }
  | { p: typeof PROTOCOL; v: 1; type: "control"; from: "host"; to: string; action: "resync" | "identify" | "profile" | "close"; profile?: ProfileId }
  | { p: typeof PROTOCOL; v: 1; type: "impair"; from: "host"; to: string; impairment: Impairment };

/** Emulated network impairment at a client's receiving side (like netem on its link). */
export interface Impairment {
  delayMs: number;
  jitterMs: number;
  /** Probability of dropping each state message. */
  drop: number;
  /** Link down: nothing is received (except impairment control, which uses the management path). */
  down: boolean;
}
export const NO_IMPAIRMENT: Impairment = { delayMs: 0, jitterMs: 0, drop: 0, down: false };

type Body<T> = T extends unknown ? Omit<T, "p" | "v"> : never;
export type MessageBody = Body<Message>;
export const msg = (m: MessageBody): Message => ({ p: PROTOCOL, v: PROTOCOL_VERSION, ...m }) as Message;

/** Validate an incoming message: protocol, version and type. Anything else is ignored. */
export function parse(data: unknown): Message | null {
  if (!data || typeof data !== "object") return null;
  const m = data as Partial<Message>;
  if (m.p !== PROTOCOL || m.v !== PROTOCOL_VERSION || typeof m.type !== "string") return null;
  if (m.type === "state" && (typeof m.seq !== "number" || !m.snapshot || typeof m.sent !== "number")) return null;
  return m as Message;
}

/** NTP-style estimate from one ping: offset = ((t1 − t0) + (t2 − t3)) / 2, delay = (t3 − t0) − (t2 − t1). */
export function offsetFrom(t0: number, t1: number, t2: number, t3: number) {
  return { offset: (t1 - t0 + (t2 - t3)) / 2, rtt: t3 - t0 - (t2 - t1) };
}
