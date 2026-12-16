// The orbital environment as one full-screen pass, ray-traced per pixel in kilometres (camera at the
// origin, ECI axes): a spherical Earth from NASA imagery, single-scattering Rayleigh + Mie atmosphere
// with ozone absorption (coefficients after Bruneton), the Sun disc with limb darkening, and the
// transmittance that dims stars behind the limb. Per-pixel ray tracing gives exact curvature and a
// smooth limb at any distance, with no tessellation.
//
// Radiometry: top-of-atmosphere solar irradiance E = π (so a white Lambertian surface at normal
// incidence has radiance 1). The local (station) pass uses the same scale, so one exposure serves both.
import { ATMOSPHERE, R_EARTH } from "@/lib/orbital-projection/engine/constants";
import { LUT_H, LUT_W } from "./transmittance";

export const EARTH_VERTEX = /* glsl */ `
out vec2 vNdc;
void main() {
  vNdc = position.xy;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export function earthFragment(steps: number) {
  return /* glsl */ `
precision highp float;
in vec2 vNdc;
uniform mat4 uInvProj;
uniform mat3 uCamToEci;
uniform vec3 uEarthCentre;      // km, ECI, relative to the camera
uniform mat3 uEciToEcef;
uniform vec3 uSun;              // unit, ECI
uniform float uSunCos;          // cos of the Sun's angular radius
uniform float uSunFraction;   // visible fraction of the solar disc from the camera (conical model)
uniform float uNightGain;
uniform sampler2D uDay;
uniform sampler2D uNight;
uniform sampler2D uRegion;
uniform sampler2D uRegionNight;
uniform vec4 uRegionBox;        // west, south, east, north (deg)
uniform float uRegionOn;
uniform float uGlare;
uniform sampler2D uTransLut;     // sun-path optical depth (transmittance.ts)

const float PI = 3.14159265359;
const float R = ${R_EARTH.toFixed(3)};
const float RA = ${(R_EARTH + ATMOSPHERE.top).toFixed(3)};
const float HR = ${ATMOSPHERE.rayleighScaleHeight.toFixed(2)};
const float HM = ${ATMOSPHERE.mieScaleHeight.toFixed(2)};
const vec3 BR = vec3(${ATMOSPHERE.rayleigh.map((x) => x.toExponential(4)).join(", ")});
const float BMS = ${ATMOSPHERE.mieScattering.toExponential(4)};
const float BME = ${ATMOSPHERE.mieExtinction.toExponential(4)};
const vec3 BO = vec3(${ATMOSPHERE.ozone.map((x) => x.toExponential(4)).join(", ")});
const float G = ${ATMOSPHERE.mieG.toFixed(2)};
const float ESUN = PI;
const int STEPS = ${steps};

vec3 toLinear(vec3 c) { return pow(c, vec3(2.2)); }

// Nearest and farthest intersections of a ray from the origin with a sphere (centre c, radius r).
vec2 sphere(vec3 c, float r, vec3 d) {
  float b = dot(c, d);
  vec3 p = c - d * b;
  float h = r * r - dot(p, p);
  if (h < 0.0) return vec2(1e9, -1e9);
  h = sqrt(h);
  return vec2(b - h, b + h);
}

// Optical-depth factor of an exponential layer from height h along a ray at cosine z to the zenith,
// to the top of the atmosphere (Chapman function, Schüler's approximation). Returns H·ρ(h)·ch.
float chapman(float h, float cz, float H) {
  float r = R + h;
  float c = sqrt(PI * r / (2.0 * H));
  if (cz >= 0.0) return H * exp(-h / H) * c / ((c - 1.0) * cz + 1.0);
  float sz = sqrt(max(0.0, 1.0 - cz * cz));
  float rt = r * sz, ht = rt - R;
  float down = H * exp(-h / H) * c / ((c - 1.0) * (-cz) + 1.0);
  return 2.0 * H * exp(-ht / H) * sqrt(PI * rt / (2.0 * H)) - down;
}
float ozoneProfile(float h) { return max(0.0, 1.0 - abs(h - 25.0) / 15.0); }

// Transmittance from a point at height h to the Sun, with the Earth's shadow softened over the solar disc.
vec3 sunTransmittance(float h, float cz) {
  float r = R + h;
  float sz = sqrt(max(0.0, 1.0 - cz * cz));
  // Height of the line of sight's tangent point; negative = the Earth blocks the Sun.
  float ht = cz >= 0.0 ? h : r * sz - R;
  float vis = smoothstep(-r * 0.0047, r * 0.0047, ht);
  if (vis <= 0.0) return vec3(0.0);
  float dR = chapman(h, cz, HR), dM = chapman(h, cz, HM);
  // Ozone: its vertical column (15 km at peak density) times the Rayleigh air mass, fading above the layer.
  float airmass = dR / (HR * exp(-h / HR));
  float dO = 15.0 * airmass * (h < 25.0 ? 1.0 : clamp((40.0 - h) / 15.0, 0.0, 1.0) + (cz < 0.0 ? 1.0 : 0.0));
  return vis * exp(-(BR * dR + BME * dM + BO * dO));
}

// The same transmittance from the precomputed optical-depth table: used inside the ray march.
vec3 sunTransmittanceLut(float h, float cz) {
  float r = R + h;
  float sz = sqrt(max(0.0, 1.0 - cz * cz));
  float ht = cz >= 0.0 ? h : r * sz - R;
  float vis = smoothstep(-r * 0.0047, r * 0.0047, ht);
  if (vis <= 0.0) return vec3(0.0);
  vec2 uv = vec2(0.5 + 0.5 * sign(cz) * sqrt(abs(cz)), sqrt(clamp(h / ${ATMOSPHERE.top.toFixed(1)}, 0.0, 1.0)));
  uv = (uv * vec2(${(LUT_W - 1).toFixed(1)}, ${(LUT_H - 1).toFixed(1)}) + 0.5) / vec2(${LUT_W.toFixed(1)}, ${LUT_H.toFixed(1)});
  vec3 dep = texture(uTransLut, uv).rgb;
  return vis * exp(-(BR * dep.x + BME * dep.y + BO * dep.z));
}

float phaseR(float mu) { return 3.0 / (16.0 * PI) * (1.0 + mu * mu); }
float phaseM(float mu) {
  float g2 = G * G;
  return 3.0 / (8.0 * PI) * ((1.0 - g2) * (1.0 + mu * mu)) / ((2.0 + g2) * pow(1.0 + g2 - 2.0 * G * mu, 1.5));
}

vec2 lonLatUv(vec3 n) {
  vec3 e = uEciToEcef * n;
  float lon = atan(e.y, e.x);
  float lat = asin(clamp(e.z, -1.0, 1.0));
  return vec2(lon / (2.0 * PI) + 0.5, lat / PI + 0.5);
}

// Seam-safe sampling of an equirectangular texture: gradients from whichever of two longitude origins is continuous here.
vec3 sampleEqui(sampler2D t, vec2 uv) {
  vec2 uv2 = vec2(fract(uv.x + 0.5), uv.y);
  vec2 dx1 = dFdx(uv), dy1 = dFdy(uv), dx2 = dFdx(uv2), dy2 = dFdy(uv2);
  bool use2 = abs(dx2.x) + abs(dy2.x) < abs(dx1.x) + abs(dy1.x);
  return textureGrad(t, uv, use2 ? dx2 : dx1, use2 ? dy2 : dy1).rgb;
}

void main() {
  vec4 v = uInvProj * vec4(vNdc, 1.0, 1.0);
  vec3 d = normalize(uCamToEci * normalize(v.xyz / v.w));
  vec3 C = uEarthCentre;
  vec2 te = sphere(C, R, d);
  vec2 ta = sphere(C, RA, d);
  bool hitEarth = te.x > 0.0 && te.x < 1e8;
  float t0 = max(ta.x, 0.0);
  float t1 = hitEarth ? te.x : ta.y;
  vec3 colour = vec3(0.0);
  vec3 trans = vec3(1.0);
  float alpha = 0.0;

  if (ta.y > 0.0 && t1 > t0) {
    // Samples crowd around the point of closest approach, where the density peaks on grazing rays.
    float tc = clamp(dot(C, d), t0, t1);
    float a0 = asinh((t0 - tc) / 40.0), a1 = asinh((t1 - tc) / 40.0);
    vec3 inR = vec3(0.0), inM = vec3(0.0);
    vec3 od = vec3(0.0);
    float mu = dot(d, uSun);
    float tPrev = t0;
    // Step count follows the path through the air: a steep ray from orbit crosses ~100 km and converges in
    // a few samples; grazing limb rays (up to ~2,300 km) take the profile's full count.
    int n = int(ceil(clamp((t1 - t0) / 18.0, 6.0, float(STEPS))));
    float fn = float(n);
    for (int i = 0; i < STEPS; i++) {
      if (i >= n) break;
      float f = (float(i) + 0.5) / fn;
      float t = tc + 40.0 * sinh(mix(a0, a1, f));
      float tn = tc + 40.0 * sinh(mix(a0, a1, (float(i) + 1.0) / fn));
      float tp = tc + 40.0 * sinh(mix(a0, a1, float(i) / fn));
      float ds = tn - tp;
      vec3 p = d * t - C;
      float r = length(p);
      float h = max(0.0, r - R);
      float rR = exp(-h / HR), rM = exp(-h / HM), rO = ozoneProfile(h);
      vec3 step = (BR * rR + BME * rM + BO * rO) * ds;
      vec3 tView = exp(-(od + 0.5 * step));
      od += step;
      vec3 tSun = sunTransmittanceLut(h, dot(p / r, uSun));
      inR += tView * tSun * rR * ds;
      inM += tView * tSun * rM * ds;
    }
    trans = exp(-od);
    colour = ESUN * (inR * BR * phaseR(mu) + inM * BMS * phaseM(mu));
  }

  if (hitEarth) {
    vec3 p = d * te.x - C;
    vec3 n = normalize(p);
    vec2 uv = lonLatUv(n);
    vec3 day = sampleEqui(uDay, uv);
    vec3 nightTex = sampleEqui(uNight, uv);
    if (uRegionOn > 0.5) {
      float lon = (uv.x - 0.5) * 360.0, lat = (uv.y - 0.5) * 180.0;
      vec2 ruv = vec2((lon - uRegionBox.x) / (uRegionBox.z - uRegionBox.x), (lat - uRegionBox.y) / (uRegionBox.w - uRegionBox.y));
      if (ruv.x > 0.0 && ruv.x < 1.0 && ruv.y > 0.0 && ruv.y < 1.0) {
        float edge = min(min(ruv.x, 1.0 - ruv.x), min(ruv.y, 1.0 - ruv.y));
        float k = smoothstep(0.0, 0.02, edge);
        day = mix(day, texture(uRegion, ruv).rgb, k);
        nightTex = mix(nightTex, texture(uRegionNight, ruv).rgb, k);
      }
    }
    vec3 albedo = toLinear(day);
    float lum = dot(albedo, vec3(0.2126, 0.7152, 0.0722));
    float sat = max(albedo.r, max(albedo.g, albedo.b)) - min(albedo.r, min(albedo.g, albedo.b));
    float cloud = smoothstep(0.12, 0.45, lum) * (1.0 - smoothstep(0.08, 0.2, sat));
    float water = (1.0 - smoothstep(0.02, 0.06, lum)) * step(albedo.r * 1.15, albedo.b) * (1.0 - cloud);
    float cz = dot(n, uSun);
    vec3 sunAtSurface = sunTransmittance(0.0, cz);
    // Diffuse: Lambertian on the imagery's reflectance, with a sky term for the shadowed side of the terminator.
    vec3 lit = albedo / PI * ESUN * sunAtSurface * max(cz, 0.0);
    lit += albedo * 0.035 * smoothstep(-0.12, 0.25, cz) * vec3(0.55, 0.7, 1.0);
    // Specular sun glint on open water (GGX, roughness 0.18 for a moderate wind; Fresnel from n = 1.33).
    vec3 hv = normalize(uSun - d);
    float nh = max(dot(n, hv), 0.0), nl = max(cz, 0.0), nv = max(dot(n, -d), 1e-3);
    float a2 = 0.18 * 0.18 * 0.18 * 0.18;
    float D = a2 / (PI * pow(nh * nh * (a2 - 1.0) + 1.0, 2.0));
    float F = 0.02 + 0.98 * pow(1.0 - max(dot(hv, -d), 0.0), 5.0);
    float Gv = nl * nv * 4.0 / ((nl + sqrt(a2 + (1.0 - a2) * nl * nl)) * (nv + sqrt(a2 + (1.0 - a2) * nv * nv)) + 1e-4);
    lit += water * ESUN * sunAtSurface * D * F * Gv / (4.0 * nv + 1e-4) * nl * 0.9;
    // City lights (Black Marble) where the Sun is down; dimmed under the imagery's clouds.
    float night = 1.0 - smoothstep(-0.18, 0.02, cz);
    vec3 lights = toLinear(nightTex) * vec3(1.0, 0.78, 0.5) * uNightGain * night * (1.0 - 0.85 * cloud);
    colour = colour + trans * (lit + lights);
    alpha = 1.0;
  } else {
    // The Sun's photosphere with limb darkening, seen through whatever atmosphere lies on the ray, plus a narrow
    // veiling-glare term (scatter in the eye or optics), not a lens flare.
    float c = dot(d, uSun);
    float ang = acos(clamp(c, -1.0, 1.0)), rs = acos(uSunCos);
    if (c > uSunCos) {
      float m = sqrt(max(0.0, 1.0 - (ang * ang) / (rs * rs)));
      // Radiance of the disc relative to a white Lambertian surface in full sun: π / Ω = 1 / rs².
      colour += trans * (1.0 / (rs * rs)) * (1.0 - 0.6 * (1.0 - m)) / 0.8;
    }
    alpha = 1.0 - dot(trans, vec3(0.2126, 0.7152, 0.0722));
  }
  {
    float ang = acos(clamp(dot(d, uSun), -1.0, 1.0));
    colour += uSunFraction * uGlare * ESUN * 0.00025 / (ang * ang + 2.5e-5);
  }
  gl_FragColor = vec4(colour, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
}
