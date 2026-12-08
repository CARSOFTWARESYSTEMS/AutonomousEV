// SsET 05 Docking Adaptors and Hatches: flagship reference-quality assembly (R2, brief §18 and §33
// phase 4). A representative peripheral docking adaptor on a ground test stand: structural flange,
// transfer tunnel, interface ring with twelve structural hooks, a guide ring with three petals on
// six actuators, seals, alignment pins, umbilical connectors, capture sensors and a crew hatch.
// Capture-ring travel, hook closure and hatch swing follow M-HATCH. No official interface geometry,
// hook count, seal design, actuator layout or dimensions: everything here is representative.
//
// Local frame: the port axis is +Z at height PORT_Y; +Z faces the approaching vehicle.
import { ALONG_Z, annulus, basisEuler, box, cyl, extrude, group, hex, lathe, part, pipe, rbox, rhs, ibeam, ringZ, torus } from "./build";
import type { Assembly, PartNode, V3 } from "./types";

const PORT_Y = 1.4;
const HOOK_R = 0.82;
const GUIDE_R = 0.66;
const PIN_R = 0.87;

const polar = (r: number, deg: number, z: number, y0 = PORT_Y): V3 => [r * Math.cos((deg * Math.PI) / 180), y0 + r * Math.sin((deg * Math.PI) / 180), z];
const pad = (n: number) => String(n).padStart(2, "0");

/** Hook profile in (radial, axial): a lever whose tip turns in towards the port axis. */
const HOOK: [number, number][] = [[-0.015, -0.02], [0.025, -0.02], [0.03, 0.11], [-0.005, 0.15], [-0.055, 0.15], [-0.055, 0.125], [-0.02, 0.11]];

/** One structural hook: pivots about its tangent axis; open at hooks = 0, closed at hooks = 1. */
function hook(k: number): PartNode {
  const deg = k * 30;
  const id = `DAH.HOOKS.${pad(k + 1)}`;
  return group(id, `Structural hook ${pad(k + 1)}`, "Closes over the mating ring to hard-latch the interface.", [
    part(`${id}.LEVER`, `Hook ${pad(k + 1)} lever`, "Machined hook; its tip engages the mating hook.", { shape: extrude(HOOK, 0.04, 0.004), rot: [Math.PI / 2, 0, 0], mat: "brushed-steel", material: "High-strength steel (representative)", failures: ["Hook fails to close (simulated jam)"] }),
    part(`${id}.PIN`, `Hook ${pad(k + 1)} pivot pin`, "Hinge pin through the hook and its bracket.", { shape: cyl(0.01, 0.07, undefined, 16), mat: "aluminium" }),
  ], { at: polar(HOOK_R, deg, 0.67), rot: [0, 0, (deg * Math.PI) / 180], joint: { kind: "revolute", axis: [0, 1, 0], driver: "hooks", offset: 0.9, scale: -0.9 }, model: "M-HATCH" });
}

/** Guide petal profile in (tangent, axial), centred, with a lightening hole. */
const PETAL: [number, number][] = [[-0.2, -0.15], [0.2, -0.15], [0.05, 0.15], [-0.05, 0.15]];
const PETAL_HOLE: [number, number][] = [[-0.08, -0.1], [0.08, -0.1], [0, 0.06]];
const LEAN = -0.22; // petals lean in towards the axis to funnel the mating half

function petal(k: number): PartNode {
  const a = ((90 + k * 120) * Math.PI) / 180;
  const tangent: V3 = [-Math.sin(a), Math.cos(a), 0];
  const radial: V3 = [Math.cos(a), Math.sin(a), 0];
  const axial: V3 = [Math.sin(LEAN) * radial[0], Math.sin(LEAN) * radial[1], Math.cos(LEAN)];
  const normal: V3 = [Math.cos(LEAN) * radial[0], Math.cos(LEAN) * radial[1], -Math.sin(LEAN)];
  const at: V3 = [GUIDE_R * radial[0] + 0.15 * axial[0], GUIDE_R * radial[1] + 0.15 * axial[1], 0.15 * axial[2]];
  return part(`DAH.RING.PETAL.${k + 1}`, `Guide petal ${k + 1}`, "Funnels the mating half into alignment before capture.", { shape: extrude(PETAL, 0.02, 0.004, [PETAL_HOLE]), at, rot: basisEuler(tangent, axial, normal), mat: "aluminium", material: "Aluminium alloy plate (representative)" });
}

export const DOCK_ADAPTOR: Assembly = {
  id: "docking-adaptors-and-hatches",
  system: "docking-adaptors-and-hatches",
  name: "Docking Adaptors and Hatches — representative peripheral adaptor and crew hatch",
  view: { target: [0, 1.4, 0.1], distance: 4.8, az: 38, el: 14 },
  drivers: { hatch: 0, ring: 0, hooks: 0 },
  notes: [
    "Representative adaptor and hatch; no official interface geometry, hook count, seal design or dimensions.",
    "Capture-ring travel, hook closure and hatch swing follow M-HATCH. The test stand, fasteners and harness are representative engineering detail.",
  ],
  root: group("DAH", "Docking adaptor and hatch", "Capture, latch and crew-transfer interface at a module port.", [
    group("DAH.STRUCT", "Port structure", "Carries docking loads from the interface ring into the module port.", [
      part("DAH.MOUNT", "Port mounting ring", "Represents the module port structure; carries the adaptor on the test stand.", { shape: annulus(1.12, 0.8, 0.08, 96), at: [0, PORT_Y, -0.24], rot: ALONG_Z, mat: "mild-steel", material: "Structural steel, painted (representative)" }),
      part("DAH.SPACER", "Flange spacer", "Sets the flange off the mounting ring.", { shape: annulus(0.95, 0.8, 0.04, 96), at: [0, PORT_Y, -0.18], rot: ALONG_Z, mat: "dark-anodised" }),
      part("DAH.FLANGE", "Structural flange", "Bolts the adaptor to the module port.", { shape: annulus(0.95, 0.58, 0.1, 96), at: [0, PORT_Y, -0.11], rot: ALONG_Z, mat: "brushed-steel", material: "Aluminium alloy forging (representative)" }),
      part("DAH.FLANGE.BOLTS", "Flange bolts (×36)", "Clamp the flange to the port; torqued to a recorded value.", { shape: hex(0.026, 0.014), at: [0, PORT_Y, 0], instances: ringZ(0.885, 36, -0.053), rot: ALONG_Z, mat: "brushed-steel", maintenance: "Torque audit after every campaign." }),
      part("DAH.TUNNEL", "Transfer tunnel", "Pressurised crew-transfer passage.", { shape: lathe([[0.56, -0.31], [0.6, -0.31], [0.6, 0.31], [0.56, 0.31], [0.56, -0.31]], 96), at: [0, PORT_Y, 0.25], rot: ALONG_Z, mat: "white-paint", material: "Aluminium alloy shell (representative)" }),
      part("DAH.TUNNEL.STIFFENERS", "Ring stiffeners", "Stiffen the tunnel shell against pressure and docking loads.", { shape: torus(0.6, 0.014), at: [0, PORT_Y, 0], instances: [[0, 0, 0.06], [0, 0, 0.25], [0, 0, 0.44]], mat: "aluminium" }),
      part("DAH.TUNNEL.HANDRAILS", "Tunnel handrails", "Crew translation aids through the tunnel.", { shape: pipe([[0, 0, 0.02], [0, 0, 0.48]], 0.012), instances: [polar(0.5, 200, 0), polar(0.5, 340, 0)], mat: "safety-yellow" }),
      part("DAH.INTERFACE", "Interface ring", "Structural ring that carries the hooks, seals, pins and connectors.", { shape: annulus(0.92, 0.58, 0.08, 96), at: [0, PORT_Y, 0.6], rot: ALONG_Z, mat: "aluminium", material: "Aluminium alloy, machined (representative)" }),
      part("DAH.SEALS", "Inner seal", "Inner elastomer seal for the pressurised joint.", { shape: torus(0.72, 0.008), at: [0, PORT_Y, 0.642], mat: "rubber", material: "Silicone elastomer (representative)" }),
      part("DAH.SEALS.OUTER", "Outer seal", "Second seal bead; redundancy for the pressurised joint.", { shape: torus(0.745, 0.008), at: [0, PORT_Y, 0.642], mat: "rubber" }),
    ]),
    group("DAH.HOOKS", "Structural hooks (×12)", "Hard-latch the interface after the guide ring retracts.", [
      part("DAH.HOOKS.BRACKETS", "Hook brackets", "Bosses that carry each hook pivot.", { shape: cyl(0.032, 0.05, undefined, 24), at: [0, PORT_Y, 0], instances: ringZ(HOOK_R, 12, 0.665), rot: ALONG_Z, mat: "dark-anodised" }),
      part("DAH.HOOKS.DRIVES", "Hook drive motors (×2)", "Drive the hook gang through a common linkage.", { shape: rbox(0.1, 0.16, 0.08, 0.012), at: [0, PORT_Y, 0], instances: [polar(0.68, 60, 0.45, 0), polar(0.68, 240, 0.45, 0)], rot: [0, 0, Math.PI / 3], mat: "dark-anodised", failures: ["Hook drive overcurrent"], interfaces: [{ kind: "Electrical", direction: "in", to: "docking-adaptors-and-hatches" }] }),
      part("DAH.HOOKS.LINKAGE", "Hook drive linkage", "Cable run that turns every hook together.", { shape: torus(0.66, 0.008), at: [0, PORT_Y, 0.53], mat: "brushed-steel", internal: true }),
      ...Array.from({ length: 12 }, (_, k) => hook(k)),
    ], { model: "M-HATCH" }),
    group("DAH.RING", "Guide ring and petals", "Extends for capture, then retracts to pull the halves together.", [
      part("DAH.RING.BODY", "Capture ring", "Carries the petals and capture latches.", { shape: torus(GUIDE_R, 0.035), mat: "aluminium" }),
      ...[0, 1, 2].map(petal),
      part("DAH.RING.LATCHES", "Capture latches (×3)", "Soft-capture the mating half on first contact.", { shape: rbox(0.06, 0.05, 0.05, 0.008), instances: [0, 1, 2].map((k) => polar(0.6, 90 + k * 120, 0.03, 0)), mat: "safety-yellow", failures: ["Capture latch fails to engage"] }),
      part("DAH.RING.RODS", "Actuator rods (×6)", "Extend and retract the guide ring.", { shape: cyl(0.012, 0.36, undefined, 16), instances: Array.from({ length: 6 }, (_, k) => polar(0.62, 30 + k * 60, -0.18, 0)), rot: ALONG_Z, mat: "brushed-steel" }),
    ], { at: [0, PORT_Y, 0.72], joint: { kind: "prismatic", axis: [0, 0, 1], driver: "ring", scale: 0.3 }, explode: [0, 0, 0.8], model: "M-HATCH" }),
    part("DAH.ACTUATORS", "Guide-ring actuators (×6)", "Ball-screw actuators: extend the ring, damp contact, retract.", { shape: cyl(0.026, 0.06, undefined, 24), at: [0, PORT_Y, 0], instances: Array.from({ length: 6 }, (_, k) => polar(0.62, 30 + k * 60, 0.67, 0)), rot: ALONG_Z, mat: "dark-anodised", model: "M-HATCH", sensors: ["Actuator position"] }),
    group("DAH.ALIGN", "Alignment and connectors", "Final alignment and the power and data umbilicals across the interface.", [
      part("DAH.ALIGN.PINS", "Alignment pins (×3)", "Engage the mating sockets for final alignment.", { shape: cyl(0.018, 0.08, undefined, 24), at: [0, PORT_Y, 0], instances: [15, 135, 255].map((d) => polar(PIN_R, d, 0.68, 0)), rot: ALONG_Z, mat: "brushed-steel" }),
      part("DAH.ALIGN.SOCKETS", "Alignment sockets (×3)", "Receive the mating pins.", { shape: annulus(0.03, 0.018, 0.012, 32), at: [0, PORT_Y, 0], instances: [75, 195, 315].map((d) => polar(PIN_R, d, 0.646, 0)), rot: ALONG_Z, mat: "dark-anodised" }),
      part("DAH.ALIGN.UMBILICALS", "Umbilical connectors (×2)", "Power and data across the interface after hard latch.", { shape: cyl(0.04, 0.06, undefined, 32), at: [0, PORT_Y, 0], instances: [45, 225].map((d) => polar(PIN_R, d, 0.67, 0)), rot: ALONG_Z, mat: "dark-anodised", interfaces: [{ kind: "Electrical", direction: "both", to: "mechanical-docking-platform" }, { kind: "Data", direction: "both", to: "telemetry-modules" }] }),
      group("DAH.TARGET", "Docking target", "Visual target for the approach camera (SsET 12).", [
        part("DAH.TARGET.POST", "Target post", "Holds the target above the interface ring.", { shape: rbox(0.04, 0.2, 0.04, 0.006), at: [0, PORT_Y + 1.02, 0.6], mat: "aluminium" }),
        part("DAH.TARGET.PLATE", "Target plate", "High-contrast backplate.", { shape: rbox(0.24, 0.24, 0.012, 0.004), at: [0, PORT_Y + 1.24, 0.6], mat: "white-paint", interfaces: [{ kind: "Data", direction: "out", to: "camera-system" }] }),
        part("DAH.TARGET.CROSS", "Target cross", "Alignment cross.", { shape: box(0.2, 0.02, 0.006), at: [0, PORT_Y + 1.24, 0.608], mat: "plastic-dark" }),
        part("DAH.TARGET.CROSS.V", "Target cross, vertical", "Alignment cross.", { shape: box(0.02, 0.2, 0.006), at: [0, PORT_Y + 1.24, 0.608], mat: "plastic-dark" }),
        part("DAH.TARGET.STANDOFF", "Target standoff", "Raised centre pin: parallax shows angular misalignment.", { shape: cyl(0.012, 0.08, undefined, 16), at: [0, PORT_Y + 1.24, 0.646], rot: ALONG_Z, mat: "plastic-dark" }),
      ]),
    ]),
    group("DAH.SENSORS", "Interface sensors", "Contact, capture, ring position, hook and hatch states to telemetry.", [
      part("DAH.SENSORS.CONTACT", "Contact and capture sensors (×3)", "Detect first contact and soft capture.", { shape: cyl(0.02, 0.04, undefined, 16), at: [0, PORT_Y, 0], instances: [105, 165, 285].map((d) => polar(PIN_R, d, 0.66, 0)), rot: ALONG_Z, mat: "plastic-dark", sensors: ["Contact", "Capture"], interfaces: [{ kind: "Data", direction: "out", to: "telemetry-modules" }] }),
      part("DAH.SENSORS.HATCH", "Hatch-closed sensor", "Confirms the hatch is closed and latched.", { shape: rbox(0.05, 0.05, 0.04, 0.008), at: [0.36, PORT_Y + 0.42, -0.06], mat: "plastic-dark", sensors: ["Hatch closed", "Hatch latched"], interfaces: [{ kind: "Data", direction: "out", to: "telemetry-modules" }] }),
      part("DAH.SENSORS.HARNESS", "Sensor harness", "Routes the sensor and drive lines to the junction box.", { shape: pipe([[0, PORT_Y + 0.64, 0.55], [0, PORT_Y + 0.64, 0.0], [0.45, PORT_Y + 0.78, -0.3], [0.95, PORT_Y + 0.6, -0.27]], 0.014), mat: "rubber" }),
      part("DAH.SENSORS.JBOX", "Junction box", "Terminates the adaptor harness; connects to the telemetry modules.", { shape: rbox(0.2, 0.26, 0.1, 0.012), at: [0.95, PORT_Y + 0.6, -0.23], mat: "plastic-grey", interfaces: [{ kind: "Data", direction: "out", to: "telemetry-modules" }, { kind: "Electrical", direction: "in", to: "facility-utilities" }] }),
    ]),
    part("DAH.FRAME", "Hatch frame", "Sealing land and latch strike for the crew hatch.", { shape: annulus(0.58, 0.48, 0.06, 96), at: [0, PORT_Y, -0.1], rot: ALONG_Z, mat: "dark-anodised" }),
    part("DAH.FRAME.HINGE", "Hinge bracket", "Carries the hatch hinge on the frame.", { shape: rbox(0.06, 0.5, 0.06, 0.01), at: [-0.61, PORT_Y, -0.14], mat: "dark-anodised" }),
    group("DAH.HATCH", "Hatch assembly", "Opens for crew transfer only when the interface is hard-latched.", [
      part("DAH.HATCH.DOOR", "Hatch door", "Dished pressure door; seals against the frame.", { shape: lathe([[0, -0.03], [0.5, -0.03], [0.52, -0.01], [0.52, 0.01], [0.45, 0.03], [0.3, 0.05], [0, 0.06]], 96), at: [0.56, 0, 0], rot: ALONG_Z, mat: "white-paint", material: "Aluminium alloy, machined (representative)", states: ["closed-latched", "closed-unlatched", "opening", "open", "jammed"] }),
      part("DAH.HATCH.SEAL", "Hatch seal", "Elastomer seal on the door rim.", { shape: torus(0.5, 0.01), at: [0.56, 0, 0.015], mat: "rubber" }),
      part("DAH.HATCH.WINDOW", "Viewing window", "Lets the crew check the far side before opening.", { shape: cyl(0.075, 0.02, undefined, 48), at: [0.56, 0.24, 0.045], rot: ALONG_Z, mat: "glass" }),
      part("DAH.HATCH.WINDOW.FRAME", "Window frame", "Retains the window pane.", { shape: torus(0.08, 0.008), at: [0.56, 0.24, 0.054], mat: "aluminium" }),
      part("DAH.HATCH.GEARBOX", "Latch gearbox", "Turns the handle motion into the latch-dog stroke.", { shape: rbox(0.18, 0.12, 0.06, 0.012), at: [0.56, -0.02, 0.085], mat: "dark-anodised", failures: ["Latch jam: hatch stops half-way"] }),
      part("DAH.HATCH.HANDLE", "Latch actuation handle", "Manual drive for the latch dogs.", { shape: pipe([[0.56, -0.02, 0.115], [0.56, -0.02, 0.15], [0.72, -0.02, 0.15], [0.72, -0.02, 0.19]], 0.012), mat: "safety-yellow" }),
      part("DAH.HATCH.GRAB", "Grab handle (module side)", "Handhold for opening from inside the module.", { shape: pipe([[0.4, 0, -0.03], [0.4, 0, -0.08], [0.72, 0, -0.08], [0.72, 0, -0.03]], 0.012), mat: "safety-yellow" }),
      part("DAH.HATCH.DOGS", "Latch dogs (×8)", "Engage the frame to hold the hatch closed.", { shape: rbox(0.04, 0.04, 0.03, 0.006), instances: ringZ(0.47, 8, 0.04, Math.PI / 8).map(([x, y, z]) => [x + 0.56, y, z] as V3), mat: "brushed-steel" }),
      part("DAH.HATCH.VALVE", "Pressure-equalisation valve", "Equalises pressure across the hatch before it opens.", { shape: cyl(0.03, 0.04, undefined, 24), at: [0.78, -0.18, 0.05], rot: ALONG_Z, mat: "brushed-steel", states: ["closed", "equalising", "equalised"] }),
      part("DAH.HATCH.KNUCKLES", "Hinge knuckles", "Pivot of the hatch.", { shape: cyl(0.032, 0.12, undefined, 24), instances: [[0, 0.2, 0], [0, -0.2, 0]], mat: "brushed-steel" }),
      part("DAH.HATCH.ARMS", "Hinge arms", "Carry the door off the hinge line.", { shape: rbox(0.2, 0.06, 0.03, 0.008), instances: [[0.1, 0.2, -0.04], [0.1, -0.2, -0.04]], mat: "dark-anodised" }),
    ], { at: [-0.56, PORT_Y, -0.17], joint: { kind: "revolute", axis: [0, 1, 0], driver: "hatch", scale: -1 }, model: "M-HATCH" }),
    group("DAH.STAND", "Test stand", "Holds the adaptor at port height for the docking platform.", [
      part("DAH.STAND.BASE", "Base beams", "Rolled-steel I-sections along the port axis.", { shape: ibeam(0.2, 0.15, 0.008, 0.012, 1.9), instances: [[-0.95, 0.12, -0.35], [0.95, 0.12, -0.35]], mat: "mild-steel", material: "Structural steel, painted (representative)" }),
      part("DAH.STAND.CROSS", "Cross beams", "Tie the base beams together.", { shape: ibeam(0.2, 0.15, 0.008, 0.012, 1.75), instances: [[0, 0.12, -1.2], [0, 0.12, 0.5]], rot: [0, Math.PI / 2, 0], mat: "mild-steel" }),
      part("DAH.STAND.COLUMNS", "Portal columns", "Carry the mounting ring.", { shape: rhs(0.16, 0.16, 0.008, 2.4), instances: [[-0.95, 1.42, -0.36], [0.95, 1.42, -0.36]], rot: [Math.PI / 2, 0, 0], mat: "mild-steel" }),
      part("DAH.STAND.HEADER", "Portal header", "Ties the column heads.", { shape: rhs(0.16, 0.16, 0.008, 2.06), at: [0, 2.7, -0.36], rot: [0, Math.PI / 2, 0], mat: "mild-steel" }),
      part("DAH.STAND.TIE", "Lower tie", "Braces the columns at the base.", { shape: rhs(0.12, 0.12, 0.006, 1.74), at: [0, 0.35, -0.36], rot: [0, Math.PI / 2, 0], mat: "mild-steel" }),
      part("DAH.STAND.BRACES", "Diagonal braces", "Resist the axial docking load.", { shape: rhs(0.1, 0.1, 0.006, 1.37), instances: [[-0.95, 0.76, -0.78], [0.95, 0.76, -0.78]], rot: [-0.9075, 0, 0], mat: "mild-steel" }),
      part("DAH.STAND.BRACKETS", "Ring brackets", "Bolt the mounting ring to the columns and header.", { shape: rbox(0.06, 0.34, 0.16, 0.01), instances: [[-1.06, PORT_Y, -0.3], [1.06, PORT_Y, -0.3]], mat: "dark-anodised" }),
      part("DAH.STAND.TOP", "Header bracket", "Carries the top of the mounting ring.", { shape: rbox(0.3, 0.12, 0.16, 0.01), at: [0, 2.56, -0.3], mat: "dark-anodised" }),
      part("DAH.STAND.PLATES", "Base plates", "Spread the stand load into the floor.", { shape: rbox(0.32, 0.02, 0.32, 0.004), instances: [[-0.95, 0.01, -1.2], [0.95, 0.01, -1.2], [-0.95, 0.01, 0.5], [0.95, 0.01, 0.5]], mat: "mild-steel" }),
      part("DAH.STAND.ANCHORS", "Anchor bolts (×16)", "Fix the stand to the floor slab.", { shape: hex(0.03, 0.02), instances: [[-0.95, -1.2], [0.95, -1.2], [-0.95, 0.5], [0.95, 0.5]].flatMap(([x, z]) => [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]].map(([dx, dz]) => [x + dx, 0.03, z + dz] as V3)), mat: "brushed-steel" }),
    ]),
  ], { model: "M-HATCH" }),
};
