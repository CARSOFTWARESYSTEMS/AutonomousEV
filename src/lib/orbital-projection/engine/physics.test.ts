// Scientific verification of the orbital engine against independent reference calculations.
import { describe, expect, it } from "vitest";
import { DEG, MU_EARTH, R_EARTH } from "./constants";
import { gmst, julianDate, subsolarPoint, sunEci } from "./ephemeris";
import { cross, dot, norm, qrot, sub, unit, type Vec3 } from "./math";
import { circularSpeed, earthAngularRadius, horizonDip, orbitNormal, period, stateAt, type OrbitElements } from "./orbit";
import { betaAngle, betaStar, discOverlap, eclipseFraction, grazingTransmittance, illumination } from "./illumination";
import { derive, eclipseEvents, REFERENCE_ORBIT, referenceConfig, sunFor, type MissionConfig } from "./mission";
import { eulerOf, qBodyCam, qLvlhBody } from "./attitude";
import { PROFILES, profilePose } from "./viewports";

const ORB: OrbitElements = { altitudeKm: 400, inclinationDeg: 51.6, raanDeg: 30, phaseDeg: 10 };

/** Independent reference: RK4 integration of r̈ = −μ r / |r|³. */
function rk4(r0: Vec3, v0: Vec3, T: number, h = 1) {
  let r = [...r0], v = [...v0];
  const acc = (p: number[]) => {
    const d = Math.hypot(p[0], p[1], p[2]) ** 3;
    return p.map((x) => (-MU_EARTH * x) / d);
  };
  for (let t = 0; t < T - 1e-9; t += h) {
    const s = Math.min(h, T - t);
    const k1v = acc(r), k1r = v;
    const k2v = acc(r.map((x, i) => x + (s / 2) * k1r[i])), k2r = v.map((x, i) => x + (s / 2) * k1v[i]);
    const k3v = acc(r.map((x, i) => x + (s / 2) * k2r[i])), k3r = v.map((x, i) => x + (s / 2) * k2v[i]);
    const k4v = acc(r.map((x, i) => x + s * k3r[i])), k4r = v.map((x, i) => x + s * k3v[i]);
    r = r.map((x, i) => x + (s / 6) * (k1r[i] + 2 * k2r[i] + 2 * k3r[i] + k4r[i]));
    v = v.map((x, i) => x + (s / 6) * (k1v[i] + 2 * k2v[i] + 2 * k3v[i] + k4v[i]));
  }
  return r as unknown as Vec3;
}

describe("orbit (circular two-body)", () => {
  it("400 km reference: period ≈ 92.6 min and speed ≈ 7.67 km/s", () => {
    expect(period(ORB) / 60).toBeCloseTo(92.56, 1);
    expect(circularSpeed(ORB)).toBeCloseTo(7.669, 2);
  });
  it("radius is constant, velocity is perpendicular and of circular magnitude", () => {
    for (const t of [0, 600, 2777, 5000]) {
      const { r, v } = stateAt(ORB, t);
      expect(norm(r)).toBeCloseTo(R_EARTH + 400, 6);
      expect(dot(r, v)).toBeCloseTo(0, 6);
      expect(norm(v)).toBeCloseTo(circularSpeed(ORB), 9);
    }
  });
  it("orbit normal is r × v and gives the inclination", () => {
    const { r, v } = stateAt(ORB, 123);
    const h = unit(cross(r, v)), n = orbitNormal(ORB);
    expect(norm(sub(h, n))).toBeLessThan(1e-12);
    expect(Math.acos(n[2]) / DEG).toBeCloseTo(51.6, 9);
  });
  it("matches an independent RK4 integration of the equations of motion within 1 m over two orbits", () => {
    const s0 = stateAt(ORB, 0), T = 2 * period(ORB);
    const ref = rk4(s0.r, s0.v, T, 2);
    const ana = stateAt(ORB, T).r;
    expect(norm(sub(ref, ana)) * 1000).toBeLessThan(1);
  });
  it("viewing geometry at 400 km: horizon dip ≈ 19.8°, Earth angular radius ≈ 70.2°", () => {
    expect(horizonDip(400)).toBeCloseTo(19.8, 1);
    expect(earthAngularRadius(400)).toBeCloseTo(70.2, 1);
  });
});

describe("ephemeris and Earth rotation", () => {
  it("GMST at J2000.0 is 280.46°, and advances 360.9856° per day", () => {
    const j2000 = Date.UTC(2000, 0, 1, 12, 0, 0);
    expect(julianDate(j2000)).toBeCloseTo(2451545, 9);
    expect(gmst(j2000) / DEG).toBeCloseTo(280.46, 2);
    const d = (gmst(j2000 + 86400e3) - gmst(j2000)) / DEG;
    expect(((d % 360) + 360) % 360).toBeCloseTo(0.9856, 3);
  });
  it("solar declination at the 2026 solstices and equinox", () => {
    expect(sunEci(Date.UTC(2026, 5, 21, 8, 24)).declination / DEG).toBeCloseTo(23.44, 1);
    expect(sunEci(Date.UTC(2026, 11, 21, 20, 50)).declination / DEG).toBeCloseTo(-23.44, 1);
    expect(Math.abs(sunEci(Date.UTC(2026, 2, 20, 14, 46)).declination / DEG)).toBeLessThan(0.05);
  });
  it("subsolar point at 12:00 UTC on 21 Dec 2026 is near 23.4° S, 0° (± equation of time)", () => {
    const p = subsolarPoint(Date.UTC(2026, 11, 21, 12, 0));
    expect(p.lat).toBeCloseTo(-23.43, 1);
    expect(Math.abs(p.lon)).toBeLessThan(1.5);
  });
  it("Earth–Sun distance in December is near perihelion (≈ 0.984 AU)", () => {
    expect(sunEci(Date.UTC(2026, 11, 21)).distanceKm / 149597870.7).toBeCloseTo(0.984, 2);
  });
});

describe("eclipse and illumination", () => {
  const beta = (b: number, base: Partial<MissionConfig> = {}): MissionConfig => ({ ...referenceConfig(), ...base, environment: { mode: "beta", betaDeg: b, sunAzimuthDeg: 0 } });

  it("β = 0, 400 km: cylindrical eclipse ≈ 36 min (the POC reference value)", () => {
    const f = eclipseFraction(REFERENCE_ORBIT, 0);
    expect((f * period({ altitudeKm: 400 })) / 60).toBeCloseTo(36.1, 1);
  });
  it("the numerically found shadow entry and exit agree with the analytic duration within 0.1 s", () => {
    const c = beta(0);
    const ev = eclipseEvents(c, 0, 2 * period(c.orbit));
    const entry = ev.find((e) => e.kind === "entry")!, exit = ev.find((e) => e.kind === "exit" && e.t > entry.t)!;
    expect(Math.abs(exit.t - entry.t - eclipseFraction(c.orbit, 0) * period(c.orbit))).toBeLessThan(0.1);
  });
  it("β set in the experiment mode is the β the geometry produces", () => {
    for (const b of [-60, -20, 0, 35, 72]) {
      const c = beta(b);
      expect(betaAngle(c.orbit, sunFor(c, 0).dir)).toBeCloseTo(b, 9);
    }
  });
  it("eclipse shrinks with β and vanishes beyond β* ≈ 70.2° (continuous sunlight)", () => {
    const o = { altitudeKm: 400 } as OrbitElements;
    expect(betaStar(o)).toBeCloseTo(70.2, 1);
    expect(eclipseFraction(o, 40)).toBeLessThan(eclipseFraction(o, 20));
    expect(eclipseFraction(o, 71)).toBe(0);
    const c = beta(75);
    expect(eclipseEvents(c, 0, 3 * period(c.orbit))).toHaveLength(0);
    for (let t = 0; t < period(c.orbit); t += 60) expect(derive(c, t).light.state).toBe("sunlit");
  });
  it("conical model: penumbra lasts ≈ 8–10 s at β = 0, and full shadow lies inside the cylindrical shadow", () => {
    const c = beta(0);
    let pen = 0, umbraOutsideCyl = 0;
    for (let t = 0; t < period(c.orbit); t += 0.25) {
      const d = derive(c, t);
      if (d.light.state === "penumbra") pen += 0.25;
      if (d.light.state === "umbra" && !d.light.cylindricalShadow) umbraOutsideCyl++;
    }
    expect(pen / 2).toBeGreaterThan(7);
    expect(pen / 2).toBeLessThan(11);
    expect(umbraOutsideCyl).toBe(0);
  });
  it("disc overlap: none, partial and full", () => {
    expect(discOverlap(1, 2, 3.5)).toBe(0);
    expect(discOverlap(1, 2, 0.5)).toBeCloseTo(Math.PI, 9);
    const p = discOverlap(1, 1, 1);
    expect(p).toBeGreaterThan(0);
    expect(p).toBeLessThan(Math.PI);
  });
  it("grazing sunlight reddens: red survives better than blue, and high tangents are clear", () => {
    const t = grazingTransmittance(12);
    expect(t[0]).toBeGreaterThan(t[1]);
    expect(t[1]).toBeGreaterThan(t[2]);
    expect(grazingTransmittance(150)).toEqual([1, 1, 1]);
  });
  it("illumination is consistent: sunlit when the Sun is above the local horizon", () => {
    const r: Vec3 = [R_EARTH + 400, 0, 0];
    expect(illumination(r, [1, 0, 0], 1.496e8).state).toBe("sunlit");
    expect(illumination(r, [-1, 0, 0], 1.496e8).state).toBe("umbra");
  });
});

describe("attitude, frames and viewports", () => {
  it("3-2-1 Euler angles round-trip through the quaternion", () => {
    for (const a of [{ yawDeg: 30, pitchDeg: -20, rollDeg: 10 }, { yawDeg: -170, pitchDeg: 45, rollDeg: 120 }]) {
      const e = eulerOf(qLvlhBody(a));
      expect(e.yawDeg).toBeCloseTo(a.yawDeg, 9);
      expect(e.pitchDeg).toBeCloseTo(a.pitchDeg, 9);
      expect(e.rollDeg).toBeCloseTo(a.rollDeg, 9);
    }
  });
  it("LVLH: body +X is the velocity, body +Z points at the Earth's centre", () => {
    const d = derive(referenceConfig(), 1234);
    const x = qrot(d.qEciBody, [1, 0, 0]), z = qrot(d.qEciBody, [0, 0, 1]);
    expect(norm(sub(x, unit(d.v)))).toBeLessThan(1e-9);
    expect(norm(sub(z, unit([-d.r[0], -d.r[1], -d.r[2]])))).toBeLessThan(1e-9);
    expect(norm(sub(d.nadirBody, [0, 0, 1]))).toBeLessThan(1e-9);
  });
  it("the nadir viewport camera looks at the Earth's centre; zenith looks away", () => {
    const c = referenceConfig(), d = derive(c, 0);
    const look = (id: string) => qrot(d.qEciBody, qrot(profilePose(PROFILES.find((p) => p.id === id)!).q, [0, 0, -1]));
    expect(dot(look("nadir"), unit([-d.r[0], -d.r[1], -d.r[2]]))).toBeCloseTo(1, 9);
    expect(dot(look("zenith"), unit(d.r))).toBeCloseTo(1, 9);
    expect(dot(look("forward"), unit(d.v))).toBeCloseTo(1, 9);
  });
  it("pitching the spacecraft 90° nose-down turns the forward viewport to nadir", () => {
    const c = { ...referenceConfig(), attitude: { yawDeg: 0, pitchDeg: -90, rollDeg: 0 } };
    const d = derive(c, 0);
    const fwd = qrot(d.qEciBody, qrot(profilePose(PROFILES.find((p) => p.id === "forward")!).q, [0, 0, -1]));
    expect(dot(fwd, unit([-d.r[0], -d.r[1], -d.r[2]]))).toBeCloseTo(1, 6);
  });
  it("camera basis is orthonormal with up on screen", () => {
    const q = qBodyCam([0, 0, 1], [1, 0, 0]);
    expect(norm(sub(qrot(q, [0, 1, 0]), [1, 0, 0]))).toBeLessThan(1e-12);
    expect(norm(sub(qrot(q, [0, 0, -1]), [0, 0, 1]))).toBeLessThan(1e-12);
  });
});
