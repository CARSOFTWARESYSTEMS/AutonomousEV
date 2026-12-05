// M-SOLAR-DEPLOY · SsET 11 deployment/stowage demonstrator on the Gaganyaan SM mock-up.
// One degree of freedom: the root-hinge angle θ (0 stowed → θlock deployed). The inter-panel hinges
// are slaved to θ by a closed-cable loop (representative), so a three-panel wing unfolds together.
// The hinge axis is vertical on the ground demonstrator, so gravity gives no hinge torque.
//
//   J θ¨ = N·η·τm − c·θ˙ − τf·sgn(θ˙) − k·θ − τjam
//   τm = clamp(Kp·(ωcmd − N·θ˙), ±τmax)        (motor speed loop, motor side)
//
// Integrated with RK4 at a fixed 1 ms step. Coulomb friction is smoothed with tanh(θ˙/ε).
import { DEG, clamp, rk4, requireRange } from "./numeric";

export interface ArrayParams {
  /** Wing inertia about the root hinge, kg·m². */
  J: number;
  /** Gear ratio and efficiency. */
  N: number;
  eta: number;
  /** Motor torque limit, N·m (motor side), and speed-loop gain, N·m·s/rad. */
  tauMax: number;
  kp: number;
  /** Commanded output (hinge) speed, rad/s. */
  omegaCmd: number;
  /** Viscous damping N·m·s/rad, Coulomb friction N·m, harness stiffness N·m/rad. */
  c: number;
  tauF: number;
  k: number;
  /** Lock-in angle, rad. */
  lockAngle: number;
  /** Stall detection: speed below this (rad/s) for longer than stallTime (s) while driving. */
  stallSpeed: number;
  stallTime: number;
}

export const ARRAY_DEFAULTS: ArrayParams = {
  J: 6,
  N: 100,
  eta: 0.7,
  tauMax: 0.45,
  kp: 0.3,
  omegaCmd: 0.06,
  c: 2,
  tauF: 3,
  k: 2,
  lockAngle: 90 * DEG,
  stallSpeed: 0.002,
  stallTime: 1.5,
};

export interface ArrayFault {
  /** The wing jams at this hinge angle, rad. */
  jamAt?: number;
}

export interface ArraySample {
  t: number;
  theta: number;
  omega: number;
  /** Motor torque, N·m (motor side), and hinge torque delivered through the gearbox. */
  tauMotor: number;
  tauHinge: number;
  state: "stowed" | "deploying" | "locked" | "stowing" | "stalled";
}

export interface DeployResult {
  samples: ArraySample[];
  /** Time at lock-in, or null. */
  lockTime: number | null;
  /** Time stowage completed, or null. */
  stowTime: number | null;
  /** Time the stall detector tripped, or null. */
  stallTime: number | null;
  peakHingeTorque: number;
}

/** Angle of each of the three panels relative to the one before it (accordion fold). */
export function panelAngles(theta: number, lockAngle = ARRAY_DEFAULTS.lockAngle) {
  const s = clamp(theta / lockAngle, 0, 1);
  return { root: theta, fold: Math.PI * (1 - s) };
}

/** Simulate a deployment (direction +1) or stowage (−1) for up to `tEnd` seconds. */
export function simulate(direction: 1 | -1, p: ArrayParams = ARRAY_DEFAULTS, fault: ArrayFault = {}, tEnd = 60, h = 1e-3, every = 0.05): DeployResult {
  for (const [k, v] of Object.entries(p)) requireRange(k, v, 0);
  requireRange("tEnd", tEnd, 0.01, 3600);
  let y = [direction === 1 ? 0 : p.lockAngle, 0];
  const samples: ArraySample[] = [];
  let lockTime: number | null = null;
  let stallTime: number | null = null;
  let slow = 0;
  let peak = 0;
  let jammed = false;
  let stowTime: number | null = null;
  const torque = (omega: number) => clamp(p.kp * p.N * (direction * p.omegaCmd - omega), -p.tauMax, p.tauMax);
  const f = (_t: number, s: number[]) => {
    const [theta, omega] = s;
    const tm = torque(omega);
    const friction = p.tauF * Math.tanh(omega / 1e-3);
    const acc = (p.N * p.eta * tm - p.c * omega - friction - p.k * theta) / p.J;
    return [omega, acc];
  };
  let nextSample = 0;
  for (let t = 0; t <= tEnd + 1e-12; t += h) {
    const tm = torque(y[1]);
    const th = p.N * p.eta * tm;
    peak = Math.max(peak, Math.abs(th));
    const done = direction === 1 ? lockTime !== null : stowTime !== null;
    const state: ArraySample["state"] = stallTime !== null ? "stalled" : done ? (direction === 1 ? "locked" : "stowed") : direction === 1 ? "deploying" : "stowing";
    if (t >= nextSample - 1e-12) {
      samples.push({ t, theta: y[0], omega: y[1], tauMotor: done || stallTime !== null ? 0 : tm, tauHinge: done || stallTime !== null ? 0 : th, state });
      nextSample += every;
    }
    if (done || stallTime !== null) {
      if (t - (lockTime ?? stowTime ?? stallTime ?? t) > 1) break;
      continue;
    }
    y = rk4(f, t, y, h);
    if (fault.jamAt !== undefined && (direction === 1 ? y[0] >= fault.jamAt : y[0] <= fault.jamAt)) {
      jammed = true;
    }
    if (jammed) y = [fault.jamAt as number, 0];
    if (direction === 1 && y[0] >= p.lockAngle) {
      y = [p.lockAngle, 0];
      lockTime = t + h;
    }
    if (direction === -1 && y[0] <= 0) {
      y = [0, 0];
      stowTime = t + h;
    }
    slow = Math.abs(y[1]) < p.stallSpeed && t > 0.5 ? slow + h : 0;
    if (slow >= p.stallTime) stallTime = t + h;
  }
  return { samples, lockTime, stowTime, stallTime, peakHingeTorque: peak };
}
