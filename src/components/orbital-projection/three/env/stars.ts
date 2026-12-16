// Star field: the brightest named stars at their J2000 positions (entered from the Yale Bright Star
// Catalogue to ≈0.1°), plus a synthetic field of fainter stars that follows the star-count law and
// crowds toward the galactic plane. Synthetic stars are not real stars; the Engineering docs say so.
import * as THREE from "three";

// name, RA (h m s), Dec (° ′ ″), V magnitude, B−V colour index
type Row = [string, number, number, number, number, number, number, number, number];
const BRIGHT: Row[] = [
  ["Sirius", 6, 45, 8.9, -16, 42, 58, -1.46, 0.0], ["Canopus", 6, 23, 57.1, -52, 41, 44, -0.74, 0.15], ["Rigil Kentaurus", 14, 39, 36, -60, 50, 2, -0.27, 0.71],
  ["Arcturus", 14, 15, 39.7, 19, 10, 57, -0.05, 1.23], ["Vega", 18, 36, 56.3, 38, 47, 1, 0.03, 0.0], ["Capella", 5, 16, 41.4, 45, 59, 53, 0.08, 0.8],
  ["Rigel", 5, 14, 32.3, -8, 12, 6, 0.13, -0.03], ["Procyon", 7, 39, 18.1, 5, 13, 30, 0.34, 0.42], ["Achernar", 1, 37, 42.8, -57, 14, 12, 0.46, -0.16],
  ["Betelgeuse", 5, 55, 10.3, 7, 24, 25, 0.5, 1.85], ["Hadar", 14, 3, 49.4, -60, 22, 23, 0.61, -0.23], ["Altair", 19, 50, 47, 8, 52, 6, 0.76, 0.22],
  ["Acrux", 12, 26, 35.9, -63, 5, 57, 0.76, -0.24], ["Aldebaran", 4, 35, 55.2, 16, 30, 33, 0.86, 1.54], ["Antares", 16, 29, 24.4, -26, 25, 55, 0.96, 1.83],
  ["Spica", 13, 25, 11.6, -11, 9, 41, 0.97, -0.23], ["Pollux", 7, 45, 18.9, 28, 1, 34, 1.14, 1.0], ["Fomalhaut", 22, 57, 39, -29, 37, 20, 1.16, 0.09],
  ["Deneb", 20, 41, 25.9, 45, 16, 49, 1.25, 0.09], ["Mimosa", 12, 47, 43.3, -59, 41, 19, 1.25, -0.23], ["Regulus", 10, 8, 22.3, 11, 58, 2, 1.4, -0.11],
  ["Adhara", 6, 58, 37.5, -28, 58, 20, 1.5, -0.21], ["Castor", 7, 34, 36, 31, 53, 18, 1.58, 0.03], ["Shaula", 17, 33, 36.5, -37, 6, 13, 1.62, -0.22],
  ["Gacrux", 12, 31, 9.9, -57, 6, 48, 1.63, 1.6], ["Bellatrix", 5, 25, 7.9, 6, 20, 59, 1.64, -0.22], ["Elnath", 5, 26, 17.5, 28, 36, 27, 1.65, -0.13],
  ["Miaplacidus", 9, 13, 12, -69, 43, 2, 1.67, 0.07], ["Alnilam", 5, 36, 12.8, -1, 12, 7, 1.69, -0.18], ["Alnair", 22, 8, 14, -46, 57, 40, 1.73, -0.13],
  ["Alnitak", 5, 40, 45.5, -1, 56, 34, 1.77, -0.21], ["Alioth", 12, 54, 1.7, 55, 57, 35, 1.77, -0.02], ["Dubhe", 11, 3, 43.7, 61, 45, 3, 1.79, 1.07],
  ["Mirfak", 3, 24, 19.4, 49, 51, 40, 1.79, 0.48], ["Wezen", 7, 8, 23.5, -26, 23, 36, 1.83, 0.68], ["Kaus Australis", 18, 24, 10.3, -34, 23, 5, 1.85, -0.03],
  ["Avior", 8, 22, 30.8, -59, 30, 34, 1.86, 1.28], ["Alkaid", 13, 47, 32.4, 49, 18, 48, 1.86, -0.19], ["Sargas", 17, 37, 19.1, -42, 59, 52, 1.87, 0.4],
  ["Menkalinan", 5, 59, 31.7, 44, 56, 51, 1.9, 0.03], ["Atria", 16, 48, 39.9, -69, 1, 40, 1.91, 1.44], ["Alhena", 6, 37, 42.7, 16, 23, 57, 1.93, 0.0],
  ["Peacock", 20, 25, 38.9, -56, 44, 6, 1.94, -0.2], ["Polaris", 2, 31, 49.1, 89, 15, 51, 1.98, 0.6], ["Mirzam", 6, 22, 42, -17, 57, 21, 1.98, -0.23],
  ["Alphard", 9, 27, 35.2, -8, 39, 31, 1.98, 1.44], ["Hamal", 2, 7, 10.4, 23, 27, 45, 2.0, 1.15], ["Diphda", 0, 43, 35.4, -17, 59, 12, 2.04, 1.02],
  ["Nunki", 18, 55, 15.9, -26, 17, 48, 2.05, -0.13], ["Menkent", 14, 6, 41, -36, 22, 12, 2.06, 1.01], ["Alpheratz", 0, 8, 23.3, 29, 5, 26, 2.06, -0.11],
  ["Mirach", 1, 9, 43.9, 35, 37, 14, 2.06, 1.58], ["Saiph", 5, 47, 45.4, -9, 40, 11, 2.07, -0.18], ["Kochab", 14, 50, 42.3, 74, 9, 20, 2.08, 1.47],
  ["Rasalhague", 17, 34, 56.1, 12, 33, 36, 2.08, 0.15], ["Algol", 3, 8, 10.1, 40, 57, 20, 2.09, -0.05], ["Almach", 2, 3, 54, 42, 19, 47, 2.1, 1.37],
  ["Denebola", 11, 49, 3.6, 14, 34, 19, 2.14, 0.09], ["Mintaka", 5, 32, 0.4, 0, -17, 57, 2.23, -0.22], ["Mizar", 13, 23, 55.5, 54, 55, 31, 2.23, 0.02],
  ["Schedar", 0, 40, 30.4, 56, 32, 14, 2.24, 1.17], ["Caph", 0, 9, 10.7, 59, 8, 59, 2.28, 0.34], ["Merak", 11, 1, 50.5, 56, 22, 57, 2.37, -0.02],
  ["Enif", 21, 44, 11.2, 9, 52, 30, 2.39, 1.53], ["Scheat", 23, 3, 46.5, 28, 4, 58, 2.42, 1.67], ["Phecda", 11, 53, 49.8, 53, 41, 41, 2.44, 0.0],
  ["Navi", 0, 56, 42.5, 60, 43, 0, 2.47, -0.15], ["Markab", 23, 4, 45.7, 15, 12, 19, 2.49, -0.04], ["Ruchbah", 1, 25, 49, 60, 14, 7, 2.68, 0.13],
  ["Algenib", 0, 13, 14.2, 15, 11, 1, 2.83, -0.23], ["Megrez", 12, 15, 25.6, 57, 1, 57, 3.31, 0.08],
];
export const NAMED_STARS = BRIGHT.length;

/** Unit vector (ECI, J2000 ≈ mean of date) for RA/Dec in radians. */
const dirOf = (ra: number, dec: number) => [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];

/** Approximate blackbody colour (linear RGB) from B−V (Ballesteros 2012 temperature, then a fit to Planck). */
export function bvToRgb(bv: number): [number, number, number] {
  const T = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));
  const t = T / 100;
  let r = t <= 66 ? 255 : 329.7 * Math.pow(t - 60, -0.1332);
  let g = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * Math.pow(t - 60, -0.0755);
  let b = t >= 66 ? 255 : t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
  r = Math.min(255, Math.max(0, r)) / 255;
  g = Math.min(255, Math.max(0, g)) / 255;
  b = Math.min(255, Math.max(0, b)) / 255;
  const m = Math.max(r, g, b);
  return [Math.pow(r / m, 2.2), Math.pow(g / m, 2.2), Math.pow(b / m, 2.2)];
}

function mulberry(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Galactic north pole (J2000): RA 192.859°, Dec +27.128°. */
const NGP = dirOf((192.859 * Math.PI) / 180, (27.128 * Math.PI) / 180);

export function buildStarGeometry(synthetic: number): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [], mag: number[] = [];
  for (const [, rh, rm, rs, dd, dm, ds, v, bv] of BRIGHT) {
    const ra = ((rh + rm / 60 + rs / 3600) * 15 * Math.PI) / 180;
    const sgn = dd < 0 || Object.is(dd, -0) || (dd === 0 && dm < 0) ? -1 : 1;
    const dec = (sgn * (Math.abs(dd) + Math.abs(dm) / 60 + Math.abs(ds) / 3600) * Math.PI) / 180;
    pos.push(...dirOf(ra, dec));
    col.push(...bvToRgb(bv));
    mag.push(v);
  }
  const rnd = mulberry(1301);
  // Cumulative counts N(<m) ∝ 10^(0.6 m) between 2.5 and 6.8, sampled by inverse transform; galactic-latitude weighting by rejection.
  const lo = Math.pow(10, 0.6 * 2.5), hi = Math.pow(10, 0.6 * 6.8);
  let n = 0;
  while (n < synthetic) {
    const z = rnd() * 2 - 1, phi = rnd() * Math.PI * 2, s = Math.sqrt(1 - z * z);
    const d = [s * Math.cos(phi), s * Math.sin(phi), z];
    const sinB = d[0] * NGP[0] + d[1] * NGP[1] + d[2] * NGP[2];
    const b = Math.abs(Math.asin(sinB)) * (180 / Math.PI);
    const w = (1 + 2.2 * Math.exp(-b / 14)) / 3.2;
    if (rnd() > w) continue;
    const m = Math.log10(lo + rnd() * (hi - lo)) / 0.6;
    const bv = Math.min(1.9, Math.max(-0.3, 0.55 + (rnd() + rnd() + rnd() - 1.5) * 0.7));
    pos.push(...d);
    col.push(...bvToRgb(bv));
    mag.push(m);
    n++;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("mag", new THREE.Float32BufferAttribute(mag, 1));
  return g;
}

export function starMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uExposure: { value: 1 }, uPixel: { value: 1 }, uK: { value: 0.012 } },
    vertexShader: /* glsl */ `
      attribute float mag;
      attribute vec3 color;
      uniform float uExposure;
      uniform float uPixel;
      uniform float uK;
      out vec3 vColor;
      out float vFlux;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        // Flux relative to a magnitude-0 star; the exposure decides what reaches the display.
        float flux = pow(10.0, -0.4 * mag) * uExposure * uK;
        vFlux = flux;
        vColor = color;
        gl_PointSize = uPixel * clamp(1.4 + 1.6 * sqrt(flux), 1.4, 6.0);
      }`,
    fragmentShader: /* glsl */ `
      in vec3 vColor;
      in float vFlux;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float r2 = dot(p, p);
        if (r2 > 1.0) discard;
        float k = exp(-r2 * 3.2);
        vec3 c = vColor * min(vFlux, 4.0) * k;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    transparent: true,
  });
}
