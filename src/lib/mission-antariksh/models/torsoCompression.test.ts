import { describe, expect, it } from "vitest";
import { TORSO, simulate } from "./torsoCompression";

describe("M-TORSO", () => {
  it("never exceeds the configured test force limit", () => {
    const out = simulate({ cue: () => 1, tEnd: 3 });
    expect(Math.max(...out.map((s) => s.force))).toBeLessThanOrEqual(TORSO.forceLimit + 1e-6);
    expect(out.at(-1)!.limited).toBe(true);
  });
  it("tracks a small cue without limiting", () => {
    const out = simulate({ cue: () => 0.3, tEnd: 3 });
    expect(out.at(-1)!.x).toBeCloseTo(0.3 * TORSO.stroke, 4);
    expect(out.at(-1)!.limited).toBe(false);
  });
  it("respects the rate limit", () => {
    const out = simulate({ cue: () => 1, tEnd: 0.2 }, TORSO, 1e-3, 0.001);
    for (let i = 1; i < out.length; i++) expect((out[i].x - out[i - 1].x) / 0.001).toBeLessThanOrEqual(TORSO.rateMax + 1e-9);
  });
  it("a jammed actuator holds position", () => {
    const out = simulate({ cue: () => 1, tEnd: 2, jamAt: 0.1 });
    const at = out.find((s) => Math.abs(s.t - 0.2) < 1e-6)!;
    expect(out.at(-1)!.x).toBeCloseTo(at.x, 12);
  });
  it("rejects an invalid duration", () => expect(() => simulate({ cue: () => 0, tEnd: 0 })).toThrow(RangeError));
});
