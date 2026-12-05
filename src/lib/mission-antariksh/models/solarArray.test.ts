import { describe, expect, it } from "vitest";
import { ARRAY_DEFAULTS, panelAngles, simulate } from "./solarArray";
import { DEG } from "./numeric";

describe("M-SOLAR-DEPLOY", () => {
  it("deploys and locks in at 90° in roughly θlock/ωcmd seconds", () => {
    const r = simulate(1);
    expect(r.lockTime).not.toBeNull();
    const ideal = ARRAY_DEFAULTS.lockAngle / ARRAY_DEFAULTS.omegaCmd;
    expect(r.lockTime as number).toBeGreaterThan(ideal * 0.95);
    expect(r.lockTime as number).toBeLessThan(ideal * 1.25);
    expect(r.samples.at(-1)?.state).toBe("locked");
    expect(r.stallTime).toBeNull();
  });
  it("never exceeds the motor torque limit through the gearbox", () => {
    const r = simulate(1);
    expect(r.peakHingeTorque).toBeLessThanOrEqual(ARRAY_DEFAULTS.N * ARRAY_DEFAULTS.eta * ARRAY_DEFAULTS.tauMax + 1e-9);
  });
  it("stows back to 0", () => {
    const r = simulate(-1);
    expect(r.stowTime).not.toBeNull();
    expect(r.samples.at(-1)?.theta).toBeCloseTo(0, 6);
  });
  it("detects a hinge jam as a stall and never locks", () => {
    const r = simulate(1, ARRAY_DEFAULTS, { jamAt: 40 * DEG });
    expect(r.lockTime).toBeNull();
    expect(r.stallTime).not.toBeNull();
    expect(r.samples.at(-1)?.state).toBe("stalled");
    expect(Math.max(...r.samples.map((s) => s.theta))).toBeLessThanOrEqual(40 * DEG + 1e-9);
  });
  it("is deterministic", () => {
    expect(simulate(1).samples).toEqual(simulate(1).samples);
  });
  it("folds panels flat at stow and straight at lock", () => {
    expect(panelAngles(0).fold).toBeCloseTo(Math.PI, 12);
    expect(panelAngles(ARRAY_DEFAULTS.lockAngle).fold).toBeCloseTo(0, 12);
  });
  it("rejects invalid parameters", () => {
    expect(() => simulate(1, { ...ARRAY_DEFAULTS, J: -1 })).toThrow(RangeError);
  });
});
