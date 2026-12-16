// The page runtime: one mission engine, one sync host, the in-page display clients of the Mission Control
// wall, the recorder, replay, and the WebGL renderer with its stages. React components read it; they never
// own simulation state. Created once per page and kept across mode switches.
import { MissionEngine, type MissionEvent } from "@/lib/orbital-projection/engine/engine";
import type { Derived } from "@/lib/orbital-projection/engine/mission";
import { Recorder, replayAt, type Recording } from "@/lib/orbital-projection/engine/recorder";
import { SCENARIOS } from "@/lib/orbital-projection/engine/scenarios";
import type { ProfileId } from "@/lib/orbital-projection/engine/viewports";
import { evaluate, type FacilityState } from "@/lib/orbital-projection/hardware/connectivity";
import { SyncClient } from "@/lib/orbital-projection/sync/client";
import { SyncHost } from "@/lib/orbital-projection/sync/host";
import { NO_IMPAIRMENT, type Impairment } from "@/lib/orbital-projection/sync/protocol";
import { BroadcastTransport, channelName, ImpairedTransport, LoopbackHub, SocketTransport } from "@/lib/orbital-projection/sync/transport";
import { FacilityStage } from "./three/facility/FacilityStage";
import { HardwareStage } from "./three/hardware/HardwareStage";
import { Renderer } from "./three/Renderer";
import { Adapt, SpaceStage } from "./three/SpaceStage";
import { initialTextures, streamTextures, type EarthTextures } from "./three/textures";
import type { Quality } from "./three/quality";

export interface Tile {
  id: string;
  label: string;
  client: SyncClient;
  transport: ImpairedTransport;
  adapt: Adapt;
}

export interface ReplayState {
  recording: Recording;
  tau: number;
  rate: number;
  playing: boolean;
}

const TILE_PROFILES: { id: string; profile: ProfileId; label: string }[] = [
  { id: "WALL-1", profile: "nadir", label: "Wall 1" },
  { id: "WALL-2", profile: "zenith", label: "Wall 2" },
  { id: "WALL-3", profile: "forward", label: "Wall 3" },
  { id: "WALL-4", profile: "aft", label: "Wall 4" },
  { id: "WALL-5", profile: "eva", label: "Wall 5" },
  { id: "WALL-6", profile: "overview", label: "Wall 6" },
];

export class Runtime {
  readonly engine = new MissionEngine();
  readonly hub = new LoopbackHub();
  readonly host: SyncHost;
  readonly recorder: Recorder;
  readonly tiles = new Map<string, Tile>();
  private bc: BroadcastTransport | null = null;
  relay: SocketTransport | null = null;
  facility: FacilityState;
  d: Derived;
  replay: ReplayState | null = null;
  lastRecording: Recording | null = null;
  textures: EarthTextures = initialTextures();
  renderer: Renderer | null = null;
  space: SpaceStage | null = null;
  private facilityStage: FacilityStage | null = null;
  private hardwareStage: HardwareStage | null = null;
  quality: Quality = "high";
  /** Operator-set network emulation per client (faults add "link down" on top). */
  readonly impairments = new Map<string, Impairment>();
  private applied = new Map<string, string>();
  private listeners = new Set<() => void>();
  private offs: (() => void)[] = [];
  private texSignal = { cancelled: false };
  version = 0;

  constructor() {
    const hostEnd = this.hub.endpoint();
    const transports: ConstructorParameters<typeof SyncHost>[1] = [hostEnd];
    if (typeof BroadcastChannel !== "undefined") {
      this.bc = new BroadcastTransport(channelName(this.engine.config.missionId));
      transports.push(this.bc);
    }
    this.host = new SyncHost(this.engine, transports);
    this.recorder = new Recorder(this.engine);
    this.recorder.extra = () => ({ clients: [...this.host.clients.values()].filter((c) => !c.closed).length, fps: this.renderer ? this.renderer.stats.fps : null });
    this.facility = evaluate(this.engine.config.faults);
    this.engine.loadScenario(SCENARIOS.nominal);
    this.d = this.engine.tick();
    this.host.start();
    for (const t of TILE_PROFILES) this.addTile(t.id, t.profile, t.label);
    this.offs.push(
      this.engine.subscribe((why) => {
        if (why === "config") {
          this.facility = evaluate(this.engine.config.faults);
          this.syncImpairments();
        }
        if (why !== "tick") this.bump();
      }),
      this.host.subscribe(() => {
        this.syncImpairments();
        this.bump();
      }),
    );
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }
  bump() {
    this.version++;
    for (const f of this.listeners) f();
  }

  addTile(id: string, profile: ProfileId, label: string) {
    const end = this.hub.endpoint();
    const transport = new ImpairedTransport(end, () => id);
    const client = new SyncClient(transport, id, profile, label);
    client.start();
    this.tiles.set(id, { id, label, client, transport, adapt: new Adapt(1) });
  }

  setTileProfile(id: string, profile: ProfileId) {
    this.host.control(id, "profile", profile);
  }

  /** Faults that cut a display's state path take its link down; operator impairments add to that. */
  syncImpairments() {
    for (const c of this.host.clients.values()) {
      if (c.closed) continue;
      const p = this.facility.profile.get(c.profile);
      const faultDown = p?.state === "no-state";
      const op = this.impairments.get(c.id) ?? NO_IMPAIRMENT;
      const eff: Impairment = { ...op, down: op.down || faultDown };
      const key = JSON.stringify(eff);
      if (this.applied.get(c.id) === key) continue;
      this.applied.set(c.id, key);
      this.host.impair(c.id, eff);
    }
  }

  setImpairment(id: string, im: Impairment) {
    this.impairments.set(id, im);
    this.syncImpairments();
    this.engine.log("display", `${id}: ${im.down ? "link taken down (emulated)" : im.delayMs || im.jitterMs || im.drop ? `network emulation ${im.delayMs} ms ± ${im.jitterMs} ms, loss ${(im.drop * 100).toFixed(0)} %` : "network emulation cleared"}`);
  }

  // ── relay (WebSocket, for clients on other devices)
  connectRelay(url: string) {
    this.disconnectRelay();
    const t = new SocketTransport(url);
    this.relay = t;
    this.host.addTransport(t);
    this.engine.log("display", `Relay: connecting to ${url}`);
    this.bump();
  }
  disconnectRelay() {
    if (!this.relay) return;
    this.host.removeTransport(this.relay);
    this.relay.close();
    this.relay = null;
    this.engine.log("display", "Relay disconnected");
    this.bump();
  }

  // ── recording and replay
  startRecording() {
    this.recorder.begin();
    this.bump();
  }
  stopRecording() {
    const r = this.recorder.end();
    if (r) this.lastRecording = structuredClone(r);
    this.bump();
    return r;
  }
  /** Operator control of an active replay. */
  replayControl(p: Partial<Pick<ReplayState, "tau" | "rate" | "playing">>) {
    if (!this.replay) return;
    Object.assign(this.replay, p);
    if (p.tau !== undefined) this.replay.tau = Math.max(0, Math.min(this.replay.recording.durationS, p.tau));
    this.bump();
  }
  /** Load a recording from a file and replay it. */
  loadRecording(r: Recording) {
    this.lastRecording = r;
    this.startReplay(r);
  }
  startReplay(r: Recording) {
    this.replay = { recording: r, tau: 0, rate: 1, playing: true };
    this.engine.mode = "replay";
    this.engine.log("recording", `Replay started (${r.durationS.toFixed(0)} s recorded)`);
    this.bump();
  }
  stopReplay() {
    if (!this.replay) return;
    this.replay = null;
    this.engine.mode = "live";
    this.engine.apply({ type: "pause" });
    this.engine.log("recording", "Replay ended: live control restored, clock paused");
    this.bump();
  }
  private lastReplayVersion = -1;
  private stepReplay(dt: number) {
    const r = this.replay!;
    if (r.playing) r.tau = Math.min(r.recording.durationS, r.tau + dt * r.rate);
    if (r.tau >= r.recording.durationS) r.playing = false;
    const s = replayAt(r.recording, r.tau);
    const key = r.recording.configs.findLastIndex((c) => c.t <= r.tau);
    if (key !== this.lastReplayVersion) {
      this.lastReplayVersion = key;
      this.engine.apply({ type: "load", config: s.config, clock: { ...s.clock, running: false } });
    } else this.engine.clock = { ...s.clock, running: false };
  }

  /** Per frame (wall dt in s): advance the authoritative clock or the replay; refresh derived state. */
  frame(dt: number) {
    if (this.replay) {
      this.stepReplay(dt);
      this.d = this.engine.derived();
    } else this.d = this.engine.tick();
    this.space?.frame(this.d, performance.now() / 1000);
  }

  // ── rendering
  /** The terrestrial facility (built on first use). */
  facilityView(): FacilityStage | null {
    if (!this.facilityStage && this.renderer && this.space) this.facilityStage = new FacilityStage(this.renderer.gl, this.quality, this.space.materials);
    return this.facilityStage;
  }
  /** The hardware studio (built on first use). */
  hardwareView(): HardwareStage | null {
    if (!this.hardwareStage && this.renderer && this.space) this.hardwareStage = new HardwareStage(this.renderer.gl, this.space.materials);
    return this.hardwareStage;
  }

  mount(canvas: HTMLCanvasElement, quality: Quality) {
    this.quality = quality;
    const r = new Renderer(canvas, quality);
    this.renderer = r;
    this.space = new SpaceStage(r.gl, this.textures, quality);
    r.onBeforeFrame((info) => {
      this.frame(info.dt);
      if (this.facilityStage && this.space) this.facilityStage.updateFeeds(this, this.space, info);
    });
    this.texSignal = { cancelled: false };
    const sig = this.texSignal;
    streamTextures(quality, Math.min(8, r.maxAnisotropy), (t) => {
      if (sig.cancelled) return;
      this.textures = t;
      this.space?.setTextures(t);
      this.bump();
    }, sig).catch(() => this.engine.log("note", "Earth imagery could not be loaded; the placeholder colour is shown"));
    r.run();
    this.bump();
    return () => {
      sig.cancelled = true;
      this.facilityStage?.dispose();
      this.facilityStage = null;
      this.hardwareStage?.dispose();
      this.hardwareStage = null;
      this.space?.dispose();
      this.space = null;
      r.dispose();
      if (this.renderer === r) this.renderer = null;
    };
  }

  dispose() {
    this.texSignal.cancelled = true;
    for (const o of this.offs) o();
    for (const t of this.tiles.values()) t.client.stop();
    this.host.stop();
    this.bc?.close();
    this.relay?.close();
  }
}

let rt: Runtime | null = null;
/** The page's runtime (client only). */
export function runtime(): Runtime {
  if (!rt) {
    rt = new Runtime();
    // Exposed for the automated visual and timing checks (docs/orbital-projection/verification).
    (globalThis as { __orbitalProjection?: Runtime }).__orbitalProjection = rt;
  }
  return rt;
}

export type { MissionEvent };
