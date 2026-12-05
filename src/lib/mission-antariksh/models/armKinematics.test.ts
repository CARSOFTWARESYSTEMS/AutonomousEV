import { describe, expect, it } from "vitest";
import { ARM, forward, interlock, inverse, maxReach, trajectory, withinLimits, type Joints } from "./armKinematics";
import { DEG } from "./numeric";

describe("M-ARM-KIN", () => {
  it("FK of the zero pose puts the tool at full reach on +x at shoulder height", () => {
    const f = forward([0, 0, 0, 0, 0]);
    expect(f.tool.x).toBeCloseTo(maxReach(), 12);
    expect(f.tool.y).toBeCloseTo(ARM.h0, 12);
    expect(f.tool.z).toBeCloseTo(0, 12);
  });
  it("base yaw follows the three.js convention: +90° maps +x to −z", () => {
    const f = forward([90 * DEG, 0, 0, 0, 0]);
    expect(f.tool.x).toBeCloseTo(0, 9);
    expect(f.tool.z).toBeCloseTo(-maxReach(), 9);
  });
  it("IK then FK returns the target (round trip over a grid)", () => {
    for (const [x, y, z, pitch] of [[3, 2, 1, -30 * DEG], [2.5, 3.5, -1.5, 0], [-2, 1.5, 2, -60 * DEG], [3.6, 1, 0.5, -10 * DEG]]) {
      const r = inverse({ x, y, z, pitch });
      expect(r.ok).toBe(true);
      const f = forward(r.q as Joints);
      expect(f.tool.x).toBeCloseTo(x, 9);
      expect(f.tool.y).toBeCloseTo(y, 9);
      expect(f.tool.z).toBeCloseTo(z, 9);
      expect(f.pitch).toBeCloseTo(pitch, 9);
    }
  });
  it("reports unreachable targets beyond full reach", () => {
    expect(inverse({ x: 10, y: ARM.h0, z: 0, pitch: 0 })).toMatchObject({ ok: false, reason: "unreachable" });
  });
  it("reports a joint-limit violation and which joint", () => {
    const r = inverse({ x: 1, y: -3, z: 0, pitch: -90 * DEG });
    expect(r.ok).toBe(false);
    if (r.reason === "joint-limit") expect(r.joint).toBeGreaterThanOrEqual(0);
  });
  it("rejects non-finite input", () => {
    expect(() => inverse({ x: NaN, y: 0, z: 0, pitch: 0 })).toThrow(RangeError);
  });
  it("detects limit violations", () => {
    expect(withinLimits([0, 0, 0, 0, 0])).toBe(-1);
    expect(withinLimits([0, 0, 10 * DEG, 0, 0])).toBe(2);
  });
  it("quintic trajectory starts and ends at rest", () => {
    const q0: Joints = [0, 10 * DEG, -40 * DEG, 0, 0];
    const q1: Joints = [60 * DEG, 50 * DEG, -90 * DEG, 20 * DEG, 0];
    const tr = trajectory(q0, q1, 10);
    const eps = 1e-4;
    expect(tr(0)).toEqual(q0);
    tr(10).forEach((v, i) => expect(v).toBeCloseTo(q1[i], 12));
    tr(eps).forEach((v, i) => expect(Math.abs(v - q0[i]) / eps).toBeLessThan(1e-3));
  });
  it("the interlock trips near a keep-out sphere and clears away from it", () => {
    const q: Joints = [0, 0, 0, 0, 0];
    const tip = forward(q).tool;
    expect(interlock(q, [{ id: "module", centre: { x: tip.x + 0.3, y: tip.y, z: 0 }, radius: 0.2 }]).tripped).toBe(true);
    expect(interlock(q, [{ id: "module", centre: { x: 0, y: 10, z: 0 }, radius: 1 }]).tripped).toBe(false);
  });
});
