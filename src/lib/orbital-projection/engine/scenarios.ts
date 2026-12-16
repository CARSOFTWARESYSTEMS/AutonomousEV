// Scenario library shared by Experience, the experiment catalogue and Mission Control. Every scenario is a
// configuration of the same engine (orbit, environment mode, attitude, clock); none scripts the result.
// The reference pass: RAAN and phase chosen so that the 400 km, 51.6° orbit crosses the Indian coast at
// 12° N, 74° E four minutes after the reference epoch (21 Dec 2026 06:00 UTC, late morning local time).
import type { ScenarioDef } from "./engine";

const PASS = { raanDeg: 245.13, phaseDeg: 359.83 };

export const SCENARIOS = {
  nominal: { id: "nominal", title: "Nominal orbit: daylight pass over India", orbit: { ...PASS }, rate: 1, running: true, seek: { to: "met", met: 0 } },
  sunrise: { id: "sunrise", title: "Orbital sunrise", orbit: { ...PASS }, rate: 1, running: true, seek: { to: "exit", offsetS: -75 } },
  sunset: { id: "sunset", title: "Orbital sunset", orbit: { ...PASS }, rate: 1, running: true, seek: { to: "entry", offsetS: -110 } },
  eclipse: { id: "eclipse", title: "Eclipse passage", orbit: { ...PASS }, rate: 30, running: true, seek: { to: "entry", offsetS: 30 } },
  highBeta: { id: "high-beta", title: "High beta angle: continuous sunlight", orbit: { ...PASS }, environment: { mode: "beta", betaDeg: 75, sunAzimuthDeg: 0 }, rate: 60, running: true, seek: { to: "met", met: 0 } },
  betaZero: { id: "beta-zero", title: "Beta 0°: longest eclipse", orbit: { ...PASS }, environment: { mode: "beta", betaDeg: 0, sunAzimuthDeg: 90 }, rate: 60, running: true, seek: { to: "entry", offsetS: -120 } },
  altitude: { id: "altitude", title: "Altitude comparison (800 km)", orbit: { ...PASS, altitudeKm: 800 }, rate: 60, running: true, seek: { to: "met", met: 0 } },
  attitude: { id: "attitude", title: "Attitude: pitched 30° nose down", orbit: { ...PASS }, attitude: { pitchDeg: -30 }, rate: 1, running: true, seek: { to: "met", met: 120 } },
} satisfies Record<string, ScenarioDef>;

export type ScenarioId = keyof typeof SCENARIOS;
export const SCENARIO_LIST: ScenarioDef[] = Object.values(SCENARIOS);
