// The hero's hangar set (landing page only; the Lab draws the facility as a cutaway model).
//
// The hero tours the hall from inside, so it closes what the cutaway leaves open (the front wall,
// the right gable, the roof) and dresses the floor the way a working integration hall is
// dressed: an access gallery on the left gable, a module access platform, safety barriers,
// ventilation ducts, cable trays, workbenches, tool cabinets and crated equipment.
//
// Everything here is representative set dressing: none of it is an EoI requirement, a system or
// a measured value, so none of it is pickable, listed in the registry or given a specification.
// Coordinates are the facility frame (origin at the hall's front-left corner, x along the 72 m
// front wall, z into the hall, y up), the same frame as `FACILITY`.

import { ALONG_X, box, cyl, group, part, rbox } from "@/data/mission-antariksh/assemblies/build";
import { BAS_AXIS_Z } from "@/data/mission-antariksh/assemblies/facility";
import type { PartNode, V3 } from "@/data/mission-antariksh/assemblies/types";
import { LAYOUT } from "@/lib/mission-antariksh/models/crfLayout";

const W = LAYOUT.width;
const D = LAYOUT.depth;
const H = LAYOUT.trussUnderside;
/** Underside of the roof deck, just above the purlins on the truss top chords. */
export const ROOF = H + 3.05;
const COL_X = Array.from({ length: 13 }, (_, i) => i * 6);
const COL_Z = Array.from({ length: 9 }, (_, i) => i * 6.25);

/** Facility parts the closed hall replaces or that cannot be seen from inside it. */
export const SET_HIDES = ["CRF.COLUMNS.X.CUT", "CRF.COLUMNS.Z.CUT", "CRF.WALL.FRONT.LOW", "CRF.WALL.RIGHT.LOW", "CRF.WALL.BACK", "CRF.WALL.LEFT", "CRF.WINDOW.GLASS", "CRF.WINDOW.COVERS", "CRF.PARKING"];

const steps = (from: number, to: number, pitch: number) => Array.from({ length: Math.max(2, Math.round((to - from) / pitch) + 1) }, (_, i) => from + ((to - from) * i) / Math.max(1, Math.round((to - from) / pitch)));

/** Roof-light strips: translucent sheets between the purlins, one row per bay. */
export const ROOFLIGHTS: { at: V3; size: [number, number] }[] = COL_X.slice(0, -1).flatMap((x) => [15, 35].map((z) => ({ at: [x + 3, ROOF - 0.03, z] as V3, size: [4.6, 1.6] as [number, number] })));
/** Clerestory glazing on both long walls, just inside the wall face (the hero draws each pane as daylight). */
export const WINDOWS: { at: V3; size: [number, number]; facing: 1 | -1 }[] = COL_X.slice(0, -1).flatMap((x) => [
  { at: [x + 3, 12, D + 0.47] as V3, size: [4, 1.6] as [number, number], facing: -1 as const },
  { at: [x + 3, 12, -0.47] as V3, size: [4, 1.6] as [number, number], facing: 1 as const },
]);

/** Guard rail along x or z: posts every ~1.5 m, top and knee rails, toe board. */
function railing(id: string, a: V3, b: V3, h = 1.1): PartNode {
  const alongX = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]);
  const L = alongX ? Math.abs(b[0] - a[0]) : Math.abs(b[2] - a[2]);
  const mid: V3 = [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2];
  const posts = steps(0, L, 1.5).map((t) => (alongX ? [Math.min(a[0], b[0]) + t, a[1] + h / 2, a[2]] : [a[0], a[1] + h / 2, Math.min(a[2], b[2]) + t]) as V3);
  const rail = (y: number, t: number, ht: number) => box(alongX ? L : t, ht, alongX ? t : L);
  return group(id, "Guard rail", "Edge protection.", [
    part(`${id}.POSTS`, "Posts", "Square hollow section posts.", { shape: box(0.05, h, 0.05), instances: posts, mat: "safety-yellow" }),
    part(`${id}.TOP`, "Top rail", "Hand rail.", { shape: rail(0, 0.05, 0.05), at: [mid[0], a[1] + h, mid[2]], mat: "safety-yellow" }),
    part(`${id}.KNEE`, "Knee rail", "Intermediate rail.", { shape: rail(0, 0.04, 0.04), at: [mid[0], a[1] + h * 0.5, mid[2]], mat: "safety-yellow" }),
    part(`${id}.TOE`, "Toe board", "Stops tools rolling off the edge.", { shape: rail(0, 0.02, 0.15), at: [mid[0], a[1] + 0.075, mid[2]], mat: "galvanised" }),
  ]);
}

/** Straight stair rising along `axis` in direction `dir` from `foot`, `rise` high, `w` wide (centred on the foot). */
function stair(id: string, foot: V3, rise: number, w: number, dir: 1 | -1, axis: "x" | "z" = "x"): PartNode {
  const n = Math.round(rise / 0.18);
  const r = rise / n;
  const g = 0.27;
  const run = n * g;
  const len = Math.hypot(run, rise);
  const pitch = Math.atan2(rise, run) * dir;
  // Positions are laid out along x, then turned onto z when the stair runs along z.
  const at = (along: number, y: number, across: number): V3 => (axis === "x" ? [foot[0] + along, y, foot[2] + across] : [foot[0] + across, y, foot[2] + along]);
  const size = (l: number, h: number, t: number) => (axis === "x" ? box(l, h, t) : box(t, h, l));
  const rot: V3 = axis === "x" ? [0, 0, pitch] : [-pitch, 0, 0];
  const mid = (dir * run) / 2;
  const cy = foot[1] + rise / 2;
  return group(id, "Access stair", "Steel stair with chequer-plate treads and hand rails.", [
    part(`${id}.STRINGERS`, "Stringers", "Channel stringers.", { shape: size(len, 0.25, 0.06), instances: [at(mid, cy - 0.1, -w / 2), at(mid, cy - 0.1, w / 2)], rot, mat: "mild-steel" }),
    part(`${id}.TREADS`, "Treads", "Chequer-plate treads.", { shape: size(g + 0.02, 0.04, w), instances: Array.from({ length: n }, (_, i) => at(dir * g * (i + 0.5), foot[1] + r * (i + 1) - 0.02, 0)), mat: "brushed-steel" }),
    part(`${id}.RAILS`, "Hand rails", "Both sides.", { shape: size(len, 0.045, 0.045), instances: [at(mid, cy + 0.95, -w / 2 - 0.03), at(mid, cy + 0.95, w / 2 + 0.03)], rot, mat: "safety-yellow" }),
    part(`${id}.STANDARDS`, "Rail standards", "Carry the hand rails.", { shape: box(0.045, 1.0, 0.045), instances: [0.15, 0.5, 0.85].flatMap((t) => [-1, 1].map((s) => at(dir * run * t, foot[1] + rise * t + 0.5, s * (w / 2 + 0.03)))), mat: "safety-yellow" }),
  ]);
}

/** Run of a stair of the given rise (as `stair` builds it). */
const stairRun = (rise: number) => Math.round(rise / 0.18) * 0.27;

/** Heavy-vehicle door openings on the front wall (x from, x to; 6 m high). */
const DOORS = LAYOUT.doors.filter((d) => d.kind === "heavy-vehicle").map((d) => [d.at - d.width / 2, d.at + d.width / 2, d.height] as const);

/** The building envelope the cutaway leaves out: full front wall and right gable, upper walls, roof deck, front columns. */
function envelope(): PartNode {
  const top = ROOF + 0.2;
  // Front wall: full-height panels between the doors, lintel panels above them.
  const edges = [-0.7, ...DOORS.flatMap(([a, b]) => [a, b]), W + 0.7];
  const panels: [number, number][] = [];
  for (let i = 0; i < edges.length; i += 2) panels.push([edges[i], edges[i + 1]]);
  const doorH = DOORS[0][2];
  return group("SET.ENVELOPE", "Building envelope (closed hall)", "Walls and roof as built: the hero tours the hall from inside.", [
    ...panels.map(([a, b], i) => part(`SET.WALL.FRONT.${i}`, "Front wall", "Insulated wall panels.", { shape: box(b - a, top, 0.2), at: [(a + b) / 2, top / 2, -0.6], mat: "wall-panel" })),
    part("SET.WALL.FRONT.LINTELS", "Front wall above the doors", "Insulated wall panels.", { shape: box(DOORS[0][1] - DOORS[0][0], top - doorH, 0.2), instances: DOORS.map(([a, b]) => [(a + b) / 2, (top + doorH) / 2, -0.6] as V3), mat: "wall-panel" }),
    part("SET.SHUTTERS", "Rolling shutter curtains (closed)", "Slatted curtains of the heavy-vehicle doors.", { shape: box(DOORS[0][1] - DOORS[0][0] - 0.3, doorH, 0.06), instances: DOORS.map(([a, b]) => [(a + b) / 2, doorH / 2, -0.45] as V3), mat: "galvanised" }),
    part("SET.SHUTTERS.SLATS", "Shutter slat joints", "Interlocking slat lines.", { shape: box(DOORS[0][1] - DOORS[0][0] - 0.3, 0.025, 0.02), instances: DOORS.flatMap(([a, b]) => steps(0.15, doorH - 0.15, 0.25).map((y) => [(a + b) / 2, y, -0.41] as V3)), mat: "mild-steel" }),
    part("SET.SHUTTERS.BOTTOM", "Shutter bottom bars", "Weighted bottom rail with seal.", { shape: box(DOORS[0][1] - DOORS[0][0] - 0.3, 0.1, 0.1), instances: DOORS.map(([a, b]) => [(a + b) / 2, 0.05, -0.43] as V3), mat: "safety-yellow" }),
    part("SET.WALL.RIGHT", "Right gable", "Insulated wall panels.", { shape: box(0.2, top, D + 1.4), at: [W + 0.6, top / 2, D / 2], mat: "wall-panel" }),
    part("SET.WALL.BACK", "Back wall", "Insulated wall panels.", { shape: box(W + 1.4, top, 0.2), at: [W / 2, top / 2, D + 0.6], mat: "wall-panel" }),
    part("SET.WALL.LEFT", "Left gable", "Insulated wall panels.", { shape: box(0.2, top, D + 1.4), at: [-0.6, top / 2, D / 2], mat: "wall-panel" }),
    part("SET.WINDOWS.FRAMES.H", "Clerestory frames (rails)", "Window heads and sills on both long walls.", { shape: box(4.2, 0.1, 0.12), instances: WINDOWS.flatMap((w) => [-1, 1].map((s) => [w.at[0], w.at[1] + (s * (w.size[1] + 0.1)) / 2, w.at[2] + w.facing * 0.03] as V3)), mat: "dark-anodised" }),
    part("SET.WINDOWS.FRAMES.V", "Clerestory frames (mullions)", "Jambs and a centre mullion.", { shape: box(0.08, 1.7, 0.12), instances: WINDOWS.flatMap((w) => [-2.06, 0, 2.06].map((dx) => [w.at[0] + dx, w.at[1], w.at[2] + w.facing * 0.03] as V3)), mat: "dark-anodised" }),
    part("SET.DADO", "Dado band", "Painted impact band along the foot of the back wall.", { shape: box(W + 1.0, 1.2, 0.04), at: [W / 2, 0.6, D + 0.48], mat: "machine-paint" }),
    part("SET.DADO.GABLES", "Dado band (gables)", "Painted impact band.", { shape: box(0.04, 1.2, D + 1.0), instances: [[-0.48, 0.6, D / 2], [W + 0.48, 0.6, D / 2]], mat: "machine-paint" }),
    part("SET.ROOF", "Roof deck", "Insulated roof deck on the purlins (liner panels below).", { shape: box(W + 1.4, 0.15, D + 1.4), at: [W / 2, ROOF + 0.075, D / 2], mat: "wall-panel" }),
    part("SET.COLUMNS.FRONT.FLANGE", "Front-wall column flanges", "Portal-frame columns on the front wall line.", { shape: box(0.6, H, 0.04), instances: COL_X.flatMap((x) => [[x, H / 2, -0.02] as V3, [x, H / 2, -0.58] as V3]), mat: "mild-steel" }),
    part("SET.COLUMNS.FRONT.WEB", "Front-wall column webs", "Portal-frame columns.", { shape: box(0.025, H, 0.54), instances: COL_X.map((x) => [x, H / 2, -0.3] as V3), mat: "mild-steel" }),
    part("SET.COLUMNS.RIGHT.FLANGE", "Right-gable column flanges", "Gable columns.", { shape: box(0.03, H, 0.5), instances: COL_Z.slice(1, -1).flatMap((z) => [[W + 0.04, H / 2, z] as V3, [W + 0.56, H / 2, z] as V3]), mat: "mild-steel" }),
    part("SET.COLUMNS.RIGHT.WEB", "Right-gable column webs", "Gable columns.", { shape: box(0.5, H, 0.02), instances: COL_Z.slice(1, -1).map((z) => [W + 0.3, H / 2, z] as V3), mat: "mild-steel" }),
  ]);
}

/** Columns under the crane runway beams (the facility model shows the beams only). */
function craneColumns(): PartNode {
  const zs = [LAYOUT.aimZone.z - 0.5, LAYOUT.aimZone.z + LAYOUT.aimZone.d + 0.5];
  const xs = [4, 14, 24, 34, 44];
  const h = 12.2;
  return group("SET.RUNWAY", "Crane runway columns", "Carry the runway beams to the floor (representative).", [
    part("SET.RUNWAY.COLUMNS", "Runway columns", "Built-up steel columns.", { shape: box(0.4, h, 0.4), instances: zs.flatMap((z) => xs.map((x) => [x, h / 2, z] as V3)), mat: "safety-yellow" }),
    part("SET.RUNWAY.BASES", "Column bases", "Base plates on the slab.", { shape: box(0.7, 0.04, 0.7), instances: zs.flatMap((z) => xs.map((x) => [x, 0.02, z] as V3)), mat: "mild-steel" }),
    part("SET.RUNWAY.KNEES", "Knee braces", "Brace the beam to each column.", { shape: box(0.12, 1.6, 0.12), instances: zs.flatMap((z) => xs.flatMap((x) => [-1, 1].map((s) => [x + s * 0.55, h - 0.55, z] as V3))), rot: [0, 0, 0.6], mat: "safety-yellow" }),
  ]);
}

/** Access gallery along the left gable at 6 m, with its stair to the floor. */
function gallery(): PartNode {
  const y = 6.0;
  const z0 = 12;
  const z1 = 34;
  const x = 1.45;
  const zs = steps(z0, z1, 5.5);
  return group("SET.GALLERY", "Access gallery", "Grated walkway along the left gable for overhead access and observation.", [
    part("SET.GALLERY.DECK", "Grating deck", "Open steel grating.", { shape: box(2.5, 0.06, z1 - z0), at: [x, y - 0.03, (z0 + z1) / 2], mat: "galvanised" }),
    part("SET.GALLERY.BEAMS", "Edge beams", "Carry the deck.", { shape: box(0.18, 0.36, z1 - z0), instances: [[0.25, y - 0.24, (z0 + z1) / 2], [2.65, y - 0.24, (z0 + z1) / 2]], mat: "mild-steel" }),
    part("SET.GALLERY.JOISTS", "Cross joists", "Between the edge beams.", { shape: box(2.4, 0.2, 0.12), instances: steps(z0, z1, 1.4).map((z) => [x, y - 0.16, z] as V3), mat: "mild-steel" }),
    part("SET.GALLERY.POSTS", "Gallery columns", "Carry the gallery to the floor.", { shape: box(0.2, y - 0.4, 0.2), instances: zs.map((z) => [2.6, (y - 0.4) / 2, z] as V3), mat: "mild-steel" }),
    part("SET.GALLERY.BASE", "Column bases", "Base plates.", { shape: box(0.4, 0.03, 0.4), instances: zs.map((z) => [2.6, 0.015, z] as V3), mat: "mild-steel" }),
    railing("SET.GALLERY.RAIL", [2.85, y, z0], [2.85, y, z1]),
    railing("SET.GALLERY.END", [0.1, y, z1 - 0.05], [2.85, y, z1 - 0.05]),
    stair("SET.GALLERY.STAIR", [x, 0, z0 - stairRun(y)], y, 1.0, 1, "z"),
  ]);
}

/** Integration platform along the station-module line, with stairs at both ends. */
function modulePlatform(): PartNode {
  const y = 2.05;
  const z = BAS_AXIS_Z - 3.25;
  const x0 = 10.5;
  const x1 = 29.5;
  return group("SET.PLATFORM", "Module access platform", "Grated platform beside the station modules: access to hatches and panels.", [
    part("SET.PLATFORM.DECK", "Grating deck", "Open steel grating.", { shape: box(x1 - x0, 0.06, 1.2), at: [(x0 + x1) / 2, y - 0.03, z], mat: "galvanised" }),
    part("SET.PLATFORM.BEAMS", "Edge beams", "Carry the deck.", { shape: box(x1 - x0, 0.22, 0.12), instances: [[(x0 + x1) / 2, y - 0.17, z - 0.58], [(x0 + x1) / 2, y - 0.17, z + 0.58]], mat: "mild-steel" }),
    part("SET.PLATFORM.LEGS", "Legs", "Square hollow section legs on levelling feet.", { shape: box(0.1, y - 0.28, 0.1), instances: steps(x0 + 0.2, x1 - 0.2, 3).flatMap((x) => [[x, (y - 0.28) / 2, z - 0.55], [x, (y - 0.28) / 2, z + 0.55]] as V3[]), mat: "galvanised" }),
    part("SET.PLATFORM.BRACES", "Cross braces", "Sway bracing between the legs.", { shape: box(0.05, 0.05, 1.35), instances: steps(x0 + 0.2, x1 - 0.2, 3).map((x) => [x, y * 0.45, z] as V3), rot: [0.85, 0, 0], mat: "galvanised" }),
    railing("SET.PLATFORM.RAIL", [x0, y, z - 0.6], [x1, y, z - 0.6]),
    stair("SET.PLATFORM.STAIR.A", [x0 - 0.05 - stairRun(y), 0, z], y, 1.0, 1),
    stair("SET.PLATFORM.STAIR.B", [x1 + 0.05 + stairRun(y), 0, z], y, 1.0, -1),
  ]);
}

/** Ventilation ducts under the roof, cable trays on the walls. */
function services(): PartNode {
  const ductY = 16.95;
  return group("SET.SERVICES", "Building services", "Supply-air ducts with diffusers; cable trays along the walls.", [
    part("SET.DUCTS", "Supply-air ducts", "Spiral-seam ducts running the length of the hall.", { shape: cyl(0.5, W - 6, undefined, 40), instances: [[W / 2, ductY, 9], [W / 2, ductY, 26]], rot: ALONG_X, mat: "galvanised" }),
    part("SET.DUCTS.BANDS", "Duct joint bands", "Flanged joints every 6 m.", { shape: cyl(0.53, 0.06, undefined, 40), instances: [9, 26].flatMap((z) => steps(6, W - 6, 6).map((x) => [x, ductY, z] as V3)), rot: ALONG_X, mat: "galvanised" }),
    part("SET.DUCTS.DIFFUSERS", "Diffusers", "Drop nozzles.", { shape: cyl(0.16, 0.5, 0.22, 24), instances: [9, 26].flatMap((z) => steps(9, W - 9, 6).map((x) => [x, ductY - 0.7, z] as V3)), mat: "galvanised" }),
    part("SET.DUCTS.HANGERS", "Duct hangers", "Hang the ducts from the trusses.", { shape: box(0.03, H - ductY - 0.5, 0.03), instances: [9, 26].flatMap((z) => COL_X.slice(1, -1).map((x) => [x, (H + ductY + 0.5) / 2, z] as V3)), mat: "galvanised" }),
    part("SET.TRAYS", "Cable trays", "Ladder trays along the back wall and left gable.", { shape: box(W - 2, 0.1, 0.45), instances: [[W / 2, 8.6, D - 0.2]], mat: "galvanised" }),
    part("SET.TRAYS.LEFT", "Cable trays (left gable)", "Ladder tray.", { shape: box(0.45, 0.1, D - 2), at: [0.2, 8.6, D / 2], mat: "galvanised" }),
    part("SET.TRAYS.CABLES", "Cables in the trays", "Power and data.", { shape: box(W - 2.2, 0.05, 0.32), at: [W / 2, 8.66, D - 0.2], mat: "cable" }),
  ]);
}

/** Barriers along the analog-infrastructure zone's front and right edges, with walk-through gaps. */
function barriers(): PartNode {
  const z = LAYOUT.aimZone.z - 1.1;
  const x = LAYOUT.aimZone.x + LAYOUT.aimZone.w + 0.4;
  return group("SET.BARRIERS", "Zone barriers", "Guard rails at the edge of the analog infrastructure zone.", [
    railing("SET.BARRIERS.A", [7, 0, z], [16, 0, z], 1.0),
    railing("SET.BARRIERS.B", [19, 0, z], [31, 0, z], 1.0),
    railing("SET.BARRIERS.C", [x, 0, 8], [x, 0, 17], 1.0),
    railing("SET.BARRIERS.D", [x, 0, 21], [x, 0, 29.5], 1.0),
  ]);
}

/** Workshop equipment along the right gable and near the front doors. */
function workshop(): PartNode {
  const wx = W - 1.0;
  return group("SET.WORKSHOP", "Workshop equipment", "Benches, tool cabinets, crated equipment and gas cylinders.", [
    part("SET.BENCH.TOPS", "Workbench tops", "Steel-topped benches.", { shape: rbox(0.8, 0.05, 2.4, 0.01), instances: [[wx, 0.92, 33], [wx, 0.92, 36]], mat: "brushed-steel" }),
    part("SET.BENCH.FRAMES", "Workbench frames", "Welded frames with shelves.", { shape: box(0.72, 0.04, 2.3), instances: [[wx, 0.2, 33], [wx, 0.2, 36]], mat: "machine-paint" }),
    part("SET.BENCH.LEGS", "Workbench legs", "Square tube legs.", { shape: box(0.05, 0.9, 0.05), instances: [33, 36].flatMap((z) => [[-0.34, -1.12], [0.34, -1.12], [-0.34, 1.12], [0.34, 1.12]].map(([dx, dz]) => [wx + dx, 0.45, z + dz] as V3)), mat: "machine-paint" }),
    part("SET.CABINETS", "Rolling tool cabinets", "Drawer cabinets on castors.", { shape: rbox(0.7, 1.05, 0.5, 0.02), instances: [[wx + 0.1, 0.6, 30.2], [wx + 0.1, 0.6, 39], [45.5, 0.6, 4.2]], mat: "safety-red" }),
    part("SET.CABINETS.DRAWERS", "Drawer fronts", "Drawer lines.", { shape: box(0.62, 0.012, 0.02), instances: [[wx + 0.1, 30.2], [wx + 0.1, 39]].flatMap(([x, z]) => [0.35, 0.5, 0.65, 0.8, 0.95].map((y) => [x - 0.0, y, z + 0.26] as V3)), mat: "brushed-steel" }),
    part("SET.CRATES", "Crated equipment", "Timber transport crates on pallets.", { shape: rbox(1.6, 1.2, 1.2, 0.02), instances: [[64.5, 0.72, 2.4], [66.4, 0.72, 2.4], [65.4, 1.94, 2.4], [6.0, 0.72, 2.6]], mat: "wood" }),
    part("SET.PALLETS", "Pallets", "Timber pallets.", { shape: box(1.7, 0.12, 1.25), instances: [[64.5, 0.06, 2.4], [66.4, 0.06, 2.4], [6.0, 0.06, 2.6]], mat: "wood" }),
    part("SET.RACKING", "Equipment cabinets", "Grey electrical and instrument cabinets under the gallery.", { shape: rbox(0.8, 2.1, 0.6, 0.02), instances: [16, 17, 22, 23, 24].map((z) => [0.55, 1.05, z] as V3), mat: "machine-paint" }),
    part("SET.RACKING.DOORS", "Cabinet doors", "Vented doors.", { shape: box(0.02, 1.9, 0.52), instances: [16, 17, 22, 23, 24].map((z) => [0.96, 1.05, z] as V3), mat: "plastic-grey" }),
    part("SET.CYLINDERS", "Gas cylinders", "Inert-gas and compressed-air cylinders in their cage.", { shape: cyl(0.115, 1.5, undefined, 20), instances: [[wx + 0.2, 0.75, 43], [wx - 0.1, 0.75, 43], [wx + 0.2, 0.75, 43.3], [wx - 0.1, 0.75, 43.3]], mat: "safety-yellow" }),
    part("SET.CYLINDERS.RAIL", "Cylinder restraint rail", "Wall rail with chains.", { shape: box(0.06, 0.06, 1.0), instances: [[wx + 0.45, 1.1, 43.15], [wx + 0.45, 0.5, 43.15]], mat: "galvanised" }),
  ]);
}

/** Ceilings over the support rooms (the room models leave them open for the Lab's top-down views). */
function roomCeilings(): PartNode {
  const rooms = LAYOUT.rooms.filter((r) => r.id !== "SI-05").map((r) => ({ ...r, h: r.h ?? 3.5 }));
  return group("SET.CEILINGS", "Room ceilings", "Roof decks over the support rooms, with rooftop air-handling units (representative).", [
    ...rooms.map((r) => part(`SET.CEILING.${r.id}`, `${r.name} ceiling`, "Roof deck of the room.", { shape: box(r.w + 0.1, 0.14, r.d + 0.1), at: [r.x + r.w / 2, r.h + 0.07, r.z + r.d / 2], mat: "machine-paint" })),
    part("SET.CEILINGS.LIGHTS", "Ceiling light panels", "Flat LED panels under each room ceiling.", { shape: box(1.2, 0.02, 0.6), instances: rooms.flatMap((r) => [0.3, 0.7].flatMap((fx) => [0.3, 0.7].map((fz) => [r.x + r.w * fx, r.h - 0.01, r.z + r.d * fz] as V3))), mat: "led" }),
    part("SET.CEILINGS.UNITS", "Rooftop air-handling units", "Room ventilation units on the roof decks.", { shape: rbox(1.6, 0.9, 1.1, 0.04), instances: rooms.map((r) => [r.x + r.w * 0.7, r.h + 0.6, r.z + r.d * 0.35] as V3), mat: "machine-paint" }),
    part("SET.CEILINGS.UNITS.FANS", "Unit fan grilles", "Fan outlets on top of each unit.", { shape: cyl(0.32, 0.04, undefined, 24), instances: rooms.map((r) => [r.x + r.w * 0.7, r.h + 1.07, r.z + r.d * 0.35] as V3), mat: "dark-anodised" }),
  ]);
}

export const HANGAR_SET: PartNode = group("SET", "Hangar set (hero)", "Representative set dressing for the hero tour.", [envelope(), craneColumns(), gallery(), modulePlatform(), services(), barriers(), workshop(), roomCeilings()]);

/** Subtrees that only receive shadows: the envelope, high services and room ceilings would only darken the hall. */
export const SET_NO_SHADOW = ["SET.ENVELOPE", "SET.SERVICES", "SET.CEILINGS"];
