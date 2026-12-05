// M-NBS-BUOY · Neutral Buoyancy Simulator (AIM-08) and its static BAS module (AIM-09).
// Archimedes, ballast trim, quadratic drag and vertical motion with added mass:
//
//   Fnet = ρ g V − m g                      (positive up)
//   (m + Ca ρ V) z¨ = Fnet − ½ ρ Cd A |z˙| z˙
//   ballast to neutral: mb = (ρV − m) / (1 − ρ/ρb)   (ballast displaces its own volume)
//
// Neutral buoyancy removes the net weight of a body; it does not remove the weight of the body
// inside a suit, nor water drag. It is not microgravity.
import { G0, rk4, requireRange } from "./numeric";

/** Fresh water at 25 °C (representative), kg/m³. */
export const RHO_WATER = 997;

export const POOL = { x: 10, z: 10, depth: 5 } as const;
export const poolVolume = (p = POOL) => p.x * p.z * p.depth;
export const hydrostatic = (depth: number, rho = RHO_WATER) => {
  requireRange("depth", depth, 0, 100);
  return rho * G0 * depth;
};

export interface Body {
  /** Dry mass, kg; displaced volume, m³; drag coefficient; frontal area, m²; added-mass coefficient. */
  mass: number;
  volume: number;
  cd: number;
  area: number;
  ca: number;
}

export const netBuoyancy = (b: Body, rho = RHO_WATER) => rho * G0 * b.volume - b.mass * G0;

/** Ballast mass (density ρb, kg/m³) that makes the body neutral; negative means add flotation. */
export function ballastToNeutral(b: Body, rhoBallast = 11340, rho = RHO_WATER) {
  requireRange("rhoBallast", rhoBallast, rho * 1.01);
  return (rho * b.volume - b.mass) / (1 - rho / rhoBallast);
}

export const withBallast = (b: Body, m: number, rhoBallast = 11340): Body => ({ ...b, mass: b.mass + m, volume: b.volume + m / rhoBallast });

export function terminalVelocity(b: Body, rho = RHO_WATER) {
  const F = netBuoyancy(b, rho);
  return Math.sign(F) * Math.sqrt((2 * Math.abs(F)) / (rho * b.cd * b.area));
}

/** Vertical motion from rest: returns samples of depth change (positive up) and speed. */
export function riseOrSink(b: Body, tEnd = 20, h = 0.01, rho = RHO_WATER) {
  requireRange("mass", b.mass, 0.001);
  requireRange("volume", b.volume, 0);
  const m = b.mass + b.ca * rho * b.volume;
  const F = netBuoyancy(b, rho);
  const f = (_t: number, y: number[]) => [y[1], (F - 0.5 * rho * b.cd * b.area * Math.abs(y[1]) * y[1]) / m];
  let y = [0, 0];
  const out: { t: number; z: number; v: number }[] = [];
  for (let t = 0; t <= tEnd + 1e-9; t += h) {
    if (Math.round(t / h) % 10 === 0) out.push({ t, z: y[0], v: y[1] });
    y = rk4(f, t, y, h);
  }
  return out;
}

/** A representative suited subject (assumption): mass includes suit, volume from body + suit. */
export const SUITED_SUBJECT: Body = { mass: 145, volume: 0.165, cd: 1.0, area: 0.55, ca: 0.5 };

/** AIM-09 flooded static module: only its structure displaces water. Representative values. */
export const STATIC_MODULE = { structureMass: 2400, materialDensity: 2700 /* aluminium alloy, assumption */ };
export const anchoringLoad = (mass = STATIC_MODULE.structureMass, rhoMat = STATIC_MODULE.materialDensity, rho = RHO_WATER) => mass * G0 * (1 - rho / rhoMat);
