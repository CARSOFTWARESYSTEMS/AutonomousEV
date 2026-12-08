// SsET 07 Bharat Arm: flagship reference-quality assembly (R2, brief §18 and §33 phase 4).
// Representative five-joint manipulator on a floor pedestal. Kinematic frames are exactly those of
// the tested model M-ARM-KIN (shoulder height h0 = 1.4 m, upper boom l1 = 2.4 m, lower boom
// l2 = 2.2 m, wrist-to-tool l3 = 0.6 m); everything else is representative engineering detail, not
// official Bharat Arm geometry, joint count, payload or actuators (RFP-SSET-04).
//
// Construction: white-painted booms on machined aluminium end fittings; graphite anodised joint
// drives, each with a motor, harmonic gear, crossed-roller bearing, absolute encoder and brake; a
// braided harness clamped along each boom; a tool flange, force/torque sensor and three-finger
// grapple with an alignment camera; a floor-anchored cast pedestal; a controller cabinet with a
// safety controller and emergency stop; an operator station; and a marked keep-out zone with a
// light curtain (the protective interlock the EoI asks for).
import { ARM } from "@/lib/mission-antariksh/models/armKinematics";
import { ALONG_X, ALONG_Z, annulus, cyl, extrude, group, hex, lathe, part, pipe, rbox, ring, ringZ, row, sphere, torus } from "./build";
import type { Assembly, PartNode, V3 } from "./types";

const NS = "Not specified in EoI";

/** Socket-head cap screws on a Z-facing flange (heads along local Z). */
const capScrews = (id: string, name: string, r: number, n: number, z: number, phase = 0): PartNode =>
  part(id, name, "Clamp the flange joint; torqued to a recorded value at assembly.", { shape: cyl(0.009, 0.012, undefined, 12), instances: ringZ(r, n, z, phase), rot: ALONG_Z, mat: "brushed-steel", material: "Stainless steel A4-70 (representative)", maintenance: "Torque audit after every campaign." });

/** A joint drive about local Z, centred on the joint axis: drum, end caps, screws and its internals. */
function drive(id: string, label: string, r: number, w: number, extras: PartNode[] = []): PartNode[] {
  const hw = w / 2;
  return [
    part(`${id}.DRUM`, `${label} actuator housing`, "Encloses and seals the joint drive; carries the boom fittings.", {
      shape: lathe([[0, -hw], [r - 0.012, -hw], [r, -hw + 0.012], [r, hw - 0.012], [r - 0.012, hw], [0, hw]], 64),
      rot: ALONG_Z,
      mat: "dark-anodised",
      material: "Aluminium alloy, hard-anodised (representative)",
      fidelity: "Representative",
    }),
    part(`${id}.CAPS`, `${label} end caps`, "Machined covers over the bearing and encoder; removable for maintenance.", { shape: annulus(r * 0.86, r * 0.3, 0.014), instances: [[0, 0, -hw - 0.007], [0, 0, hw + 0.007]], rot: ALONG_Z, mat: "aluminium", material: "Aluminium alloy, machined (representative)" }),
    capScrews(`${id}.SCREWS.A`, `${label} cap screws, outboard`, r * 0.72, 12, hw + 0.016),
    capScrews(`${id}.SCREWS.B`, `${label} cap screws, inboard`, r * 0.72, 12, -hw - 0.016),
    group(`${id}.INT`, `${label} drive train`, "Motor → harmonic gear → output bearing, with an encoder and a fail-safe brake.", [
      part(`${id}.MOTOR`, `${label} servo motor`, "Brushless DC motor; torque set by the joint servo loop.", { shape: cyl(r * 0.42, w * 0.55, undefined, 32), at: [0, 0, -w * 0.12], rot: ALONG_Z, mat: "copper", material: NS, failures: ["Motor overcurrent", "Winding over-temperature"], sensors: ["Motor current", "Winding temperature"], interfaces: [{ kind: "Electrical", direction: "in", to: "bharat-arm", note: "Three-phase drive from the joint servo amplifier" }] }),
      part(`${id}.GEAR`, `${label} harmonic gear`, "Strain-wave gear: high reduction, near-zero backlash.", { shape: torus(r * 0.6, r * 0.12), at: [0, 0, w * 0.26], mat: "brushed-steel", material: NS }),
      part(`${id}.BEARING`, `${label} crossed-roller bearing`, "Carries the joint's moment and axial loads.", { shape: torus(r * 0.82, r * 0.07), at: [0, 0, w * 0.36], mat: "brushed-steel", material: "Bearing steel (representative)", maintenance: "Grease check per campaign." }),
      part(`${id}.ENCODER`, `${label} absolute encoder`, "Measures the joint angle at the output (q).", { shape: cyl(r * 0.36, 0.03, undefined, 32), at: [0, 0, hw - 0.03], rot: ALONG_Z, mat: "plastic-dark", sensors: ["Absolute angle encoder (representative)"], failures: ["Encoder fault"], interfaces: [{ kind: "Data", direction: "out", to: "mission-control-software", note: "Joint angle to the arm controller" }] }),
      part(`${id}.BRAKE`, `${label} fail-safe brake`, "Spring-applied, power-released: holds the joint when power or the interlock drops.", { shape: cyl(r * 0.5, 0.04, undefined, 32), at: [0, 0, -hw + 0.04], rot: ALONG_Z, mat: "safety-red", states: ["released", "applied"] }),
    ], { internal: true }),
    ...extras,
  ];
}

/** A boom from x0 to x1 along local X: white tube, aluminium end fittings, harness and clamps. */
function boom(id: string, label: string, r: number, x0: number, x1: number): PartNode[] {
  const len = x1 - x0;
  const mid = (x0 + x1) / 2;
  const clampXs = row([x0 + 0.25, 0, 0], [x1 - 0.25, 0, 0], Math.max(2, Math.round(len / 0.45))).map((p) => p[0]);
  return [
    part(`${id}.TUBE`, `${label} tube`, "Primary structure of the link; carries bending and torsion between the joints.", { shape: lathe([[r * 0.92, -len / 2], [r, -len / 2 + 0.03], [r, len / 2 - 0.03], [r * 0.92, len / 2]], 48), at: [mid, 0, 0], rot: ALONG_X, mat: "white-paint", dims: `${label}: ${len.toFixed(2)} m between fittings (model)`, material: "Carbon-fibre tube, white topcoat (representative)", source: "assumption" }),
    part(`${id}.FITTINGS`, `${label} end fittings`, "Bonded and pinned aluminium fittings that join the tube to the joint housings.", { shape: lathe([[r * 1.04, -0.07], [r * 1.3, -0.035], [r * 1.3, 0.035], [r * 1.04, 0.07]], 48), instances: [[x0 + 0.07, 0, 0], [x1 - 0.07, 0, 0]], rot: ALONG_X, mat: "aluminium" }),
    part(`${id}.ADAPTERS`, `${label} joint adapters`, "Machined blocks that bolt each fitting to its joint drum.", { shape: rbox(0.16, r * 2.2, r * 2.2, 0.02), instances: [[x0 - 0.04, 0, 0], [x1 + 0.04, 0, 0]], mat: "aluminium" }),
    part(`${id}.HARNESS`, `${label} harness`, "Braided bundle: motor power, encoder data and brake lines for the outboard joints.", { shape: pipe([[x0 + 0.05, r + 0.03, r * 0.55], [mid, r + 0.035, r * 0.55], [x1 - 0.05, r + 0.03, r * 0.55]], 0.017), mat: "rubber", material: "Braided PET sleeve over shielded cables (representative)", interfaces: [{ kind: "Electrical", direction: "both", to: "bharat-arm" }, { kind: "Data", direction: "both", to: "mission-control-software" }] }),
    part(`${id}.CLAMPS`, `${label} harness clamps`, "Hold the harness to the boom without loading the conductors.", { shape: rbox(0.035, 0.05, 0.06, 0.008), instances: clampXs.map((x) => [x, r + 0.018, r * 0.55] as V3), mat: "aluminium" }),
    part(`${id}.TARGETS`, `${label} calibration targets`, "Optical targets for the camera system to verify link pose (SsET 12).", { shape: cyl(0.025, 0.004, undefined, 24), instances: [[mid - len * 0.25, 0, r + 0.002], [mid + len * 0.25, 0, r + 0.002]], rot: ALONG_Z, mat: "plastic-dark", interfaces: [{ kind: "Data", direction: "out", to: "camera-system" }] }),
  ];
}

/** Grapple finger: a machined finger whose tip hooks towards the tool axis (profile in x–y, extruded across z). */
const FINGER: [number, number][] = [[0, -0.012], [0.1, -0.012], [0.1, -0.032], [0.125, -0.032], [0.125, 0.012], [0, 0.012]];

export const ARM_ASSEMBLY: Assembly = {
  id: "bharat-arm",
  system: "bharat-arm",
  name: "Bharat Arm — representative five-joint manipulator",
  view: { target: [2.0, 2.0, 0], distance: 11, az: 35, el: 18 },
  drivers: { q1: 0.3, q2: 0.9, q3: -1.5, q4: -0.6, q5: 0 },
  notes: [
    "Kinematic frames from M-ARM-KIN (representative; RFP-SSET-04): shoulder height 1.4 m, upper boom 2.4 m, lower boom 2.2 m, wrist-to-tool 0.6 m.",
    "Joint angles in the 3D view are the model's q1…q5. Drive internals, fasteners and harnesses are representative engineering detail, not official geometry.",
  ],
  root: group("ARM", "Bharat Arm", "Payload positioning, alignment and representative berthing, manual or automated.", [
    group("ARM.BASE", "Base and pedestal", "Fixes the arm to the heavy-duty floor (CRF-01) and carries every load into it.", [
      part("ARM.BASEPLATE", "Base plate", "Spreads the overturning moment into the floor slab.", { shape: lathe([[0, 0], [0.62, 0], [0.62, 0.035], [0.6, 0.045], [0, 0.045]], 64), mat: "mild-steel", material: "Structural steel plate, painted (representative)" }),
      part("ARM.ANCHORS", "Anchor studs", "Chemical anchors into the slab (×8).", { shape: cyl(0.012, 0.09, undefined, 12), instances: ring(0.53, 8, 0.07, "y", Math.PI / 8), mat: "brushed-steel", material: "Galvanised steel stud (representative)" }),
      part("ARM.ANCHORS.NUTS", "Anchor nuts", "Hex nuts on the anchor studs.", { shape: hex(0.036, 0.022), instances: ring(0.53, 8, 0.058, "y", Math.PI / 8), mat: "brushed-steel" }),
      part("ARM.ANCHORS.WASHERS", "Anchor washers", "Hardened washers under the nuts.", { shape: annulus(0.026, 0.013, 0.004, 24), instances: ring(0.53, 8, 0.047, "y", Math.PI / 8), mat: "brushed-steel" }),
      part("ARM.PEDESTAL", "Pedestal", "Cast column that raises the shoulder to working height.", { shape: lathe([[0, 0.045], [0.44, 0.045], [0.44, 0.1], [0.34, 0.17], [0.3, 0.45], [0.31, 0.8], [0.36, 0.84], [0.36, 0.9], [0, 0.9]], 72), mat: "white-paint", material: "Cast steel, epoxy paint (representative)" }),
      part("ARM.PEDESTAL.PANEL", "Pedestal access panel", "Removable cover over the base connector bulkhead.", { shape: rbox(0.22, 0.28, 0.02, 0.006), at: [0, 0.48, 0.305], mat: "aluminium" }),
      part("ARM.PEDESTAL.PANEL.SCREWS", "Access-panel screws", "Quarter-turn fasteners.", { shape: cyl(0.008, 0.008, undefined, 12), instances: [[-0.09, 0.6, 0.318], [0.09, 0.6, 0.318], [-0.09, 0.36, 0.318], [0.09, 0.36, 0.318]], rot: ALONG_Z, mat: "brushed-steel" }),
      part("ARM.PEDESTAL.CONNECTOR", "Base connector", "Bulkhead connector for power, data and the safety loop.", { shape: cyl(0.04, 0.06, undefined, 24), at: [0, 0.22, -0.34], rot: ALONG_Z, mat: "dark-anodised", interfaces: [{ kind: "Electrical", direction: "in", to: "facility-utilities" }, { kind: "Data", direction: "both", to: "mission-control-software" }] }),
      part("ARM.CONDUIT", "Floor conduit", "Protected cable route from the pedestal to the controller cabinet.", { shape: pipe([[0, 0.22, -0.38], [0, 0.08, -0.6], [-1.2, 0.05, -1.6], [-2.2, 0.05, -2.05]], 0.03), mat: "rubber" }),
    ]),
    group("ARM.J1", "Joint 1 — base yaw", "Turns the arm about the vertical axis.", [
      part("ARM.J1.HOUSING", "Yaw drive housing", "Turntable drive: motor, harmonic gear, slewing bearing, encoder and brake inside.", { shape: lathe([[0, 0.9], [0.37, 0.9], [0.38, 0.915], [0.38, 1.08], [0.35, 1.12], [0, 1.12]], 72), mat: "dark-anodised", failures: ["Motor overcurrent", "Encoder fault"] }),
      part("ARM.J1.RING", "Slewing ring cover", "Seals the slewing bearing between the pedestal and the turntable.", { shape: annulus(0.39, 0.33, 0.018), at: [0, 0.905, 0], mat: "aluminium" }),
      part("ARM.J1.SCREWS", "Turntable screws", "Clamp the turntable to the bearing's rotating race.", { shape: cyl(0.009, 0.012, undefined, 12), instances: ring(0.3, 16, 1.126), mat: "brushed-steel" }),
      group("ARM.J1.INT", "Yaw drive train", "Motor → harmonic gear → slewing bearing, with encoder and brake.", [
        part("ARM.J1.MOTOR", "Yaw servo motor", "Drives joint 1.", { shape: cyl(0.1, 0.16, undefined, 32), at: [0.18, 1.0, 0], mat: "copper", failures: ["Motor overcurrent"], sensors: ["Motor current"] }),
        part("ARM.J1.GEAR", "Yaw harmonic gear", "High-ratio reduction.", { shape: torus(0.2, 0.03), at: [0, 1.03, 0], rot: [Math.PI / 2, 0, 0], mat: "brushed-steel" }),
        part("ARM.J1.BEARING", "Slewing bearing", "Carries the arm's overturning moment.", { shape: torus(0.33, 0.025), at: [0, 0.93, 0], rot: [Math.PI / 2, 0, 0], mat: "brushed-steel" }),
        part("ARM.J1.ENCODER", "Yaw encoder", "Absolute joint-angle feedback.", { shape: cyl(0.06, 0.04, undefined, 24), at: [0, 1.09, 0], mat: "plastic-dark", sensors: ["Absolute encoder"], interfaces: [{ kind: "Data", direction: "out", to: "mission-control-software" }] }),
      ], { internal: true }),
      part("ARM.YOKE", "Shoulder yoke", "Clevis plates that carry the shoulder drive on the turntable.", { shape: extrude([[-0.26, 0], [0.26, 0], [0.26, 0.28], [0.2, 0.43], [0.08, 0.5], [-0.08, 0.5], [-0.2, 0.43], [-0.26, 0.28]], 0.05, 0.008), instances: [[0, 1.12, 0.3], [0, 1.12, -0.3]], mat: "dark-anodised", material: "Machined aluminium alloy (representative)" }),
      part("ARM.YOKE.BOLTS", "Yoke bolts", "Bolt the yoke plates to the turntable.", { shape: hex(0.03, 0.016), instances: [-0.18, -0.06, 0.06, 0.18].flatMap((x) => [[x, 1.128, 0.24] as V3, [x, 1.128, -0.24] as V3]), mat: "brushed-steel" }),
      group("ARM.J2", "Joint 2 — shoulder pitch", "Raises the upper boom.", [
        ...drive("ARM.J2", "Shoulder", 0.22, 0.5),
        ...boom("ARM.BOOM1", "Upper boom", 0.11, 0.3, ARM.l1 - 0.24),
        group("ARM.J3", "Joint 3 — elbow pitch", "Bends the arm.", [
          ...drive("ARM.J3", "Elbow", 0.18, 0.42),
          ...boom("ARM.BOOM2", "Lower boom", 0.095, 0.26, ARM.l2 - 0.2),
          group("ARM.J4", "Joint 4 — wrist pitch", "Orients the end-effector.", [
            ...drive("ARM.J4", "Wrist pitch", 0.14, 0.34),
            group("ARM.J5", "Joint 5 — wrist roll", "Rolls the end-effector about its axis.", [
              part("ARM.J5.HOUSING", "Wrist roll housing", "Roll drive: motor, gear, bearing and encoder in one cartridge.", { shape: lathe([[0, 0.09], [0.1, 0.09], [0.11, 0.1], [0.11, 0.25], [0.1, 0.26], [0, 0.26]], 48), rot: [0, 0, -Math.PI / 2], mat: "dark-anodised" }),
              part("ARM.J5.RING", "Roll bearing seal", "Labyrinth seal at the rotating flange.", { shape: torus(0.105, 0.008), at: [0.262, 0, 0], rot: [0, Math.PI / 2, 0], mat: "aluminium" }),
              part("ARM.J5.ENCODER", "Roll encoder connector", "Encoder and motor connector on the roll cartridge.", { shape: cyl(0.022, 0.05, undefined, 16), at: [0.17, 0.12, 0], mat: "dark-anodised", interfaces: [{ kind: "Data", direction: "out", to: "mission-control-software" }] }),
              group("ARM.EE", "End-effector", "Grapples the payload fixture; carries the alignment camera.", [
                part("ARM.EE.FLANGE", "Tool flange", "Standard bolt pattern for interchangeable tools.", { shape: annulus(0.1, 0.03, 0.02, 48), at: [0.275, 0, 0], rot: [0, 0, Math.PI / 2], mat: "aluminium" }),
                part("ARM.EE.FLANGE.SCREWS", "Tool-flange screws", "Six screws on the tool bolt circle.", { shape: cyl(0.007, 0.01, undefined, 12), instances: ring(0.075, 6, 0.288, "x"), rot: ALONG_X, mat: "brushed-steel" }),
                part("ARM.EE.FTS", "Force/torque sensor", "Six-axis load measurement at the wrist for compliant berthing and overload protection.", { shape: cyl(0.095, 0.05, undefined, 48), at: [0.315, 0, 0], rot: ALONG_X, mat: "brushed-steel", sensors: ["Six-axis force/torque (representative)"], interfaces: [{ kind: "Data", direction: "out", to: "mission-control-software" }] }),
                part("ARM.EE.BODY", "Grapple body", "Houses the finger drive.", { shape: lathe([[0, 0], [0.11, 0], [0.125, 0.03], [0.125, 0.16], [0.1, 0.2], [0, 0.2]], 48), at: [0.34, 0, 0], rot: [0, 0, -Math.PI / 2], mat: "white-paint", material: NS }),
                ...[0, 1, 2].map((k) =>
                  part(`ARM.EE.FINGER.${k + 1}`, `Grapple finger ${k + 1}`, "Closes on the payload grapple fixture.", { shape: extrude(FINGER, 0.035, 0.004), at: [0.52, 0.085 * Math.cos((k * 2 * Math.PI) / 3), 0.085 * Math.sin((k * 2 * Math.PI) / 3)], rot: [(k * 2 * Math.PI) / 3, 0, 0], mat: "brushed-steel", failures: ["Finger fails to close"] }),
                ),
                group("ARM.EE.CAM", "End-effector camera", "Alignment view for the operator (SsET 12).", [
                  part("ARM.EE.CAM.BODY", "Camera body", "Sealed camera housing.", { shape: rbox(0.11, 0.06, 0.07, 0.01), at: [0.43, 0.165, 0], mat: "dark-anodised", interfaces: [{ kind: "Data", direction: "out", to: "camera-system" }] }),
                  part("ARM.EE.CAM.LENS", "Lens", "Wide-angle lens with protective window.", { shape: cyl(0.022, 0.03, undefined, 24), at: [0.5, 0.165, 0], rot: ALONG_X, mat: "glass" }),
                  part("ARM.EE.CAM.LIGHT", "Ring light", "LED ring for the alignment target.", { shape: torus(0.03, 0.006), at: [0.516, 0.165, 0], rot: [0, Math.PI / 2, 0], mat: "led" }),
                  part("ARM.EE.CAM.BRACKET", "Camera bracket", "Holds the camera to the grapple body.", { shape: rbox(0.06, 0.05, 0.05, 0.006), at: [0.42, 0.12, 0], mat: "aluminium" }),
                ]),
              ], { explode: [0.6, 0, 0] }),
            ], { at: [0.05, 0, 0], joint: { kind: "revolute", axis: [1, 0, 0], driver: "q5" } }),
          ], { at: [ARM.l2, 0, 0], joint: { kind: "revolute", axis: [0, 0, 1], driver: "q4" } }),
        ], { at: [ARM.l1, 0, 0], joint: { kind: "revolute", axis: [0, 0, 1], driver: "q3" } }),
      ], { at: [0, ARM.h0, 0], joint: { kind: "revolute", axis: [0, 0, 1], driver: "q2" } }),
    ], { joint: { kind: "revolute", axis: [0, 1, 0], driver: "q1" }, model: "M-ARM-KIN" }),
    group("ARM.CTRL", "Arm controller cabinet", "Joint servo amplifiers, the motion controller and an independent safety controller.", [
      part("ARM.CTRL.CABINET", "Cabinet", "Floor-standing steel enclosure.", { shape: rbox(0.8, 1.8, 0.55, 0.02), at: [-2.4, 0.9, -2.2], mat: "plastic-grey", material: "Powder-coated sheet steel (representative)", interfaces: [{ kind: "Data", direction: "both", to: "mission-control-software" }, { kind: "Electrical", direction: "in", to: "facility-utilities" }] }),
      part("ARM.CTRL.DOOR", "Cabinet door seam", "Hinged front door with a three-point lock.", { shape: rbox(0.74, 1.7, 0.012, 0.004), at: [-2.4, 0.92, -1.92], mat: "plastic-grey" }),
      part("ARM.CTRL.VENTS", "Ventilation louvres", "Filtered air path for the servo amplifiers.", { shape: rbox(0.5, 0.02, 0.01, 0.004), instances: row([-2.4, 0.25, -1.915], [-2.4, 0.45, -1.915], 6), mat: "plastic-dark" }),
      part("ARM.CTRL.HMI", "Status display", "Joint states, faults and interlock status.", { shape: rbox(0.3, 0.2, 0.02, 0.006), at: [-2.4, 1.42, -1.91], mat: "screen" }),
      part("ARM.CTRL.ESTOP", "Emergency stop", "Category-0 stop: removes drive power and applies every joint brake.", { shape: sphere(0.035, 0.5), at: [-2.2, 1.18, -1.905], rot: [Math.PI / 2, 0, 0], mat: "safety-red", states: ["armed", "pressed"], interfaces: [{ kind: "Electrical", direction: "out", to: "bharat-arm", note: "Hard-wired safety loop" }] }),
      part("ARM.CTRL.ESTOP.BASE", "Emergency-stop collar", "Yellow guard collar.", { shape: cyl(0.045, 0.02, undefined, 32), at: [-2.2, 1.18, -1.915], rot: ALONG_Z, mat: "safety-yellow" }),
      part("ARM.CTRL.GLANDS", "Cable glands", "Sealed cable entries at the cabinet floor.", { shape: cyl(0.022, 0.03, undefined, 16), instances: [[-2.55, 0.02, -2.2], [-2.4, 0.02, -2.2], [-2.25, 0.02, -2.2]], mat: "plastic-dark" }),
    ]),
    group("ARM.OPS", "Operator station", "Manual mode: two hand controllers and a view of the end-effector camera.", [
      part("ARM.OPS.DESK", "Console", "Sloped operator console.", { shape: rbox(0.9, 0.85, 0.55, 0.03), at: [-1.6, 0.425, 3.4], mat: "plastic-dark" }),
      part("ARM.OPS.SCREEN", "Camera display", "End-effector and fixed-camera views (SsET 12).", { shape: rbox(0.6, 0.36, 0.03, 0.01), at: [-1.6, 1.12, 3.2], rot: [-0.2, 0, 0], mat: "screen", interfaces: [{ kind: "Data", direction: "in", to: "camera-system" }] }),
      part("ARM.OPS.RHC", "Hand controllers", "Translation and rotation hand controllers (representative).", { shape: cyl(0.014, 0.12, undefined, 16), instances: [[-1.82, 0.92, 3.48], [-1.38, 0.92, 3.48]], mat: "brushed-steel" }),
      part("ARM.OPS.GRIPS", "Controller grips", "Rubber pistol grips with dead-man switches.", { shape: rbox(0.05, 0.1, 0.06, 0.02), instances: [[-1.82, 1.02, 3.48], [-1.38, 1.02, 3.48]], mat: "rubber", sensors: ["Enabling (dead-man) switch"] }),
    ]),
    group("ARM.SAFETY", "Protective interlocks", "Keep-out zone and light curtain: motion stops if anyone enters the working volume.", [
      part("ARM.SAFETY.ZONE", "Base keep-out marking", "Floor marking around the pedestal; no one stands inside it while the arm is powered.", { shape: annulus(3.0, 2.9, 0.006, 96), at: [0, 0.006, 0], mat: "safety-yellow", dims: "3.0 m radius (representative); the full reach envelope is guarded by software joint limits and the light curtain" }),
      part("ARM.SAFETY.POSTS", "Light-curtain posts", "Emitter and receiver columns at the access gap.", { shape: rbox(0.07, 1.6, 0.07, 0.012), instances: [[-1.0, 0.8, 2.85], [1.0, 0.8, 2.85]], mat: "safety-yellow", sensors: ["Safety light curtain (representative)"], interfaces: [{ kind: "Electrical", direction: "out", to: "bharat-arm", note: "Safety loop to the safety controller" }] }),
      part("ARM.SAFETY.BEACON", "Motion beacon", "Amber beacon lit while the arm is powered.", { shape: cyl(0.05, 0.12, 0.04, 24), at: [-2.4, 1.86, -2.2], mat: "led", states: ["off", "powered", "moving"] }),
    ]),
  ], { model: "M-ARM-KIN", source: "assumption" }),
};
