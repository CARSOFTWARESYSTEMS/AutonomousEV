import { describe, expect, it } from "vitest";
import { inspectPart } from "./inspect";

describe("hardware inspector", () => {
  it("returns null for an unknown part", () => {
    expect(inspectPart("NO.SUCH.PART")).toBeNull();
  });

  it("names the kind, provenance and driving model of a pump-room gauge", () => {
    const g = inspectPart("PUMP.GAUGES.P1.G");
    expect(g).not.toBeNull();
    expect(g!.kind).toBe("Sensor");
    expect(g!.model).toBe("M-PUMP-OP");
    expect(g!.path[0]).toBe("PUMP");
    expect(g!.refs[0].id).toBe("REF-EOI");
  });

  it("lists the drawn cable between a pump motor and its control panel", () => {
    const m = inspectPart("PUMP.P1.MOTOR");
    expect(m!.routes.some((r) => r.kind === "Power" && /control panel/i.test(r.other))).toBe(true);
    const panel = inspectPart("PUMP.PANEL");
    expect(panel!.routes.filter((r) => r.kind === "Power").length).toBeGreaterThanOrEqual(2);
  });

  it("classes standard fasteners as engineering estimates", () => {
    const b = inspectPart("SSTS.CAPBOLTS");
    expect(b!.kind).toBe("Fastener");
    expect(b!.source).toBe("estimate");
    expect(b!.sourceLabel).toBe("Engineering estimate");
  });

  it("explodes a picked assembly, or the parent of a picked leaf", () => {
    const gear = inspectPart("MDP.DRIVE.GEAR");
    expect(gear!.explode?.target).toBe("MDP.DRIVE.GEAR");
    const web = inspectPart("IGO.RAIL.WEB");
    expect(web!.explode?.target).toBe("IGO.RAIL");
    for (const v of web!.explode!.offsets.values()) {
      expect(v.every(Number.isFinite)).toBe(true);
      expect(Math.hypot(...v)).toBeGreaterThan(0);
      expect(Math.hypot(...v)).toBeLessThanOrEqual(1.2 + 1e-9);
    }
  });

  it("names the systems a part interfaces with", () => {
    const racks = inspectPart("MCC.RACKS");
    expect(racks!.systems.length).toBeGreaterThan(0);
    expect(racks!.systems[0].name).not.toMatch(/^[a-z-]+$/);
  });
});
