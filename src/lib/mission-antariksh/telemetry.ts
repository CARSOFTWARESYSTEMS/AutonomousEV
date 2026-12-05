// M-TELEMETRY · Telemetry for the critical in-house subsystems (8a(e)): typed channels, samples
// that always carry their provenance, unit and quality, a seeded sensor model (bias, drift,
// Gaussian noise, quantisation, dropout), limit alarms, and recording with deterministic replay.
//
// Provenance rule: a sample may be LIVE HARDWARE only when it names a registered physical device
// binding. This demonstrator registers none, so every value it shows is SIMULATED or SYNTHETIC.

export type Provenance = "SIMULATED" | "RECORDED" | "LIVE HARDWARE" | "SYNTHETIC" | "UNAVAILABLE";
export type Quality = "GOOD" | "SUSPECT" | "BAD" | "MISSING";

export const PROVENANCE_TEXT: Record<Provenance, string> = {
  SIMULATED: "Computed by a named model in this demonstrator.",
  RECORDED: "Replayed from a recording of an earlier simulated run.",
  "LIVE HARDWARE": "From a connected physical device. None is connected in this demonstrator.",
  SYNTHETIC: "Generated test data from a documented, seeded noise model.",
  UNAVAILABLE: "No value: the sensor or link is out (simulated fault).",
};

export interface Channel {
  id: string;
  name: string;
  unit: string;
  /** Registry slug of the system, and the component within it. */
  system: string;
  component: string;
  /** Model registry ID that produces the truth value. */
  model: string;
  warn?: [number, number];
  alarm?: [number, number];
}

export interface Sample {
  channel: string;
  value: number | null;
  unit: string;
  source: Provenance;
  /** Simulation time, s. */
  t: number;
  quality: Quality;
  component: string;
  model: string;
  /** Physical device ID; required for LIVE HARDWARE. */
  device?: string;
}

/** Registered physical device bindings. Empty: no hardware is connected. */
export const DEVICE_BINDINGS: readonly string[] = [];

export function validate(s: Sample, ch: Channel): string[] {
  const errors: string[] = [];
  if (s.unit !== ch.unit) errors.push(`unit ${s.unit} ≠ ${ch.unit}`);
  if (s.source === "LIVE HARDWARE" && (!s.device || !DEVICE_BINDINGS.includes(s.device))) errors.push("LIVE HARDWARE without a registered device binding");
  if (s.source === "UNAVAILABLE" && s.value !== null) errors.push("UNAVAILABLE sample carries a value");
  if (s.value !== null && !Number.isFinite(s.value)) errors.push("non-finite value");
  if (!Number.isFinite(s.t) || s.t < 0) errors.push("invalid time");
  return errors;
}

export type AlarmLevel = "nominal" | "warning" | "alarm" | "no-data";
export function alarmLevel(v: number | null, ch: Channel): AlarmLevel {
  if (v === null) return "no-data";
  if (ch.alarm && (v < ch.alarm[0] || v > ch.alarm[1])) return "alarm";
  if (ch.warn && (v < ch.warn[0] || v > ch.warn[1])) return "warning";
  return "nominal";
}

/** mulberry32: a small, fast, seeded PRNG (public-domain algorithm). */
export function prng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal by Box–Muller from a uniform source. */
export function gaussian(rand: () => number) {
  let u = 0;
  while (u === 0) u = rand();
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export interface SensorModel {
  bias: number;
  /** Drift per second of simulation time. */
  drift: number;
  sigma: number;
  /** Quantisation step (0 = none). */
  resolution: number;
  dropouts?: [number, number][];
  seed: number;
}

/**
 * A sensor: measure(truth, t) adds bias + drift·t + noise and quantises. The noise sequence
 * depends only on the seed and the order of calls, so a run is reproducible.
 */
export function sensor(ch: Channel, m: SensorModel, source: Provenance = "SIMULATED") {
  const rand = prng(m.seed);
  return (truth: number, t: number): Sample => {
    const out = (m.dropouts ?? []).some(([a, b]) => t >= a && t <= b);
    const noise = gaussian(rand) * m.sigma;
    if (out) return { channel: ch.id, value: null, unit: ch.unit, source: "UNAVAILABLE", t, quality: "MISSING", component: ch.component, model: ch.model };
    let v = truth + m.bias + m.drift * t + noise;
    if (m.resolution > 0) v = Math.round(v / m.resolution) * m.resolution;
    const level = alarmLevel(v, ch);
    return { channel: ch.id, value: v, unit: ch.unit, source, t, quality: level === "alarm" ? "SUSPECT" : "GOOD", component: ch.component, model: ch.model };
  };
}

/** Records samples; replay returns them as RECORDED, in time order, up to t. */
export class Recorder {
  private samples: Sample[] = [];
  add(s: Sample) {
    this.samples.push(s);
  }
  get size() {
    return this.samples.length;
  }
  replay(t: number): Sample[] {
    return this.samples.filter((s) => s.t <= t).map((s) => ({ ...s, source: s.source === "UNAVAILABLE" ? "UNAVAILABLE" : "RECORDED" }));
  }
  /** CSV export with a provenance column. */
  csv(): string {
    const rows = this.samples.map((s) => [s.t.toFixed(3), s.channel, s.value === null ? "" : String(s.value), s.unit, s.source, s.quality, s.model].join(","));
    return ["t_s,channel,value,unit,source,quality,model", ...rows].join("\n");
  }
}
