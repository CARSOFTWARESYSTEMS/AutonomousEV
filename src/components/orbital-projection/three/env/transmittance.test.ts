// The sun-path optical-depth table replaces per-sample Chapman evaluation in the atmosphere shader.
// These checks decode the half-float table and interpolate it exactly as the GPU does (bilinear on the
// texel grid), then compare the resulting transmittance with the analytic functions it was built from.
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { ATMOSPHERE } from "@/lib/orbital-projection/engine/constants";
import { LUT_H, LUT_W, lutCoords, sunDepth, transmittanceTexture } from "./transmittance";

const BR = ATMOSPHERE.rayleigh, BME = ATMOSPHERE.mieExtinction, BO = ATMOSPHERE.ozone;
const tex = transmittanceTexture();
const data = tex.image.data as Uint16Array;
const texel = (i: number, j: number) => {
  const k = (Math.min(LUT_H - 1, Math.max(0, j)) * LUT_W + Math.min(LUT_W - 1, Math.max(0, i))) * 4;
  return [0, 1, 2].map((c) => THREE.DataUtils.fromHalfFloat(data[k + c]));
};
function sampled(h: number, cz: number): number[] {
  const [x, y] = lutCoords(h, cz);
  const fx = x * (LUT_W - 1), fy = y * (LUT_H - 1);
  const i = Math.floor(fx), j = Math.floor(fy), ax = fx - i, ay = fy - j;
  const a = texel(i, j), b = texel(i + 1, j), c = texel(i, j + 1), d = texel(i + 1, j + 1);
  return [0, 1, 2].map((n) => (a[n] * (1 - ax) + b[n] * ax) * (1 - ay) + (c[n] * (1 - ax) + d[n] * ax) * ay);
}
const trans = (dep: number[]) => [0, 1, 2].map((c) => Math.exp(-(BR[c] * dep[0] + BME * dep[1] + BO[c] * dep[2])));

describe("sun-path transmittance table", () => {
  it("matches the analytic transmittance within 0.01 absolute wherever the Sun is above the local horizon", () => {
    let worst = 0, at = "";
    for (let h = 0; h <= 100; h += 2.5)
      for (let cz = 0.02; cz <= 1; cz += 0.0175) {
        const e = trans(sunDepth(h, cz)), s = trans(sampled(h, cz));
        for (let c = 0; c < 3; c++) if (Math.abs(e[c] - s[c]) > worst) { worst = Math.abs(e[c] - s[c]); at = `h ${h} cz ${cz.toFixed(3)} c ${c} exact ${e[c].toFixed(4)} lut ${s[c].toFixed(4)}`; }
      }
    expect(worst, at).toBeLessThan(0.01);
  });

  it("keeps the colour of grazing light: red transmits more than blue near the horizon", () => {
    const t = trans(sampled(5, 0.03));
    expect(t[0]).toBeGreaterThan(t[2]);
  });

  it("is clear high in the atmosphere toward the zenith", () => {
    const t = trans(sampled(100, 1));
    for (const c of t) expect(c).toBeGreaterThan(0.999);
  });
});
