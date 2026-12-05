// M-SMS-YAW · SsET 09 yaw-rotation chair on a virtual test mannequin (no human exposure profile).
//
//   J ω˙ = τ − b ω,   τ = clamp(Kp (ωref − ω), ±τmax);   e-stop: τ = −τbrake·sgn(ω) until ω = 0
//   ωref(t): trapezoid (ramp at αref to ωtarget, hold, ramp down)
//
// Constant brake torque plus viscous friction from ω0 stops in t = (J/b)·ln(1 + bω0/τbrake).
import { clamp, rk4, requireRange } from "./numeric";

export interface ChairParams {
  J: number;
  b: number;
  tauMax: number;
  kp: number;
  tauBrake: number;
}

/** Chair + mannequin, representative values. */
export const CHAIR: ChairParams = { J: 25, b: 0.5, tauMax: 60, kp: 120, tauBrake: 80 };

export interface Profile {
  /** Target speed rad/s, ramp rate rad/s², hold s. */
  omega: number;
  alpha: number;
  hold: number;
}

export function reference(t: number, p: Profile) {
  const tr = p.omega / p.alpha;
  if (t < tr) return p.alpha * t;
  if (t < tr + p.hold) return p.omega;
  if (t < 2 * tr + p.hold) return p.omega - p.alpha * (t - tr - p.hold);
  return 0;
}

export function stopTimeAnalytic(omega0: number, c: ChairParams = CHAIR) {
  return (c.J / c.b) * Math.log(1 + (c.b * Math.abs(omega0)) / c.tauBrake);
}

export function simulate(p: Profile, c: ChairParams = CHAIR, eStopAt: number | null = null, h = 1e-3, every = 0.05) {
  requireRange("omega", p.omega, 0, 6);
  requireRange("alpha", p.alpha, 1e-3, 5);
  requireRange("hold", p.hold, 0, 3600);
  const tEnd = 2 * (p.omega / p.alpha) + p.hold + 2;
  let y = [0, 0]; // θ, ω
  let stopped: number | null = null;
  const out: { t: number; theta: number; omega: number; ref: number; tau: number; estop: boolean }[] = [];
  let next = 0;
  for (let t = 0; t <= tEnd + 1e-9; t += h) {
    const estop = eStopAt !== null && t >= eStopAt;
    const ref = estop ? 0 : reference(t, p);
    const tau = (w: number) => (estop ? (Math.abs(w) > 1e-6 ? -c.tauBrake * Math.sign(w) : 0) : clamp(c.kp * (ref - w), -c.tauMax, c.tauMax));
    if (t >= next - 1e-9) {
      out.push({ t, theta: y[0], omega: y[1], ref, tau: tau(y[1]), estop });
      next += every;
    }
    if (estop && stopped !== null) continue;
    const prev = y[1];
    y = rk4((_t, s) => [s[1], (tau(s[1]) - c.b * s[1]) / c.J], t, y, h);
    if (estop && (Math.sign(y[1]) !== Math.sign(prev) || Math.abs(y[1]) < 1e-6)) {
      y = [y[0], 0];
      stopped = t + h;
    }
  }
  return { samples: out, stoppedAt: stopped };
}
