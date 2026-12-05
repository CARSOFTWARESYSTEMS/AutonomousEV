// M-SSTS-BEAM · AIM-10 Supporting Structural Truss System: a simply supported mild-steel beam
// under its own weight and module saddle loads (Euler–Bernoulli, superposition):
//
//   UDL w:      δ(x) = w x (L³ − 2L x² + x³) / (24 E I)
//   Point P at a (b = L − a), x ≤ a:  δ(x) = P b x (L² − b² − x²) / (6 E I L)   (mirror for x > a)
//   M(x) from statics;  σ = M / Z,  Z = I / (d/2)
//
// Section, masses and limits are representative assumptions (RFP-AIM-06). Not a design check.
import { G0, requireRange } from "./numeric";

export interface Beam {
  /** Span m, modulus Pa, second moment m⁴, depth m, self-weight kg/m. */
  L: number;
  E: number;
  I: number;
  depth: number;
  selfMass: number;
}

export const BEAM: Beam = { L: 8, E: 200e9, I: 2.04e-4, depth: 0.4, selfMass: 61.6 };

export interface PointLoad {
  /** Position from the left support, m; load N (downward positive). */
  a: number;
  P: number;
}

/** Representative module load: half of a 6,000 kg lab module on each of two saddles, one beam per side. */
export const MODULE_LOADS: PointLoad[] = [
  { a: 1.8, P: (6000 * G0) / 4 },
  { a: 6.2, P: (6000 * G0) / 4 },
];

export const LIMITS = { deflectionRatio: 300, yield: 250e6, safetyFactor: 1.5 };

function udlDeflection(x: number, w: number, b: Beam) {
  return (w * x * (b.L ** 3 - 2 * b.L * x * x + x ** 3)) / (24 * b.E * b.I);
}

function pointDeflection(x: number, { a, P }: PointLoad, b: Beam) {
  const L = b.L;
  const bb = L - a;
  if (x <= a) return (P * bb * x * (L * L - bb * bb - x * x)) / (6 * b.E * b.I * L);
  const xr = L - x;
  return (P * a * xr * (L * L - a * a - xr * xr)) / (6 * b.E * b.I * L);
}

function moment(x: number, loads: PointLoad[], w: number, b: Beam) {
  const L = b.L;
  let RA = (w * L) / 2;
  for (const p of loads) RA += (p.P * (L - p.a)) / L;
  let M = RA * x - (w * x * x) / 2;
  for (const p of loads) if (x > p.a) M -= p.P * (x - p.a);
  return M;
}

export function analyse(loads: PointLoad[] = MODULE_LOADS, b: Beam = BEAM, n = 161) {
  requireRange("L", b.L, 0.1, 100);
  requireRange("I", b.I, 1e-9);
  for (const p of loads) requireRange("load position", p.a, 0, b.L);
  const w = b.selfMass * G0;
  const points: { x: number; deflection: number; moment: number }[] = [];
  for (let i = 0; i < n; i++) {
    const x = (b.L * i) / (n - 1);
    const d = udlDeflection(x, w, b) + loads.reduce((s, p) => s + pointDeflection(x, p, b), 0);
    points.push({ x, deflection: d, moment: moment(x, loads, w, b) });
  }
  const maxDeflection = Math.max(...points.map((p) => p.deflection));
  const maxMoment = Math.max(...points.map((p) => Math.abs(p.moment)));
  const Z = b.I / (b.depth / 2);
  const stress = maxMoment / Z;
  const allowable = LIMITS.yield / LIMITS.safetyFactor;
  return {
    points,
    maxDeflection,
    limitDeflection: b.L / LIMITS.deflectionRatio,
    maxMoment,
    stress,
    allowable,
    utilisation: stress / allowable,
    pass: maxDeflection <= b.L / LIMITS.deflectionRatio && stress <= allowable,
  };
}

export const midspanUdl = (w: number, b: Beam = BEAM) => (5 * w * b.L ** 4) / (384 * b.E * b.I);
export const midspanPoint = (P: number, b: Beam = BEAM) => (P * b.L ** 3) / (48 * b.E * b.I);
