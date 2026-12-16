// MissionEngine: the authoritative simulation host. It owns the configuration and the clock, applies
// operator commands, detects eclipse transitions, and keeps an event log. It has no knowledge of React,
// three.js or the network; the sync host publishes its snapshots.
import { ZERO_ATTITUDE, type Attitude } from "./attitude";
import { clamp } from "./math";
import { derive, EclipseSchedule, referenceConfig, SCHEMA_VERSION, type Derived, type Environment, type HardwareFaults, type MissionClock, type MissionConfig } from "./mission";
import { ORBIT_LIMITS, type OrbitElements } from "./orbit";

export type Command =
  | { type: "play" }
  | { type: "pause" }
  | { type: "reset" }
  | { type: "seek"; met: number }
  | { type: "rate"; rate: number }
  | { type: "orbit"; orbit: Partial<OrbitElements> }
  | { type: "environment"; environment: Environment }
  | { type: "attitude"; attitude: Partial<Attitude> }
  | { type: "epoch"; epochUtcMs: number }
  | { type: "scenario"; scenario: ScenarioDef }
  | { type: "faults"; faults: HardwareFaults }
  | { type: "load"; config: MissionConfig; clock: MissionClock };

export interface ScenarioDef {
  id: string;
  title: string;
  orbit?: Partial<OrbitElements>;
  environment?: Environment;
  attitude?: Partial<Attitude>;
  rate?: number;
  running?: boolean;
  /** Where to place the clock: an absolute MET, or relative to the next eclipse entry/exit after the current MET. */
  seek?: { to: "met"; met: number } | { to: "entry" | "exit"; offsetS: number };
}

export type EventKind = "command" | "eclipse" | "display" | "fault" | "scenario" | "recording" | "note";
export interface MissionEvent {
  /** Monotonic index. */
  i: number;
  /** Wall time, ms (epoch). */
  wall: number;
  met: number;
  kind: EventKind;
  text: string;
  data?: unknown;
}

export const RATE_LIMITS = [0, 3600] as const;
export const RATES = [1, 10, 30, 60, 120, 300] as const;

export interface EngineSnapshot {
  v: typeof SCHEMA_VERSION;
  configVersion: number;
  config: MissionConfig;
  clock: MissionClock;
  mode: "live" | "replay";
}

const wallNow = () => (typeof performance !== "undefined" ? performance.timeOrigin + performance.now() : Date.now());

function validOrbit(o: OrbitElements): OrbitElements {
  return {
    altitudeKm: clamp(o.altitudeKm, ORBIT_LIMITS.altitudeKm[0], ORBIT_LIMITS.altitudeKm[1]),
    inclinationDeg: clamp(o.inclinationDeg, 0, 180),
    raanDeg: ((o.raanDeg % 360) + 360) % 360,
    phaseDeg: ((o.phaseDeg % 360) + 360) % 360,
  };
}

export class MissionEngine {
  config: MissionConfig;
  clock: MissionClock;
  configVersion = 1;
  mode: "live" | "replay" = "live";
  readonly events: MissionEvent[] = [];
  readonly schedule = new EclipseSchedule();
  private last: number | null = null;
  private shadow: boolean | null = null;
  private listeners = new Set<(why: "tick" | "config" | "clock" | "event") => void>();
  private eventIndex = 0;
  /** Wall clock source (overridable in tests). */
  now: () => number;

  constructor(config: MissionConfig = referenceConfig(), now: () => number = wallNow) {
    this.config = config;
    this.clock = { met: 0, rate: 1, running: false };
    this.now = now;
  }

  subscribe(fn: (why: "tick" | "config" | "clock" | "event") => void) {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }
  private emit(why: "tick" | "config" | "clock" | "event") {
    for (const f of this.listeners) f(why);
  }

  log(kind: EventKind, text: string, data?: unknown) {
    const e: MissionEvent = { i: this.eventIndex++, wall: this.now(), met: this.clock.met, kind, text, data };
    this.events.push(e);
    if (this.events.length > 2000) this.events.splice(0, this.events.length - 2000);
    this.emit("event");
    return e;
  }

  /** Advance the clock to wall time `now` (ms). Returns the derived state. */
  tick(now = this.now()): Derived {
    if (this.last !== null && this.clock.running) {
      const dt = Math.min(0.25, Math.max(0, (now - this.last) / 1000)); // a stalled tab never leaps
      this.clock = { ...this.clock, met: this.clock.met + dt * this.clock.rate };
    }
    this.last = now;
    const d = derive(this.config, this.clock.met);
    const sh = d.light.cylindricalShadow;
    if (this.shadow !== null && sh !== this.shadow && this.mode === "live") {
      const ev = this.schedule.query(this.config, this.clock.met).prev;
      this.log("eclipse", sh ? "Eclipse entry (orbital sunset)" : "Eclipse exit (orbital sunrise)", { met: ev?.t ?? this.clock.met });
    }
    this.shadow = sh;
    this.emit("tick");
    return d;
  }

  derived(): Derived {
    return derive(this.config, this.clock.met);
  }

  /** The authoritative MET at wall time `wall` (ms), extrapolated from the last tick. */
  metAt(wall: number): number {
    if (!this.clock.running || this.last === null) return this.clock.met;
    return this.clock.met + ((wall - this.last) / 1000) * this.clock.rate;
  }

  snapshot(): EngineSnapshot {
    return { v: SCHEMA_VERSION, configVersion: this.configVersion, config: this.config, clock: this.clock, mode: this.mode };
  }

  private setConfig(c: MissionConfig) {
    this.config = c;
    this.configVersion++;
    this.shadow = null;
    this.emit("config");
  }
  private setClock(c: MissionClock) {
    this.clock = c;
    this.shadow = null;
    this.emit("clock");
  }

  apply(cmd: Command, source = "operator"): void {
    const c = this.config;
    switch (cmd.type) {
      case "play":
        this.last = this.now();
        this.setClock({ ...this.clock, running: true });
        break;
      case "pause":
        this.setClock({ ...this.clock, running: false });
        break;
      case "reset": {
        const keep = c.faults;
        this.setConfig({ ...referenceConfig(), faults: keep });
        this.setClock({ met: 0, rate: 1, running: false });
        break;
      }
      case "seek":
        this.setClock({ ...this.clock, met: Math.max(0, cmd.met) });
        break;
      case "rate":
        this.setClock({ ...this.clock, rate: clamp(cmd.rate, RATE_LIMITS[0], RATE_LIMITS[1]) });
        break;
      case "orbit":
        this.setConfig({ ...c, orbit: validOrbit({ ...c.orbit, ...cmd.orbit }) });
        break;
      case "environment":
        this.setConfig({ ...c, environment: cmd.environment.mode === "beta" ? { mode: "beta", betaDeg: clamp(cmd.environment.betaDeg, -90, 90), sunAzimuthDeg: cmd.environment.sunAzimuthDeg } : { mode: "epoch" } });
        break;
      case "attitude": {
        const a = { ...c.attitude, ...cmd.attitude };
        this.setConfig({ ...c, attitude: { yawDeg: clamp(a.yawDeg, -180, 180), pitchDeg: clamp(a.pitchDeg, -90, 90), rollDeg: clamp(a.rollDeg, -180, 180) } });
        break;
      }
      case "epoch":
        this.setConfig({ ...c, epochUtcMs: cmd.epochUtcMs });
        break;
      case "faults":
        this.setConfig({ ...c, faults: cmd.faults });
        this.log("fault", describeFaults(cmd.faults), cmd.faults);
        return;
      case "load":
        this.config = cmd.config;
        this.configVersion++;
        this.clock = cmd.clock;
        this.shadow = null;
        this.emit("config");
        return;
      case "scenario":
        this.loadScenario(cmd.scenario);
        return;
    }
    const o = this.config.orbit;
    const text = cmd.type === "orbit" ? `Orbit set: h ${o.altitudeKm.toFixed(0)} km, i ${o.inclinationDeg.toFixed(1)}°, Ω ${o.raanDeg.toFixed(1)}°, u₀ ${o.phaseDeg.toFixed(1)}°` : describe(cmd);
    this.log("command", text, { source, cmd });
  }

  loadScenario(s: ScenarioDef) {
    const base = referenceConfig();
    const config: MissionConfig = {
      ...this.config,
      orbit: validOrbit({ ...base.orbit, ...s.orbit }),
      environment: s.environment ?? { mode: "epoch" },
      attitude: { ...ZERO_ATTITUDE, ...s.attitude },
      scenario: s.id,
    };
    this.setConfig(config);
    let met = 0;
    if (s.seek?.to === "met") met = s.seek.met;
    else if (s.seek) {
      const q = this.schedule.query(config, 0);
      const ev = s.seek.to === "entry" ? q.nextEntry : q.nextExit;
      met = ev ? Math.max(0, ev.t + s.seek.offsetS) : 0;
    }
    this.last = this.now();
    this.setClock({ met, rate: s.rate ?? 1, running: s.running ?? true });
    this.log("scenario", `Scenario: ${s.title}`, { id: s.id });
  }
}

function describe(cmd: Command): string {
  switch (cmd.type) {
    case "play":
      return "Mission clock started";
    case "pause":
      return "Mission clock paused";
    case "reset":
      return "Mission reset to the reference orbit";
    case "seek":
      return `Seek to MET ${fmtMet(cmd.met)}`;
    case "rate":
      return `Time rate ×${cmd.rate}`;
    case "environment":
      return cmd.environment.mode === "beta" ? `β experiment: β = ${cmd.environment.betaDeg.toFixed(1)}°` : "Sun from the solar ephemeris (epoch mode)";
    case "attitude":
      return `Attitude: ${Object.entries(cmd.attitude).map(([k, v]) => `${k.replace("Deg", "")} ${(+v!).toFixed(1)}°`).join(", ")}`;
    case "epoch":
      return `Epoch set to ${new Date(cmd.epochUtcMs).toISOString()}`;
    default:
      return cmd.type;
  }
}

export function describeFaults(f: HardwareFaults) {
  const parts = [...f.cables.map((c) => `${c} disconnected`), ...f.unpowered.map((n) => `${n} unpowered`), ...Object.keys(f.misaligned).map((p) => `${p} misaligned`)];
  return parts.length ? `Hardware faults: ${parts.join(", ")}` : "Hardware faults cleared";
}

export function fmtMet(s: number) {
  const neg = s < 0;
  s = Math.abs(s);
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), ss = Math.floor(s % 60);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${neg ? "−" : ""}${d > 0 ? `${d}/` : ""}${p(h)}:${p(m)}:${p(ss)}`;
}
