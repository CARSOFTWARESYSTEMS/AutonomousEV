import { describe, expect, it } from "vitest";
import { CHAIR, reference, simulate, stopTimeAnalytic } from "./yawChair";

const profile = { omega: 2, alpha: 0.5, hold: 10 };
describe("M-SMS-YAW", () => {
  it("tracks the trapezoidal reference in the hold", () => {
    const r = simulate(profile);
    const mid = r.samples.find((s) => Math.abs(s.t - 9) < 1e-6)!;
    expect(mid.omega).toBeCloseTo(2, 1);
  });
  it("respects the torque limit", () => {
    expect(Math.max(...simulate(profile).samples.map((s) => Math.abs(s.tau)))).toBeLessThanOrEqual(CHAIR.tauMax + 1e-9);
  });
  it("emergency stop brakes to rest in the analytic time", () => {
    const r = simulate(profile, CHAIR, 9);
    const w0 = r.samples.find((s) => Math.abs(s.t - 9) < 1e-6)!.omega;
    expect((r.stoppedAt as number) - 9).toBeCloseTo(stopTimeAnalytic(w0), 1);
    expect(r.samples.at(-1)!.omega).toBe(0);
  });
  it("reference returns to zero after the profile", () => expect(reference(100, profile)).toBe(0));
  it("rejects an excessive speed command", () => expect(() => simulate({ ...profile, omega: 10 })).toThrow(RangeError));
});
