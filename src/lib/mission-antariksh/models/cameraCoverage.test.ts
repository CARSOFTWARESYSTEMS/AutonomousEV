import { describe, expect, it } from "vitest";
import { MODULE_CAMERA, footprint, fov, inView } from "./cameraCoverage";

describe("M-CAMERA", () => {
  it("36 mm wide sensor at 18 mm gives a 90° HFOV", () => expect((fov({ w: 36, h: 24, f: 18 }).h * 180) / Math.PI).toBeCloseTo(90, 9));
  it("footprint width is 2 d tan(HFOV/2)", () => expect(footprint({ w: 36, h: 24, f: 18 }, 5).width).toBeCloseTo(10, 9));
  it("sees a point straight ahead and not one behind", () => {
    const cam = { at: [0, 2, 0] as [number, number, number], forward: [0, 0, -1] as [number, number, number], up: [0, 1, 0] as [number, number, number], lens: MODULE_CAMERA };
    expect(inView(cam, [0, 2, -5])).toBe(true);
    expect(inView(cam, [0, 2, 5])).toBe(false);
    expect(inView(cam, [100, 2, -5])).toBe(false);
  });
  it("rejects an invalid focal length", () => expect(() => fov({ w: 1, h: 1, f: 0 })).toThrow(RangeError));
});
