// M-PUMP-OP · SI-07 Pump Room serving the AIM-08 NBS. Quadratic pump and system curves:
//
//   Hp(Q) = H0·(N/N0)² − k·Q²        Hs(Q) = Hstatic + r·(1 + clog)·Q²
//   Q* = √((H0(N/N0)² − Hstatic) / (k + r(1 + clog)))     P = ρ g Q H / η
//   turnover = V / Q*                 fill: dh/dt = Q / A
//
// Q in m³/h, H in m. Curve coefficients are representative, not a selected pump.
import { G0, requireRange } from "./numeric";
import { RHO_WATER, poolVolume } from "./buoyancy";

export interface PumpParams {
  H0: number;
  k: number;
  Hstatic: number;
  r: number;
  eta: number;
  /** Speed ratio N/N0. */
  speed: number;
  /** Filter clogging, 0 (clean) … 3 (four times the clean resistance). */
  clog: number;
}

export const PUMP_DEFAULTS: PumpParams = { H0: 18, k: 0.0006, Hstatic: 2, r: 0.0004, eta: 0.7, speed: 1, clog: 0 };

export function operatingPoint(p: PumpParams = PUMP_DEFAULTS) {
  requireRange("speed", p.speed, 0, 1.2);
  requireRange("clog", p.clog, 0, 3);
  requireRange("eta", p.eta, 0.05, 0.95);
  const shutoff = p.H0 * p.speed * p.speed;
  if (shutoff <= p.Hstatic) return { q: 0, h: p.Hstatic, power: 0, turnoverHours: Infinity, deadhead: true };
  const q = Math.sqrt((shutoff - p.Hstatic) / (p.k + p.r * (1 + p.clog)));
  const h = shutoff - p.k * q * q;
  const power = (RHO_WATER * G0 * (q / 3600) * h) / p.eta;
  return { q, h, power, turnoverHours: poolVolume() / q, deadhead: false };
}

/** Pointer sweep of the representative Bourdon discharge gauge (270°). */
export const GAUGE_SWEEP = 1.5 * Math.PI;

/**
 * Discharge-gauge reading for head h (m) as a fraction of full scale. The dial is sized at
 * 1.5 × the rated shut-off head (representative), so the duty point reads near mid-scale and a
 * dead-headed pump stays on the scale.
 */
export const gaugeFraction = (h: number, p: PumpParams = PUMP_DEFAULTS) => Math.max(0, Math.min(1, h / (1.5 * p.H0)));

/** Gauge pointer angle (rad from the zero mark) for head h. */
export const gaugeAngle = (h: number, p: PumpParams = PUMP_DEFAULTS) => GAUGE_SWEEP * gaugeFraction(h, p);

export const pumpCurve = (q: number, p: PumpParams = PUMP_DEFAULTS) => p.H0 * p.speed * p.speed - p.k * q * q;
export const systemCurve = (q: number, p: PumpParams = PUMP_DEFAULTS) => p.Hstatic + p.r * (1 + p.clog) * q * q;

/** Hours to fill the pool from empty to `depth` at flow q (m³/h), 10 × 10 m plan. */
export const fillHours = (q: number, depth = 5, planArea = 100) => {
  requireRange("q", q, 1e-6);
  return (planArea * depth) / q;
};
