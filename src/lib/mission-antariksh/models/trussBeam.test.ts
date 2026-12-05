import { describe, expect, it } from "vitest";
import { BEAM, MODULE_LOADS, analyse, midspanPoint, midspanUdl } from "./trussBeam";
import { G0 } from "./numeric";

describe("M-SSTS-BEAM", () => {
  it("matches 5wL⁴/384EI for self-weight alone", () => {
    const r = analyse([]);
    expect(r.maxDeflection).toBeCloseTo(midspanUdl(BEAM.selfMass * G0), 12);
  });
  it("matches PL³/48EI for a central point load on a weightless beam", () => {
    const b = { ...BEAM, selfMass: 0 };
    expect(analyse([{ a: b.L / 2, P: 10000 }], b).maxDeflection).toBeCloseTo(midspanPoint(10000, b), 12);
  });
  it("is symmetric for symmetric loads", () => {
    const r = analyse();
    const n = r.points.length;
    expect(r.points[10].deflection).toBeCloseTo(r.points[n - 11].deflection, 12);
  });
  it("the representative case meets span/300 and the stress allowable", () => {
    const r = analyse(MODULE_LOADS);
    expect(r.pass).toBe(true);
    expect(r.utilisation).toBeLessThan(1);
  });
  it("rejects a load outside the span", () => {
    expect(() => analyse([{ a: 9, P: 1 }])).toThrow(RangeError);
  });
});
