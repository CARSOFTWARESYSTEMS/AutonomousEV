// The authoritative mission: one configuration plus one clock. Everything a renderer shows (Earth
// rotation, Sun, spacecraft position and attitude, day/night) is derived from them by `derive`, so
// two clients holding the same configuration and mission time draw the same environment.
import { DEG } from "./constants";
import { eulerOf, qEciLvlh, qLvlhBody, type Attitude, ZERO_ATTITUDE } from "./attitude";
import { eciToEcef, gmst, latLon, sunEci } from "./ephemeris";
import { betaAngle, eclipseFraction, findCrossings, illumination, luminance, shadowMargin, type Illumination } from "./illumination";
import { add, qmul, qrot, qconj, scale, unit, type Quat, type Vec3 } from "./math";
import { ascendingNode, circularSpeed, inPlaneQuadrature, orbitNormal, period, stateAt, type OrbitElements } from "./orbit";

export const SCHEMA_VERSION = 1;

/**
 * Environment source. "epoch": the Sun follows the solar ephemeris at the mission's UTC time (the
 * operational mode). "beta": an educational experiment that fixes the Sun in inertial space at a
 * chosen β; the Earth's geography then no longer matches the real date, and every client shows a
 * banner saying so. The two cannot be mixed: the mode is one field.
 */
export type Environment = { mode: "epoch" } | { mode: "beta"; betaDeg: number; sunAzimuthDeg: number };

export interface HardwareFaults {
  /** Cable ids disconnected in the connectivity model. */
  cables: string[];
  /** Node ids with power removed. */
  unpowered: string[];
  /** Projector ids with a geometric misalignment (deg yaw, deg pitch). */
  misaligned: Record<string, [number, number]>;
}

export interface MissionConfig {
  missionId: string;
  /** UTC time of MET = 0, ms since the Unix epoch. */
  epochUtcMs: number;
  orbit: OrbitElements;
  environment: Environment;
  attitude: Attitude;
  scenario: string;
  faults: HardwareFaults;
}

export interface MissionClock {
  /** Mission elapsed time, s. */
  met: number;
  /** Simulated seconds per wall second. */
  rate: number;
  running: boolean;
}

export const REFERENCE_ORBIT: OrbitElements = { altitudeKm: 400, inclinationDeg: 51.6, raanDeg: 0, phaseDeg: 0 };
/** Mission epoch for the reference mission: 2026-12-21 06:00 UTC (a fixed date so runs repeat; not a planned date). */
export const REFERENCE_EPOCH = Date.UTC(2026, 11, 21, 6, 0, 0);

export function referenceConfig(): MissionConfig {
  return {
    missionId: "ANTARIKSH-SSET13-POC",
    epochUtcMs: REFERENCE_EPOCH,
    orbit: { ...REFERENCE_ORBIT },
    environment: { mode: "epoch" },
    attitude: { ...ZERO_ATTITUDE },
    scenario: "nominal",
    faults: { cables: [], unpowered: [], misaligned: {} },
  };
}

export interface Derived {
  met: number;
  utcMs: number;
  /** GMST (rad): rotation of the Earth from ECI to ECEF. */
  gmst: number;
  r: Vec3;
  v: Vec3;
  /** Argument of latitude, rad. */
  u: number;
  latDeg: number;
  lonDeg: number;
  altitudeKm: number;
  speedKms: number;
  periodS: number;
  sun: Vec3;
  sunDistanceKm: number;
  betaDeg: number;
  /** Predicted (cylindrical) eclipse duration per orbit, s. */
  eclipseS: number;
  light: Illumination;
  qEciLvlh: Quat;
  qLvlhBody: Quat;
  qEciBody: Quat;
  /** Sun and Earth-centre directions in the body frame. */
  sunBody: Vec3;
  nadirBody: Vec3;
  /** Sunlight reaching the spacecraft, linear RGB (0–1), conical × atmospheric. */
  sunlight: Vec3;
}

/** Sun direction (ECI) and distance for a configuration at mission time t. */
export function sunFor(c: MissionConfig, t: number): { dir: Vec3; distanceKm: number } {
  const eph = sunEci(c.epochUtcMs + t * 1000);
  if (c.environment.mode === "epoch") return { dir: eph.dir, distanceKm: eph.distanceKm };
  const b = c.environment.betaDeg * DEG, az = c.environment.sunAzimuthDeg * DEG;
  const n = orbitNormal(c.orbit), e1 = ascendingNode(c.orbit), e2 = inPlaneQuadrature(c.orbit);
  const inPlane = add(scale(e1, Math.cos(az)), scale(e2, Math.sin(az)));
  return { dir: unit(add(scale(inPlane, Math.cos(b)), scale(n, Math.sin(b)))), distanceKm: eph.distanceKm };
}

export function derive(c: MissionConfig, met: number): Derived {
  const utcMs = c.epochUtcMs + met * 1000;
  const { r, v, u } = stateAt(c.orbit, met);
  const theta = gmst(utcMs);
  const ll = latLon(eciToEcef(r, theta));
  const sun = sunFor(c, met);
  const beta = betaAngle(c.orbit, sun.dir);
  const light = illumination(r, sun.dir, sun.distanceKm);
  const qL = qEciLvlh(r, v), qB = qLvlhBody(c.attitude), qEB = qmul(qL, qB), inv = qconj(qEB);
  const f = light.fraction;
  return {
    met,
    utcMs,
    gmst: theta,
    r,
    v,
    u,
    latDeg: ll.lat,
    lonDeg: ll.lon,
    altitudeKm: c.orbit.altitudeKm,
    speedKms: circularSpeed(c.orbit),
    periodS: period(c.orbit),
    sun: sun.dir,
    sunDistanceKm: sun.distanceKm,
    betaDeg: beta,
    eclipseS: eclipseFraction(c.orbit, beta) * period(c.orbit),
    light,
    qEciLvlh: qL,
    qLvlhBody: qB,
    qEciBody: qEB,
    sunBody: unit(qrot(inv, sun.dir)),
    nadirBody: unit(qrot(inv, scale(r, -1))),
    sunlight: [light.transmittance[0] * f, light.transmittance[1] * f, light.transmittance[2] * f],
  };
}

export interface EclipseEvent {
  kind: "entry" | "exit";
  /** MET of the cylindrical-shadow boundary crossing, s. */
  t: number;
}

/** Cylindrical-shadow entries and exits within [t0, t1] (bisection to 1 ms). */
export function eclipseEvents(c: MissionConfig, t0: number, t1: number): EclipseEvent[] {
  const f = (t: number) => shadowMargin(stateAt(c.orbit, t).r, sunFor(c, t).dir);
  return findCrossings(f, t0, t1, 20, 1e-3).map((x) => ({ kind: x.rising ? "exit" : "entry", t: x.t }));
}

/** Next transition after `met` and the last one before it, from a schedule cached by the engine. */
export class EclipseSchedule {
  private key = "";
  private from = 0;
  private to = -1;
  private events: EclipseEvent[] = [];
  query(c: MissionConfig, met: number) {
    const key = JSON.stringify([c.orbit, c.environment, c.epochUtcMs]);
    const T = period(c.orbit);
    if (key !== this.key || met < this.from + 1 || met > this.to - T * 1.2) {
      this.key = key;
      this.from = met - T * 1.1;
      this.to = met + T * 3.2;
      this.events = eclipseEvents(c, this.from, this.to);
    }
    const next = this.events.find((e) => e.t > met) ?? null;
    const prev = [...this.events].reverse().find((e) => e.t <= met) ?? null;
    const nextEntry = this.events.find((e) => e.t > met && e.kind === "entry") ?? null;
    const nextExit = this.events.find((e) => e.t > met && e.kind === "exit") ?? null;
    return { next, prev, nextEntry, nextExit, events: this.events };
  }
}

/** Convenience for UIs: β and eclipse figures for a configuration. */
export function eclipseSummary(c: MissionConfig, met = 0) {
  const sun = sunFor(c, met);
  const b = betaAngle(c.orbit, sun.dir);
  const T = period(c.orbit), f = eclipseFraction(c.orbit, b);
  return { betaDeg: b, fraction: f, eclipseS: f * T, sunlitS: (1 - f) * T, periodS: T };
}

/** Euler angles back from a body quaternion relative to LVLH, for telemetry. */
export const attitudeOf = (d: Derived) => eulerOf(d.qLvlhBody);
export const luminanceOf = (d: Derived) => luminance(d.sunlight);
