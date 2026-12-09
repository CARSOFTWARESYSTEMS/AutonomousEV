// Static set dressing drawn as a handful of merged meshes: one per material and shadow role,
// instead of one draw call per part. The set never moves, is never picked and never changes
// detail, so nothing is lost by baking its transforms into the vertices.

import { BufferGeometry, Euler, Matrix4, Quaternion, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { MaterialId, PartNode, Shape } from "@/data/mission-antariksh/assemblies/types";

export interface MergedBatch {
  mat: MaterialId;
  /** Casts shadows (structure near the floor); the envelope and ceilings only receive them. */
  cast: boolean;
  geometry: BufferGeometry;
}

const ONE = new Vector3(1, 1, 1);

function compose(at: readonly number[] | undefined, rot: readonly number[] | undefined): Matrix4 {
  const q = rot ? new Quaternion().setFromEuler(new Euler(rot[0], rot[1], rot[2])) : new Quaternion();
  return new Matrix4().compose(new Vector3(at?.[0] ?? 0, at?.[1] ?? 0, at?.[2] ?? 0), q, ONE);
}

/** Positions, normals and world-scale UVs only, non-indexed, so every piece merges with every other. */
function prepared(base: BufferGeometry, m: Matrix4): BufferGeometry {
  const g = (base.index ? base.toNonIndexed() : base.clone()) as BufferGeometry;
  for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal" && name !== "uv") g.deleteAttribute(name);
  g.morphAttributes = {};
  g.clearGroups();
  g.applyMatrix4(m);
  return g;
}

/**
 * Bakes a part tree into merged geometry per material. `geometryOf` supplies each shape's geometry
 * (the library's cache: it is cloned, never changed); `castsShadow` says which subtrees cast.
 */
export function mergeSet(root: PartNode, geometryOf: (s: Shape) => BufferGeometry, castsShadow: (id: string) => boolean): MergedBatch[] {
  const pieces = new Map<string, { mat: MaterialId; cast: boolean; parts: BufferGeometry[] }>();
  const visit = (node: PartNode, parent: Matrix4, cast: boolean) => {
    const c = cast && castsShadow(node.id);
    const instanced = !!(node.instances && node.instances.length > 0);
    const m = parent.clone().multiply(compose(node.at, instanced ? undefined : node.rot));
    if (node.shape && node.mat) {
      const base = geometryOf(node.shape);
      const key = `${node.mat}:${c}`;
      const bucket = pieces.get(key) ?? { mat: node.mat, cast: c, parts: [] };
      pieces.set(key, bucket);
      if (instanced) for (const p of node.instances!) bucket.parts.push(prepared(base, m.clone().multiply(compose(p, node.rot))));
      else bucket.parts.push(prepared(base, m));
    }
    for (const child of node.children ?? []) visit(child, m, c);
  };
  visit(root, new Matrix4(), true);
  const out: MergedBatch[] = [];
  for (const { mat, cast, parts } of pieces.values()) {
    const geometry = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    if (!geometry) continue;
    geometry.computeBoundingSphere();
    out.push({ mat, cast, geometry });
  }
  return out;
}
