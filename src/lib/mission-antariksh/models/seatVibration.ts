// M-VIB-SDOF · SsET 03 crew seat on a shaker base, single degree of freedom, virtual mannequin.
//
//   m x¨ + c (x˙ − y˙) + k (x − y) = 0,  y = Y sin(2π f t)
//   T(r) = √[(1 + (2ζr)²) / ((1 − r²)² + (2ζr)²)],  r = f / fn,  fn = √(k/m)/2π,  ζ = c / (2√(km))
//
// No human exposure limit is stated or implied (RFP-SSET-06).
import { rk4, requireRange } from "./numeric";

export interface SeatParams {
  m: number;
  fn: number;
  zeta: number;
}

export const SEAT: SeatParams = { m: 90, fn: 5, zeta: 0.2 };

export function transmissibility(f: number, s: SeatParams = SEAT) {
  requireRange("frequency", f, 0, 500);
  const r = f / s.fn;
  const z = 2 * s.zeta * r;
  return Math.sqrt((1 + z * z) / ((1 - r * r) ** 2 + z * z));
}

/** Frequency of peak transmissibility (exact for base excitation). */
export function peakFrequency(s: SeatParams = SEAT) {
  const z2 = s.zeta * s.zeta;
  return (s.fn * Math.sqrt(Math.sqrt(1 + 8 * z2) - 1)) / (2 * s.zeta);
}

/** Time response to a sine base motion of amplitude Y (m) at f (Hz). */
export function respond(f: number, Y: number, s: SeatParams = SEAT, tEnd = 6, h = 1e-3, every = 0.004) {
  requireRange("amplitude", Y, 0, 0.2);
  const wn = 2 * Math.PI * s.fn;
  const k = s.m * wn * wn;
  const c = 2 * s.zeta * Math.sqrt(k * s.m);
  const w = 2 * Math.PI * f;
  const y = (t: number) => Y * Math.sin(w * t);
  const yd = (t: number) => Y * w * Math.cos(w * t);
  let st = [0, 0];
  const out: { t: number; base: number; seat: number; accel: number }[] = [];
  let next = 0;
  for (let t = 0; t <= tEnd + 1e-9; t += h) {
    const acc = (-c * (st[1] - yd(t)) - k * (st[0] - y(t))) / s.m;
    if (t >= next - 1e-9) {
      out.push({ t, base: y(t), seat: st[0], accel: acc });
      next += every;
    }
    st = rk4((tt, v) => [v[1], (-c * (v[1] - yd(tt)) - k * (v[0] - y(tt))) / s.m], t, st, h);
  }
  return out;
}
