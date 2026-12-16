// Sun-path optical depth table for the atmosphere shader. The ray march needs the transmittance to the Sun at
// every sample; evaluating it analytically there (two Chapman functions per sample) was most of the pixel
// cost of an Earth-filled view (profiled: 12-step march 20 fps → 31 fps without it, at 2 Mpx on an M1).
// The table (256 × 96 half floats, 192 KB) holds the same functions, evaluated once: Rayleigh, Mie and ozone optical depth from height h
// toward a direction at cosine cz to the zenith. The Earth-shadow factor stays analytic in the shader.
import * as THREE from "three";
import { ATMOSPHERE, R_EARTH } from "@/lib/orbital-projection/engine/constants";

export const LUT_W = 256;
export const LUT_H = 96;

const HR = ATMOSPHERE.rayleighScaleHeight, HM = ATMOSPHERE.mieScaleHeight;

/** Optical-depth factor of an exponential layer (Schüler's Chapman approximation) — mirrors the shader. */
export function chapman(h: number, cz: number, H: number) {
  const r = R_EARTH + h;
  const c = Math.sqrt((Math.PI * r) / (2 * H));
  if (cz >= 0) return (H * Math.exp(-h / H) * c) / ((c - 1) * cz + 1);
  const sz = Math.sqrt(Math.max(0, 1 - cz * cz));
  const rt = r * sz, ht = rt - R_EARTH;
  const down = (H * Math.exp(-h / H) * c) / ((c - 1) * -cz + 1);
  return 2 * H * Math.exp(-ht / H) * Math.sqrt((Math.PI * rt) / (2 * H)) - down;
}

/** [Rayleigh, Mie, ozone] optical-depth integrals from (h, cz) to the top of the atmosphere. */
export function sunDepth(h: number, cz: number): [number, number, number] {
  const dR = chapman(h, cz, HR), dM = chapman(h, cz, HM);
  const airmass = dR / (HR * Math.exp(-h / HR));
  const dO = 15 * airmass * (h < 25 ? 1 : Math.min(1, Math.max(0, (40 - h) / 15)) + (cz < 0 ? 1 : 0));
  return [dR, dM, dO];
}

/** Table coordinates: x = 0.5 + 0.5·sign(cz)·√|cz| (resolves the horizon), y = √(h / top) (resolves the low air). */
export function lutCoords(h: number, cz: number): [number, number] {
  return [0.5 + 0.5 * Math.sign(cz) * Math.sqrt(Math.abs(cz)), Math.sqrt(Math.min(1, Math.max(0, h / ATMOSPHERE.top)))];
}

export function transmittanceTexture(): THREE.DataTexture {
  const data = new Uint16Array(LUT_W * LUT_H * 4);
  for (let j = 0; j < LUT_H; j++) {
    const y = j / (LUT_H - 1);
    const h = y * y * ATMOSPHERE.top;
    for (let i = 0; i < LUT_W; i++) {
      const x = i / (LUT_W - 1);
      const s = 2 * x - 1;
      const cz = Math.sign(s) * s * s;
      const [dR, dM, dO] = sunDepth(h, cz);
      const k = (j * LUT_W + i) * 4;
      // Below the horizon the depths grow without bound; the shadow factor zeroes those anyway.
      data[k] = THREE.DataUtils.toHalfFloat(Math.min(6e4, Math.max(0, dR)));
      data[k + 1] = THREE.DataUtils.toHalfFloat(Math.min(6e4, Math.max(0, dM)));
      data[k + 2] = THREE.DataUtils.toHalfFloat(Math.min(6e4, Math.max(0, dO)));
      data[k + 3] = THREE.DataUtils.toHalfFloat(1);
    }
  }
  const t = new THREE.DataTexture(data, LUT_W, LUT_H, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.generateMipmaps = false;
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}
