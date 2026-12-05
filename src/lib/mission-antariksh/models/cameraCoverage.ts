// M-CAMERA · SsET 12 Camera System: pinhole field of view, coverage and target visibility.
//
//   HFOV = 2·atan(w / 2f),  VFOV = 2·atan(h / 2f),  footprint width at distance d = 2 d tan(HFOV/2)
import { requireRange } from "./numeric";

export interface Lens {
  /** Sensor width and height, mm; focal length, mm. */
  w: number;
  h: number;
  f: number;
}

export const fov = (l: Lens) => {
  requireRange("focal length", l.f, 0.5, 1000);
  return { h: 2 * Math.atan(l.w / (2 * l.f)), v: 2 * Math.atan(l.h / (2 * l.f)) };
};

export const footprint = (l: Lens, d: number) => {
  requireRange("distance", d, 0);
  const a = fov(l);
  return { width: 2 * d * Math.tan(a.h / 2), height: 2 * d * Math.tan(a.v / 2) };
};

type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V): V => {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Whether a point lies inside the camera frustum. `forward` and `up` need not be unit. */
export function inView(camera: { at: V; forward: V; up: V; lens: Lens; near?: number; far?: number }, p: V) {
  const f = norm(camera.forward);
  const r = norm(cross(f, camera.up));
  const u = cross(r, f);
  const d = sub(p, camera.at);
  const z = dot(d, f);
  if (z < (camera.near ?? 0.1) || z > (camera.far ?? 200)) return false;
  const a = fov(camera.lens);
  return Math.abs(dot(d, r)) <= z * Math.tan(a.h / 2) && Math.abs(dot(d, u)) <= z * Math.tan(a.v / 2);
}

/** Representative fixed module camera: 1/1.8" sensor (7.2 × 5.4 mm), 4 mm lens. */
export const MODULE_CAMERA: Lens = { w: 7.2, h: 5.4, f: 4 };
