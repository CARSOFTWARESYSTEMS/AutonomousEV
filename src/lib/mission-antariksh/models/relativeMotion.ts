// M-CW-REL · Relative motion for SsET 04 / 05.1 docking simulation: the Clohessy–Wiltshire (Hill)
// equations about a circular reference orbit. Frame (LVLH): x radial (up, R-bar), y along-track
// (V-bar, direction of flight), z cross-track (orbit normal). The target's docking port is at the
// origin and the chaser starts on +V-bar, closing toward y = 0 (range = |position|).
//
//   x¨ = 3n²x + 2n y˙ + ax,   y¨ = −2n x˙ + ay,   z¨ = −n² z + az,   n = √(μ/a³)
//
// Integrated with RK4 (fixed step); a closed-form solution is provided for verification.
import { rk4, requireRange } from "./numeric";

export const MU_EARTH = 3.986004418e14; // m³/s²
export const R_EARTH = 6378137; // m (WGS-84 equatorial)

export type Vec3 = [number, number, number];
export interface RelState {
  r: Vec3;
  v: Vec3;
}

export const meanMotion = (altitudeM: number) => {
  requireRange("altitude", altitudeM, 100e3, 50000e3);
  return Math.sqrt(MU_EARTH / (R_EARTH + altitudeM) ** 3);
};

/** Closed-form CW propagation with no control acceleration. */
export function cwClosedForm(s0: RelState, n: number, t: number): RelState {
  const [x0, y0, z0] = s0.r;
  const [vx0, vy0, vz0] = s0.v;
  const c = Math.cos(n * t);
  const s = Math.sin(n * t);
  const x = (4 - 3 * c) * x0 + (s / n) * vx0 + (2 / n) * (1 - c) * vy0;
  const y = 6 * (s - n * t) * x0 + y0 - (2 / n) * (1 - c) * vx0 + ((4 * s - 3 * n * t) / n) * vy0;
  const z = c * z0 + (s / n) * vz0;
  const vx = 3 * n * s * x0 + c * vx0 + 2 * s * vy0;
  const vy = 6 * n * (c - 1) * x0 - 2 * s * vx0 + (4 * c - 3) * vy0;
  const vz = -n * s * z0 + c * vz0;
  return { r: [x, y, z], v: [vx, vy, vz] };
}

/** One RK4 step of the CW equations with a constant control acceleration (m/s²). */
export function cwStep(s: RelState, n: number, h: number, a: Vec3 = [0, 0, 0]): RelState {
  const f = (_t: number, y: number[]) => [y[3], y[4], y[5], 3 * n * n * y[0] + 2 * n * y[4] + a[0], -2 * n * y[3] + a[1], -n * n * y[2] + a[2]];
  const y = rk4(f, 0, [...s.r, ...s.v], h);
  return { r: [y[0], y[1], y[2]], v: [y[3], y[4], y[5]] };
}

/** Representative capture envelope at contact (assumption, not an HSFC value). */
export const CAPTURE = { lateral: 0.1, closingMin: 0.02, closingMax: 0.1 };

export interface ContactCheck {
  contact: boolean;
  capture: boolean;
  lateral: number;
  closing: number;
  reason?: string;
}

/** The chaser contacts the port when its along-track position reaches 0 from above. */
export function contactCheck(s: RelState): ContactCheck {
  const lateral = Math.hypot(s.r[0], s.r[2]);
  const closing = -s.v[1];
  const contact = s.r[1] <= 0;
  if (!contact) return { contact, capture: false, lateral, closing };
  const reason = lateral > CAPTURE.lateral ? "lateral misalignment" : closing > CAPTURE.closingMax ? "closing speed too high" : closing < CAPTURE.closingMin ? "closing speed too low to trigger capture" : undefined;
  return { contact, capture: !reason, lateral, closing, reason };
}

export interface ApproachInput {
  /** Thruster acceleration command per axis, m/s² (joystick), as a function of time and state. */
  command: (t: number, s: RelState) => Vec3;
  /** Range-sensor dropout windows [t0, t1], s. */
  dropouts?: [number, number][];
}

export interface ApproachSample {
  t: number;
  s: RelState;
  range: number;
  rangeRate: number;
  /** False inside a dropout window: the range sensor is UNAVAILABLE. */
  sensorValid: boolean;
}

/** Fly an approach until contact or tEnd; returns samples every `every` seconds and the contact check. */
export function simulateApproach(s0: RelState, n: number, input: ApproachInput, tEnd = 900, h = 0.1, every = 1) {
  requireRange("tEnd", tEnd, 1, 86400);
  let s = s0;
  const samples: ApproachSample[] = [];
  let next = 0;
  let check = contactCheck(s);
  const steps = Math.round(tEnd / h);
  for (let i = 0; i <= steps; i++) {
    const t = i * h;
    const range = Math.hypot(...s.r);
    const rangeRate = (s.r[0] * s.v[0] + s.r[1] * s.v[1] + s.r[2] * s.v[2]) / Math.max(range, 1e-9);
    const sensorValid = !(input.dropouts ?? []).some(([a, b]) => t >= a && t <= b);
    if (t >= next - 1e-9) {
      samples.push({ t, s, range, rangeRate, sensorValid });
      next += every;
    }
    check = contactCheck(s);
    if (check.contact) {
      samples.push({ t, s, range, rangeRate, sensorValid });
      return { samples, check, t };
    }
    s = cwStep(s, n, h, input.command(t, s));
  }
  return { samples, check, t: tEnd };
}

/** A simple closing-speed controller along V-bar with lateral nulling (a stand-in for a pilot). */
export function vbarPilot(targetClosing = 0.05, gain = 0.05, maxAccel = 0.01) {
  return (_t: number, s: RelState): Vec3 => {
    const sat = (v: number) => Math.max(-maxAccel, Math.min(maxAccel, v));
    return [sat(-gain * s.v[0] - gain * gain * s.r[0]), sat(gain * (-targetClosing - s.v[1])), sat(-gain * s.v[2] - gain * gain * s.r[2])];
  };
}
