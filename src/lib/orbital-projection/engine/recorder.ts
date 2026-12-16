// Mission recording and replay. A recording holds the configuration at the start, every event (with a
// full configuration copy after each change), and timestamped state samples. Replay is keyframe-based:
// at replay time τ the configuration is the last one recorded before τ and the MET is interpolated
// between samples, so the replay reproduces the recorded mission within the sample spacing.
import { derive, type MissionClock, type MissionConfig } from "./mission";
import type { MissionEngine, MissionEvent } from "./engine";

export interface Sample {
  /** Wall time since the recording started, s. */
  t: number;
  met: number;
  rate: number;
  running: boolean;
  configVersion: number;
  latDeg: number;
  lonDeg: number;
  altitudeKm: number;
  betaDeg: number;
  illumination: string;
  sunFraction: number;
  yawDeg: number;
  pitchDeg: number;
  rollDeg: number;
  clients: number;
  /** Measured render frames per second of the console, if known. */
  fps: number | null;
}

export interface Recording {
  schema: "sset13-recording";
  version: 1;
  missionId: string;
  startedUtc: string;
  durationS: number;
  configs: { t: number; version: number; config: MissionConfig }[];
  events: (Omit<MissionEvent, "wall"> & { t: number })[];
  samples: Sample[];
  notes: string;
}

export class Recorder {
  recording: Recording | null = null;
  private start = 0;
  private lastVersion = -1;
  private off: (() => void) | null = null;
  private lastEvent = -1;
  private lastSample = -Infinity;
  /** Sample spacing in wall seconds. */
  interval = 0.5;
  extra: () => { clients: number; fps: number | null } = () => ({ clients: 0, fps: null });

  constructor(private engine: MissionEngine) {}

  get active() {
    return this.recording !== null && this.off !== null;
  }

  begin() {
    const e = this.engine;
    this.start = e.now();
    this.lastVersion = -1;
    this.lastEvent = e.events.length ? e.events[e.events.length - 1].i : -1;
    this.lastSample = -Infinity;
    this.recording = { schema: "sset13-recording", version: 1, missionId: e.config.missionId, startedUtc: new Date().toISOString(), durationS: 0, configs: [], events: [], samples: [], notes: "Model and timing limits: see the Verification tab. Samples are console-side; display clients are summarised by count." };
    e.log("recording", "Recording started");
    this.capture(true);
    this.off = e.subscribe((why) => {
      if (why === "tick" || why === "config" || why === "clock" || why === "event") this.capture(why !== "tick");
    });
  }

  end(): Recording | null {
    if (!this.recording) return null;
    this.engine.log("recording", "Recording stopped");
    this.capture(true);
    this.off?.();
    this.off = null;
    return this.recording;
  }

  private capture(force: boolean) {
    const r = this.recording, e = this.engine;
    if (!r) return;
    const t = (e.now() - this.start) / 1000;
    if (e.configVersion !== this.lastVersion) {
      r.configs.push({ t, version: e.configVersion, config: structuredClone(e.config) });
      this.lastVersion = e.configVersion;
    }
    for (const ev of e.events) {
      if (ev.i <= this.lastEvent) continue;
      r.events.push({ i: ev.i, t: (ev.wall - this.start) / 1000, met: ev.met, kind: ev.kind, text: ev.text, data: ev.data });
      this.lastEvent = ev.i;
    }
    if (force || t - this.lastSample >= this.interval) {
      const d = derive(e.config, e.clock.met), x = this.extra();
      const a = e.config.attitude;
      r.samples.push({ t: +t.toFixed(3), met: +e.clock.met.toFixed(3), rate: e.clock.rate, running: e.clock.running, configVersion: e.configVersion, latDeg: +d.latDeg.toFixed(4), lonDeg: +d.lonDeg.toFixed(4), altitudeKm: d.altitudeKm, betaDeg: +d.betaDeg.toFixed(3), illumination: d.light.state, sunFraction: +d.light.fraction.toFixed(4), yawDeg: a.yawDeg, pitchDeg: a.pitchDeg, rollDeg: a.rollDeg, clients: x.clients, fps: x.fps });
      this.lastSample = t;
    }
    r.durationS = t;
  }
}

/** State of a recording at replay time τ (s since its start). */
export function replayAt(r: Recording, tau: number): { config: MissionConfig; clock: MissionClock } {
  const cfg = [...r.configs].reverse().find((c) => c.t <= tau) ?? r.configs[0];
  const s = r.samples;
  let i = s.findIndex((x) => x.t > tau);
  if (i === -1) i = s.length;
  const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i)];
  let met = a.met;
  if (b !== a && b.t > a.t && a.configVersion === b.configVersion && b.met >= a.met) met = a.met + ((b.met - a.met) * (tau - a.t)) / (b.t - a.t);
  return { config: cfg.config, clock: { met, rate: a.rate, running: a.running } };
}

export function toCsv(r: Recording): string {
  const cols: (keyof Sample)[] = ["t", "met", "rate", "running", "configVersion", "latDeg", "lonDeg", "altitudeKm", "betaDeg", "illumination", "sunFraction", "yawDeg", "pitchDeg", "rollDeg", "clients", "fps"];
  const esc = (v: unknown) => (v === null || v === undefined ? "" : typeof v === "string" && /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : String(v));
  const lines = [cols.join(",")];
  for (const s of r.samples) lines.push(cols.map((c) => esc(s[c])).join(","));
  lines.push("");
  lines.push("event_t,met,kind,text");
  for (const e of r.events) lines.push([e.t.toFixed(3), e.met.toFixed(3), e.kind, esc(e.text)].join(","));
  return lines.join("\n");
}

export function isRecording(x: unknown): x is Recording {
  const r = x as Recording;
  return !!r && r.schema === "sset13-recording" && r.version === 1 && Array.isArray(r.samples) && Array.isArray(r.configs) && r.configs.length > 0;
}
