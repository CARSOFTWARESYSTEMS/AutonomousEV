// Optical geometry for the projection and viewport displays. Explanatory first-order (paraxial,
// pinhole) relationships: they size and align a system; they are not a validated optical simulation
// (no lens aberrations, vignetting, screen-gain lobes or stray light).
import { DEG } from "../engine/constants";

/** Throw ratio = projection distance / projected image width. */
export const throwRatio = (distanceM: number, widthM: number) => distanceM / widthM;
export const imageWidth = (distanceM: number, tr: number) => distanceM / tr;
export const throwDistance = (widthM: number, tr: number) => widthM * tr;
/** Horizontal projection field of view (full angle, deg) of a lens with throw ratio TR, no shift. */
export const projectionFov = (tr: number) => (2 * Math.atan(1 / (2 * tr))) / DEG;

/** Average luminance (cd/m²) on a Lambertian screen of area A (m²) and gain G lit by Φ lumens: L = G·Φ / (π·A). */
export const screenLuminance = (lumens: number, areaM2: number, gain = 1) => (gain * lumens) / (Math.PI * areaM2);

/** Angular size of one pixel seen from distance d (arcmin). 1 arcmin ≈ 20/20 visual acuity. */
export const pixelArcmin = (pitchM: number, distanceM: number) => ((2 * Math.atan(pitchM / 2 / distanceM)) / DEG) * 60;
/** Pixels per degree across a display seen at distance d. */
export const pixelsPerDegree = (pitchM: number, distanceM: number) => 60 / pixelArcmin(pitchM, distanceM);

export type Vec2 = [number, number];

/**
 * Off-axis (asymmetric) frustum for an eye at (ex, ey, ez) in front of a screen rectangle centred at the
 * origin in the z = 0 plane, width w, height h: the frustum edges at the near plane n. This is what makes
 * a flat display behind a window show the right view for a moving head (Kooima, "Generalized Perspective
 * Projection", 2008).
 */
export function offAxisFrustum(eye: [number, number, number], w: number, h: number, near: number) {
  const [ex, ey, ez] = eye;
  const k = near / ez;
  return { left: (-w / 2 - ex) * k, right: (w / 2 - ex) * k, bottom: (-h / 2 - ey) * k, top: (h / 2 - ey) * k, near };
}

/** Margin a display behind a window must extend beyond the aperture so a head offset e (m) at eye distance d still sees display, with gap g. */
export const parallaxMargin = (headOffsetM: number, eyeDistM: number, gapM: number) => (headOffsetM * gapM) / eyeDistM;

// ---------------------------------------------------------------- projector on a plane screen

export interface ProjectorPose {
  /** Projector distance to the screen plane along its axis when unrotated, m. */
  distance: number;
  throwRatio: number;
  /** DMD aspect W/H. */
  aspect: number;
  /** Rotation of the projector (deg): yaw about vertical, pitch about horizontal. */
  yawDeg: number;
  pitchDeg: number;
  /** Lens shift as a fraction of image height/width. */
  shiftV: number;
  shiftH: number;
}

/**
 * Where the four corners of the projected image land on the screen plane z = 0 (x right, y up, m), for a
 * projector at (0, 0, distance) looking along −z. Rotations produce keystone; lens shift does not.
 */
export function projectedCorners(p: ProjectorPose): Vec2[] {
  const halfW = 1 / (2 * p.throwRatio), halfH = halfW / p.aspect;
  const cy = Math.cos(p.yawDeg * DEG), sy = Math.sin(p.yawDeg * DEG), cp = Math.cos(p.pitchDeg * DEG), sp = Math.sin(p.pitchDeg * DEG);
  const corners: Vec2[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  return corners.map(([u, v]) => {
    // Ray in projector space (looking −z), with lens shift.
    let x = (u + 2 * p.shiftH) * halfW, y = (v + 2 * p.shiftV) * halfH, z = -1;
    // Pitch about x, then yaw about y.
    const y1 = y * cp - z * sp, z1 = y * sp + z * cp;
    y = y1;
    z = z1;
    const x2 = x * cy + z * sy, z2 = -x * sy + z * cy;
    x = x2;
    z = z2;
    const t = -p.distance / z;
    return [x * t, y * t] as Vec2;
  });
}

/** Quadrilateral area (shoelace), m². */
export function quadArea(q: Vec2[]) {
  let a = 0;
  for (let i = 0; i < q.length; i++) {
    const [x1, y1] = q[i], [x2, y2] = q[(i + 1) % q.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2;
}

/** Keystone: ratio of the top edge to the bottom edge (1 = none). */
export function keystoneRatio(q: Vec2[]) {
  const len = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  return len(q[3], q[2]) / len(q[0], q[1]);
}

// ---------------------------------------------------------------- homography (calibration)

export type H3 = [number, number, number, number, number, number, number, number, number];

/** Homography mapping src[i] → dst[i] (4 points), by direct linear transform with h33 = 1. */
export function homography(src: Vec2[], dst: Vec2[]): H3 {
  const A: number[][] = [], b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  const h = solve(A, b);
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}
export function applyH(H: H3, [x, y]: Vec2): Vec2 {
  const w = H[6] * x + H[7] * y + H[8];
  return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w];
}
export function invertH(H: H3): H3 {
  const [a, b, c, d, e, f, g, h, i] = H;
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
  const m: H3 = [A, -(b * i - c * h), b * f - c * e, B, a * i - c * g, -(a * f - c * d), C, -(a * h - b * g), a * e - b * d];
  return m.map((x) => x / det) as H3;
}
function solve(A: number[][], b: number[]): number[] {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const k = M[r][c] / M[c][c];
      for (let k2 = c; k2 <= n; k2++) M[r][k2] -= k * M[c][k2];
    }
  }
  return M.map((r, i) => r[n] / r[i]);
}

/**
 * Keystone correction: the largest target rectangle of the given aspect, centred in the projected
 * quadrilateral's inscribed region (approximated by shrinking about the centroid until all four corners lie
 * inside), and the pre-warp homography from the full image to that rectangle's position in image space.
 */
export function keystoneCorrection(quad: Vec2[], aspect: number) {
  const cx = quad.reduce((s, p) => s + p[0], 0) / 4, cy = quad.reduce((s, p) => s + p[1], 0) / 4;
  const inside = (pt: Vec2) => {
    let sign = 0;
    for (let i = 0; i < 4; i++) {
      const a = quad[i], b = quad[(i + 1) % 4];
      const cr = (b[0] - a[0]) * (pt[1] - a[1]) - (b[1] - a[1]) * (pt[0] - a[0]);
      if (cr !== 0) {
        if (sign === 0) sign = Math.sign(cr);
        else if (Math.sign(cr) !== sign) return false;
      }
    }
    return true;
  };
  let lo = 0, hi = 50;
  for (let k = 0; k < 40; k++) {
    const m = (lo + hi) / 2, hw = m / 2, hh = m / aspect / 2;
    const ok = inside([cx - hw, cy - hh]) && inside([cx + hw, cy - hh]) && inside([cx + hw, cy + hh]) && inside([cx - hw, cy + hh]);
    if (ok) lo = m;
    else hi = m;
  }
  const w = lo, h = lo / aspect;
  const rect: Vec2[] = [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];
  // Screen → image-plane (normalised −1…1) mapping of the projector, then the rectangle in image coordinates.
  const toImage = homography(quad, [[-1, -1], [1, -1], [1, 1], [-1, 1]]);
  const rectImage = rect.map((p) => applyH(toImage, p));
  return { rect, rectImage, usedFraction: (w * h) / quadArea(quad) };
}

// ---------------------------------------------------------------- multi-projector cylinder

export interface CylinderLayout {
  radius: number;
  height: number;
  projectors: number;
  /** Arc per projector and overlap between neighbours, deg. */
  segmentDeg: number;
  overlapDeg: number;
}
export const totalArc = (c: CylinderLayout) => c.projectors * c.segmentDeg - (c.projectors - 1) * c.overlapDeg;
/** Centre azimuth (deg, 0 = straight ahead) of projector k. */
export const segmentCentre = (c: CylinderLayout, k: number) => -totalArc(c) / 2 + c.segmentDeg / 2 + k * (c.segmentDeg - c.overlapDeg);

/**
 * Blend weight of projector k at azimuth az: a linear ramp across each overlap, shaped by a smoothstep
 * and corrected for display gamma so that the summed light is constant (Σ wᵏ^γ… in linear light = 1).
 */
export function blendWeight(c: CylinderLayout, k: number, azDeg: number, gamma = 2.2, curve = 1) {
  const centre = segmentCentre(c, k), half = c.segmentDeg / 2, d = azDeg - centre;
  if (Math.abs(d) > half) return 0;
  const inner = half - c.overlapDeg;
  const edgeLeft = k > 0, edgeRight = k < c.projectors - 1;
  let lin = 1;
  if (d < -inner && edgeLeft) lin = (d + half) / c.overlapDeg;
  if (d > inner && edgeRight) lin = (half - d) / c.overlapDeg;
  lin = Math.max(0, Math.min(1, lin));
  const s = curve === 0 ? lin : lin * lin * (3 - 2 * lin);
  // The projector applies the weight to the gamma-encoded signal, so encode the linear-light weight.
  return Math.pow(s, 1 / gamma);
}

/** Linear-light sum of all projectors at an azimuth (1 everywhere = seamless). */
export function blendSum(c: CylinderLayout, azDeg: number, gamma = 2.2, curve = 1, gammaUsed = gamma) {
  let s = 0;
  for (let k = 0; k < c.projectors; k++) s += Math.pow(blendWeight(c, k, azDeg, gammaUsed, curve), gamma);
  return s;
}

/** Chord width and throw ratio needed for one segment from a projector at distance d behind the observer. */
export function segmentThrow(c: CylinderLayout, projectorOffsetM: number) {
  const chord = 2 * c.radius * Math.sin((c.segmentDeg * DEG) / 2);
  const toChord = c.radius * Math.cos((c.segmentDeg * DEG) / 2) + projectorOffsetM;
  return { chord, distance: toChord, throwRatio: toChord / chord, imageHeight: chord / (16 / 10) };
}
