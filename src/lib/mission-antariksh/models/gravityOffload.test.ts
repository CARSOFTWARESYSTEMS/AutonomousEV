import { describe, expect, it } from "vitest";
import { OFFLOAD, simulate } from "./gravityOffload";
import { G0 } from "./numeric";

describe("M-OFFLOAD", () => {
  it("tension settles at f·m·g, leaving one-sixth of the weight", () => {
    const r = simulate(0, 0);
    const last = r.samples.at(-1)!;
    expect(last.tension).toBeCloseTo(OFFLOAD.fraction * OFFLOAD.mass * G0, 3);
    expect(last.residual).toBeCloseTo(OFFLOAD.mass * G0 / 6, 2);
  });
  it("trolley lags a steady translation by about v·τx", () => {
    const v = 0.4;
    const r = simulate(v, 4);
    const s = r.samples.find((x) => Math.abs(x.t - 5) < 1e-6)!;
    expect(s.xs - s.xt).toBeCloseTo(v * OFFLOAD.tauX, 2);
  });
  it("lateral force stays small and returns to ~0 after the stop", () => {
    const r = simulate(0.4, 4);
    expect(Math.abs(r.samples.at(-1)!.lateral)).toBeLessThan(1);
  });
  it("rejects an offload fraction above 0.95", () => expect(() => simulate(0, 0, { ...OFFLOAD, fraction: 1 })).toThrow(RangeError));
});
