// Compact builders for engineering assemblies. Every node keeps a functional purpose; fidelity
// defaults to "Representative" and source to "representative" unless the EoI fixes the value.
import type { MaterialId, PartNode, Shape, V3 } from "./types";

type Opts = Omit<PartNode, "id" | "name" | "fn">;

export const part = (id: string, name: string, fn: string, o: Opts = {}): PartNode => ({ fidelity: "Representative", source: "representative", ...o, id, name, fn });
/** A grouping node with no shape of its own. */
export const group = (id: string, name: string, fn: string, children: PartNode[], o: Opts = {}): PartNode => part(id, name, fn, { ...o, children });

export const box = (x: number, y: number, z: number): Shape => ({ kind: "box", size: [x, y, z] });
export const cyl = (r: number, h: number, rTop?: number, seg?: number): Shape => ({ kind: "cyl", r, h, rTop, seg });
export const tube = (r: number, h: number): Shape => ({ kind: "cyl", r, h, open: true, seg: 48 });
export const sphere = (r: number, cap?: number): Shape => ({ kind: "sphere", r, cap });
export const torus = (R: number, r: number, arc?: number): Shape => ({ kind: "torus", R, r, arc });
export const lathe = (profile: [number, number][], seg = 64): Shape => ({ kind: "lathe", profile, seg });
export const pipe = (path: V3[], r: number): Shape => ({ kind: "tube", path, r });
export const plane = (x: number, y: number): Shape => ({ kind: "plane", size: [x, y] });

/** Bevelled box (edge radius r). */
export const rbox = (x: number, y: number, z: number, r = Math.min(x, y, z) * 0.12): Shape => ({ kind: "rbox", size: [x, y, z], r: Math.min(r, Math.min(x, y, z) / 2 - 1e-4) });
/** A profile extruded along local Z (centred). */
export const extrude = (profile: [number, number][], depth: number, bevel?: number, holes?: [number, number][][]): Shape => ({ kind: "extrude", profile, depth, bevel, holes });
/** Flat annulus (flange, washer, bearing race) about local Y: outer R, inner r, thickness h. */
export const annulus = (R: number, r: number, h: number, seg = 64): Shape => lathe([[r, -h / 2], [R, -h / 2], [R, h / 2], [r, h / 2], [r, -h / 2]], seg);
/** Hexagon head or nut across flats s, height h, about local Y. */
export const hex = (s: number, h: number): Shape => ({ kind: "cyl", r: s / Math.sqrt(3), h, seg: 6 });
/** Rolled-steel I-section of depth d, flange width b, web tw, flange tf (profile in x–y; extrude along z). */
export const ibeam = (d: number, b: number, tw: number, tf: number, len: number): Shape =>
  extrude([[-b / 2, -d / 2], [b / 2, -d / 2], [b / 2, -d / 2 + tf], [tw / 2, -d / 2 + tf], [tw / 2, d / 2 - tf], [b / 2, d / 2 - tf], [b / 2, d / 2], [-b / 2, d / 2], [-b / 2, d / 2 - tf], [-tw / 2, d / 2 - tf], [-tw / 2, -d / 2 + tf], [-b / 2, -d / 2 + tf]], len);
/** Equal-leg angle section, leg a, thickness t (profile in x–y; extrude along z). */
export const angle = (a: number, t: number, len: number): Shape => extrude([[0, 0], [a, 0], [a, t], [t, t], [t, a], [0, a]], len);
/** Rectangular hollow section (tube) w × h, wall t, length along z. */
export const rhs = (w: number, h: number, t: number, len: number): Shape =>
  extrude([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], len, Math.min(t, 0.01), [[[-w / 2 + t, -h / 2 + t], [-w / 2 + t, h / 2 - t], [w / 2 - t, h / 2 - t], [w / 2 - t, -h / 2 + t]]]);
/** n positions on a circle about local Z (in the x–y plane) at depth z: bolt circles on Z-facing flanges. */
export function ringZ(r: number, n: number, z = 0, phase = 0): V3[] {
  return Array.from({ length: n }, (_, i) => {
    const a = phase + (2 * Math.PI * i) / n;
    return [r * Math.cos(a), r * Math.sin(a), z];
  });
}

/** Rotations that lay a Y-axis cylinder along X or Z. */
export const ALONG_X: V3 = [0, 0, Math.PI / 2];
export const ALONG_Z: V3 = [Math.PI / 2, 0, 0];

/** n evenly spaced positions from a to b (inclusive). */
export function row(a: V3, b: V3, n: number): V3[] {
  if (n === 1) return [a];
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  });
}

/** n positions on a circle of radius r in the XZ plane at height y (or about X when axis = "x"). */
export function ring(r: number, n: number, y = 0, axis: "y" | "x" = "y", phase = 0): V3[] {
  return Array.from({ length: n }, (_, i) => {
    const a = phase + (2 * Math.PI * i) / n;
    return axis === "y" ? [r * Math.cos(a), y, r * Math.sin(a)] : [y, r * Math.cos(a), r * Math.sin(a)];
  });
}

/** The twelve edges of a cuboid frame as box members of section s. */
export function frameEdges(x: number, y: number, z: number, s: number, mat: MaterialId, idPrefix: string, name = "Frame member"): PartNode[] {
  const hx = x / 2;
  const hz = z / 2;
  const out: PartNode[] = [];
  const add = (id: string, size: V3, at: V3[]) => out.push(part(`${idPrefix}.${id}`, name, "Primary load path of the frame.", { shape: box(...size), instances: at, mat, material: "Not specified in EoI", fidelity: "Representative" }));
  add("X", [x, s, s], [[0, s / 2, -hz], [0, s / 2, hz], [0, y - s / 2, -hz], [0, y - s / 2, hz]]);
  add("Z", [s, s, z], [[-hx, s / 2, 0], [hx, s / 2, 0], [-hx, y - s / 2, 0], [hx, y - s / 2, 0]]);
  add("Y", [s, y, s], [[-hx, y / 2, -hz], [hx, y / 2, -hz], [-hx, y / 2, hz], [hx, y / 2, hz]]);
  return out;
}

/**
 * Euler angles (three.js "XYZ" order) of the rotation whose columns are the given orthonormal
 * basis vectors: local x → `x`, local y → `y`, local z → `z`. For parts placed around a ring.
 */
export function basisEuler(x: V3, y: V3, z: V3): V3 {
  const m13 = z[0];
  const ey = Math.asin(Math.max(-1, Math.min(1, m13)));
  if (Math.abs(m13) < 0.9999999) return [Math.atan2(-z[1], z[2]), ey, Math.atan2(-y[0], x[0])];
  return [Math.atan2(y[2], y[1]), ey, 0];
}
