import { describe, expect, it } from "vitest";
import { betaCritical, eclipseFraction, orbitTimeline, period, sunlit } from "./orbitView";

describe("M-ORBIT-VIEW", () => {
  it("period at 400 km is about 92.4 minutes", () => expect(period(400e3) / 60).toBeCloseTo(92.4, 0));
  it("eclipse at 400 km, β = 0 is about 36 minutes", () => expect((eclipseFraction(400e3, 0) * period(400e3)) / 60).toBeCloseTo(36, 0));
  it("no eclipse beyond the critical beta angle", () => expect(eclipseFraction(400e3, betaCritical(400e3) + 0.01)).toBe(0));
  it("the sampled timeline agrees with the analytic fraction", () => {
    const tl = orbitTimeline(400e3, 0, 3600);
    const dark = tl.samples.slice(0, -1).filter((s) => !s.sunlit).length / 3600;
    expect(dark).toBeCloseTo(eclipseFraction(400e3, 0), 2);
  });
  it("subsolar point is sunlit, antisolar point is dark at β = 0", () => {
    expect(sunlit(400e3, 0, 0)).toBe(true);
    expect(sunlit(400e3, 0, Math.PI)).toBe(false);
  });
  it("rejects an invalid altitude", () => expect(() => period(10)).toThrow(RangeError));
});
