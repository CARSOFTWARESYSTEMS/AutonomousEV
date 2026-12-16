// SyncClient: one display client. Receives the authoritative snapshot, estimates its clock offset to
// the host, extrapolates the mission time between updates, detects stale and lost state, and
// resynchronises under control. Its documented degraded behaviour:
//
//   OK     state younger than TIMING.staleMs: render the extrapolated MET.
//   STALE  no state for > staleMs: keep extrapolating (the analytic orbit makes this exact unless the
//          operator changed something), amber badge.
//   LOST   no state for > lostMs: hold the image at the MET reached when the link was declared lost,
//          dim it and say SIGNAL LOST. Never show a guessed future.
//   RESYNC when state returns: a jump under 2 s is slewed out over 0.5 s, a larger one is cut.
import { derive, type Derived } from "../engine/mission";
import type { EngineSnapshot } from "../engine/engine";
import type { ProfileId } from "../engine/viewports";
import { every } from "./timer";
import { msg, offsetFrom, TIMING, type ClientStatus, type Message } from "./protocol";
import type { Transport } from "./transport";

export type Link = "waiting" | "ok" | "stale" | "lost";

export interface ClientEvent {
  at: number;
  text: string;
}

export class SyncClient {
  snapshot: EngineSnapshot | null = null;
  seq = 0;
  /** Host wall time stamped on the newest snapshot, and local time it arrived. */
  private sentAt = 0;
  private gotAt = 0;
  private samples: { offset: number; rtt: number }[] = [];
  private arrivals: number[] = [];
  private pingId = 0;
  private pending = new Map<number, number>();
  private timers: (() => void)[] = [];
  private off: (() => void) | null = null;
  private heldMet: number | null = null;
  private slew = 0;
  private slewFrom = 0;
  private lastShown = 0;
  private frames: number[] = [];
  private prevLink: Link = "waiting";
  identifyUntil = 0;
  readonly events: ClientEvent[] = [];
  onControl: ((action: "resync" | "identify" | "profile" | "close", profile?: ProfileId) => void) | null = null;
  video: "ok" | "no-signal" = "ok";
  size = { width: 0, height: 0 };

  constructor(
    private transport: Transport,
    readonly id: string,
    public profile: ProfileId,
    public label: string,
    readonly now: () => number = () => performance.timeOrigin + performance.now(),
  ) {}

  /** Listen and announce, without timers (tests drive ping and heartbeat by hand). */
  attach() {
    this.off = this.transport.onMessage((m) => this.receive(m));
    this.transport.send(msg({ type: "hello", from: this.id, sent: this.now(), profile: this.profile, label: this.label }));
  }
  start() {
    this.attach();
    this.timers.push(every(TIMING.pingMs, () => this.ping()));
    this.timers.push(every(TIMING.heartbeatMs, () => this.heartbeat()));
    this.ping();
  }
  /** Tell the host this display is leaving (window closing); harmless if it stays, the next heartbeat re-registers it. */
  bye() {
    this.transport.send(msg({ type: "bye", from: this.id, sent: this.now() }));
  }
  stop() {
    this.bye();
    for (const t of this.timers) t();
    this.off?.();
    this.timers = [];
  }

  private note(text: string) {
    this.events.push({ at: this.now(), text });
    if (this.events.length > 40) this.events.shift();
  }

  ping() {
    const id = ++this.pingId, t0 = this.now();
    this.pending.set(id, t0);
    if (this.pending.size > 10) this.pending.delete(Math.min(...this.pending.keys()));
    this.transport.send(msg({ type: "ping", from: this.id, id, t0 }));
  }

  /** Best estimate: the offset of the lowest-RTT sample among the last 8 (as NTP's clock filter does). */
  get offset(): { offset: number; rtt: number } | null {
    if (!this.samples.length) return null;
    return this.samples.reduce((a, b) => (b.rtt < a.rtt ? b : a));
  }

  receive(m: Message) {
    const now = this.now();
    if (m.type === "state") {
      if (m.seq <= this.seq && this.snapshot && m.seq > this.seq - 1000) return; // out of order or duplicate
      const before = this.link(now);
      const shownBefore = this.lastShown;
      this.snapshot = m.snapshot;
      this.seq = m.seq;
      this.sentAt = m.sent;
      this.gotAt = now;
      this.arrivals.push(now);
      while (this.arrivals.length && this.arrivals[0] < now - 2000) this.arrivals.shift();
      if (before === "lost" || before === "stale" || this.heldMet !== null) {
        const fresh = this.metNow(now, false);
        const jump = fresh - shownBefore;
        if (Math.abs(jump) < 2 * Math.max(1, m.snapshot.clock.rate) && this.heldMet === null) {
          this.slewFrom = now;
          this.slew = shownBefore - fresh;
        } else this.slew = 0;
        if (before !== "ok") this.note(`Resynchronised after ${before.toUpperCase()}: MET jump ${jump.toFixed(2)} s`);
        this.heldMet = null;
      }
      return;
    }
    if (m.type === "pong" && m.to === this.id) {
      const t0 = this.pending.get(m.id);
      if (t0 === undefined) return;
      this.pending.delete(m.id);
      const s = offsetFrom(t0, m.t1, m.t2, now);
      this.samples.push(s);
      if (this.samples.length > 8) this.samples.shift();
      return;
    }
    if (m.type === "control" && (m.to === this.id || m.to === "*")) {
      if (m.action === "resync") {
        this.samples = [];
        this.slew = 0;
        this.heldMet = null;
        this.note("Operator resync: clock filter cleared, hard cut to the host state");
        this.ping();
      }
      if (m.action === "identify") this.identifyUntil = now + 4000;
      if (m.action === "profile" && m.profile) {
        this.profile = m.profile;
        this.note(`Profile changed to ${m.profile}`);
      }
      this.onControl?.(m.action, m.profile);
      return;
    }
    if (m.type === "impair" && (m.to === this.id || m.to === "*")) {
      this.note(m.impairment.down ? "Link taken down (emulated)" : `Impairment: ${m.impairment.delayMs} ms, ±${m.impairment.jitterMs} ms, loss ${(m.impairment.drop * 100).toFixed(0)} %`);
    }
  }

  link(now = this.now()): Link {
    if (!this.snapshot) return "waiting";
    const age = now - this.gotAt;
    return age > TIMING.lostMs ? "lost" : age > TIMING.staleMs ? "stale" : "ok";
  }

  /** Extrapolated MET at local time `now`, before hold and slew. */
  private metNow(now: number, hold = true): number {
    const s = this.snapshot!;
    const hostNow = now + (this.offset?.offset ?? 0);
    const met = s.clock.running ? s.clock.met + ((hostNow - this.sentAt) / 1000) * s.clock.rate : s.clock.met;
    if (!hold) return met;
    return met;
  }

  /** The mission time this client should display now, applying the documented degraded behaviour. */
  displayMet(now = this.now()): number | null {
    if (!this.snapshot) return null;
    const link = this.link(now);
    if (link !== this.prevLink) {
      if (link === "stale") this.note("No state for 1 s: STALE, dead-reckoning");
      if (link === "lost") this.note("No state for 4 s: LOST, holding last state");
      this.prevLink = link;
    }
    if (link === "lost") {
      if (this.heldMet === null) {
        const s = this.snapshot;
        const hostAtLoss = this.gotAt + TIMING.lostMs + (this.offset?.offset ?? 0);
        this.heldMet = s.clock.running ? s.clock.met + ((hostAtLoss - this.sentAt) / 1000) * s.clock.rate : s.clock.met;
      }
      this.lastShown = this.heldMet;
      return this.heldMet;
    }
    let met = this.metNow(now);
    if (this.slew !== 0) {
      const k = Math.min(1, (now - this.slewFrom) / 500);
      met += this.slew * (1 - k);
      if (k >= 1) this.slew = 0;
    }
    this.lastShown = met;
    return met;
  }

  derived(now = this.now()): Derived | null {
    const met = this.displayMet(now);
    return met === null || !this.snapshot ? null : derive(this.snapshot.config, met);
  }

  /** Call once per rendered frame. */
  frame(now = this.now()) {
    this.frames.push(now);
    while (this.frames.length && this.frames[0] < now - 1000) this.frames.shift();
  }
  get fps() {
    return this.frames.length;
  }
  get updateHz() {
    return this.arrivals.length / 2;
  }
  /**
   * Age of the newest state, ms: the host's time now minus the host time it was sent, so network delay
   * shows as well as missed updates. Until a clock offset is known, the time since it arrived.
   */
  stateAge(now = this.now()) {
    if (!this.snapshot) return Infinity;
    const o = this.offset;
    return o ? Math.max(0, now + o.offset - this.sentAt) : now - this.gotAt;
  }

  status(now = this.now()): ClientStatus {
    const link = this.link(now);
    return {
      profile: this.profile,
      label: this.label,
      lastSeq: this.seq,
      stateAgeMs: Math.round(this.stateAge(now)),
      updateHz: this.updateHz,
      offsetMs: this.offset ? +this.offset.offset.toFixed(2) : null,
      rttMs: this.offset ? +this.offset.rtt.toFixed(2) : null,
      fps: this.fps,
      // The MET this client would display at the heartbeat instant (what it shows on its next frame).
      shownMet: this.snapshot ? (this.displayMet(now) ?? this.lastShown) : this.lastShown,
      link: link === "waiting" ? "lost" : link,
      video: this.video,
      width: this.size.width,
      height: this.size.height,
    };
  }

  heartbeat() {
    const now = this.now();
    this.transport.send(msg({ type: "heartbeat", from: this.id, seq: this.seq, sent: now, status: this.status(now) }));
  }
}

export const newClientId = () => `D-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
