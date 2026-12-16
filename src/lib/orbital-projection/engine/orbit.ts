// Circular Keplerian orbit (two-body, spherical Earth, no perturbations). The baseline for SsET 13:
// a reference 400 km circular LEO, which is a POC assumption, not an HSFC mission parameter.
import { DEG, MU_EARTH, R_EARTH, TWO_PI } from "./constants";
import { cross, unit, type Vec3 } from "./math";

export interface OrbitElements {
  /** Altitude above the spherical Earth (R = 6378.137 km), km. */
  altitudeKm: number;
  inclinationDeg: number;
  /** Right ascension of the ascending node, deg. */
  raanDeg: number;
  /** Argument of latitude at MET = 0 (angle from the ascending node in the direction of motion), deg. */
  phaseDeg: number;
}

export const ORBIT_LIMITS = { altitudeKm: [160, 2000], inclinationDeg: [0, 180] } as const;

export const semiMajorAxis = (o: Pick<OrbitElements, "altitudeKm">) => R_EARTH + o.altitudeKm;
/** Mean motion, rad/s. */
export const meanMotion = (o: Pick<OrbitElements, "altitudeKm">) => Math.sqrt(MU_EARTH / semiMajorAxis(o) ** 3);
/** Period T = 2π √(a³/μ), s. */
export const period = (o: Pick<OrbitElements, "altitudeKm">) => TWO_PI / meanMotion(o);
/** Circular speed v = √(μ/a), km/s. */
export const circularSpeed = (o: Pick<OrbitElements, "altitudeKm">) => Math.sqrt(MU_EARTH / semiMajorAxis(o));

/** Argument of latitude at mission time t, rad. */
export const argLat = (o: OrbitElements, t: number) => o.phaseDeg * DEG + meanMotion(o) * t;

/** ECI position (km) and velocity (km/s) at mission time t (s). */
export function stateAt(o: OrbitElements, t: number): { r: Vec3; v: Vec3; u: number } {
  const a = semiMajorAxis(o), n = meanMotion(o), u = argLat(o, t);
  const O = o.raanDeg * DEG, i = o.inclinationDeg * DEG;
  const cO = Math.cos(O), sO = Math.sin(O), ci = Math.cos(i), si = Math.sin(i), cu = Math.cos(u), su = Math.sin(u);
  const r: Vec3 = [a * (cO * cu - sO * su * ci), a * (sO * cu + cO * su * ci), a * su * si];
  const s = a * n;
  const v: Vec3 = [s * (-cO * su - sO * cu * ci), s * (-sO * su + cO * cu * ci), s * cu * si];
  return { r, v, u };
}

/** Unit orbit normal h = r × v / |r × v| in ECI. */
export function orbitNormal(o: OrbitElements): Vec3 {
  const O = o.raanDeg * DEG, i = o.inclinationDeg * DEG;
  return [Math.sin(i) * Math.sin(O), -Math.sin(i) * Math.cos(O), Math.cos(i)];
}
/** Unit vector to the ascending node in ECI. */
export const ascendingNode = (o: OrbitElements): Vec3 => [Math.cos(o.raanDeg * DEG), Math.sin(o.raanDeg * DEG), 0];
/** In-plane unit vector 90° ahead of the node: with the node vector and the normal, a right-handed basis of the orbit. */
export const inPlaneQuadrature = (o: OrbitElements): Vec3 => unit(cross(orbitNormal(o), ascendingNode(o)));

/** Distance to the geometric horizon from altitude h, km: √((R+h)² − R²). */
export const horizonDistance = (h: number) => Math.sqrt((R_EARTH + h) ** 2 - R_EARTH ** 2);
/** Angle below the local horizontal at which the Earth's limb lies, deg (the dip of the horizon). */
export const horizonDip = (h: number) => Math.acos(R_EARTH / (R_EARTH + h)) / DEG;
/** Earth's angular radius seen from altitude h, deg. */
export const earthAngularRadius = (h: number) => Math.asin(R_EARTH / (R_EARTH + h)) / DEG;
