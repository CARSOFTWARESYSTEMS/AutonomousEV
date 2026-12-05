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
