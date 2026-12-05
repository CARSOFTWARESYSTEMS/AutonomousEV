import { describe, expect, it } from "vitest";
import { RHO_WATER, SUITED_SUBJECT, anchoringLoad, ballastToNeutral, hydrostatic, netBuoyancy, poolVolume, riseOrSink, terminalVelocity, withBallast } from "./buoyancy";
import { G0 } from "./numeric";

describe("M-NBS-BUOY", () => {
  it("pool of 10 × 10 × 5 m holds 500 m³", () => expect(poolVolume()).toBe(500));
  it("hydrostatic gauge pressure at 5 m is ρgh ≈ 48.9 kPa", () => expect(hydrostatic(5) / 1000).toBeCloseTo((RHO_WATER * G0 * 5) / 1000, 9));
  it("ballast trims a positively buoyant subject to neutral", () => {
    const mb = ballastToNeutral(SUITED_SUBJECT);
    expect(netBuoyancy(SUITED_SUBJECT)).toBeGreaterThan(0);
    expect(mb).toBeGreaterThan(0);
    expect(netBuoyancy(withBallast(SUITED_SUBJECT, mb))).toBeCloseTo(0, 9);
  });
  it("a neutral body stays put; a buoyant one rises toward terminal velocity", () => {
    const neutral = withBallast(SUITED_SUBJECT, ballastToNeutral(SUITED_SUBJECT));
    expect(Math.abs(riseOrSink(neutral, 5).at(-1)!.z)).toBeLessThan(1e-9);
    const run = riseOrSink(SUITED_SUBJECT, 30);
    expect(run.at(-1)!.v).toBeCloseTo(terminalVelocity(SUITED_SUBJECT), 3);
  });
  it("anchoring load of the flooded aluminium module is (1 − ρw/ρs)·Mg", () => {
    expect(anchoringLoad(1000, 2700)).toBeCloseTo(1000 * G0 * (1 - RHO_WATER / 2700), 9);
  });
  it("rejects invalid depth and ballast density", () => {
    expect(() => hydrostatic(-1)).toThrow(RangeError);
    expect(() => ballastToNeutral(SUITED_SUBJECT, 900)).toThrow(RangeError);
  });
});
