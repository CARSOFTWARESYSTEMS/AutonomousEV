// What the hardware inspector shows for one picked part (H5): its kind, provenance, the model
// that drives or reads it, its specifications with their classification, what it connects to
// (drawn routes and system interfaces) and the reference classes behind its assembly. Also the
// data the 3D views need to isolate or explode it. Pure: no React and no three.js scene.
import { Matrix4, Vector3 } from "three";
import { assembly as findAssembly, locatePart, pathTo, REFERENCES, type Assembly, type PartKind, type PartNode, type V3 } from "@/data/mission-antariksh/assemblies";
import { CLASSIFICATIONS, type Classification } from "@/data/mission-antariksh/types";
import { system as systemEntry } from "@/data/mission-antariksh/systems";
import { connectionsOf, poses, subtreeBounds, type NodePose } from "./geometry";

export const PART_KIND_LABEL: Record<PartKind, string> = {
  structure: "Structure",
  panel: "Panel",
  mechanism: "Mechanism",
  motor: "Motor",
  transmission: "Transmission",
  bearing: "Bearing or guide",
  actuator: "Actuator",
  sensor: "Sensor",
  electronics: "Electronics",
  enclosure: "Enclosure",
  cable: "Cable",
  pipe: "Pipe",
  valve: "Valve",
  fitting: "Fitting",
  fastener: "Fastener",
  seal: "Seal",
  display: "Display",
  light: "Light",
  furniture: "Furniture",
  mannequin: "Test mannequin",
  safety: "Safety device",
};

const ROUTE_LABEL: Record<string, string> = { power: "Power", signal: "Signal", data: "Data", ground: "Earth", fluid: "Fluid", air: "Air" };

export interface PartInspection {
  id: string;
  name: string;
  fn: string;
  kind: string | null;
  source: Classification;
  sourceLabel: string;
  fidelity: string;
  dims: string | null;
  material: string | null;
  /** The model that drives or reads this part (its own or the nearest ancestor's). */
  model: string | null;
  specs: { label: string; value: string; source: Classification; sourceLabel: string }[];
  /** Drawn cables, hoses and pipes that start or end at this part, with the part at the other end. */
  routes: { kind: string; via: string; other: string }[];
  /** Declared interfaces to other systems. */
  systems: { kind: string; name: string }[];
  refs: { id: string; title: string; informs: string }[];
  /** Ancestors of the part (drawn as ghosts when it is isolated). */
  path: string[];
  /** Offsets (in each child's parent frame) that pull the nearest multi-part assembly apart. */
  explode: { target: string; offsets: Map<string, V3> } | null;
}

/** How far exploded parts move, as a fraction of the assembly's largest dimension. */
export const EXPLODE_SPREAD = 0.22;

const POSES = new WeakMap<Assembly, Map<string, NodePose>>();
const posesOf = (a: Assembly) => {
  let p = POSES.get(a);
  if (!p) POSES.set(a, (p = poses(a)));
  return p;
};

const partName = (a: Assembly, id: string) => {
  const p = posesOf(a).get(id)?.node;
  return p?.name ?? locatePart(id)?.part.name ?? id;
};

/**
 * Explode offsets for `target`'s children, in target's frame: each child moves away from the
 * subtree centre by EXPLODE_SPREAD of the subtree's largest dimension. Children that share the centre spread along
 * the vertical so they still separate.
 */
function explodeOffsets(a: Assembly, target: PartNode): Map<string, V3> {
  const all = posesOf(a);
  const kids = target.children ?? [];
  const tp = all.get(target.id);
  const out = new Map<string, V3>();
  if (!tp || kids.length < 2) return out;
  const inv = new Matrix4().copy(tp.matrix).invert();
  const whole = subtreeBounds(all, target.id);
  const size = whole.getSize(new Vector3());
  const spread = Math.min(1.2, Math.max(0.03, Math.max(size.x, size.y, size.z) * EXPLODE_SPREAD));
  const centre = whole.getCenter(new Vector3()).applyMatrix4(inv);
  kids.forEach((c, i) => {
    const b = subtreeBounds(all, c.id);
    if (b.isEmpty()) return;
    const d = b.getCenter(new Vector3()).applyMatrix4(inv).sub(centre);
    if (d.length() < spread * 0.05) d.set(0, i % 2 ? -1 : 1, 0).multiplyScalar(1 + Math.floor(i / 2) * 0.5);
    d.normalize().multiplyScalar(spread);
    out.set(c.id, [d.x, d.y, d.z]);
  });
  return out;
}

export function inspectPart(id: string): PartInspection | null {
  const found = locatePart(id);
  if (!found) return null;
  const a = findAssembly(found.assembly.id) ?? found.assembly;
  const part = found.part;
  const trail = pathTo(a.root, id) ?? [part];
  const ancestors = trail.slice(0, -1);
  const model = [...trail].reverse().find((n) => n.model)?.model ?? null;
  const source: Classification = part.source ?? "representative";
  const conn = connectionsOf(a, id);
  const parent = ancestors[ancestors.length - 1];
  const target = (part.children?.length ?? 0) >= 2 ? part : parent && (parent.children?.length ?? 0) >= 2 ? parent : null;
  const offsets = target ? explodeOffsets(a, target) : null;
  return {
    id,
    name: part.name,
    fn: part.fn,
    kind: part.kind ? PART_KIND_LABEL[part.kind] : null,
    source,
    sourceLabel: CLASSIFICATIONS[source].label,
    fidelity: part.fidelity ?? "Representative",
    dims: part.dims ?? null,
    material: part.material ?? null,
    model,
    specs: (part.specs ?? []).map((s) => ({ ...s, sourceLabel: CLASSIFICATIONS[s.source].label })),
    routes: conn.routes.map((r) => ({ kind: ROUTE_LABEL[r.kind] ?? r.kind, via: partName(a, r.route), other: partName(a, r.other) })),
    systems: conn.systems.map((s) => ({ kind: s.kind, name: systemEntry(s.system)?.name ?? s.system })),
    refs: (a.refs ?? []).map((r) => REFERENCES.find((x) => x.id === r)).filter((r): r is NonNullable<typeof r> => !!r).map((r) => ({ id: r.id, title: r.title, informs: r.informs })),
    path: ancestors.map((n) => n.id),
    explode: target && offsets && offsets.size >= 2 ? { target: target.id, offsets } : null,
  };
}
