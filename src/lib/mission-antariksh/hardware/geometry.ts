// Rest-pose geometry of the hardware registry without a renderer: local bounds of every shape,
// the assembly-frame transform of every node (joints at their rest drivers, the same composition
// as AssemblyView) and axis-aligned bounds of any part's subtree. Used by the connectivity and
// integrity tests and by the inspector's "connected parts" list.
import { Box3, Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { Assembly, PartNode, Shape, V3 } from "@/data/mission-antariksh/assemblies/types";

export interface NodePose {
  node: PartNode;
  parent: PartNode | null;
  /** Assembly-frame matrix of the node's group (before per-instance transforms). */
  matrix: Matrix4;
}

/** Local axis-aligned bounds of a shape, as three.js builds it. */
export function shapeBounds(s: Shape): Box3 {
  const b = new Box3();
  switch (s.kind) {
    case "box":
    case "rbox":
      return b.set(new Vector3(-s.size[0] / 2, -s.size[1] / 2, -s.size[2] / 2), new Vector3(s.size[0] / 2, s.size[1] / 2, s.size[2] / 2));
    case "cyl": {
      const r = Math.max(s.r, s.rTop ?? s.r);
      return b.set(new Vector3(-r, -s.h / 2, -r), new Vector3(r, s.h / 2, r));
    }
    case "sphere":
      return b.set(new Vector3(-s.r, -s.r, -s.r), new Vector3(s.r, s.r, s.r));
    case "torus":
      return b.set(new Vector3(-(s.R + s.r), -(s.R + s.r), -s.r), new Vector3(s.R + s.r, s.R + s.r, s.r));
    case "lathe": {
      const r = Math.max(...s.profile.map((p) => Math.abs(p[0])));
      const ys = s.profile.map((p) => p[1]);
      return b.set(new Vector3(-r, Math.min(...ys), -r), new Vector3(r, Math.max(...ys), r));
    }
    case "tube": {
      for (const p of s.path) b.expandByPoint(new Vector3(...p));
      return b.expandByScalar(s.r);
    }
    case "plane":
      return b.set(new Vector3(-s.size[0] / 2, -s.size[1] / 2, 0), new Vector3(s.size[0] / 2, s.size[1] / 2, 0));
    case "extrude": {
      const xs = s.profile.map((p) => p[0]);
      const ys = s.profile.map((p) => p[1]);
      return b.set(new Vector3(Math.min(...xs), Math.min(...ys), -s.depth / 2), new Vector3(Math.max(...xs), Math.max(...ys), s.depth / 2));
    }
  }
}

const euler = (r?: V3) => new Euler(...(r ?? [0, 0, 0]), "XYZ");

/** The group matrix AssemblyView gives a node, joints at `drivers` (rest values by default). */
export function nodeMatrix(node: PartNode, drivers: Record<string, number> = {}): Matrix4 {
  const instanced = !!node.instances?.length;
  const base = new Quaternion().setFromEuler(euler(instanced ? undefined : node.rot));
  const pos = new Vector3(...(node.at ?? [0, 0, 0]));
  let q = base;
  if (node.joint) {
    const j = node.joint;
    const value = (j.offset ?? 0) + (j.scale ?? 1) * (drivers[j.driver] ?? 0);
    const axis = new Vector3(...j.axis).normalize();
    if (j.kind === "revolute") q = base.clone().multiply(new Quaternion().setFromAxisAngle(axis, value));
    else pos.add(axis.applyQuaternion(base.clone()).multiplyScalar(value));
  }
  return new Matrix4().compose(pos, q, new Vector3(1, 1, 1));
}

/** Every node of an assembly with its assembly-frame matrix. */
export function poses(a: Assembly, drivers: Record<string, number> = a.drivers ?? {}): Map<string, NodePose> {
  const out = new Map<string, NodePose>();
  const visit = (n: PartNode, parentM: Matrix4, parent: PartNode | null) => {
    const m = parentM.clone().multiply(nodeMatrix(n, drivers));
    out.set(n.id, { node: n, parent, matrix: m });
    for (const c of n.children ?? []) visit(c, m, n);
  };
  visit(a.root, new Matrix4(), null);
  return out;
}

/** Assembly-frame bounds of one node's own shape (all instances), or null when it has none. */
export function ownBounds(pose: NodePose): Box3 | null {
  const n = pose.node;
  if (!n.shape) return null;
  const local = shapeBounds(n.shape);
  if (!n.instances?.length) return local.clone().applyMatrix4(pose.matrix);
  const out = new Box3();
  const rot = new Quaternion().setFromEuler(euler(n.rot));
  for (const p of n.instances) {
    const m = new Matrix4().compose(new Vector3(...p), rot, new Vector3(1, 1, 1));
    out.union(local.clone().applyMatrix4(pose.matrix.clone().multiply(m)));
  }
  return out;
}

/** Assembly-frame bounds of a node and everything under it. */
export function subtreeBounds(all: Map<string, NodePose>, id: string): Box3 {
  const out = new Box3();
  const visit = (n: PartNode) => {
    const p = all.get(n.id);
    const b = p ? ownBounds(p) : null;
    if (b) out.union(b);
    for (const c of n.children ?? []) visit(c);
  };
  const start = all.get(id);
  if (start) visit(start.node);
  return out;
}

/** The two end points of a route node's path, in the assembly frame. */
export function routeEnds(pose: NodePose): [Vector3, Vector3] | null {
  const s = pose.node.shape;
  if (!s || s.kind !== "tube" || s.path.length < 2) return null;
  return [new Vector3(...s.path[0]).applyMatrix4(pose.matrix), new Vector3(...s.path[s.path.length - 1]).applyMatrix4(pose.matrix)];
}

/** Every route (cable, hose or pipe) in an assembly, with its endpoints and the parts it joins. */
export function routes(a: Assembly) {
  const all = poses(a);
  const out: { id: string; kind: string; from: string; to: string; ends: [Vector3, Vector3] | null }[] = [];
  for (const p of all.values()) {
    const r = p.node.route;
    if (!r) continue;
    let ends = routeEnds(p);
    if (!ends && p.node.children?.length) {
      // A rigid pipe run: first segment start and last segment end.
      const segs = p.node.children.filter((c) => c.shape?.kind === "cyl" && /\.S\d+$/.test(c.id));
      if (segs.length) {
        const first = all.get(segs[0].id)!;
        const last = all.get(segs[segs.length - 1].id)!;
        const half = (n: PartNode) => (n.shape && n.shape.kind === "cyl" ? n.shape.h / 2 : 0);
        ends = [new Vector3(0, -half(first.node), 0).applyMatrix4(first.matrix), new Vector3(0, half(last.node), 0).applyMatrix4(last.matrix)];
      }
    }
    out.push({ id: p.node.id, kind: r.kind, from: r.from, to: r.to, ends });
  }
  return out;
}

/** Distance from a point to a box (0 inside). */
export function distanceToBox(p: Vector3, b: Box3) {
  return b.distanceToPoint(p);
}

/** Parts connected to `id` in its assembly: through drawn routes, and the systems named by its interfaces. */
export function connectionsOf(a: Assembly, id: string) {
  const all = poses(a);
  const viaRoutes: { route: string; kind: string; other: string }[] = [];
  for (const p of all.values()) {
    const r = p.node.route;
    if (!r) continue;
    if (r.from === id || id.startsWith(`${r.from}.`)) viaRoutes.push({ route: p.node.id, kind: r.kind, other: r.to });
    else if (r.to === id || id.startsWith(`${r.to}.`)) viaRoutes.push({ route: p.node.id, kind: r.kind, other: r.from });
  }
  const node = all.get(id)?.node;
  return { routes: viaRoutes, systems: (node?.interfaces ?? []).map((i) => ({ kind: i.kind, system: i.to, note: i.note })) };
}
