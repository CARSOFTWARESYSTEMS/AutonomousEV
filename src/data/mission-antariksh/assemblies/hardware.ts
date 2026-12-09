// Shared engineering component library (H1). Each builder returns a PartNode subtree with real
// construction (bodies, flanges, fasteners, connectors, glands) laid out in a stated local frame,
// so assemblies reuse one credible motor, valve or sensor instead of drawing a cylinder.
//
// Rules (brief §4–5, decisions HD1, HD6, HD7):
// - No manufacturer names, part numbers or ratings. Standard dimensional series (metric
//   fasteners, PN16 flanges, 35 mm DIN rail, 19-inch racks) are classed "estimate".
// - Fine features (bolt heads, fins, louvres, nameplates, connector detail) are `feature` and
//   `detail: 3`; subsystem construction is `detail: 2`; bodies are always drawn.
// - Secondary hardware (small drives, supports, instrument heads) is wrapped in `d2` so wide
//   shots of the whole hangar skip it; a scene's subjects and any selection still draw it (H6).
// - Repeats are instanced: a bolt circle is one draw call.
// - Units metres; y up. Each builder documents its own origin and axis.
import { ALONG_X, ALONG_Z, annulus, basisEuler, box, cyl, extrude, group, hex, lathe, part, pipe as tubeShape, rbox, ring, row, sphere, torus } from "./build";
import type { DetailLevel, MaterialId, PartKind, PartNode, PartSpec, RouteKind, V3 } from "./types";

type Base = Partial<Omit<PartNode, "id" | "name" | "fn" | "children">>;

const feature = (o: Base = {}): Base => ({ feature: true, detail: 3, ...o });

/** Draws `n` from scene detail 2 up: secondary hardware that a wide shot of the hangar can skip. */
export const d2 = <T extends PartNode>(n: T): T => ({ ...n, detail: 2 });

// ── Vector helpers ──

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V3): V3 => scale(a, 1 / (len(a) || 1));
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Euler rotation that turns local +Y onto `dir` (for cylinders laid along a segment). */
export function alongDir(dir: V3): V3 {
  const y = norm(dir);
  const ref: V3 = Math.abs(y[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0];
  const x = norm(cross(y, ref));
  const z = cross(x, y);
  return basisEuler(x, y, z);
}

/** A cylinder from a to b: centre, rotation and length. */
export function segment(a: V3, b: V3) {
  const d = sub(b, a);
  return { at: scale(add(a, b), 0.5), rot: alongDir(d), length: len(d) };
}

// ── Fasteners (metric hexagon series; classed "estimate") ──

export type Thread = "M6" | "M8" | "M10" | "M12" | "M16" | "M20" | "M24";
/** Across-flats s, head height k, washer outside diameter dw and thickness hw (metres). */
export const FASTENER: Record<Thread, { s: number; k: number; dw: number; hw: number }> = {
  M6: { s: 0.01, k: 0.004, dw: 0.012, hw: 0.0016 },
  M8: { s: 0.013, k: 0.0053, dw: 0.016, hw: 0.0016 },
  M10: { s: 0.016, k: 0.0064, dw: 0.02, hw: 0.002 },
  M12: { s: 0.018, k: 0.0075, dw: 0.024, hw: 0.0025 },
  M16: { s: 0.024, k: 0.01, dw: 0.03, hw: 0.003 },
  M20: { s: 0.03, k: 0.0125, dw: 0.037, hw: 0.003 },
  M24: { s: 0.036, k: 0.015, dw: 0.044, hw: 0.004 },
};

const AXIS_ROT: Record<"x" | "y" | "z", V3> = { x: ALONG_X, y: [0, 0, 0], z: ALONG_Z };
const AXIS_VEC: Record<"x" | "y" | "z", V3> = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };

/**
 * Hexagon heads with washers at `positions` (points on the clamped face), standing out along
 * +axis (or −axis with `flip`). One instanced node for heads, one for washers.
 */
export function fasteners(id: string, positions: V3[], thread: Thread, axis: "x" | "y" | "z" = "y", flip = false, mat: MaterialId = "stainless"): PartNode {
  const f = FASTENER[thread];
  const dir = scale(AXIS_VEC[axis], flip ? -1 : 1);
  const heads = positions.map((p) => add(p, scale(dir, f.hw + f.k / 2)));
  const washers = positions.map((p) => add(p, scale(dir, f.hw / 2)));
  return group(`${id}`, `${thread} bolts`, "Clamp the joint; hexagon heads with plain washers.", [
    part(`${id}.HEAD`, `${thread} hexagon heads`, "Bolt heads.", { shape: hex(f.s, f.k), instances: heads, rot: AXIS_ROT[axis], mat, ...feature({ kind: "fastener", source: "estimate" }) }),
    part(`${id}.WASHER`, `${thread} washers`, "Spread the clamp load.", { shape: annulus(f.dw / 2, f.s / 2 * 0.62, f.hw, 24), instances: washers, rot: AXIS_ROT[axis], mat, ...feature({ kind: "fastener", source: "estimate" }) }),
  ], { kind: "fastener", feature: true, detail: 3, source: "estimate", dims: `${thread} (metric series)` });
}

/** n bolts on a circle of radius r in the plane normal to `axis` at offset `at` along it. */
export function boltCircle(id: string, r: number, n: number, thread: Thread, axis: "x" | "y" | "z", at = 0, flip = false, phase = Math.PI / n): PartNode {
  const pts: V3[] = Array.from({ length: n }, (_, i) => {
    const a = phase + (2 * Math.PI * i) / n;
    const c = r * Math.cos(a);
    const s = r * Math.sin(a);
    return axis === "x" ? [at, c, s] : axis === "y" ? [c, at, s] : [c, s, at];
  });
  return fasteners(id, pts, thread, axis, flip);
}

// ── Piping (PN16 flanged series; classed "estimate") ──

export type DN = 50 | 65 | 80 | 100 | 125 | 150 | 200;
/** Pipe outside diameter, flange outside diameter D, bolt circle K, bolt count and size, flange thickness. */
export const PN16: Record<DN, { od: number; D: number; K: number; n: number; bolt: Thread; t: number }> = {
  50: { od: 0.0603, D: 0.165, K: 0.125, n: 4, bolt: "M16", t: 0.018 },
  65: { od: 0.0761, D: 0.185, K: 0.145, n: 8, bolt: "M16", t: 0.018 },
  80: { od: 0.0889, D: 0.2, K: 0.16, n: 8, bolt: "M16", t: 0.02 },
  100: { od: 0.1143, D: 0.22, K: 0.18, n: 8, bolt: "M16", t: 0.02 },
  125: { od: 0.1397, D: 0.25, K: 0.21, n: 8, bolt: "M16", t: 0.022 },
  150: { od: 0.1683, D: 0.285, K: 0.24, n: 8, bolt: "M20", t: 0.022 },
  200: { od: 0.2191, D: 0.34, K: 0.295, n: 12, bolt: "M20", t: 0.024 },
};

const dnSpec = (dn: DN): PartSpec[] => [
  { label: "Nominal size", value: `DN${dn}`, source: "representative" },
  { label: "Flange series", value: `PN16: Ø${Math.round(PN16[dn].D * 1000)} mm, ${PN16[dn].n} × ${PN16[dn].bolt} on Ø${Math.round(PN16[dn].K * 1000)} mm`, source: "estimate" },
];

/**
 * A bolted flange pair centred at the origin, faces normal to X: two flanges with a dark gasket
 * line between them and the bolt circle (heads on −X, nuts on +X).
 */
export function flangedJoint(id: string, dn: DN, at: V3 = [0, 0, 0], rot?: V3): PartNode {
  const f = PN16[dn];
  const gap = 0.003;
  return group(id, `DN${dn} flanged joint`, "Bolted PN16 flange pair with gasket.", [
    part(`${id}.F`, "Flanges", "Weld-neck flanges.", { shape: cyl(f.D / 2, f.t, undefined, 40), instances: [[-(f.t + gap) / 2, 0, 0], [(f.t + gap) / 2, 0, 0]], rot: ALONG_X, mat: "cast-iron", kind: "fitting", detail: 2, source: "estimate" }),
    part(`${id}.GASKET`, "Gasket", "Seals the joint.", { shape: annulus(f.K / 2 - 0.012, f.od / 2, gap, 40), rot: ALONG_X, mat: "rubber", ...feature({ kind: "seal" }) }),
    boltCircle(`${id}.BOLTS`, f.K / 2, f.n, f.bolt, "x", -(f.t + gap / 2), true),
    boltCircle(`${id}.NUTS`, f.K / 2, f.n, f.bolt, "x", f.t + gap / 2),
  ], { at, rot, kind: "fitting", specs: dnSpec(dn) });
}

/**
 * A rigid pipe run through `points` (parent frame): straight segments with elbow fittings at
 * each bend. Optional route metadata makes it a checked connection.
 */
export function pipeRun(id: string, name: string, fn: string, points: V3[], od: number, mat: MaterialId, o: { route?: { kind: RouteKind; from: string; to: string }; detail?: DetailLevel; specs?: PartSpec[] } = {}): PartNode {
  const kids: PartNode[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const s = segment(points[i], points[i + 1]);
    kids.push(part(`${id}.S${i + 1}`, `${name}, segment ${i + 1}`, fn, { shape: cyl(od / 2, s.length, undefined, 24), at: s.at, rot: s.rot, mat, kind: "pipe" }));
  }
  const bends = points.slice(1, -1);
  if (bends.length) kids.push(part(`${id}.ELBOWS`, "Elbows", "Long-radius elbow fittings.", { shape: sphere(od * 0.56, undefined), instances: bends, mat, kind: "fitting", detail: 2 }));
  return group(id, name, fn, kids, { kind: "pipe", route: o.route, detail: o.detail, specs: o.specs });
}

/** A flexible cable or hose along `path` (parent frame), recorded as a route between two parts. */
export function cable(id: string, name: string, path: V3[], kind: RouteKind, from: string, to: string, r = 0.006, o: { mat?: MaterialId; detail?: DetailLevel } = {}): PartNode {
  const mat = o.mat ?? (kind === "power" || kind === "ground" ? "cable" : kind === "fluid" || kind === "air" ? "hose" : "cable-signal");
  return part(id, name, `${kind === "fluid" || kind === "air" ? "Carries" : "Connects"} ${kind === "power" ? "power" : kind === "ground" ? "the protective earth" : kind === "fluid" ? "fluid" : kind === "air" ? "compressed air" : kind === "data" ? "data" : "signals"} between the two parts it joins.`, {
    shape: tubeShape(path, r),
    mat,
    kind: "cable",
    route: { kind, from, to },
    detail: o.detail ?? 2,
  });
}

/** A pipe support: base plate, stanchion and a clamp around a pipe of outside diameter od at height h (origin at floor). */
export function pipeSupport(id: string, at: V3, od: number, h: number, rot?: V3): PartNode {
  return group(id, "Pipe support", "Carries the pipe weight to the floor; clamp allows axial movement.", [
    part(`${id}.BASE`, "Base plate", "Anchored to the floor.", { shape: box(0.18, 0.012, 0.18), at: [0, 0.006, 0], mat: "galvanised", kind: "structure" }),
    part(`${id}.POST`, "Stanchion", "Vertical support.", { shape: cyl(0.03, h - od / 2 - 0.012, undefined, 16), at: [0, (h - od / 2) / 2 + 0.006, 0], mat: "galvanised", kind: "structure" }),
    part(`${id}.SADDLE`, "Saddle", "Pipe seat.", { shape: box(0.05, 0.012, od * 0.9), at: [0, h - od / 2 - 0.006, 0], mat: "galvanised", kind: "structure", detail: 2 }),
    part(`${id}.CLAMP`, "U-bolt clamp", "Holds the pipe on the saddle.", { shape: torus(od / 2 + 0.006, 0.005, Math.PI), at: [0, h, 0], rot: [0, Math.PI / 2, 0], mat: "stainless", ...feature({ kind: "fastener" }) }),
    fasteners(`${id}.ANCHORS`, [[-0.065, 0.012, -0.065], [0.065, 0.012, -0.065], [-0.065, 0.012, 0.065], [0.065, 0.012, 0.065]], "M12"),
  ], { at, rot, kind: "structure" });
}

// ── Rotating machinery ──

/** Centre height of a foot-mounted motor's shaft above its mounting face, for frame diameter D. */
export const motorShaftHeight = (D: number) => D / 2 + D * 0.14;

/**
 * Foot-mounted, totally enclosed fan-cooled induction motor. Origin on the shaft axis at the
 * frame's mid-length; shaft along +X. Mounting face at y = −motorShaftHeight(D).
 */
export function motor(id: string, name: string, D: number, L: number, o: { at?: V3; rot?: V3; mat?: MaterialId; fn?: string; model?: string; joint?: PartNode["joint"] } = {}): PartNode {
  const mat = o.mat ?? "machine-paint";
  // Finned stator frame: one extruded profile (fins all round except the sector over the feet).
  const prof: [number, number][] = [];
  const slots = 44;
  for (let i = 0; i < slots; i++) {
    const a0 = (2 * Math.PI * i) / slots;
    const a1 = (2 * Math.PI * (i + 0.42)) / slots;
    const bottom = Math.abs(Math.atan2(Math.sin(a0 - Math.PI), Math.cos(a0 - Math.PI))) < 0.7;
    const rTip = bottom ? D / 2 : D * 0.56;
    prof.push([(D / 2) * Math.sin(a0), (D / 2) * Math.cos(a0)], [rTip * Math.sin(a0), rTip * Math.cos(a0)], [rTip * Math.sin(a1), rTip * Math.cos(a1)], [(D / 2) * Math.sin(a1), (D / 2) * Math.cos(a1)]);
  }
  const shaftR = D * 0.085;
  const ym = -motorShaftHeight(D);
  return group(id, name, o.fn ?? "Converts electrical power into shaft rotation.", [
    part(`${id}.FRAME`, "Finned stator frame", "Carries the stator core; the fins carry heat to the cooling air.", { shape: extrude(prof, L * 0.78), rot: [0, Math.PI / 2, 0], mat, kind: "motor" }),
    part(`${id}.DE`, "Drive-end shield", "Houses the drive-end bearing.", { shape: lathe([[0, -0.04 * L], [D * 0.46, -0.04 * L], [D * 0.49, 0], [D * 0.3, 0.06 * L], [shaftR * 1.6, 0.07 * L], [0, 0.07 * L]], 40), at: [L * 0.39, 0, 0], rot: [0, 0, -Math.PI / 2], mat, kind: "bearing", detail: 2 }),
    part(`${id}.COWL`, "Fan cowl", "Guides cooling air from the shaft-mounted fan over the fins.", { shape: cyl(D * 0.5, L * 0.2, D * 0.47, 40), at: [-L * 0.49, 0, 0], rot: [0, 0, Math.PI / 2], mat, kind: "panel" }),
    part(`${id}.GRILLE`, "Air-inlet grille", "Admits cooling air.", { shape: annulus(D * 0.42, D * 0.12, 0.004, 40), instances: [[-L * 0.595, 0, 0]], rot: ALONG_X, mat: "dark-anodised", ...feature({ kind: "panel" }) }),
    d2(part(`${id}.FEET`, "Mounting feet", "Bolt the motor to its base.", { shape: box(L * 0.62, D * 0.12, D * 0.24), instances: [[0, ym + D * 0.06, -D * 0.38], [0, ym + D * 0.06, D * 0.38]], mat, kind: "structure" })),
    part(`${id}.WEBS`, "Foot webs", "Join the feet to the frame.", { shape: box(L * 0.5, D * 0.24, D * 0.1), instances: [[0, ym + D * 0.22, -D * 0.32], [0, ym + D * 0.22, D * 0.32]], mat, kind: "structure", detail: 2 }),
    fasteners(`${id}.HOLD`, [[-L * 0.26, ym + D * 0.12, -D * 0.45], [L * 0.26, ym + D * 0.12, -D * 0.45], [-L * 0.26, ym + D * 0.12, D * 0.45], [L * 0.26, ym + D * 0.12, D * 0.45]], D > 0.25 ? "M16" : "M10"),
    d2(part(`${id}.TBOX`, "Terminal box", "Supply cable termination.", { shape: rbox(D * 0.42, D * 0.2, D * 0.42, D * 0.03), at: [L * 0.05, D / 2 + D * 0.09, 0], mat, kind: "enclosure" })),
    part(`${id}.TGLAND`, "Cable gland", "Seals and grips the supply cable at the terminal box.", { shape: hex(D * 0.1, D * 0.06), at: [L * 0.05, D / 2 + D * 0.08, D * 0.24], rot: ALONG_Z, mat: "brass", ...feature({ kind: "fitting" }) }),
    part(`${id}.PLATE`, "Rating plate", "Identification plate (no rating is displayed: none is specified).", { shape: box(D * 0.3, D * 0.12, 0.002), at: [L * 0.05, D / 2 + D * 0.09, -D * 0.21 - 0.0012], mat: "brushed-steel", ...feature({ kind: "panel" }) }),
    part(`${id}.EYE`, "Lifting eye", "For handling.", { shape: torus(D * 0.05, D * 0.012), at: [-L * 0.2, D / 2 + D * 0.06, 0], mat: "stainless", ...feature({ kind: "fastener" }) }),
    d2(part(`${id}.SHAFT`, "Shaft extension", "Transmits torque to the coupling.", { shape: cyl(shaftR, L * 0.16, undefined, 24), at: [L * 0.53, 0, 0], rot: ALONG_X, mat: "stainless", kind: "mechanism", joint: o.joint })),
  ], { at: o.at, rot: o.rot, kind: "motor", model: o.model });
}

/** Compact servo motor with square flange, rear encoder and two angled connectors. Shaft along +X; origin at the flange face. */
export function servoMotor(id: string, name: string, s: number, L: number, o: { at?: V3; rot?: V3; fn?: string } = {}): PartNode {
  return group(id, name, o.fn ?? "Closed-loop servo drive for the axis.", [
    part(`${id}.BODY`, "Motor body", "Stator and rotor.", { shape: rbox(L, s * 0.92, s * 0.92, s * 0.08), at: [-L / 2 - 0.004, 0, 0], mat: "dark-anodised", kind: "motor" }),
    part(`${id}.FLANGE`, "Mounting flange", "Pilot and bolt flange.", { shape: rbox(0.012, s, s, s * 0.06), at: [-0.006, 0, 0], mat: "aluminium", kind: "structure", detail: 2 }),
    part(`${id}.ENC`, "Feedback encoder", "Absolute position feedback for the drive.", { shape: cyl(s * 0.36, s * 0.32, undefined, 28), at: [-L - s * 0.16, 0, 0], rot: ALONG_X, mat: "plastic-dark", kind: "sensor", detail: 2, interfaces: [{ kind: "Data", direction: "out", to: "telemetry-modules", note: "Encoder feedback" }] }),
    part(`${id}.CONN`, "Power and feedback connectors", "Circular connectors for the drive cables.", { shape: cyl(s * 0.11, s * 0.2, undefined, 20), instances: [[-L * 0.35, s * 0.52, -s * 0.15], [-L * 0.7, s * 0.52, -s * 0.15]], mat: "brushed-steel", ...feature({ kind: "fitting", detail: 2 }) }),
    part(`${id}.SHAFT`, "Shaft", "Output shaft.", { shape: cyl(s * 0.1, s * 0.4, undefined, 20), at: [s * 0.2, 0, 0], rot: ALONG_X, mat: "stainless", kind: "mechanism", detail: 2 }),
    boltCircle(`${id}.BOLTS`, s * 0.56, 4, s > 0.12 ? "M8" : "M6", "x", -0.012, true, Math.PI / 4),
  ], { at: o.at, rot: o.rot, kind: "motor" });
}

/** Inline helical gear unit with input flange and output shaft along +X; origin at the housing centre. */
export function gearUnit(id: string, name: string, size: number, o: { at?: V3; rot?: V3; fn?: string; outputJoint?: PartNode["joint"] } = {}): PartNode {
  return group(id, name, o.fn ?? "Reduces motor speed and multiplies torque.", [
    part(`${id}.HOUSING`, "Housing", "Cast housing carrying the gear stages and bearings.", { shape: rbox(size * 1.1, size, size * 0.9, size * 0.12), mat: "cast-iron", kind: "transmission" }),
    part(`${id}.RIBS`, "Stiffening ribs", "Housing stiffness.", { shape: box(size * 0.04, size * 0.8, size * 0.96), instances: [[-size * 0.25, 0, 0], [size * 0.25, 0, 0]], mat: "cast-iron", ...feature({ kind: "transmission" }) }),
    part(`${id}.INFLANGE`, "Input flange", "Motor adaptor.", { shape: cyl(size * 0.36, size * 0.1, undefined, 32), at: [-size * 0.6, 0, 0], rot: ALONG_X, mat: "cast-iron", kind: "structure", detail: 2 }),
    part(`${id}.OUT`, "Output shaft", "Low-speed output.", { shape: cyl(size * 0.11, size * 0.35, undefined, 24), at: [size * 0.72, 0, 0], rot: ALONG_X, mat: "stainless", kind: "mechanism", joint: o.outputJoint }),
    part(`${id}.BREATHER`, "Breather", "Vents the oil space.", { shape: hex(size * 0.08, size * 0.06), at: [0, size * 0.53, 0], mat: "brass", ...feature({ kind: "fitting" }) }),
    part(`${id}.SIGHT`, "Oil-level sight glass", "Shows the oil level.", { shape: cyl(size * 0.06, 0.004, undefined, 20), at: [0, -size * 0.15, size * 0.452], rot: ALONG_Z, mat: "glass", ...feature({ kind: "sensor" }) }),
  ], { at: o.at, rot: o.rot, kind: "transmission" });
}

/** Flexible spacer coupling between two shafts along X, centred at the origin. */
export function coupling(id: string, d: number, L: number, o: { at?: V3; joint?: PartNode["joint"] } = {}): PartNode {
  return group(id, "Spacer coupling", "Transmits torque between motor and pump; the spacer lets the pump rotor be withdrawn without moving the motor.", [
    part(`${id}.HUBS`, "Hubs", "Keyed to each shaft.", { shape: cyl(d / 2, L * 0.28, undefined, 28), instances: [[-L * 0.36, 0, 0], [L * 0.36, 0, 0]], rot: ALONG_X, mat: "cast-iron", kind: "transmission" }),
    part(`${id}.SPACER`, "Spacer", "Removable spacer.", { shape: cyl(d * 0.32, L * 0.5, undefined, 24), rot: ALONG_X, mat: "stainless", kind: "transmission" }),
    part(`${id}.ELEMENT`, "Flexible elements", "Accommodate misalignment.", { shape: cyl(d * 0.47, 0.01, undefined, 28), instances: [[-L * 0.23, 0, 0], [L * 0.23, 0, 0]], rot: ALONG_X, mat: "rubber", ...feature({ kind: "transmission" }) }),
  ], { at: o.at, kind: "transmission", joint: o.joint, internal: true });
}

/** Shaft guard (safety yellow, perforated look) over a coupling of length L and diameter d; origin at the shaft axis. */
export function shaftGuard(id: string, d: number, L: number, at: V3): PartNode {
  const h = d * 0.75 + 0.04;
  return group(id, "Coupling guard", "Fixed guard over the rotating coupling (removable only with tools).", [
    part(`${id}.COVER`, "Guard cover", "Sheet-steel cover.", { shape: rbox(L, h, d + 0.06, 0.012), at: [0, h / 2 - d * 0.18, 0], mat: "safety-yellow", kind: "safety" }),
    part(`${id}.SLOTS`, "Ventilation slots", "Let air through without admitting fingers.", { shape: box(L * 0.06, 0.004, d * 0.5), instances: row([-L * 0.36, h - d * 0.18 + 0.001, 0], [L * 0.36, h - d * 0.18 + 0.001, 0], 7), mat: "dark-anodised", ...feature({ kind: "safety" }) }),
  ], { at, kind: "safety" });
}

// ── Valves, instruments and sensors ──

export type ValveType = "gate" | "butterfly" | "check" | "ball";

/** A flanged valve on a horizontal line along X, centred at the origin, operator on +Y. */
export function valve(id: string, name: string, dn: DN, type: ValveType, o: { at?: V3; rot?: V3; fn?: string; joint?: PartNode["joint"] } = {}): PartNode {
  const f = PN16[dn];
  const face = type === "butterfly" ? f.t * 2.4 : f.D * 1.15;
  const kids: PartNode[] = [
    d2(part(`${id}.FLANGES`, "End flanges", "PN16 connection to the pipe.", { shape: cyl(f.D / 2, f.t, undefined, 40), instances: [[-face / 2 + f.t / 2, 0, 0], [face / 2 - f.t / 2, 0, 0]], rot: ALONG_X, mat: "cast-iron", kind: "fitting" })),
    // Studs through both flanges: nuts on the inner faces at each end.
    boltCircle(`${id}.NUTS1`, f.K / 2, f.n, f.bolt, "x", -face / 2 + f.t),
    boltCircle(`${id}.NUTS2`, f.K / 2, f.n, f.bolt, "x", face / 2 - f.t, true),
  ];
  if (type === "butterfly") {
    kids.push(
      part(`${id}.BODY`, "Wafer body", "Clamped between the flanges.", { shape: cyl(f.D * 0.42, face - 2 * f.t, undefined, 32), rot: ALONG_X, mat: "cast-iron", kind: "valve" }),
      part(`${id}.NECK`, "Neck", "Carries the operator.", { shape: cyl(f.od * 0.22, f.D * 0.35, undefined, 16), at: [0, f.D * 0.55, 0], mat: "cast-iron", kind: "valve", detail: 2 }),
      part(`${id}.LEVER`, "Lever operator", "Quarter-turn handle with notched plate.", { shape: rbox(f.D * 1.1, 0.012, 0.035, 0.005), at: [f.D * 0.35, f.D * 0.75, 0], mat: "safety-red", kind: "mechanism", joint: o.joint }),
      part(`${id}.DISC`, "Disc", "Quarter-turn closure element.", { shape: cyl(f.od / 2 - 0.002, 0.012, undefined, 32), rot: ALONG_X, mat: "stainless", kind: "valve", internal: true }),
    );
  } else if (type === "check") {
    kids.push(
      part(`${id}.BODY`, "Body", "Swing-check body.", { shape: lathe([[f.od / 2, -face / 2 + f.t], [f.od * 0.72, -face * 0.2], [f.od * 0.78, 0], [f.od * 0.72, face * 0.2], [f.od / 2, face / 2 - f.t]], 40), rot: [0, 0, -Math.PI / 2], mat: "cast-iron", kind: "valve" }),
      part(`${id}.COVER`, "Cover", "Bolted access cover.", { shape: cyl(f.od * 0.55, 0.02, undefined, 32), at: [0, f.od * 0.78, 0], mat: "cast-iron", kind: "valve", detail: 2 }),
      boltCircle(`${id}.CBOLTS`, f.od * 0.45, 6, "M10", "y", f.od * 0.78 + 0.01),
      part(`${id}.ARROW`, "Flow-direction arrow", "Cast-on flow arrow.", { shape: box(face * 0.3, 0.004, 0.02), at: [0, 0, f.od * 0.78 + 0.002], mat: "white-paint", ...feature({ kind: "panel" }) }),
      part(`${id}.FLAP`, "Disc and hinge", "Opens with forward flow, closes against reverse flow.", { shape: cyl(f.od / 2 - 0.003, 0.012, undefined, 32), rot: ALONG_X, mat: "stainless", kind: "valve", internal: true, joint: o.joint }),
    );
  } else {
    // gate or ball
    const handH = type === "gate" ? f.D * 1.25 : f.D * 0.55;
    kids.push(
      part(`${id}.BODY`, "Body", type === "gate" ? "Wedge-gate body." : "Ball-valve body.", { shape: lathe([[f.od / 2, -face / 2 + f.t], [f.od * 0.7, -face * 0.25], [f.od * 0.74, 0], [f.od * 0.7, face * 0.25], [f.od / 2, face / 2 - f.t]], 40), rot: [0, 0, -Math.PI / 2], mat: "cast-iron", kind: "valve" }),
      part(`${id}.BONNET`, "Bonnet", "Carries the stem seal.", { shape: cyl(f.od * 0.42, handH * 0.55, f.od * 0.3, 28), at: [0, f.od * 0.6 + handH * 0.27, 0], mat: "cast-iron", kind: "valve", detail: 2 }),
      part(`${id}.STEM`, "Stem", "Moves the closure element.", { shape: cyl(0.008, handH * 0.35, undefined, 12), at: [0, f.od * 0.6 + handH * 0.72, 0], mat: "brass", kind: "mechanism", detail: 2 }),
    );
    kids.push(
      type === "gate"
        ? d2(part(`${id}.WHEEL`, "Handwheel", "Manual operator.", { shape: torus(f.D * 0.32, 0.008), at: [0, f.od * 0.6 + handH * 0.9, 0], rot: [Math.PI / 2, 0, 0], mat: "safety-red", kind: "mechanism", joint: o.joint }))
        : part(`${id}.LEVER`, "Lever", "Quarter-turn handle.", { shape: rbox(f.D * 0.9, 0.012, 0.03, 0.005), at: [f.D * 0.3, f.od * 0.6 + handH * 0.9, 0], mat: "safety-red", kind: "mechanism", joint: o.joint }),
    );
  }
  return group(id, name, o.fn ?? "Isolates or controls flow.", kids, { at: o.at, rot: o.rot, kind: "valve", specs: [...dnSpec(dn), { label: "Type", value: type === "gate" ? "Wedge gate" : type === "butterfly" ? "Wafer butterfly, lever" : type === "check" ? "Swing check" : "Ball, lever", source: "representative" }] });
}

/** Y-type strainer on a line along X, centred at the origin. */
export function strainer(id: string, dn: DN, o: { at?: V3; rot?: V3 } = {}): PartNode {
  const f = PN16[dn];
  const face = f.D * 1.4;
  return group(id, `DN${dn} Y-strainer`, "Catches debris before the pump suction.", [
    part(`${id}.FLANGES`, "End flanges", "PN16 connection.", { shape: cyl(f.D / 2, f.t, undefined, 40), instances: [[-face / 2 + f.t / 2, 0, 0], [face / 2 - f.t / 2, 0, 0]], rot: ALONG_X, mat: "cast-iron", kind: "fitting" }),
    part(`${id}.BODY`, "Body", "Straight-through body.", { shape: cyl(f.od * 0.62, face - 2 * f.t, undefined, 32), rot: ALONG_X, mat: "cast-iron", kind: "valve" }),
    part(`${id}.LEG`, "Screen leg", "Houses the removable screen.", { shape: cyl(f.od * 0.45, f.D * 0.7, undefined, 28), at: [f.D * 0.1, -f.D * 0.28, 0], rot: [0, 0, Math.PI / 4], mat: "cast-iron", kind: "valve", detail: 2 }),
    part(`${id}.CAP`, "Screen cap", "Removed to clean the screen.", { shape: hex(f.od * 0.95, 0.025), at: [f.D * 0.33, -f.D * 0.51, 0], rot: [0, 0, Math.PI / 4], mat: "brass", ...feature({ kind: "fitting" }) }),
  ], { at: o.at, rot: o.rot, kind: "valve", specs: dnSpec(dn) });
}

/**
 * Bourdon-tube pressure gauge, dial facing +Z, socket pointing −Y; origin at the dial centre.
 * The pointer turns about Z by `driver` (radians, from the model; 0 = zero mark).
 */
export function pressureGauge(id: string, name: string, dial = 0.1, o: { at?: V3; rot?: V3; driver?: string; model?: string } = {}): PartNode {
  return group(id, name, "Shows line pressure locally.", [
    part(`${id}.CASE`, "Case", "Stainless case.", { shape: cyl(dial / 2, dial * 0.32, undefined, 32), at: [0, 0, -dial * 0.16], rot: ALONG_Z, mat: "stainless", kind: "sensor" }),
    part(`${id}.DIAL`, "Dial", "Printed scale.", { shape: cyl(dial * 0.46, 0.002, undefined, 32), at: [0, 0, 0.001], rot: ALONG_Z, mat: "white-paint", kind: "display", detail: 2 }),
    part(`${id}.TICKS`, "Scale marks", "Graduations.", { shape: box(dial * 0.025, dial * 0.025, 0.001), instances: Array.from({ length: 11 }, (_, i) => { const a = -Math.PI * 0.75 + (Math.PI * 1.5 * i) / 10; return [-Math.sin(a) * dial * 0.38, Math.cos(a) * dial * 0.38, 0.0028] as V3; }), mat: "plastic-dark", ...feature({ kind: "display" }) }),
    group(`${id}.POINTER`, "Pointer", "Indicates pressure.", [
      part(`${id}.NEEDLE`, "Needle", "Pointer.", { shape: box(0.003, dial * 0.38, 0.0015), at: [0, dial * 0.15, 0], mat: "safety-red", kind: "display" }),
    ], { at: [0, 0, 0.0045], kind: "display", detail: 2, joint: o.driver ? { kind: "revolute", axis: [0, 0, -1], driver: o.driver, offset: Math.PI * 0.75 } : undefined, rot: o.driver ? undefined : [0, 0, Math.PI * 0.75] }),
    part(`${id}.GLASS`, "Window", "Safety glass.", { shape: cyl(dial * 0.47, 0.003, undefined, 32), at: [0, 0, 0.008], rot: ALONG_Z, mat: "glass", ...feature({ kind: "display" }) }),
    part(`${id}.SOCKET`, "Socket", "Threaded process connection.", { shape: hex(0.022, 0.02), at: [0, -dial / 2 - 0.012, -dial * 0.16], mat: "brass", kind: "fitting", detail: 2 }),
    part(`${id}.STEM`, "Siphon stem", "Connects the gauge to the pipe tapping.", { shape: cyl(0.006, 0.05, undefined, 12), at: [0, -dial / 2 - 0.045, -dial * 0.16], mat: "brass", kind: "fitting", detail: 2 }),
  ], { at: o.at, rot: o.rot, kind: "sensor", model: o.model });
}

/** Pressure transmitter: wetted body with electronics head and gland; origin at the process connection, body up (+Y). */
export function pressureTransmitter(id: string, name: string, o: { at?: V3; rot?: V3; to?: string } = {}): PartNode {
  return group(id, name, "Converts line pressure into a measurement signal.", [
    part(`${id}.PORT`, "Process connection", "Threaded port.", { shape: hex(0.027, 0.02), at: [0, 0.01, 0], mat: "stainless", kind: "fitting" }),
    part(`${id}.BODY`, "Sensor body", "Diaphragm and sensing element.", { shape: cyl(0.014, 0.07, undefined, 20), at: [0, 0.055, 0], mat: "stainless", kind: "sensor" }),
    part(`${id}.HEAD`, "Electronics housing", "Signal conditioning.", { shape: cyl(0.035, 0.05, undefined, 28), at: [0, 0.115, 0], mat: "aluminium", kind: "electronics", detail: 2 }),
    part(`${id}.GLAND`, "Cable gland", "Signal cable entry.", { shape: hex(0.02, 0.018), at: [0.04, 0.115, 0], rot: [0, 0, Math.PI / 2], mat: "plastic-dark", ...feature({ kind: "fitting" }) }),
  ], { at: o.at, rot: o.rot, kind: "sensor", interfaces: [{ kind: "Data", direction: "out", to: o.to ?? "specialized-sensor-arrays", note: "Pressure signal" }] });
}

/** Electromagnetic flow meter on a line along X, centred at the origin, transmitter head on +Y. */
export function flowMeter(id: string, name: string, dn: DN, o: { at?: V3; rot?: V3 } = {}): PartNode {
  const f = PN16[dn];
  const face = f.D * 1.1;
  return group(id, name, "Measures volumetric flow without moving parts.", [
    part(`${id}.FLANGES`, "End flanges", "PN16 connection.", { shape: cyl(f.D / 2, f.t, undefined, 40), instances: [[-face / 2 + f.t / 2, 0, 0], [face / 2 - f.t / 2, 0, 0]], rot: ALONG_X, mat: "stainless", kind: "fitting" }),
    part(`${id}.BODY`, "Meter body", "Coil housing around the lined measuring tube.", { shape: rbox(face - 2 * f.t, f.D * 0.9, f.D * 0.9, 0.02), mat: "machine-paint", kind: "sensor" }),
    part(`${id}.NECK`, "Neck", "Carries the transmitter.", { shape: cyl(0.025, f.D * 0.25, undefined, 16), at: [0, f.D * 0.57, 0], mat: "aluminium", kind: "sensor", detail: 2 }),
    part(`${id}.HEAD`, "Transmitter", "Flow computation and display.", { shape: rbox(0.16, 0.12, 0.13, 0.02), at: [0, f.D * 0.75, 0], mat: "aluminium", kind: "electronics" }),
    part(`${id}.DISPLAY`, "Local display", "Shows the measured flow.", { shape: box(0.08, 0.05, 0.002), at: [0, f.D * 0.76, 0.066], mat: "screen", ...feature({ kind: "display" }) }),
  ], { at: o.at, rot: o.rot, kind: "sensor", specs: dnSpec(dn), interfaces: [{ kind: "Data", direction: "out", to: "specialized-sensor-arrays", note: "Flow signal" }] });
}

/** Temperature probe in a thermowell: origin at the pipe tapping, head up (+Y). */
export function tempProbe(id: string, name: string, o: { at?: V3; rot?: V3 } = {}): PartNode {
  return group(id, name, "Measures fluid temperature through a thermowell.", [
    part(`${id}.WELL`, "Thermowell", "Protects the element; removable without draining.", { shape: hex(0.024, 0.03), at: [0, 0.015, 0], mat: "stainless", kind: "fitting" }),
    part(`${id}.NECK`, "Extension", "Keeps the head away from hot surfaces.", { shape: cyl(0.007, 0.06, undefined, 12), at: [0, 0.06, 0], mat: "stainless", kind: "sensor", detail: 2 }),
    part(`${id}.HEAD`, "Connection head", "Terminal and transmitter.", { shape: cyl(0.03, 0.045, undefined, 24), at: [0, 0.11, 0], mat: "aluminium", kind: "sensor" }),
  ], { at: o.at, rot: o.rot, kind: "sensor", interfaces: [{ kind: "Data", direction: "out", to: "specialized-sensor-arrays", note: "Temperature signal" }] });
}

/** Load cell (S-type), axis along Y, centred at the origin. */
export function loadCell(id: string, name: string, size = 0.07, o: { at?: V3; rot?: V3; to?: string; model?: string } = {}): PartNode {
  return group(id, name, "Measures tension or compression in the load path.", [
    part(`${id}.BODY`, "Flexure body", "Strain-gauged S-shaped flexure.", { shape: rbox(size * 0.75, size, size * 0.3, size * 0.05), mat: "stainless", kind: "sensor" }),
    part(`${id}.SLOT`, "Flexure slots", "Concentrate strain at the gauges.", { shape: box(size * 0.5, size * 0.08, size * 0.31), instances: [[-size * 0.12, size * 0.16, 0], [size * 0.12, -size * 0.16, 0]], mat: "dark-anodised", ...feature({ kind: "sensor" }) }),
    part(`${id}.RODS`, "Threaded rod ends", "Connect into the load path.", { shape: cyl(size * 0.09, size * 0.3, undefined, 16), instances: [[0, size * 0.62, 0], [0, -size * 0.62, 0]], mat: "stainless", kind: "fitting", detail: 2 }),
    part(`${id}.LEAD`, "Cable exit", "Bridge excitation and signal.", { shape: cyl(size * 0.05, size * 0.12, undefined, 12), at: [size * 0.42, 0, 0], rot: [0, 0, Math.PI / 2], mat: "cable-signal", ...feature({ kind: "cable" }) }),
  ], { at: o.at, rot: o.rot, kind: "sensor", model: o.model, interfaces: [{ kind: "Data", direction: "out", to: o.to ?? "specialized-sensor-arrays", note: "Load signal" }] });
}

/** Triaxial accelerometer cube with top connector; origin at the mounting face, body up (+Y). */
export function accelerometer(id: string, name: string, o: { at?: V3; rot?: V3 } = {}): PartNode {
  return group(id, name, "Measures acceleration at its mounting point.", [
    part(`${id}.BODY`, "Sensor body", "Triaxial sensing element.", { shape: rbox(0.022, 0.022, 0.022, 0.002), at: [0, 0.011, 0], mat: "stainless", kind: "sensor" }),
    part(`${id}.CONN`, "Connector", "Signal connector.", { shape: cyl(0.005, 0.012, undefined, 12), at: [0, 0.027, 0], mat: "brass", ...feature({ kind: "fitting" }) }),
  ], { at: o.at, rot: o.rot, kind: "sensor", interfaces: [{ kind: "Data", direction: "out", to: "specialized-sensor-arrays", note: "Acceleration signal" }] });
}

/** Roller-lever limit switch; origin at the mounting face, body up (+Y), lever on +X. */
export function limitSwitch(id: string, name: string, o: { at?: V3; rot?: V3 } = {}): PartNode {
  return group(id, name, "Signals the end of travel; wired as a safety input.", [
    part(`${id}.BODY`, "Switch body", "Sealed snap-action switch.", { shape: rbox(0.03, 0.06, 0.03, 0.003), at: [0, 0.03, 0], mat: "machine-paint", kind: "sensor" }),
    part(`${id}.HEAD`, "Actuator head", "Rotary head.", { shape: cyl(0.012, 0.012, undefined, 16), at: [0, 0.066, 0], rot: ALONG_Z, mat: "dark-anodised", kind: "sensor", detail: 2 }),
    part(`${id}.LEVER`, "Roller lever", "Struck by the moving carriage.", { shape: box(0.04, 0.005, 0.006), at: [0.02, 0.07, 0], rot: [0, 0, 0.35], mat: "stainless", kind: "mechanism", detail: 2 }),
    part(`${id}.ROLLER`, "Roller", "Contacts the cam.", { shape: cyl(0.008, 0.008, undefined, 16), at: [0.038, 0.077, 0], rot: ALONG_Z, mat: "plastic-dark", ...feature({ kind: "mechanism" }) }),
    part(`${id}.GLAND`, "Cable gland", "Cable entry.", { shape: hex(0.014, 0.01), at: [0, -0.003, 0], mat: "plastic-dark", ...feature({ kind: "fitting" }) }),
  ], { at: o.at, rot: o.rot, kind: "sensor", interfaces: [{ kind: "Data", direction: "out", to: "iot-frameworks", note: "Limit signal" }] });
}

/** Cylindrical inductive proximity sensor (M18 series) with lock nuts; origin at the sensing face, body along −Y. */
export function proximitySensor(id: string, name: string, o: { at?: V3; rot?: V3 } = {}): PartNode {
  return group(id, name, "Detects a metal target without contact (home or position reference).", [
    part(`${id}.BARREL`, "Threaded barrel", "Sensor body.", { shape: cyl(0.009, 0.07, undefined, 20), at: [0, -0.035, 0], mat: "brass", kind: "sensor" }),
    part(`${id}.NUTS`, "Lock nuts", "Clamp the barrel in its bracket.", { shape: hex(0.024, 0.004), instances: [[0, -0.02, 0], [0, -0.032, 0]], mat: "stainless", ...feature({ kind: "fastener" }) }),
    part(`${id}.LED`, "Status LED", "Switching indication.", { shape: cyl(0.0095, 0.006, undefined, 20), at: [0, -0.073, 0], mat: "plastic-dark", ...feature({ kind: "light" }) }),
  ], { at: o.at, rot: o.rot, kind: "sensor", interfaces: [{ kind: "Data", direction: "out", to: "iot-frameworks", note: "Switching signal" }] });
}

/** Rotary encoder with mounting flange and connector; origin at the flange face, body along −X. */
export function encoder(id: string, name: string, d = 0.058, o: { at?: V3; rot?: V3; to?: string } = {}): PartNode {
  return group(id, name, "Measures shaft angle for the controller.", [
    part(`${id}.FLANGE`, "Clamping flange", "Mounts the encoder.", { shape: cyl(d * 0.5, 0.006, undefined, 28), at: [-0.003, 0, 0], rot: ALONG_X, mat: "aluminium", kind: "structure", detail: 2 }),
    part(`${id}.BODY`, "Encoder body", "Code disc and read head.", { shape: cyl(d * 0.45, d * 0.65, undefined, 28), at: [-d * 0.33, 0, 0], rot: ALONG_X, mat: "dark-anodised", kind: "sensor" }),
    part(`${id}.CONN`, "Radial connector", "Signal connector.", { shape: cyl(d * 0.12, d * 0.25, undefined, 16), at: [-d * 0.45, d * 0.5, 0], mat: "brushed-steel", ...feature({ kind: "fitting" }) }),
  ], { at: o.at, rot: o.rot, kind: "sensor", interfaces: [{ kind: "Data", direction: "out", to: o.to ?? "telemetry-modules", note: "Angle signal" }] });
}

/** Emergency-stop station: yellow housing with red mushroom head; origin at the mounting face, button along +Z. */
export function eStop(id: string, name = "Emergency stop", o: { at?: V3; rot?: V3 } = {}): PartNode {
  return group(id, name, "Removes drive power through the safety circuit when pressed.", [
    part(`${id}.BOX`, "Enclosure", "Surface-mount housing.", { shape: rbox(0.075, 0.075, 0.07, 0.006), at: [0, 0, 0.035], mat: "safety-yellow", kind: "safety" }),
    part(`${id}.COLLAR`, "Guard collar", "Prevents accidental operation.", { shape: cyl(0.026, 0.012, undefined, 24), at: [0, 0, 0.076], rot: ALONG_Z, mat: "safety-yellow", kind: "safety", detail: 2 }),
    part(`${id}.HEAD`, "Mushroom head", "Push to stop, twist to release.", { shape: sphere(0.022, 0.5), at: [0, 0, 0.082], rot: [Math.PI / 2, 0, 0], mat: "safety-red", kind: "safety" }),
  ], { at: o.at, rot: o.rot, kind: "safety", interfaces: [{ kind: "Electrical", direction: "out", to: "iot-frameworks", note: "Safety circuit" }] });
}

// ── Enclosures and electronics ──

export type DinModule = { kind: "mcb" | "psu" | "controller" | "io" | "switch" | "relay" | "terminals" | "contactor" | "drive"; label: string; w?: number };
const MODULE_W: Record<DinModule["kind"], number> = { mcb: 0.018, psu: 0.09, controller: 0.11, io: 0.025, switch: 0.06, relay: 0.0125, terminals: 0.052, contactor: 0.045, drive: 0.07 };
const MODULE_H: Record<DinModule["kind"], number> = { mcb: 0.085, psu: 0.12, controller: 0.11, io: 0.1, switch: 0.13, relay: 0.09, terminals: 0.045, contactor: 0.085, drive: 0.2 };

/** Modules on a 35 mm top-hat rail laid along X from x = 0, mounting face at z = 0 (modules stand along +Z); origin at the rail start. */
export function dinRail(id: string, modules: DinModule[], o: { at?: V3; rot?: V3; length?: number } = {}): PartNode {
  let x = 0.01;
  const kids: PartNode[] = [];
  const leds: V3[] = [];
  const screws: V3[] = [];
  modules.forEach((m, i) => {
    const w = m.w ?? MODULE_W[m.kind];
    const h = MODULE_H[m.kind];
    const dark = m.kind === "controller" || m.kind === "switch" || m.kind === "drive" || m.kind === "io";
    kids.push(part(`${id}.M${i + 1}`, m.label, `DIN-rail ${m.kind === "mcb" ? "circuit breaker" : m.kind === "psu" ? "power supply" : m.kind === "controller" ? "controller" : m.kind === "io" ? "I/O module" : m.kind === "switch" ? "network switch" : m.kind === "relay" ? "interface relay" : m.kind === "contactor" ? "contactor" : m.kind === "drive" ? "motor drive" : "terminal blocks"}.`, {
      shape: rbox(w - 0.001, h, 0.06, 0.003),
      at: [x + w / 2, 0, 0.0375],
      mat: m.kind === "terminals" ? "plastic-grey" : dark ? "plastic-dark" : "plastic-grey",
      kind: m.kind === "terminals" ? "fitting" : "electronics",
      dims: `${Math.round(w * 1000)} mm wide (module series)`,
      source: "estimate",
    }));
    if (m.kind !== "terminals" && m.kind !== "mcb") leds.push([x + w * 0.25, h * 0.3, 0.068]);
    screws.push([x + w / 2, h / 2 - 0.008, 0.06], [x + w / 2, -h / 2 + 0.008, 0.06]);
    x += w;
  });
  const L = o.length ?? x + 0.02;
  kids.unshift(part(`${id}.RAIL`, "35 mm top-hat rail", "Mounting rail.", { shape: box(L, 0.035, 0.0075), at: [L / 2, 0, 0.00375], mat: "galvanised", kind: "structure", source: "estimate", dims: "35 × 7.5 mm (rail series)" }));
  if (leds.length) kids.push(part(`${id}.LEDS`, "Status LEDs", "Module state indication.", { shape: box(0.003, 0.003, 0.002), instances: leds, mat: "led", ...feature({ kind: "light" }) }));
  kids.push(part(`${id}.SCREWS`, "Terminal screws", "Field-wiring terminals.", { shape: cyl(0.0022, 0.003, undefined, 10), instances: screws, rot: ALONG_Z, mat: "brushed-steel", ...feature({ kind: "fastener" }) }));
  return group(id, "DIN-rail assembly", "Control and distribution modules on a common rail.", kids, { at: o.at, rot: o.rot, kind: "electronics", source: "estimate" });
}

/** Slotted wiring duct along X from x = 0 (w × h section), origin at the start, back on z = 0. */
export function wiringDuct(id: string, L: number, w = 0.04, h = 0.06, o: { at?: V3; rot?: V3 } = {}): PartNode {
  return group(id, "Wiring duct", "Carries panel wiring between modules.", [
    part(`${id}.BODY`, "Duct", "Slotted PVC duct with cover.", { shape: box(L, w, h), at: [L / 2, 0, h / 2], mat: "plastic-grey", kind: "structure" }),
    part(`${id}.SLOTS`, "Wire slots", "Wire exits.", { shape: box(0.006, 0.004, h * 0.7), instances: Array.from({ length: Math.max(2, Math.floor(L / 0.024)) }, (_, i) => [0.012 + i * 0.024, w / 2 + 0.0015, h * 0.4] as V3), mat: "plastic-dark", ...feature({ kind: "structure" }) }),
  ], { at: o.at, rot: o.rot, kind: "structure" });
}

/**
 * Steel enclosure, w × h × d, standing on y = 0, door on +Z. The door sits 2 mm proud of the
 * body (no coplanar faces); hinges on −X. `inside` is drawn only in X-ray, isolation or selection.
 */
export function enclosure(id: string, name: string, fn: string, w: number, h: number, d: number, o: { at?: V3; rot?: V3; mat?: MaterialId; inside?: PartNode[]; louvres?: boolean; plinth?: number; glands?: number; window?: boolean } = {}): PartNode {
  const plinth = o.plinth ?? 0;
  const mat = o.mat ?? "machine-paint";
  const y0 = plinth;
  const kids: PartNode[] = [
    part(`${id}.BODY`, "Body", "Welded sheet-steel body.", { shape: rbox(w, h, d, 0.008), at: [0, y0 + h / 2, 0], mat, kind: "enclosure" }),
    part(`${id}.DOOR`, "Door", "Gasketed hinged door.", { shape: rbox(w - 0.02, h - 0.02, 0.02, 0.006), at: [0, y0 + h / 2, d / 2 + 0.012], mat, kind: "panel" }),
    part(`${id}.HINGES`, "Hinges", "Concealed door hinges.", { shape: cyl(0.008, 0.06, undefined, 12), instances: [[-w / 2 + 0.012, y0 + h * 0.2, d / 2 + 0.012], [-w / 2 + 0.012, y0 + h * 0.8, d / 2 + 0.012]], mat: "brushed-steel", ...feature({ kind: "mechanism" }) }),
    part(`${id}.HANDLE`, "Handle and lock", "Quarter-turn lock with handle.", { shape: rbox(0.03, 0.12, 0.025, 0.006), at: [w / 2 - 0.05, y0 + h * 0.55, d / 2 + 0.034], mat: "plastic-dark", kind: "mechanism", detail: 2 }),
    part(`${id}.GLANDPLATE`, "Gland plate", "Removable plate for cable entries.", { shape: box(w * 0.8, 0.006, d * 0.7), at: [0, y0 - 0.002, 0], mat: "galvanised", kind: "panel", detail: 2 }),
  ];
  if (o.window) kids.push(part(`${id}.WINDOW`, "Viewing window", "Shows indicators without opening the door.", { shape: box(w * 0.5, h * 0.2, 0.004), at: [0, y0 + h * 0.72, d / 2 + 0.023], mat: "glass", kind: "panel", detail: 2 }));
  if (o.louvres) kids.push(part(`${id}.LOUVRES`, "Ventilation louvres", "Filtered air inlet.", { shape: box(w * 0.4, 0.006, 0.008), instances: row([0, y0 + 0.08, d / 2 + 0.024], [0, y0 + 0.2, d / 2 + 0.024], 6), mat: "dark-anodised", ...feature({ kind: "panel" }) }));
  if (plinth > 0) kids.push(d2(part(`${id}.PLINTH`, "Plinth", "Raises the cabinet above the floor.", { shape: box(w, plinth, d * 0.9), at: [0, plinth / 2, 0], mat: "dark-anodised", kind: "structure" })));
  if (o.glands) kids.push(part(`${id}.GLANDS`, "Cable glands", "Seal the cable entries.", { shape: hex(0.03, 0.02), instances: row([-w * 0.3, y0 - 0.014, 0], [w * 0.3, y0 - 0.014, 0], o.glands), mat: "plastic-dark", ...feature({ kind: "fitting" }) }));
  if (o.inside?.length) kids.push(group(`${id}.INSIDE`, "Internal equipment", "Mounting plate and equipment behind the door.", [
    part(`${id}.MPLATE`, "Mounting plate", "Galvanised equipment plate.", { shape: box(w - 0.06, h - 0.08, 0.003), at: [0, y0 + h / 2, -d / 2 + 0.03], mat: "galvanised", kind: "structure" }),
    ...o.inside,
  ], { internal: true, kind: "electronics" }));
  return group(id, name, fn, kids, { at: o.at, rot: o.rot, kind: "enclosure" });
}

export type PcbLayout = "telemetry" | "gateway" | "sensor";

/**
 * A printed circuit board laid out by function (decision: never random placement). Board in the
 * x–z plane, top face at y = t; origin at the board centre. Zones run left to right: power entry
 * and regulation, controller, communications, connectors.
 */
export function pcb(id: string, name: string, layout: PcbLayout, w: number, d: number, o: { at?: V3; rot?: V3; internal?: boolean } = {}): PartNode {
  const t = 0.0016;
  const top = t + 0.0005;
  const x = (f: number) => -w / 2 + w * f;
  const z = (f: number) => -d / 2 + d * f;
  const kids: PartNode[] = [
    part(`${id}.BOARD`, "Board", "FR-4 laminate with solder mask.", { shape: box(w, t, d), at: [0, t / 2, 0], mat: "pcb", kind: "electronics" }),
    part(`${id}.HOLES`, "Mounting holes", "Plated holes for the standoffs.", { shape: annulus(0.0032, 0.0016, 0.0004, 20), instances: [[x(0.04), t + 0.0002, z(0.06)], [x(0.96), t + 0.0002, z(0.06)], [x(0.04), t + 0.0002, z(0.94)], [x(0.96), t + 0.0002, z(0.94)]], mat: "copper", ...feature({ kind: "electronics" }) }),
    // Power entry and regulation (left).
    part(`${id}.PWRIN`, "Power-entry connector", "Supply input.", { shape: box(0.01, 0.009, 0.015), at: [x(0.05), top + 0.0045, z(0.5)], mat: "plastic-dark", kind: "fitting", detail: 2 }),
    part(`${id}.REG`, "Voltage regulators", "Step the supply down to the logic rails.", { shape: box(0.0066, 0.0023, 0.0061), instances: [[x(0.15), top + 0.0012, z(0.35)], [x(0.15), top + 0.0012, z(0.65)]], mat: "plastic-dark", kind: "electronics", detail: 2 }),
    part(`${id}.IND`, "Power inductor", "Switching regulator inductor.", { shape: box(0.006, 0.004, 0.006), at: [x(0.24), top + 0.002, z(0.35)], mat: "plastic-dark", ...feature({ kind: "electronics" }) }),
    part(`${id}.BULK`, "Bulk capacitors", "Input and output smoothing.", { shape: cyl(0.0032, 0.0055, undefined, 16), instances: [[x(0.24), top + 0.0028, z(0.62)], [x(0.24), top + 0.0028, z(0.8)]], mat: "aluminium", ...feature({ kind: "electronics" }) }),
    // Controller (centre).
    d2(part(`${id}.MCU`, "Microcontroller", "Runs the firmware; samples, timestamps and frames the data.", { shape: box(0.012, 0.0014, 0.012), at: [x(0.47), top + 0.0007, z(0.5)], mat: "plastic-dark", kind: "electronics" })),
    part(`${id}.XTAL`, "Crystal", "Clock reference.", { shape: rbox(0.005, 0.0012, 0.0032, 0.0005), at: [x(0.47), top + 0.0006, z(0.24)], mat: "stainless", ...feature({ kind: "electronics" }) }),
    part(`${id}.DECOUPLE`, "Decoupling capacitors", "Local supply filtering at the controller pins.", { shape: box(0.0016, 0.0008, 0.0008), instances: [[x(0.38), top + 0.0004, z(0.4)], [x(0.38), top + 0.0004, z(0.6)], [x(0.56), top + 0.0004, z(0.4)], [x(0.56), top + 0.0004, z(0.6)], [x(0.47), top + 0.0004, z(0.72)]], mat: "brass", ...feature({ kind: "electronics" }) }),
    part(`${id}.MEM`, "Memory", "Non-volatile storage.", { shape: box(0.005, 0.0012, 0.004), at: [x(0.47), top + 0.0006, z(0.82)], mat: "plastic-dark", kind: "electronics", detail: 2 }),
  ];
  if (layout === "sensor") {
    kids.push(
      part(`${id}.AFE`, "Signal-conditioning front end", "Amplifies and filters the sensor signals before conversion.", { shape: box(0.006, 0.0012, 0.005), instances: [[x(0.68), top + 0.0006, z(0.35)], [x(0.68), top + 0.0006, z(0.65)]], mat: "plastic-dark", kind: "electronics", detail: 2 }),
      part(`${id}.RNET`, "Precision resistors", "Gain and filter networks.", { shape: box(0.002, 0.0006, 0.0012), instances: row([x(0.76), top + 0.0003, z(0.3)], [x(0.76), top + 0.0003, z(0.7)], 5), mat: "plastic-dark", ...feature({ kind: "electronics" }) }),
    );
  } else {
    kids.push(
      part(`${id}.XCVR`, layout === "gateway" ? "Ethernet PHY and magnetics" : "Bus transceivers", layout === "gateway" ? "Physical network interface." : "Isolated field-bus interface.", { shape: box(0.007, 0.0014, 0.006), instances: [[x(0.68), top + 0.0007, z(0.35)], [x(0.68), top + 0.0007, z(0.65)]], mat: "plastic-dark", kind: "electronics", detail: 2 }),
      part(`${id}.ISO`, "Isolation", "Galvanic isolation between logic and field side.", { shape: box(0.008, 0.002, 0.006), at: [x(0.76), top + 0.001, z(0.5)], mat: "plastic-grey", ...feature({ kind: "electronics" }) }),
    );
  }
  kids.push(
    d2(part(`${id}.HEADERS`, "Field connectors", "Signal and network connectors on the board edge.", { shape: box(0.012, 0.012, 0.014), instances: [[x(0.92), top + 0.006, z(0.3)], [x(0.92), top + 0.006, z(0.7)]], mat: "plastic-dark", kind: "fitting" })),
    part(`${id}.PINS`, "Connector pins", "Contacts.", { shape: box(0.0006, 0.004, 0.0006), instances: [...row([x(0.9), top + 0.012, z(0.25)], [x(0.9), top + 0.012, z(0.35)], 4), ...row([x(0.9), top + 0.012, z(0.65)], [x(0.9), top + 0.012, z(0.75)], 4)], mat: "brass", ...feature({ kind: "electronics" }) }),
    part(`${id}.STATUS`, "Status LEDs", "Power, run and link indication.", { shape: box(0.0016, 0.0007, 0.0008), instances: row([x(0.84), top + 0.0004, z(0.08)], [x(0.84), top + 0.0004, z(0.2)], 3), mat: "led", ...feature({ kind: "light" }) }),
  );
  return group(id, name, `Printed circuit board (${layout} layout): power, controller, ${layout === "sensor" ? "signal conditioning" : "communications"} and connectors in functional zones.`, kids, { at: o.at, rot: o.rot, kind: "electronics", internal: o.internal });
}

// ── Building services ──

/** Ladder-type cable tray along X from x = 0, width w; origin at the start, tray bottom at y = 0. */
export function cableTray(id: string, L: number, w = 0.3, o: { at?: V3; rot?: V3; hangers?: number; detail?: DetailLevel } = {}): PartNode {
  const rungs = Math.max(2, Math.floor(L / 0.3));
  const kids: PartNode[] = [
    part(`${id}.RAILS`, "Side rails", "Galvanised C-section rails.", { shape: box(L, 0.08, 0.012), instances: [[L / 2, 0.04, -w / 2], [L / 2, 0.04, w / 2]], mat: "galvanised", kind: "structure" }),
    part(`${id}.RUNGS`, "Rungs", "Cable supports.", { shape: box(0.025, 0.012, w), instances: Array.from({ length: rungs }, (_, i) => [0.15 + i * 0.3, 0.006, 0] as V3), mat: "galvanised", kind: "structure", detail: 2 }),
  ];
  if (o.hangers) kids.push(part(`${id}.HANGERS`, "Threaded-rod hangers", "Suspend the tray.", { shape: cyl(0.005, o.hangers, undefined, 10), instances: Array.from({ length: Math.max(2, Math.floor(L / 1.5) + 1) }, (_, i) => [Math.min(L, i * 1.5), o.hangers! / 2 + 0.08, -w / 2 - 0.015] as V3), mat: "galvanised", kind: "structure", detail: 2 }));
  kids.push(part(`${id}.CABLES`, "Cables", "Power and data cables laid in the tray.", { shape: box(L, 0.03, w * 0.7), at: [L / 2, 0.027, 0], mat: "cable", kind: "cable", detail: 2 }));
  return group(id, "Cable tray", "Carries power and data cables between rooms and equipment.", kids, { at: o.at, rot: o.rot, kind: "structure", detail: o.detail });
}

/** A 19-inch rack, 42 U, standing on y = 0, front on +Z; `units` from the bottom (heights in U). */
export function equipmentRack(id: string, name: string, units: { u: number; kind: "server" | "switch" | "patch" | "ups" | "blank" | "daq"; label: string }[], o: { at?: V3; rot?: V3 } = {}): PartNode {
  const U = 0.04445;
  const W = 0.6;
  const D = 1.0;
  const H = 42 * U + 0.12;
  const kids: PartNode[] = [
    part(`${id}.FRAME`, "Rack frame", "Welded frame with side panels.", { shape: rbox(W, H, D, 0.01), at: [0, H / 2, 0], mat: "dark-anodised", kind: "enclosure" }),
    part(`${id}.RAILS`, "19-inch mounting rails", "Equipment rails.", { shape: box(0.02, H - 0.1, 0.004), instances: [[-0.24, H / 2, D / 2 + 0.003], [0.24, H / 2, D / 2 + 0.003]], mat: "galvanised", ...feature({ kind: "structure", detail: 2 }) }),
  ];
  let y = 0.06;
  const leds: V3[] = [];
  const ports: V3[] = [];
  units.forEach((e, i) => {
    const h = e.u * U - 0.002;
    const mat: MaterialId = e.kind === "ups" ? "plastic-dark" : e.kind === "patch" ? "brushed-steel" : e.kind === "blank" ? "dark-anodised" : "plastic-dark";
    kids.push(d2(part(`${id}.U${i + 1}`, e.label, e.kind === "server" ? "Compute server." : e.kind === "switch" ? "Network switch." : e.kind === "patch" ? "Patch panel terminating structured cabling." : e.kind === "ups" ? "Uninterruptible power supply." : e.kind === "daq" ? "Data-acquisition chassis." : "Blanking panel.", { shape: box(0.482, h, 0.012), at: [0, y + h / 2, D / 2 + 0.012], mat, kind: e.kind === "blank" ? "panel" : "electronics", dims: `${e.u} U (19-inch series)`, source: "estimate" })));
    if (e.kind === "server" || e.kind === "ups" || e.kind === "daq") leds.push([0.2, y + h / 2, D / 2 + 0.019]);
    if (e.kind === "switch" || e.kind === "patch") for (let k = 0; k < 12; k++) ports.push([-0.18 + k * 0.03, y + h / 2, D / 2 + 0.0185]);
    y += e.u * U;
  });
  if (leds.length) kids.push(part(`${id}.LEDS`, "Status LEDs", "Equipment state.", { shape: box(0.004, 0.004, 0.002), instances: leds, mat: "led", ...feature({ kind: "light" }) }));
  if (ports.length) kids.push(part(`${id}.PORTS`, "Network ports", "RJ45 ports.", { shape: box(0.014, 0.012, 0.002), instances: ports, mat: "plastic-grey", ...feature({ kind: "fitting" }) }));
  return group(id, name, "19-inch equipment rack.", kids, { at: o.at, rot: o.rot, kind: "enclosure", source: "estimate" });
}

/** A desktop monitor on a stand, screen facing +Z, standing on y = 0; `w` screen width. */
export function monitorUnit(id: string, name: string, w = 0.6, o: { at?: V3; rot?: V3 } = {}): PartNode {
  const h = w * 0.58;
  return group(id, name, "Operator display.", [
    part(`${id}.BEZEL`, "Housing", "Display housing.", { shape: rbox(w, h, 0.04, 0.008), at: [0, 0.14 + h / 2, 0], mat: "plastic-dark", kind: "display" }),
    part(`${id}.PANEL`, "Display panel", "Active area.", { shape: box(w - 0.02, h - 0.02, 0.002), at: [0, 0.14 + h / 2, 0.0215], mat: "screen", kind: "display" }),
    part(`${id}.NECK`, "Stand neck", "Height-adjustable stand.", { shape: box(0.05, 0.16, 0.03), at: [0, 0.08, -0.04], mat: "brushed-steel", kind: "structure", detail: 2 }),
    part(`${id}.FOOT`, "Stand base", "Base.", { shape: rbox(0.22, 0.012, 0.18, 0.004), at: [0, 0.006, -0.03], mat: "brushed-steel", kind: "structure" }),
  ], { at: o.at, rot: o.rot, kind: "display" });
}

/** Fixed camera with sunshield and bracket; origin at the wall bracket, lens along +Z. */
export function cameraUnit(id: string, name: string, o: { at?: V3; rot?: V3; model?: string; joint?: PartNode["joint"] } = {}): PartNode {
  return group(id, name, "Captures video of its field of view.", [
    part(`${id}.BRACKET`, "Wall bracket", "Fixes the camera.", { shape: box(0.06, 0.08, 0.02), at: [0, 0, 0.01], mat: "machine-paint", kind: "structure" }),
    part(`${id}.ARM`, "Arm", "Holds the housing off the wall.", { shape: cyl(0.012, 0.14, undefined, 12), at: [0, 0, 0.09], rot: ALONG_Z, mat: "machine-paint", kind: "structure", detail: 2 }),
    group(`${id}.HEAD`, "Camera head", "Housing, lens and window.", [
      part(`${id}.HOUSING`, "Housing", "Sealed camera housing.", { shape: rbox(0.08, 0.075, 0.22, 0.012), at: [0, 0.05, 0.22], mat: "white-paint", kind: "enclosure" }),
      part(`${id}.SHIELD`, "Sunshield", "Shades the window.", { shape: box(0.1, 0.006, 0.26), at: [0, 0.092, 0.23], mat: "white-paint", kind: "panel", detail: 2 }),
      part(`${id}.LENS`, "Lens", "Optics.", { shape: cyl(0.025, 0.04, undefined, 24), at: [0, 0.05, 0.33], rot: ALONG_Z, mat: "dark-anodised", kind: "sensor", detail: 2 }),
      part(`${id}.WINDOW`, "Window", "Front glass.", { shape: cyl(0.028, 0.004, undefined, 24), at: [0, 0.05, 0.333], rot: ALONG_Z, mat: "glass", ...feature({ kind: "panel" }) }),
      part(`${id}.CONN`, "Power and data connector", "Single-cable power and video.", { shape: cyl(0.008, 0.03, undefined, 12), at: [0, 0.01, 0.13], mat: "brushed-steel", ...feature({ kind: "fitting" }) }),
    ], { kind: "sensor", joint: o.joint }),
  ], { at: o.at, rot: o.rot, kind: "sensor", model: o.model, interfaces: [{ kind: "Data", direction: "out", to: "camera-system", note: "Video" }] });
}

/** Linear profile-rail guide along X from x = 0 with carriages at `carriages` (x positions, relative to the moving frame when `moving`). Origin at the rail start, rail base on y = 0. */
export function profileRail(id: string, L: number, size = 0.035, o: { at?: V3; rot?: V3 } = {}): PartNode {
  const holes = Math.max(2, Math.floor(L / 0.06));
  return group(id, `Profile rail (${Math.round(size * 1000)} mm series)`, "Precision linear guide carrying the moving stage.", [
    part(`${id}.RAIL`, "Rail", "Hardened guide rail.", { shape: rbox(L, size * 0.85, size, size * 0.04), at: [L / 2, size * 0.425, 0], mat: "stainless", kind: "bearing", source: "estimate" }),
    part(`${id}.CAPS`, "Bolt-hole caps", "Plug the rail fixing holes.", { shape: cyl(size * 0.2, 0.001, undefined, 16), instances: Array.from({ length: holes }, (_, i) => [0.03 + i * 0.06, size * 0.85 + 0.0005, 0] as V3), mat: "plastic-dark", ...feature({ kind: "fastener" }) }),
    part(`${id}.STOPS`, "End stops", "Mechanical over-travel stops.", { shape: rbox(0.03, size * 1.6, size * 1.6, 0.004), instances: [[-0.015, size * 0.8, 0], [L + 0.015, size * 0.8, 0]], mat: "safety-yellow", kind: "safety", detail: 2 }),
  ], { at: o.at, rot: o.rot, kind: "bearing", source: "estimate" });
}

/** A carriage block for a profile rail of the given size; origin at the rail top centre line. */
export function railCarriage(id: string, size = 0.035, at: V3 = [0, 0, 0]): PartNode {
  return group(id, "Guide carriage", "Recirculating-ball carriage.", [
    part(`${id}.BLOCK`, "Carriage block", "Ball-recirculating block.", { shape: rbox(size * 2.6, size * 0.75, size * 2.1, size * 0.08), at: [0, size * 0.1, 0], mat: "stainless", kind: "bearing" }),
    part(`${id}.SEALS`, "End seals", "Exclude contamination.", { shape: box(0.006, size * 0.65, size * 1.9), instances: [[-size * 1.33, size * 0.1, 0], [size * 1.33, size * 0.1, 0]], mat: "rubber", ...feature({ kind: "seal" }) }),
    part(`${id}.NIPPLE`, "Grease nipple", "Lubrication point.", { shape: hex(0.008, 0.008), at: [size * 1.4, size * 0.2, 0], rot: ALONG_X, mat: "brass", ...feature({ kind: "fitting" }) }),
  ], { at, kind: "bearing" });
}

/** Ball screw along X from x = 0 with fixed and floating support bearings; origin at the screw start on its axis. */
export function ballScrew(id: string, L: number, d = 0.032, o: { at?: V3; rot?: V3 } = {}): PartNode {
  return group(id, `Ball screw (Ø${Math.round(d * 1000)} mm)`, "Converts motor rotation into axis travel.", [
    part(`${id}.SCREW`, "Screw shaft", "Ground ball-screw shaft.", { shape: cyl(d / 2, L, undefined, 20), at: [L / 2, 0, 0], rot: ALONG_X, mat: "stainless", kind: "transmission", source: "estimate" }),
    part(`${id}.SUPPORTS`, "Support bearings", "Fixed (motor end) and floating (far end) supports.", { shape: rbox(0.05, d * 2.6, d * 2.2, 0.004), instances: [[0.025, -d * 0.2, 0], [L - 0.025, -d * 0.2, 0]], mat: "dark-anodised", kind: "bearing" }),
  ], { at: o.at, rot: o.rot, kind: "transmission" });
}

/** Ball nut with flange, on a screw along X; origin on the screw axis. */
export function ballNut(id: string, d = 0.032, at: V3 = [0, 0, 0]): PartNode {
  return group(id, "Ball nut", "Recirculating ball nut fixed to the moving carriage.", [
    part(`${id}.NUT`, "Nut body", "Ball nut.", { shape: cyl(d * 0.9, d * 2, undefined, 24), rot: ALONG_X, mat: "stainless", kind: "transmission" }),
    part(`${id}.FLANGE`, "Nut flange", "Bolted to the nut housing.", { shape: cyl(d * 1.4, 0.012, undefined, 24), at: [-d, 0, 0], rot: ALONG_X, mat: "stainless", kind: "structure", detail: 2 }),
  ], { at, kind: "transmission" });
}

/** Rope drum with flanges along X, centred at the origin; the rope layer is drawn on the drum. */
export function ropeDrum(id: string, d: number, L: number, o: { at?: V3; joint?: PartNode["joint"] } = {}): PartNode {
  return group(id, "Rope drum", "Stores and pays out the suspension cable.", [
    part(`${id}.BARREL`, "Drum barrel", "Grooved barrel.", { shape: cyl(d / 2, L, undefined, 32), rot: ALONG_X, mat: "brushed-steel", kind: "mechanism" }),
    part(`${id}.ROPE`, "Rope layer", "Wire rope on the drum.", { shape: cyl(d / 2 + 0.004, L * 0.7, undefined, 32), rot: ALONG_X, mat: "stainless", kind: "cable", detail: 2 }),
    part(`${id}.FLANGES`, "Drum flanges", "Keep the rope on the barrel.", { shape: cyl(d / 2 + 0.018, 0.008, undefined, 32), instances: [[-L / 2, 0, 0], [L / 2, 0, 0]], rot: ALONG_X, mat: "brushed-steel", kind: "structure" }),
    part(`${id}.SPOKE`, "Index mark", "Shows drum rotation.", { shape: box(0.004, d * 0.4, 0.002), at: [L / 2 + 0.006, d * 0.2, 0], mat: "safety-red", ...feature({ kind: "panel" }) }),
  ], { at: o.at, kind: "mechanism", joint: o.joint });
}

/** Grooved sheave (pulley) about Z, centred at the origin. */
export function sheave(id: string, name: string, d: number, o: { at?: V3; rot?: V3 } = {}): PartNode {
  const w = d * 0.22;
  return group(id, name, "Turns the cable through an angle with low friction.", [
    part(`${id}.WHEEL`, "Sheave wheel", "Grooved wheel on a sealed bearing.", { shape: lathe([[d * 0.1, -w / 2], [d / 2, -w / 2], [d * 0.44, 0], [d / 2, w / 2], [d * 0.1, w / 2]], 32), rot: [Math.PI / 2, 0, 0], mat: "brushed-steel", kind: "mechanism" }),
    part(`${id}.PIN`, "Axle pin", "Carries the wheel.", { shape: cyl(d * 0.08, w * 1.6, undefined, 16), rot: ALONG_Z, mat: "stainless", kind: "bearing", detail: 2 }),
  ], { at: o.at, rot: o.rot, kind: "mechanism" });
}

export { ALONG_X, ALONG_Z, ring, row };
export type { PartKind };
