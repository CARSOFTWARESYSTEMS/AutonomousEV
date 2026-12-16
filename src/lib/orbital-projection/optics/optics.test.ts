// Optical-geometry verification: throw ratio, keystone, homography, off-axis frustum, edge blending.
import { describe, expect, it } from "vitest";
import { applyH, blendSum, homography, invertH, keystoneCorrection, keystoneRatio, offAxisFrustum, pixelArcmin, projectedCorners, projectionFov, quadArea, screenLuminance, segmentThrow, throwRatio, totalArc, type CylinderLayout, type Vec2 } from "./optics";

const L: CylinderLayout = { radius: 4, height: 2.4, projectors: 3, segmentDeg: 58, overlapDeg: 9 };

describe("projection geometry", () => {
  it("throw ratio = distance / width, and an on-axis projector draws a rectangle of that width", () => {
    expect(throwRatio(3.6, 3)).toBeCloseTo(1.2, 12);
    const q = projectedCorners({ distance: 3.6, throwRatio: 1.2, aspect: 1.6, yawDeg: 0, pitchDeg: 0, shiftV: 0, shiftH: 0 });
    expect(q[1][0] - q[0][0]).toBeCloseTo(3, 9);
    expect(q[3][1] - q[0][1]).toBeCloseTo(3 / 1.6, 9);
    expect(keystoneRatio(q)).toBeCloseTo(1, 12);
    expect(projectionFov(1.2)).toBeCloseTo(45.24, 1);
  });
  it("pitching the projector produces keystone; lens shift moves the image without it", () => {
    const tilted = projectedCorners({ distance: 3.6, throwRatio: 1.2, aspect: 1.6, yawDeg: 0, pitchDeg: 10, shiftV: 0, shiftH: 0 });
    expect(Math.abs(keystoneRatio(tilted) - 1)).toBeGreaterThan(0.05);
    const shifted = projectedCorners({ distance: 3.6, throwRatio: 1.2, aspect: 1.6, yawDeg: 0, pitchDeg: 0, shiftV: 0.2, shiftH: 0 });
    expect(keystoneRatio(shifted)).toBeCloseTo(1, 12);
    expect(shifted[0][1]).toBeGreaterThan(-3 / 1.6 / 2);
  });
  it("homography maps the four points exactly and inverts", () => {
    const src: Vec2[] = [[0, 0], [1, 0], [1, 1], [0, 1]], dst: Vec2[] = [[0.1, 0.05], [1.2, -0.1], [1.05, 0.9], [-0.05, 1.1]];
    const H = homography(src, dst), Hi = invertH(H);
    src.forEach((p, i) => {
      const q = applyH(H, p);
      expect(q[0]).toBeCloseTo(dst[i][0], 9);
      expect(q[1]).toBeCloseTo(dst[i][1], 9);
      const back = applyH(Hi, q);
      expect(back[0]).toBeCloseTo(p[0], 9);
    });
  });
  it("keystone correction finds a rectangle inside the keystoned image", () => {
    const q = projectedCorners({ distance: 3.6, throwRatio: 1.2, aspect: 1.6, yawDeg: 8, pitchDeg: 12, shiftV: 0, shiftH: 0 });
    const k = keystoneCorrection(q, 1.6);
    expect(k.usedFraction).toBeGreaterThan(0.5);
    expect(k.usedFraction).toBeLessThan(1);
    expect(quadArea(k.rect)).toBeLessThan(quadArea(q));
  });
  it("off-axis frustum is symmetric for a centred eye and skews when the head moves", () => {
    const c = offAxisFrustum([0, 0, 0.5], 1.2, 0.68, 0.1);
    expect(c.left).toBeCloseTo(-c.right, 12);
    const m = offAxisFrustum([0.1, 0, 0.5], 1.2, 0.68, 0.1);
    expect(m.right).toBeLessThan(c.right);
    expect(m.left).toBeLessThan(c.left);
  });
  it("luminance and acuity figures", () => {
    // 18,500 lm on a 3.88 × 2.42 m segment, gain 1 → ≈ 627 cd/m².
    expect(screenLuminance(18500, 3.88 * 2.42)).toBeCloseTo(627, -1);
    // 0.315 mm pitch at 0.5 m ≈ 2.17 arcmin per pixel.
    expect(pixelArcmin(0.000315, 0.5)).toBeCloseTo(2.17, 2);
  });
});

describe("three-projector cylindrical blend", () => {
  it("covers 156° with 9° overlaps", () => {
    expect(totalArc(L)).toBe(156);
    const t = segmentThrow(L, 0.6);
    expect(t.chord).toBeCloseTo(3.88, 2);
    expect(t.throwRatio).toBeGreaterThan(0.95);
    expect(t.throwRatio).toBeLessThan(1.22);
  });
  it("blends to constant light across the arc when the gamma is matched", () => {
    for (let az = -77; az <= 77; az += 0.5) expect(blendSum(L, az)).toBeCloseTo(1, 9);
  });
  it("a gamma mismatch leaves a visible band in each overlap", () => {
    const worst = Math.min(...Array.from({ length: 300 }, (_, i) => blendSum(L, -77 + i * 0.5, 2.2, 1, 1.0)));
    expect(worst).toBeLessThan(0.8);
  });
});
