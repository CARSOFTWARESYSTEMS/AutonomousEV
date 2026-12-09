// The Closed Roof Facility structure, generated from the tested layout (M-CRF-LAYOUT) so the 3D
// hangar and the requirement checks can never disagree. Facility frame: origin at the inside
// face of the front-left corner; x along the 72 m front wall, z inward, y up.
import { BAS_AXIS_Y, BAS_AXIS_Z, LAYOUT } from "@/lib/mission-antariksh/models/crfLayout";
import type { Assembly, PartNode, V3 } from "./types";
import { ALONG_Z, box, cyl, group, hex, part, rbox, torus } from "./build";

const L = LAYOUT;
const W = L.width;
const D = L.depth;
const H = L.trussUnderside;
const COL_X = Array.from({ length: 13 }, (_, i) => i * 6);
const COL_Z = Array.from({ length: 9 }, (_, i) => i * 6.25);

/** World position of a door's centre on its wall. */
export function doorCentre(d: (typeof L.doors)[number]): V3 {
  switch (d.wall) {
    case "front":
      return [d.at, d.height / 2, 0];
    case "back":
      return [d.at, d.height / 2, D];
    case "left":
      return [0, d.height / 2, d.at];
    default:
      return [W, d.height / 2, d.at];
  }
}

const zoneLine = (id: string, name: string, fn: string, r: { x: number; z: number; w: number; d: number }, mat: "safety-yellow" | "white-paint", t = 0.12): PartNode =>
  group(id, name, fn, [
    part(`${id}.X`, `${name} (along x)`, fn, { shape: box(r.w, 0.012, t), instances: [[r.x + r.w / 2, 0.012, r.z], [r.x + r.w / 2, 0.012, r.z + r.d]], mat }),
    part(`${id}.Z`, `${name} (along z)`, fn, { shape: box(t, 0.012, r.d), instances: [[r.x, 0.012, r.z + r.d / 2], [r.x + r.w, 0.012, r.z + r.d / 2]], mat }),
  ], { dims: `${r.w} m × ${r.d} m` });

export const FACILITY: Assembly = {
  id: "facility",
  system: "closed-roof-facility",
  name: "Closed Roof Facility (CRF) — conceptual engineering layout",
  view: { target: [W / 2, 4, D / 2], distance: 95, az: 35, el: 32 },
  drivers: { blackout: 0, doors: 1 },
  notes: [
    "Generated from the tested layout model (crfLayout.ts): 72 × 50 m, 3,600 m²; fans' underside 15.5 m; trusses 18 m; 4 m corridor; AIM zone 36 × 24 m = 864 m².",
    "Conceptual engineering layout pending HSFC's reference drawing (RFP-CRF-02). Roof cladding and the near walls are cut away in 3D views.",
  ],
  root: group("CRF", "Closed Roof Facility (CRF)", "One integrated facility housing every module, system and support room.", [
    group("CRF.STRUCT", "Building structure", "CRF-01: rectangular hangar with heavy-duty concrete floor.", [
      part("CRF.FLOOR", "Heavy-duty concrete floor", "Carries modules, the NBS water load and vehicle traffic; epoxy-sealed wearing surface.", { shape: box(W, 0.3, D), at: [W / 2, -0.15, D / 2], mat: "epoxy-floor", dims: `${W} × ${D} m = ${W * D} m² (CRF-02)`, fidelity: "EoI envelope", source: "eoi", material: "Reinforced concrete (thickness to be designed)" }),
      group("CRF.COLUMNS.X", "Columns (long walls)", "Portal-frame columns on the wall line keep the internal area clear (I-sections, representative). Front-wall columns are cut away above 2.4 m with the wall.", [
        part("CRF.COLUMNS.X.FLANGE", "Column flanges", "Carry bending from wind and crane loads.", { shape: box(0.6, H, 0.04), instances: COL_X.flatMap((x) => [[x, H / 2, D + 0.02] as V3, [x, H / 2, D + 0.58] as V3]), mat: "mild-steel" }),
        part("CRF.COLUMNS.X.WEB", "Column webs", "Carry shear between the flanges.", { shape: box(0.025, H, 0.54), instances: COL_X.map((x) => [x, H / 2, D + 0.3] as V3), mat: "mild-steel" }),
        part("CRF.COLUMNS.X.CUT", "Front-wall columns (cut away above 2.4 m)", "Shown as stubs in the cutaway.", { shape: box(0.6, 2.4, 0.6), instances: COL_X.map((x) => [x, 1.2, -0.3] as V3), mat: "mild-steel" }),
        part("CRF.COLUMNS.X.BASE", "Column base plates", "Anchor each column to its foundation.", { shape: box(0.9, 0.05, 0.9), instances: COL_X.flatMap((x) => [[x, 0.025, -0.3] as V3, [x, 0.025, D + 0.3] as V3]), mat: "mild-steel" }),
        part("CRF.COLUMNS.X.ANCHORS", "Anchor-bolt nuts (×4 per column)", "Hold each base plate to its cast-in anchor bolts.", { shape: hex(0.07, 0.05), instances: COL_X.flatMap((x) => [-0.3, D + 0.3].flatMap((z) => [[-0.33, -0.33], [0.33, -0.33], [-0.33, 0.33], [0.33, 0.33]].map(([dx, dz]) => [x + dx, 0.075, z + dz] as V3))), mat: "brushed-steel" }),
      ]),
      group("CRF.COLUMNS.Z", "Columns (gable walls)", "Gable columns (I-sections, representative). Right-gable columns are cut away above 2.4 m with the wall.", [
        part("CRF.COLUMNS.Z.FLANGE", "Gable column flanges", "Carry wind on the gables.", { shape: box(0.03, H, 0.5), instances: COL_Z.slice(1, -1).flatMap((z) => [[-0.04, H / 2, z] as V3, [-0.56, H / 2, z] as V3]), mat: "mild-steel" }),
        part("CRF.COLUMNS.Z.WEB", "Gable column webs", "Carry shear.", { shape: box(0.5, H, 0.02), instances: COL_Z.slice(1, -1).map((z) => [-0.3, H / 2, z] as V3), mat: "mild-steel" }),
        part("CRF.COLUMNS.Z.CUT", "Right-gable columns (cut away above 2.4 m)", "Shown as stubs in the cutaway.", { shape: box(0.5, 2.4, 0.5), instances: COL_Z.slice(1, -1).map((z) => [W + 0.3, 1.2, z] as V3), mat: "mild-steel" }),
      ]),
      part("CRF.TRUSS.TOP", "Roof truss top chords", "Primary roof trusses spanning 50 m.", { shape: box(0.35, 0.35, D + 1.2), instances: COL_X.map((x) => [x, H + 2.6, D / 2] as V3), mat: "mild-steel" }),
      part("CRF.TRUSS.BOTTOM", "Roof truss bottom chords", "Truss underside at 18 m.", { shape: box(0.3, 0.3, D + 1.2), instances: COL_X.map((x) => [x, H, D / 2] as V3), mat: "mild-steel", dims: "Underside 18.0 m (representative)" }),
      part("CRF.TRUSS.WEB", "Truss web members", "Verticals between the chords.", { shape: box(0.15, 2.6, 0.15), instances: COL_X.flatMap((x) => Array.from({ length: 11 }, (_, k) => [x, H + 1.3, (k * D) / 10] as V3)), mat: "mild-steel" }),
      part("CRF.TRUSS.DIAG.A", "Truss diagonals", "Triangulate each truss bay (Pratt pattern, representative).", { shape: box(0.12, 0.12, Math.hypot(D / 10, 2.6)), instances: COL_X.flatMap((x) => Array.from({ length: 5 }, (_, k) => [x, H + 1.3, ((2 * k + 0.5) * D) / 10] as V3)), rot: [Math.atan2(2.6, D / 10), 0, 0], mat: "mild-steel" }),
      part("CRF.TRUSS.DIAG.B", "Truss diagonals (opposite hand)", "Triangulate the alternate bays.", { shape: box(0.12, 0.12, Math.hypot(D / 10, 2.6)), instances: COL_X.flatMap((x) => Array.from({ length: 5 }, (_, k) => [x, H + 1.3, ((2 * k + 1.5) * D) / 10] as V3)), rot: [-Math.atan2(2.6, D / 10), 0, 0], mat: "mild-steel" }),
      part("CRF.PURLINS", "Purlins", "Carry the roof cladding (hidden in cutaway).", { shape: box(W, 0.2, 0.15), instances: Array.from({ length: 6 }, (_, k) => [W / 2, H + 2.8, (k * D) / 5] as V3), mat: "mild-steel" }),
      part("CRF.WALL.BACK", "Back wall cladding", "Building envelope.", { shape: box(W, H, 0.2), at: [W / 2, H / 2, D + 0.6], mat: "cladding" }),
      part("CRF.WALL.LEFT", "Left gable cladding", "Building envelope.", { shape: box(0.2, H, D), at: [-0.6, H / 2, D / 2], mat: "cladding" }),
      part("CRF.WALL.FRONT.LOW", "Front wall (cut away above 2.4 m)", "Building envelope, shown as a cutaway.", { shape: box(W, 2.4, 0.2), at: [W / 2, 1.2, -0.6], mat: "cladding" }),
      part("CRF.WALL.RIGHT.LOW", "Right gable (cut away above 2.4 m)", "Building envelope, shown as a cutaway.", { shape: box(0.2, 2.4, D), at: [W + 0.6, 1.2, D / 2], mat: "cladding" }),
    ], { fidelity: "Representative", source: "representative" }),
    group("CRF.VENT", "Ventilation", "Fans below the primary trusses; their underside sets the 15 m clear height (CRF-03).", [
      part("CRF.FANS", "Ventilation fans", "Air movement; underside at 15.5 m.", { shape: cyl(0.9, 0.7), instances: COL_X.slice(1, -1).flatMap((x) => [12, 25, 38].map((z) => [x - 3, L.fanUnderside + 0.35, z] as V3)), mat: "dark-anodised", dims: `Underside ${L.fanUnderside} m ≥ 15 m (CRF-03)`, fidelity: "EoI envelope", source: "eoi" }),
      group("CRF.LIGHTS", "High-bay lights", "General lighting; switched off for blackout runs.", [
        part("CRF.LIGHTS.HOUSING", "Luminaire housings", "Heat sink and driver housing.", { shape: cyl(0.42, 0.3, 0.3, 32), instances: COL_X.slice(0, -1).flatMap((x) => [6, 18, 31, 44].map((z) => [x + 3, 16.75, z] as V3)), mat: "dark-anodised" }),
        part("CRF.LIGHTS.LENS", "Diffusers", "Emitting face of each luminaire.", { shape: cyl(0.38, 0.03), instances: COL_X.slice(0, -1).flatMap((x) => [6, 18, 31, 44].map((z) => [x + 3, 16.58, z] as V3)), mat: "led" }),
        part("CRF.LIGHTS.DROP", "Suspension rods", "Hang each luminaire from the truss.", { shape: cyl(0.015, 1.3), instances: COL_X.slice(0, -1).flatMap((x) => [6, 18, 31, 44].map((z) => [x + 3, 17.55, z] as V3)), mat: "brushed-steel" }),
      ]),
    ]),
    group("CRF.WINDOWS", "Windows and blackout covers", "CRF-06: glass covered entirely for complete blackout.", [
      part("CRF.WINDOW.GLASS", "Clerestory glazing", "Daylight when uncovered.", { shape: box(4, 1.6, 0.05), instances: COL_X.slice(0, -1).map((x) => [x + 3, 12, D + 0.48] as V3), mat: "glass" }),
      part("CRF.WINDOW.COVERS", "Blackout covers", "Opaque covers drawn over every window for simulations.", { shape: box(4.2, 1.8, 0.04), instances: COL_X.slice(0, -1).map((x) => [x + 3, 12, D + 0.42] as V3), mat: "plastic-dark", states: ["open", "closed (blackout)"], fidelity: "EoI envelope", source: "eoi" }),
    ]),
    group("CRF.DOORS", "Doors and exits", "CRF-05 (to be discussed): a total of 03 main heavy-vehicle entry/exits, the main exits with motorised rolling shutters, minimum 6 m × 6 m. Personnel fire exits belong to fire safety (8a(c)), not to CRF-05.", [
      part("CRF.DOORS.SHUTTERS", "Main heavy-vehicle entry/exits — motorised rolling shutters (×3)", "CRF-05: 03 main heavy-vehicle entry/exits with motorised rolling shutters, minimum 6 m × 6 m (to be discussed).", { shape: box(6, 0.6, 0.3), instances: L.doors.filter((d) => d.kind === "heavy-vehicle").map((d) => [d.at, 6.3, -0.6] as V3), mat: "safety-yellow", dims: "6 m × 6 m each (CRF-05 minimum)", fidelity: "EoI envelope", source: "eoi", states: ["open", "closed"] }),
      part("CRF.DOORS.FRAMES", "Door jambs", "Frame each 6 m opening.", { shape: box(0.3, 6, 0.4), instances: L.doors.filter((d) => d.kind === "heavy-vehicle").flatMap((d) => [[d.at - 3.15, 3, -0.6] as V3, [d.at + 3.15, 3, -0.6] as V3]), mat: "mild-steel" }),
      part("CRF.DOORS.GUIDES", "Shutter guide rails", "Guide the shutter curtain in the jambs.", { shape: rbox(0.18, 6, 0.22, 0.02), instances: L.doors.filter((d) => d.kind === "heavy-vehicle").flatMap((d) => [[d.at - 2.95, 3, -0.45] as V3, [d.at + 2.95, 3, -0.45] as V3]), mat: "dark-anodised" }),
      part("CRF.DOORS.MOTORS", "Shutter drive motors", "Raise and lower each shutter; manual override chain on the opposite side.", { shape: rbox(0.45, 0.45, 0.5, 0.04), instances: L.doors.filter((d) => d.kind === "heavy-vehicle").map((d) => [d.at + 3.4, 6.3, -0.4] as V3), mat: "dark-anodised", states: ["stopped", "raising", "lowering"] }),
      part("CRF.EXITS", "Personnel fire exits", "Escape doors for fire safety as per Indian norms (8a(c)); not a CRF-05 item. Count, size and positions to be designed.", { shape: box(1.2, 2.4, 0.3), instances: L.doors.filter((d) => d.kind === "personnel-exit").map((d) => doorCentre(d)), mat: "safety-red", source: "rfp" }),
      part("CRF.EXITS.SIGNS", "Exit signs", "Illuminated exit signs above each personnel exit.", { shape: rbox(0.5, 0.22, 0.06, 0.012), instances: L.doors.filter((d) => d.kind === "personnel-exit").map((d) => { const c = doorCentre(d); return [c[0], 2.75, c[2]] as V3; }), mat: "led", source: "rfp" }),
      part("CRF.EXTINGUISHERS", "Fire extinguishers", "Portable extinguishers at the column lines (count and type to be designed).", { shape: cyl(0.09, 0.55, undefined, 20), instances: COL_X.filter((_, i) => i % 2 === 1).map((x) => [x + 0.55, 0.38, D - 0.35] as V3), mat: "safety-red" }),
    ]),
    group("CRF.MARKINGS", "Floor markings", "Corridor and zone boundaries.", [
      zoneLine("CRF.CORRIDOR", "4 m peripheral corridor line", "CRF-07: keeps the heavy-vehicle and maintenance corridor clear.", { x: L.corridor, z: L.corridor, w: W - 2 * L.corridor, d: D - 2 * L.corridor }, "safety-yellow"),
      zoneLine("CRF.AIMZONE", "AIM clearance area boundary", "CRF-04: 36 × 24 m = 864 m² ≥ 850 m².", L.aimZone, "white-paint"),
      zoneLine("CRF.STAGING", "Equipment staging area", "CRF-09: staging beside the AIM zone.", L.staging, "safety-yellow"),
    ]),
    group("CRF.HANDLING", "Material handling", "CRF-09: forklift movement, heavy lifting and crane interfaces.", [
      part("CRF.CRANE.RUNWAY", "Crane runway beams", "Crane interface along the AIM zone.", { shape: box(40, 0.6, 0.4), instances: [[24, 12.5, L.aimZone.z - 0.5], [24, 12.5, L.aimZone.z + L.aimZone.d + 0.5]], mat: "safety-yellow" }),
      part("CRF.CRANE.BRIDGE", "Overhead crane bridge", "Heavy lifting of modules and tank panels.", { shape: box(1.0, 0.8, L.aimZone.d + 1.2), at: [26, 13.2, L.aimZone.z + L.aimZone.d / 2], mat: "safety-yellow", joint: { kind: "prismatic", axis: [1, 0, 0], driver: "crane" }, children: [
        part("CRF.CRANE.CRAB", "Crab (hoist trolley)", "Carries the hoist across the bridge.", { shape: rbox(1.5, 0.55, 1.7, 0.04), at: [0, 0.68, 0], mat: "safety-yellow", kind: "mechanism" }),
        part("CRF.CRANE.HOIST", "Hoist drum and motor", "Wire-rope hoist on the crab (representative).", { shape: cyl(0.26, 0.9, undefined, 32), at: [0, 0.68, 0], rot: [Math.PI / 2, 0, 0], mat: "dark-anodised", kind: "motor", detail: 2 }),
        part("CRF.CRANE.ROPES", "Hoist ropes", "Reeved between the drum and the hook block.", { shape: cyl(0.012, 4.2, undefined, 8), instances: [[-0.12, -2.5, 0], [0.12, -2.5, 0]], mat: "stainless", kind: "cable" }),
        part("CRF.CRANE.BLOCK", "Hook block", "Sheaves and hook (parked high).", { shape: rbox(0.5, 0.5, 0.3, 0.04), at: [0, -4.85, 0], mat: "safety-yellow", kind: "mechanism" }),
        part("CRF.CRANE.HOOK", "Hook", "Forged hook with safety latch.", { shape: torus(0.13, 0.035, Math.PI * 1.5), at: [0, -5.28, 0], rot: [0, 0, Math.PI * 0.75], mat: "dark-anodised", kind: "mechanism" }),
      ] }),
      group("CRF.FORKLIFT", "Forklift (representative)", "Equipment movement along the corridor.", [
        part("CRF.FORKLIFT.BODY", "Truck body", "Counterbalance truck.", { shape: rbox(2.2, 1.1, 1.2, 0.08), at: [0, 1.0, 0], mat: "safety-yellow" }),
        part("CRF.FORKLIFT.MAST", "Mast and forks", "Lifting mast.", { shape: box(0.15, 2.6, 1.0), at: [1.2, 1.3, 0], mat: "dark-anodised" }),
        part("CRF.FORKLIFT.CAB", "Overhead guard", "Operator protection.", { shape: rbox(1.1, 0.1, 1.1, 0.03), at: [-0.1, 2.2, 0], mat: "dark-anodised" }),
        part("CRF.FORKLIFT.POSTS", "Guard posts", "Carry the overhead guard.", { shape: rbox(0.08, 1.0, 0.08, 0.02), instances: [[-0.6, 1.7, -0.5], [-0.6, 1.7, 0.5], [0.4, 1.7, -0.5], [0.4, 1.7, 0.5]], mat: "dark-anodised" }),
        part("CRF.FORKLIFT.WHEELS", "Wheels", "Solid tyres.", { shape: cyl(0.3, 0.25, undefined, 28), instances: [[-0.7, 0.3, -0.6], [-0.7, 0.3, 0.6], [0.7, 0.3, -0.6], [0.7, 0.3, 0.6]], rot: ALONG_Z, mat: "rubber" }),
        part("CRF.FORKLIFT.FORKS", "Forks", "Lift the load.", { shape: rbox(1.1, 0.05, 0.12, 0.015), instances: [[1.8, 0.12, -0.3], [1.8, 0.12, 0.3]], mat: "brushed-steel" }),
      ], { at: [50, 0, 2], joint: { kind: "prismatic", axis: [1, 0, 0], driver: "forklift" } }),
    ]),
    group("CRF.PARKING", "Parking apron", "CRF-08: 10 cars and 20 two-wheelers on site.", [
      part("CRF.APRON", "Apron slab", "Parking and approach area outside the front wall.", { shape: box(L.parking.apron.w, 0.1, L.parking.apron.d), at: [L.parking.apron.x + L.parking.apron.w / 2, -0.05, L.parking.apron.z + L.parking.apron.d / 2], mat: "concrete" }),
      part("CRF.CARS", "Car bays (×10)", "2.5 × 5 m bays.", { shape: box(1.8, 1.4, 4.2), instances: Array.from({ length: 10 }, (_, i) => [2 + i * 2.6, 0.7, -26] as V3), mat: "plastic-grey", source: "eoi" }),
      part("CRF.TWOWHEELERS", "Two-wheeler bays (×20)", "1 × 2 m bays.", { shape: box(0.6, 1.0, 1.8), instances: Array.from({ length: 20 }, (_, i) => [28 + (i % 10) * 1.1, 0.5, i < 10 ? -27 : -24] as V3), mat: "plastic-dark", source: "eoi" }),
    ]),
    group("CRF.SERVICES", "Building services (8a(c))", "Electrical, HVAC, plumbing and fire-safety routes (representative).", [
      part("CRF.DUCT", "HVAC main duct", "Supply air along the back wall.", { shape: box(W - 8, 1.0, 1.2), at: [W / 2, 13.5, D - 2], mat: "brushed-steel" }),
      part("CRF.DUCT.HANGERS", "Duct hangers", "Threaded-rod hangers from the roof truss.", { shape: cyl(0.015, H - 14, undefined, 8), instances: Array.from({ length: 11 }, (_, i) => [7 + i * 6, 14 + (H - 14) / 2, D - 2] as V3), mat: "brushed-steel" }),
      part("CRF.DUCT.DIFFUSERS", "Supply diffusers", "Four-way ceiling diffusers along the duct.", { shape: rbox(0.7, 0.08, 0.7, 0.02), instances: Array.from({ length: 10 }, (_, i) => [10 + i * 6, 12.96, D - 2] as V3), mat: "aluminium" }),
      part("CRF.CABLETRAY.SUPPORTS", "Cable-ladder supports", "Unistrut brackets and drop rods every 3 m.", { shape: rbox(0.72, 0.05, 0.05, 0.01), instances: Array.from({ length: Math.floor((D - 10) / 3) + 1 }, (_, i) => [30, 8.915, 5 + i * 3] as V3), mat: "dark-anodised" }),
      part("CRF.CABLETRAY", "Cable ladder", "Power and data from the machine room to modules and MCC.", { shape: box(0.6, 0.12, D - 10), instances: [[30, 9, D / 2]], mat: "brushed-steel" }),
      part("CRF.SPRINKLER", "Fire-main", "Fire safety per Indian norms (sizing to be designed).", { shape: cyl(0.1, W - 6), at: [W / 2, 15, 6], rot: [0, 0, Math.PI / 2], mat: "safety-red" }),
      part("CRF.BCMSUPPORT", "BCM support frame (SSTS extension, representative)", "Carries the BAS Crew Support Module at the node axis height.", { shape: box(2.2, BAS_AXIS_Y - 1.45, 0.25), instances: [0, 3, 6, 9, 12].map((k) => [21.3, (BAS_AXIS_Y - 1.45) / 2, 13.6 + k * 0.95] as V3), mat: "mild-steel" }),
    ]),
  ], { fidelity: "Representative", source: "representative", dims: `${W} m × ${D} m × ${H} m to truss underside`, model: "M-CRF-LAYOUT" }),
};

export { BAS_AXIS_Y, BAS_AXIS_Z };
