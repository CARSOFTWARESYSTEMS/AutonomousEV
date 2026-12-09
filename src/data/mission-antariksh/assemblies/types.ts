// Engineering assemblies: hierarchical, dimensioned component trees that the 3D renderer draws,
// the exploded view moves, the inspector describes and the hardware registry documents.
// Units: metres; y up; each assembly's origin is the centre of its floor footprint.
import type { Classification } from "../types";

export type V3 = [number, number, number];

export type Shape =
  | { kind: "box"; size: V3 }
  /** Cylinder along local Y. rTop defaults to r. */
  | { kind: "cyl"; r: number; rTop?: number; h: number; open?: boolean; seg?: number }
  | { kind: "sphere"; r: number; /** Polar extent 0–1 (1 = full sphere, 0.5 = hemisphere). */ cap?: number; seg?: number }
  | { kind: "torus"; R: number; r: number; arc?: number }
  /** Revolved profile of [radius, y] points about local Y. */
  | { kind: "lathe"; profile: [number, number][]; seg?: number }
  /** Tube through points. */
  | { kind: "tube"; path: V3[]; r: number }
  | { kind: "plane"; size: [number, number] }
  /** Box with rounded edges and corners (radius r): machined, moulded and sheet-metal parts. */
  | { kind: "rbox"; size: V3; r: number; seg?: number }
  /**
   * A closed 2D profile (x, y) extruded along local Z by `depth`, centred on z = 0. `bevel` rounds
   * the extruded edges; `holes` cut through (bolt holes, lightening holes). For sections such as
   * I-beams, channels, hooks, brackets and petals.
   */
  | { kind: "extrude"; profile: [number, number][]; depth: number; bevel?: number; holes?: [number, number][][] };

export type MaterialId =
  | "white-paint"
  | "thermal-blanket"
  | "aluminium"
  | "brushed-steel"
  | "mild-steel"
  | "dark-anodised"
  | "gold-foil"
  | "glass"
  | "visor"
  | "rubber"
  | "pcb"
  | "copper"
  | "fabric-white"
  | "fabric-orange"
  | "concrete"
  | "epoxy-floor"
  | "water"
  | "solar-cell"
  | "safety-yellow"
  | "safety-red"
  | "screen"
  | "plastic-grey"
  | "plastic-dark"
  | "carbon"
  | "granite"
  | "led"
  | "cladding"
  /** Light insulated wall panels (the hero's closed hall; 1 m panel joints). */
  | "wall-panel"
  | "wood"
  | "cushion"
  /** Micrometeoroid-shield panels on station-module exteriors (bolted, square). */
  | "mmod"
  /** Silver multi-layer insulation. */
  | "silver-foil"
  /** Ablative heat-shield finish (visual only). */
  | "ablative"
  /** Radiator face sheets with flow tubes. */
  | "radiator"
  /** Painted grey cast iron (pump casings, bearing frames, gear-unit housings). */
  | "cast-iron"
  /** Light-grey machine enamel (motor frames, cabinets, guards). */
  | "machine-paint"
  /** Austenitic stainless steel (shafts, sensor bodies, fittings). */
  | "stainless"
  /** Hot-dip galvanised steel (cable trays, supports, strut channel). */
  | "galvanised"
  /** Black cable jacket. */
  | "cable"
  /** Grey-blue cable jacket for signal and data cables. */
  | "cable-signal"
  /** Rubber hose and flexible conduit. */
  | "hose"
  /** Brass and bronze (gauge sockets, valve stems, bushings). */
  | "brass";

export type Fidelity = "EoI envelope" | "Representative" | "Symbolic";

/**
 * What a node physically is. Used by the inspector, the connectivity checks and the detail
 * levels; it does not change how the node is drawn.
 */
export type PartKind =
  | "structure"
  | "panel"
  | "mechanism"
  | "motor"
  | "transmission"
  | "bearing"
  | "actuator"
  | "sensor"
  | "electronics"
  | "enclosure"
  | "cable"
  | "pipe"
  | "valve"
  | "fitting"
  | "fastener"
  | "seal"
  | "display"
  | "light"
  | "furniture"
  | "mannequin"
  | "safety";

/** The physical medium of a drawn route. */
export type RouteKind = "power" | "signal" | "data" | "ground" | "fluid" | "air";

/**
 * A drawn cable, hose or pipe between two parts (IDs within the same assembly). The node's own
 * shape is the route; its first and last path points must lie on the two parts (checked by tests).
 */
export interface Route {
  kind: RouteKind;
  from: string;
  to: string;
}

/** A named engineering value on a part, with its provenance. Never a rating unless the source states one. */
export interface PartSpec {
  label: string;
  value: string;
  source: Classification;
}

/**
 * Detail levels (decision HD5): 1 equipment and major assemblies, 2 subsystem construction,
 * 3 component inspection (fasteners, connectors, internal construction). Undefined = always drawn.
 * Scenes draw up to their own level; a selected or isolated subtree is always drawn in full.
 */
export type DetailLevel = 1 | 2 | 3;

export interface PartInterface {
  kind: "Mechanical" | "Electrical" | "Data" | "Fluid" | "Thermal";
  direction: "in" | "out" | "both";
  to: string;
  note?: string;
}

export interface Joint {
  kind: "revolute" | "prismatic";
  axis: V3;
  /** Key in the drivers record supplied by a simulation; value in rad or m. */
  driver: string;
  /** Joint value = offset + scale × driver (defaults 0 and 1). */
  offset?: number;
  scale?: number;
}

export interface PartNode {
  id: string;
  name: string;
  /** Functional purpose. */
  fn: string;
  shape?: Shape;
  at?: V3;
  rot?: V3;
  mat?: MaterialId;
  /** Exploded-view offset (local frame) at full explosion. */
  explode?: V3;
  /** Repeat the shape at these local positions (fasteners, rungs, racks). */
  instances?: V3[];
  dims?: string;
  /** Material description for the inspector; "Not specified in EoI" when unknown. */
  material?: string;
  interfaces?: PartInterface[];
  states?: string[];
  model?: string;
  sensors?: string[];
  failures?: string[];
  maintenance?: string;
  fidelity?: Fidelity;
  source?: Classification;
  joint?: Joint;
  /** Hidden in the default view (internal elements shown in cutaway/isolation). */
  internal?: boolean;
  /** What the node physically is (inspector, connectivity checks). */
  kind?: PartKind;
  /** A construction feature (bolt heads, seams, louvres, fins), not a separately modelled component. */
  feature?: boolean;
  /** Lowest scene detail level at which this node is drawn (see DetailLevel). */
  detail?: DetailLevel;
  /** Engineering values on this part, each classified. */
  specs?: PartSpec[];
  /** Present when the node is a drawn cable, hose or pipe between two parts. */
  route?: Route;
  children?: PartNode[];
}

export interface Assembly {
  id: string;
  system: string;
  name: string;
  root: PartNode;
  /** Default camera: look-at target, distance, azimuth and elevation (degrees). */
  view: { target: V3; distance: number; az: number; el: number };
  /** Joint drivers at rest. */
  drivers?: Record<string, number>;
  notes: string[];
  /** Reference records (references.ts) that informed this assembly's construction. */
  refs?: string[];
}

/** Walk every node, depth first, with its depth (0 = root). */
export function walk(node: PartNode, visit: (n: PartNode, depth: number, parent: PartNode | null) => void, depth = 0, parent: PartNode | null = null) {
  visit(node, depth, parent);
  for (const c of node.children ?? []) walk(c, visit, depth + 1, node);
}

export function findPart(node: PartNode, id: string): PartNode | null {
  if (node.id === id) return node;
  for (const c of node.children ?? []) {
    const f = findPart(c, id);
    if (f) return f;
  }
  return null;
}

export function pathTo(node: PartNode, id: string, trail: PartNode[] = []): PartNode[] | null {
  const next = [...trail, node];
  if (node.id === id) return next;
  for (const c of node.children ?? []) {
    const p = pathTo(c, id, next);
    if (p) return p;
  }
  return null;
}

export function countParts(node: PartNode) {
  let n = 0;
  walk(node, (p) => (n += Math.max(1, p.instances?.length ?? 1)));
  return n;
}
