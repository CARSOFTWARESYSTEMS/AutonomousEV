// M-TORSO · SsET 02 Upper Torso Compression System on a virtual test mannequin.
//
//   τa x˙ = clamp(xcmd − x, ±rmax τa)     (actuator: first order, rate-limited)
//   F = km · max(0, x − x0)               (mannequin chest: linear spring after contact)
//   supervisor: xcmd ≤ x0 + Flimit / km   (configurable test limit, NOT a human limit)
//
// The force limit is a test-rig parameter on a mannequin. No human exposure value is stated.
import { clamp, requireRange } from "./numeric";

export interface TorsoParams {
  tau: number;
  rateMax: number;
  stroke: number;
  contact: number;
  km: number;
  /** Software force limit for the test rig, N. */
  forceLimit: number;
}

export const TORSO: TorsoParams = { tau: 0.12, rateMax: 0.08, stroke: 0.06, contact: 0.01, km: 8000, forceLimit: 300 };

export interface TorsoRun {
  /** Cue amplitude 0…1 as a function of time. */
  cue: (t: number) => number;
  tEnd: number;
  jamAt?: number;
}

export function simulate(run: TorsoRun, p: TorsoParams = TORSO, h = 1e-3, every = 0.01) {
  requireRange("tEnd", run.tEnd, 0.01, 600);
  requireRange("forceLimit", p.forceLimit, 0);
  let x = 0;
  let limited = false;
  const out: { t: number; cmd: number; x: number; force: number; limited: boolean; jammed: boolean }[] = [];
  let next = 0;
  for (let t = 0; t <= run.tEnd + 1e-9; t += h) {
    const raw = clamp(run.cue(t), 0, 1) * p.stroke;
    const cap = p.contact + p.forceLimit / p.km;
    const cmd = Math.min(raw, cap);
    limited = raw > cap;
    const jammed = run.jamAt !== undefined && t >= run.jamAt;
    if (!jammed) x += h * clamp((cmd - x) / p.tau, -p.rateMax, p.rateMax);
    const force = p.km * Math.max(0, x - p.contact);
    if (t >= next - 1e-9) {
      out.push({ t, cmd, x, force, limited, jammed });
      next += every;
    }
  }
  return out;
}
