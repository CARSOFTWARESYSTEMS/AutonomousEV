// Earth–Sun–spacecraft geometry: solar beta angle, eclipse by the cylindrical and the conical
// (umbra/penumbra) shadow models, and the reddening of grazing sunlight by the atmosphere.
// Day and night everywhere in the product come from these functions; nothing runs on a timer.
import { ATMOSPHERE, DEG, R_EARTH, R_SUN } from "./constants";
import { angleBetween, dot, norm, scale, sub, add, unit, type Vec3 } from "./math";
import { orbitNormal, semiMajorAxis, type OrbitElements } from "./orbit";

/** Solar beta angle β = asin(ŝ · ĥ), deg: the Sun's elevation above the orbit plane. */
export const betaAngle = (o: OrbitElements, sunDir: Vec3) => Math.asin(Math.max(-1, Math.min(1, dot(unit(sunDir), orbitNormal(o))))) / DEG;

/** β beyond which a circular orbit never enters the cylindrical shadow: asin(R / a), deg. */
export const betaStar = (o: OrbitElements) => Math.asin(R_EARTH / semiMajorAxis(o)) / DEG;

/**
 * Fraction of the orbit in the cylindrical shadow (circular orbit):
 * f = (1/π)·acos(√(h² + 2Rh) / (a·cos β)) for |β| < β*, else 0.
 */
export function eclipseFraction(o: OrbitElements, betaDeg: number): number {
  const h = o.altitudeKm, a = semiMajorAxis(o), c = Math.cos(betaDeg * DEG);
  const x = Math.sqrt(h * h + 2 * R_EARTH * h) / (a * c);
  return x >= 1 ? 0 : Math.acos(x) / Math.PI;
}

/** True when r (ECI, km) lies inside the cylindrical shadow behind the Earth for Sun direction ŝ. */
export function inCylindricalShadow(r: Vec3, sunDir: Vec3): boolean {
  const s = unit(sunDir), along = dot(r, s);
  if (along >= 0) return false;
  return norm(sub(r, scale(s, along))) < R_EARTH;
}

/** Signed distance (km) of the spacecraft from the cylindrical shadow boundary: < 0 inside. Smooth, for root finding. */
export function shadowMargin(r: Vec3, sunDir: Vec3): number {
  const s = unit(sunDir), along = dot(r, s), perp = norm(sub(r, scale(s, along)));
  // On the day side the margin is the distance to the cylinder's axis plane plus the radius, so it never crosses zero there.
  return along >= 0 ? perp + along : perp - R_EARTH;
}

export type IlluminationState = "sunlit" | "penumbra" | "umbra";

export interface Illumination {
  /** Visible fraction of the solar disc, 0–1 (conical model, spherical Earth, no refraction). */
  fraction: number;
  state: IlluminationState;
  /** Geometric (cylindrical) shadow, the reference used for eclipse durations. */
  cylindricalShadow: boolean;
  /** Apparent angular radii of the Sun and the Earth and their separation, deg. */
  sunRadiusDeg: number;
  earthRadiusDeg: number;
  separationDeg: number;
  /** Lowest altitude above the Earth of the line of sight to the Sun's centre, km (Infinity when the line does not pass the Earth). */
  tangentAltitudeKm: number;
  /** Transmittance of sunlight along that line through an exponential atmosphere, linear RGB (680/550/440 nm). */
  transmittance: Vec3;
}

/** Area of overlap of two discs with radii a, b at centre distance c (same angular units). */
export function discOverlap(a: number, b: number, c: number): number {
  if (c >= a + b) return 0;
  if (c <= Math.abs(b - a)) return Math.PI * Math.min(a, b) ** 2;
  const x = (c * c + a * a - b * b) / (2 * c * a), y = (c * c + b * b - a * a) / (2 * c * b);
  const k = (-c + a + b) * (c + a - b) * (c - a + b) * (c + a + b);
  return a * a * Math.acos(Math.max(-1, Math.min(1, x))) + b * b * Math.acos(Math.max(-1, Math.min(1, y))) - 0.5 * Math.sqrt(Math.max(0, k));
}

/** Column through a full tangent pass of an exponential layer (Chapman, grazing incidence): ∫ρ/ρ0 ds ≈ H·√(2π(R+h)/H)·e^(−h/H). */
export function tangentColumn(hKm: number, H: number) {
  return H * Math.sqrt((2 * Math.PI * (R_EARTH + hKm)) / H) * Math.exp(-hKm / H);
}

/** Transmittance of sunlight grazing the atmosphere at tangent altitude h (Rayleigh + Mie + ozone). */
export function grazingTransmittance(hKm: number): Vec3 {
  if (!isFinite(hKm) || hKm > ATMOSPHERE.top) return [1, 1, 1];
  const h = Math.max(0, hKm);
  const cR = tangentColumn(h, ATMOSPHERE.rayleighScaleHeight), cM = tangentColumn(h, ATMOSPHERE.mieScaleHeight);
  // Ozone sits in a layer around 25 km; its column on a grazing path is approximated with an 8 km scale height above it.
  const cO = h < 25 ? tangentColumn(0, 8) * 0.25 : tangentColumn(h - 25, 8) * 0.25;
  const t = (i: 0 | 1 | 2) => Math.exp(-(ATMOSPHERE.rayleigh[i] * cR + ATMOSPHERE.mieExtinction * cM + ATMOSPHERE.ozone[i] * cO));
  return [t(0), t(1), t(2)];
}

export function illumination(r: Vec3, sunDir: Vec3, sunDistanceKm: number): Illumination {
  const s = unit(sunDir), sunPos = scale(s, sunDistanceKm), toSun = sub(sunPos, r), dSun = norm(toSun), dEarth = norm(r);
  const a = Math.asin(Math.min(1, R_SUN / dSun)), b = Math.asin(Math.min(1, R_EARTH / dEarth)), c = angleBetween(toSun, scale(r, -1));
  const covered = discOverlap(a, b, c) / (Math.PI * a * a);
  const fraction = Math.max(0, Math.min(1, 1 - covered));
  const state: IlluminationState = fraction >= 1 - 1e-9 ? "sunlit" : fraction <= 1e-9 ? "umbra" : "penumbra";
  const u = unit(toSun), tc = -dot(r, u);
  const tangentAltitudeKm = tc > 0 ? norm(add(r, scale(u, tc))) - R_EARTH : Infinity;
  return {
    fraction,
    state,
    cylindricalShadow: inCylindricalShadow(r, s),
    sunRadiusDeg: a / DEG,
    earthRadiusDeg: b / DEG,
    separationDeg: c / DEG,
    tangentAltitudeKm,
    transmittance: state === "umbra" ? [0, 0, 0] : grazingTransmittance(tangentAltitudeKm),
  };
}

/** Luminance weight of linear RGB (Rec. 709). */
export const luminance = (c: Vec3) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/**
 * Times (s) at which f changes sign inside [t0, t1], by sampling at `step` and bisecting each bracket to `tol`.
 * `rising` is true where f goes from negative to positive.
 */
export function findCrossings(f: (t: number) => number, t0: number, t1: number, step: number, tol = 1e-3): { t: number; rising: boolean }[] {
  const out: { t: number; rising: boolean }[] = [];
  let ta = t0, fa = f(t0);
  for (let tb = Math.min(t1, t0 + step); ta < t1; tb = Math.min(t1, tb + step)) {
    const fb = f(tb);
    if ((fa < 0) !== (fb < 0)) {
      let lo = ta, hi = tb, flo = fa;
      while (hi - lo > tol) {
        const m = (lo + hi) / 2, fm = f(m);
        if ((fm < 0) === (flo < 0)) {
          lo = m;
          flo = fm;
        } else hi = m;
      }
      out.push({ t: (lo + hi) / 2, rising: fb >= 0 });
    }
    ta = tb;
    fa = fb;
    if (tb >= t1) break;
  }
  return out;
}
