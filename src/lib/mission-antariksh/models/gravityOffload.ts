// M-OFFLOAD · SsET 06 Internal Gravity Offload System (and SsET 10 suspended EVA): a constant-
// tension winch on an overhead trolley, tested on a virtual mannequin.
//
//   τT T˙ = f m g − T                     (tension loop, first order)
//   τx x˙t = clamp(xs − xt, ±vmax τx)       (trolley tracking, rate-limited)
//   residual weight W = m g − T;  cable angle φ = atan((xs − xt)/Lc);  lateral force Fh = T sin φ
import { G0, clamp, requireRange } from "./numeric";

export interface OffloadParams {
  mass: number;
  /** Fraction of weight carried by the cable, 0…0.95. */
  fraction: number;
  tauT: number;
  tauX: number;
  vmax: number;
  cable: number;
}

export const OFFLOAD: OffloadParams = { mass: 120, fraction: 5 / 6, tauT: 0.08, tauX: 0.25, vmax: 1.2, cable: 2.5 };

/** Simulate a subject translating at speed v (m/s) for `dist` metres, then stopping. */
export function simulate(v: number, dist: number, p: OffloadParams = OFFLOAD, h = 1e-3, every = 0.02) {
  requireRange("fraction", p.fraction, 0, 0.95);
  requireRange("speed", v, 0, 3);
  requireRange("distance", dist, 0, 50);
  const W = p.mass * G0;
  const target = p.fraction * W;
  const tMove = v > 0 ? dist / v : 0;
  const tEnd = tMove + 3;
  let T = 0;
  let xt = 0;
  const out: { t: number; xs: number; xt: number; tension: number; residual: number; lateral: number }[] = [];
  let next = 0;
  for (let t = 0; t <= tEnd + 1e-9; t += h) {
    const xs = Math.min(v * t, dist);
    const phi = Math.atan2(xs - xt, p.cable);
    if (t >= next - 1e-9) {
      out.push({ t, xs, xt, tension: T, residual: W - T * Math.cos(phi), lateral: T * Math.sin(phi) });
      next += every;
    }
    T += (h / p.tauT) * (target - T);
    xt += h * clamp((xs - xt) / p.tauX, -p.vmax, p.vmax);
  }
  return { samples: out, weight: W, target };
}
