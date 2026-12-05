import { describe, expect, it } from "vitest";
import { FLOOR, kinetic, momentum, step, type Disk } from "./airBearing";

const a: Disk = { id: "chaser", m: 20, r: 0.3, x: 0, y: 0, vx: 0.2, vy: 0, theta: 0, omega: 0 };
const b: Disk = { id: "target", m: 30, r: 0.35, x: 1, y: 0.05, vx: 0, vy: 0, theta: 0, omega: 0 };
describe("M-AIRBEARING", () => {
  it("conserves momentum through a contact (frictionless)", () => {
    let ds = [a, b];
    const p0 = momentum(ds);
    for (let i = 0; i < 1000; i++) ds = step(ds, 0.01, { ...FLOOR, cv: 0, cw: 0 });
    const p1 = momentum(ds);
    expect(p1[0]).toBeCloseTo(p0[0], 9);
    expect(p1[1]).toBeCloseTo(p0[1], 9);
    expect(ds[1].vx).toBeGreaterThan(0);
  });
  it("loses kinetic energy for e < 1 and keeps it for e = 1", () => {
    const run = (e: number) => {
      let ds = [a, b];
      for (let i = 0; i < 1000; i++) ds = step(ds, 0.01, { cv: 0, cw: 0, e });
      return kinetic(ds);
    };
    expect(run(0.6)).toBeLessThan(kinetic([a, b]));
    expect(run(1)).toBeCloseTo(kinetic([a, b]), 9);
  });
  it("viscous friction decays speed exponentially", () => {
    let ds = [{ ...a, x: -10 }];
    for (let i = 0; i < 100; i++) ds = step(ds, 0.1, FLOOR);
    expect(ds[0].vx).toBeCloseTo(0.2 * Math.exp((-FLOOR.cv / 20) * 10), 9);
  });
  it("rejects a restitution coefficient above 1", () => expect(() => step([a], 0.1, { ...FLOOR, e: 1.5 })).toThrow(RangeError));
});
