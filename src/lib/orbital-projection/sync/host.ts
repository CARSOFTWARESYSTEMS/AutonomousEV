// SyncHost: publishes the authoritative mission state to display clients and monitors them.
import type { MissionEngine } from "../engine/engine";
import type { ProfileId } from "../engine/viewports";
import { every } from "./timer";
import { msg, TIMING, type ClientStatus, type Impairment, type Message } from "./protocol";
import type { Transport } from "./transport";

export interface ClientRecord {
  id: string;
  profile: ProfileId;
  label: string;
  transport: Transport["kind"];
  firstSeen: number;
  /** Host wall time of the last message from the client. */
  lastSeen: number;
  status: ClientStatus | null;
  /** Host wall time at which status.shownMet was displayed, from the client's own clock and offset. */
  statusAt: number;
  closed: boolean;
  impairment: Impairment | null;
}

export type ClientLink = "connected" | "stale" | "lost" | "closed";

export class SyncHost {
  seq = 0;
  readonly clients = new Map<string, ClientRecord>();
  private timers: (() => void)[] = [];
  private offs: (() => void)[] = [];
  private listeners = new Set<() => void>();
  /** Messages sent per transport kind, for the diagnostics panel. */
  sent = 0;

  constructor(private engine: MissionEngine, private transports: Transport[]) {}

  /** Listen and publish on engine changes, without timers (tests drive publish by hand). */
  attach() {
    for (const t of this.transports) this.offs.push(t.onMessage((m) => this.receive(m, t)));
    this.offs.push(this.engine.subscribe((why) => (why === "config" || why === "clock" ? this.publish() : undefined)));
  }
  start() {
    this.attach();
    this.timers.push(every(1000 / TIMING.stateHz, () => this.publish()));
    this.timers.push(every(TIMING.heartbeatMs, () => this.heartbeat()));
    this.publish();
  }
  stop() {
    for (const t of this.timers) t();
    for (const o of this.offs) o();
    this.timers = [];
    this.offs = [];
  }
  addTransport(t: Transport) {
    this.transports.push(t);
    this.offs.push(t.onMessage((m) => this.receive(m, t)));
  }
  removeTransport(t: Transport) {
    this.transports = this.transports.filter((x) => x !== t);
  }
  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }
  private changed() {
    for (const f of this.listeners) f();
  }

  private send(m: Message) {
    for (const t of this.transports) t.send(m);
    this.sent++;
  }

  publish() {
    const now = this.engine.now();
    this.engine.tick(now);
    this.send(msg({ type: "state", from: "host", seq: ++this.seq, sent: now, snapshot: this.engine.snapshot() }));
  }
  heartbeat() {
    this.send(msg({ type: "heartbeat", from: "host", seq: this.seq, sent: this.engine.now() }));
    this.changed();
  }

  private receive(m: Message, t: Transport) {
    const now = this.engine.now();
    if (m.type === "ping") {
      this.send(msg({ type: "pong", from: "host", to: m.from, id: m.id, t0: m.t0, t1: now, t2: this.engine.now() }));
      const c = this.clients.get(m.from);
      if (c) c.lastSeen = now;
      return;
    }
    if (m.type === "hello") {
      const known = this.clients.get(m.from);
      this.clients.set(m.from, { id: m.from, profile: m.profile, label: m.label, transport: t.kind, firstSeen: known?.firstSeen ?? now, lastSeen: now, status: known?.status ?? null, statusAt: known?.statusAt ?? now, closed: false, impairment: known?.impairment ?? null });
      if (!known || known.closed) this.engine.log("display", `Display client ${m.label} (${m.from}) connected over ${t.kind}`, { id: m.from, profile: m.profile });
      this.publish();
      this.changed();
      return;
    }
    if (m.type === "heartbeat" && m.from !== "host") {
      const c = this.clients.get(m.from);
      if (!c) {
        // A client that was connected before the host (re)started announces itself through its heartbeats.
        if (m.status) this.clients.set(m.from, { id: m.from, profile: m.status.profile, label: m.status.label, transport: t.kind, firstSeen: now, lastSeen: now, status: m.status, statusAt: m.sent + (m.status.offsetMs ?? 0), closed: false, impairment: null });
        this.changed();
        return;
      }
      const wasLink = this.link(c, now);
      c.lastSeen = now;
      if (c.closed) {
        // A window restored after saying goodbye (for example from the back-forward cache).
        c.closed = false;
        this.engine.log("display", `${c.label} reopened`, { id: c.id });
        this.changed();
      }
      if (m.status) {
        if (c.status && c.status.link !== m.status.link) this.engine.log("display", `${c.label}: link ${m.status.link.toUpperCase()} (client view)`, { id: c.id, link: m.status.link });
        c.status = m.status;
        c.profile = m.status.profile;
        c.label = m.status.label;
        c.statusAt = m.sent + (m.status.offsetMs ?? 0);
      }
      if (wasLink !== "connected") this.engine.log("display", `${c.label} heartbeat restored`, { id: c.id });
      return;
    }
    if (m.type === "bye") {
      const c = this.clients.get(m.from);
      if (c && !c.closed) {
        c.closed = true;
        this.engine.log("display", `Display client ${c.label} closed`, { id: c.id });
        this.changed();
      }
    }
  }

  link(c: ClientRecord, now = this.engine.now()): ClientLink {
    if (c.closed) return "closed";
    const age = now - c.lastSeen;
    return age > TIMING.clientLostMs ? "lost" : age > TIMING.clientStaleMs ? "stale" : "connected";
  }

  /**
   * Shared-state alignment of a client: the MET it reported showing at a host time, minus the host's MET
   * at that time, ms. Uncertain by the client's offset estimate (± RTT/2).
   */
  alignmentMs(c: ClientRecord): number | null {
    if (!c.status || !this.engine.clock.running) return null;
    const hostMetThen = this.engine.metAt(c.statusAt);
    return (c.status.shownMet - hostMetThen) * 1000 / Math.max(1e-9, this.engine.clock.rate);
  }

  control(to: string, action: "resync" | "identify" | "profile" | "close", profile?: ProfileId) {
    this.send(msg({ type: "control", from: "host", to, action, profile }));
    const c = this.clients.get(to);
    if (action !== "identify") this.engine.log("display", `Operator: ${action} ${c?.label ?? to}${profile ? ` → ${profile}` : ""}`, { to, action, profile });
  }

  impair(to: string, impairment: Impairment) {
    this.send(msg({ type: "impair", from: "host", to, impairment }));
    const c = this.clients.get(to);
    if (c) c.impairment = impairment;
    const parts = impairment.down ? ["link down"] : [impairment.delayMs ? `delay ${impairment.delayMs} ms` : "", impairment.jitterMs ? `jitter ±${impairment.jitterMs} ms` : "", impairment.drop ? `loss ${(impairment.drop * 100).toFixed(0)} %` : ""].filter(Boolean);
    this.engine.log("fault", `Network impairment on ${c?.label ?? to}: ${parts.length ? parts.join(", ") : "cleared"}`, { to, impairment });
    this.changed();
  }

  forget(id: string) {
    this.clients.delete(id);
    this.changed();
  }
}
