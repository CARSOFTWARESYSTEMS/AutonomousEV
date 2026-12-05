import { describe, expect, it } from "vitest";
import { DEVICE_BINDINGS, Recorder, alarmLevel, prng, sensor, validate, type Channel } from "./telemetry";

const ch: Channel = { id: "NBS-LEVEL", name: "NBS water level", unit: "m", system: "neutral-buoyancy-simulator", component: "level-sensor", model: "M-PUMP-OP", warn: [4.8, 5.05], alarm: [4.5, 5.1] };
describe("M-TELEMETRY", () => {
  it("is reproducible: the same seed gives the same series", () => {
    const a = sensor(ch, { bias: 0, drift: 0, sigma: 0.01, resolution: 0.001, seed: 7 });
    const b = sensor(ch, { bias: 0, drift: 0, sigma: 0.01, resolution: 0.001, seed: 7 });
    for (let t = 0; t < 10; t++) expect(a(4.95, t)).toEqual(b(4.95, t));
  });
  it("different seeds differ", () => {
    expect(prng(1)()).not.toBe(prng(2)());
  });
  it("every sample carries unit, provenance, quality, component and model", () => {
    const s = sensor(ch, { bias: 0, drift: 0, sigma: 0, resolution: 0, seed: 1 })(4.9, 1);
    expect(s).toMatchObject({ unit: "m", source: "SIMULATED", quality: "GOOD", component: "level-sensor", model: "M-PUMP-OP" });
    expect(validate(s, ch)).toEqual([]);
  });
  it("a dropout gives UNAVAILABLE with no value", () => {
    const s = sensor(ch, { bias: 0, drift: 0, sigma: 0, resolution: 0, seed: 1, dropouts: [[2, 3]] })(4.9, 2.5);
    expect(s).toMatchObject({ value: null, source: "UNAVAILABLE", quality: "MISSING" });
    expect(validate(s, ch)).toEqual([]);
  });
  it("refuses LIVE HARDWARE without a registered device binding (none exists)", () => {
    expect(DEVICE_BINDINGS).toHaveLength(0);
    const s = { ...sensor(ch, { bias: 0, drift: 0, sigma: 0, resolution: 0, seed: 1 })(4.9, 1), source: "LIVE HARDWARE" as const };
    expect(validate(s, ch)).toContain("LIVE HARDWARE without a registered device binding");
  });
  it("flags unit mismatches and non-finite values", () => {
    const s = { ...sensor(ch, { bias: 0, drift: 0, sigma: 0, resolution: 0, seed: 1 })(4.9, 1), unit: "cm", value: Infinity };
    expect(validate(s, ch)).toHaveLength(2);
  });
  it("raises warning and alarm levels at the limits", () => {
    expect(alarmLevel(4.9, ch)).toBe("nominal");
    expect(alarmLevel(4.7, ch)).toBe("warning");
    expect(alarmLevel(5.2, ch)).toBe("alarm");
    expect(alarmLevel(null, ch)).toBe("no-data");
  });
  it("records and replays as RECORDED, and exports CSV with provenance", () => {
    const rec = new Recorder();
    const m = sensor(ch, { bias: 0, drift: 0, sigma: 0.001, resolution: 0, seed: 3 });
    for (let t = 0; t < 5; t++) rec.add(m(4.9, t));
    expect(rec.replay(2)).toHaveLength(3);
    expect(rec.replay(2).every((s) => s.source === "RECORDED")).toBe(true);
    expect(rec.csv().split("\n")[0]).toBe("t_s,channel,value,unit,source,quality,model");
  });
});
