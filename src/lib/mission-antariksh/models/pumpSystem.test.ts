import { describe, expect, it } from "vitest";
import { GAUGE_SWEEP, PUMP_DEFAULTS, fillHours, gaugeAngle, gaugeFraction, operatingPoint, pumpCurve, systemCurve } from "./pumpSystem";

describe("M-PUMP-OP", () => {
  it("operating point lies on both curves", () => {
    const op = operatingPoint();
    expect(pumpCurve(op.q)).toBeCloseTo(systemCurve(op.q), 9);
    expect(op.h).toBeCloseTo(pumpCurve(op.q), 9);
  });
  it("turns the 500 m³ pool over in about four hours with the representative pump", () => {
    const op = operatingPoint();
    expect(op.q).toBeCloseTo(Math.sqrt(16 / 0.001), 9);
    expect(op.turnoverHours).toBeGreaterThan(3.5);
    expect(op.turnoverHours).toBeLessThan(4.5);
  });
  it("filter clogging lowers flow and lengthens turnover", () => {
    const clean = operatingPoint();
    const clogged = operatingPoint({ ...PUMP_DEFAULTS, clog: 2 });
    expect(clogged.q).toBeLessThan(clean.q);
    expect(clogged.turnoverHours).toBeGreaterThan(clean.turnoverHours);
  });
  it("follows the affinity laws: shut-off head scales with speed²", () => {
    expect(pumpCurve(0, { ...PUMP_DEFAULTS, speed: 0.5 })).toBeCloseTo(PUMP_DEFAULTS.H0 / 4, 12);
  });
  it("dead-heads when shut-off head is below static head (boundary)", () => {
    expect(operatingPoint({ ...PUMP_DEFAULTS, speed: 0.3 })).toMatchObject({ q: 0, deadhead: true });
  });
  it("fills 5 m depth of a 100 m² pool in V/Q hours", () => expect(fillHours(100)).toBe(5));
  it("rejects invalid inputs", () => {
    expect(() => operatingPoint({ ...PUMP_DEFAULTS, eta: 0 })).toThrow(RangeError);
    expect(() => fillHours(0)).toThrow(RangeError);
  });

  it("reads the duty head near mid-scale on the discharge gauge", () => {
    const f = gaugeFraction(operatingPoint().h);
    expect(f).toBeGreaterThan(0.2);
    expect(f).toBeLessThan(0.8);
    // Shut-off head stays on the dial; zero and negative heads read zero; the dial is fixed by
    // the rated shut-off head, so slowing the pump lowers the reading.
    expect(gaugeFraction(PUMP_DEFAULTS.H0)).toBeCloseTo(2 / 3, 6);
    expect(gaugeFraction(-1)).toBe(0);
    expect(gaugeFraction(1e6)).toBe(1);
    const slow = { ...PUMP_DEFAULTS, speed: 0.8 };
    expect(gaugeAngle(operatingPoint(slow).h, slow)).toBeLessThan(gaugeAngle(operatingPoint().h));
    expect(gaugeAngle(PUMP_DEFAULTS.H0 * 1.5)).toBeCloseTo(GAUGE_SWEEP, 9);
  });
});
