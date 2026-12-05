import { describe, expect, it } from "vitest";
import { cwClosedForm, cwStep, contactCheck, meanMotion, simulateApproach, vbarPilot, type RelState } from "./relativeMotion";

const n = meanMotion(400e3);
describe("M-CW-REL", () => {
  it("mean motion at 400 km gives a ~92.4 min orbit", () => {
    expect((2 * Math.PI) / n / 60).toBeCloseTo(92.4, 0);
  });
  it("RK4 matches the closed-form CW solution over a quarter orbit", () => {
    let s: RelState = { r: [10, 200, -5], v: [0.01, -0.2, 0.02] };
    const s0 = s;
    const h = 0.5;
    const T = Math.round((Math.PI / 2 / n) / h) * h;
    for (let t = 0; t < T - 1e-9; t += h) s = cwStep(s, n, h);
    const exact = cwClosedForm(s0, n, T);
    s.r.forEach((v, i) => expect(v).toBeCloseTo(exact.r[i], 5));
    s.v.forEach((v, i) => expect(v).toBeCloseTo(exact.v[i], 7));
  });
  it("a radial offset drifts −12π·x0 along-track per orbit and returns radially", () => {
    const x0 = 1;
    const e = cwClosedForm({ r: [x0, 0, 0], v: [0, 0, 0] }, n, (2 * Math.PI) / n);
    expect(e.r[1]).toBeCloseTo(-12 * Math.PI * x0, 9);
    expect(e.r[0]).toBeCloseTo(x0, 9);
  });
  it("a point on V-bar at rest is an equilibrium", () => {
    const e = cwClosedForm({ r: [0, 50, 0], v: [0, 0, 0] }, n, 3000);
    [0, 50, 0].forEach((v, i) => expect(e.r[i]).toBeCloseTo(v, 12));
  });
  it("the V-bar pilot achieves capture within the envelope", () => {
    const run = simulateApproach({ r: [0.4, 30, -0.3], v: [0, -0.05, 0] }, n, { command: vbarPilot(0.05) });
    expect(run.check.contact).toBe(true);
    expect(run.check.capture).toBe(true);
  });
  it("a fast approach is rejected at contact", () => {
    expect(contactCheck({ r: [0, -0.001, 0], v: [0, -0.3, 0] })).toMatchObject({ contact: true, capture: false, reason: "closing speed too high" });
  });
  it("marks the range sensor invalid inside a dropout window", () => {
    const run = simulateApproach({ r: [0, 30, 0], v: [0, -0.05, 0] }, n, { command: vbarPilot(0.05), dropouts: [[10, 20]] });
    expect(run.samples.filter((s) => s.t >= 10 && s.t <= 20).every((s) => !s.sensorValid)).toBe(true);
    expect(run.samples.find((s) => Math.abs(s.t - 5) < 1e-6)?.sensorValid).toBe(true);
  });
  it("rejects an altitude below 100 km", () => {
    expect(() => meanMotion(50e3)).toThrow(RangeError);
  });
});
