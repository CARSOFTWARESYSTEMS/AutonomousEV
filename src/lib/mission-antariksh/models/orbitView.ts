// M-ORBIT-VIEW · SsET 13 Orbital Projection Screen: what a module viewport should show.
// Circular orbit, spherical Earth, cylindrical shadow:
//
//   T = 2π √(a³/μ)
//   eclipse fraction = (1/π)·acos( √(h² + 2Rh) / (a cos β) )   when |β| < β* = asin(R/a)
//   in shadow when r·ŝ < 0 and |r − (r·ŝ)ŝ| < R
import { MU_EARTH, R_EARTH } from "./relativeMotion";
import { requireRange } from "./numeric";

export function period(altitudeM: number) {
  requireRange("altitude", altitudeM, 100e3, 50000e3);
  const a = R_EARTH + altitudeM;
  return 2 * Math.PI * Math.sqrt(a ** 3 / MU_EARTH);
}

export function betaCritical(altitudeM: number) {
  return Math.asin(R_EARTH / (R_EARTH + altitudeM));
}

export function eclipseFraction(altitudeM: number, beta: number) {
  requireRange("beta", beta, -Math.PI / 2, Math.PI / 2);
  if (Math.abs(beta) >= betaCritical(altitudeM)) return 0;
  const h = altitudeM;
  const a = R_EARTH + h;
  return Math.acos(Math.sqrt(h * h + 2 * R_EARTH * h) / (a * Math.cos(beta))) / Math.PI;
}

/** Sun direction in the orbit frame: in-plane x axis tilted out of plane by β. */
const sunDir = (beta: number) => [Math.cos(beta), 0, Math.sin(beta)] as const;

/** Whether the spacecraft at argument of latitude u (rad from the subsolar point) is in sunlight. */
export function sunlit(altitudeM: number, beta: number, u: number) {
  const a = R_EARTH + altitudeM;
  const r = [a * Math.cos(u), a * Math.sin(u), 0];
  const s = sunDir(beta);
  const along = r[0] * s[0] + r[1] * s[1] + r[2] * s[2];
  if (along >= 0) return true;
  const perp = Math.hypot(r[0] - along * s[0], r[1] - along * s[1], r[2] - along * s[2]);
  return perp >= R_EARTH;
}

/** One orbit of viewport state: time, angle, sunlit flag; drives the day/night transitions. */
export function orbitTimeline(altitudeM = 400e3, beta = 0, steps = 360) {
  const T = period(altitudeM);
  const out: { t: number; u: number; sunlit: boolean }[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = (2 * Math.PI * i) / steps;
    out.push({ t: (T * i) / steps, u, sunlit: sunlit(altitudeM, beta, u) });
  }
  return { period: T, samples: out };
}
