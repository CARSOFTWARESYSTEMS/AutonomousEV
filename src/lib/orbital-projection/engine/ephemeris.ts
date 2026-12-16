// Time scales and the Sun. Low-precision solar coordinates from the Astronomical Almanac
// ("Low precision formulas for the Sun", section C; ≈0.01° in direction, 1950–2050) and the IAU 1982
// GMST expression. UTC stands in for TT and UT1 (≤ 70 s), and precession/nutation are ignored: the
// frame is the mean equator and equinox of date, close to J2000 (0.35° drift over 25 years).
import { AU_KM, DAY_S, DEG, JD_J2000, JD_UNIX } from "./constants";
import { wrap2Pi, type Vec3 } from "./math";

export const julianDate = (utcMs: number) => utcMs / 1000 / DAY_S + JD_UNIX;

/** Greenwich mean sidereal time, rad, in [0, 2π). */
export function gmst(utcMs: number): number {
  const jd = julianDate(utcMs), d = jd - JD_J2000, T = d / 36525;
  const deg = 280.46061837 + 360.98564736629 * d + 0.000387933 * T * T - (T * T * T) / 38710000;
  return wrap2Pi(deg * DEG);
}

export interface SunEphemeris {
  /** Unit vector from Earth's centre to the Sun, ECI. */
  dir: Vec3;
  /** Earth–Sun distance, km. */
  distanceKm: number;
  /** Ecliptic longitude, rad. */
  lambda: number;
  /** Declination, rad. */
  declination: number;
}

export function sunEci(utcMs: number): SunEphemeris {
  const n = julianDate(utcMs) - JD_J2000;
  const L = (280.46 + 0.9856474 * n) * DEG;
  const g = (357.528 + 0.9856003 * n) * DEG;
  const lambda = L + (1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * DEG;
  const eps = (23.439 - 0.0000004 * n) * DEG;
  const R = 1.00014 - 0.01671 * Math.cos(g) - 0.00014 * Math.cos(2 * g);
  const dir: Vec3 = [Math.cos(lambda), Math.cos(eps) * Math.sin(lambda), Math.sin(eps) * Math.sin(lambda)];
  return { dir, distanceKm: R * AU_KM, lambda: wrap2Pi(lambda), declination: Math.asin(dir[2]) };
}

/** ECI → ECEF for a spherical Earth turning about +Z by GMST. */
export function eciToEcef(v: Vec3, theta: number): Vec3 {
  const c = Math.cos(theta), s = Math.sin(theta);
  return [c * v[0] + s * v[1], -s * v[0] + c * v[1], v[2]];
}
export function ecefToEci(v: Vec3, theta: number): Vec3 {
  const c = Math.cos(theta), s = Math.sin(theta);
  return [c * v[0] - s * v[1], s * v[0] + c * v[1], v[2]];
}

/** Geocentric latitude/longitude (deg) of an ECEF vector; longitude in (−180, 180]. */
export function latLon(ecef: Vec3): { lat: number; lon: number } {
  const r = Math.hypot(ecef[0], ecef[1], ecef[2]);
  return { lat: Math.asin(ecef[2] / r) / DEG, lon: Math.atan2(ecef[1], ecef[0]) / DEG };
}

/** Subsolar point (deg) at a time. */
export function subsolarPoint(utcMs: number) {
  return latLon(eciToEcef(sunEci(utcMs).dir, gmst(utcMs)));
}
