// SsET 01 … 15 and SsET 05.1 engineering assemblies (Appendix, pages 33–35). Each is a distinct,
// representative engineering assembly; articulated parts carry joints driven by the simulations.
// Origin at the floor centre of each system.
import type { Assembly, PartNode, V3 } from "./types";
import { ALONG_X, ALONG_Z, annulus, box, cyl, group, lathe, part, rbox, ring, sphere, torus } from "./build";
import { boltCircle, cable, d2, dinRail, eStop, enclosure, encoder, fasteners, gearUnit, limitSwitch, loadCell, profileRail, railCarriage, ropeDrum, ballNut, ballScrew, servoMotor, sheave } from "./hardware";
import { ARM_ASSEMBLY } from "./arm";
import { DOCK_ADAPTOR } from "./dock";


// ── SsET 01 IVA and EVA Simulation Suits ──
const limb = (id: string, name: string, at: V3, len: number, r: number, joint: string, rot: V3 = [0, 0, 0], mat: "fabric-white" | "fabric-orange" = "fabric-white"): PartNode =>
  group(id, name, `Soft segment with a ${joint} bearing; reproduces mobility of the reference suit.`, [
    part(`${id}.BEARING`, `${joint} bearing`, "Rotary bearing that sets the joint's range of motion.", { shape: torus(r + 0.01, 0.018), rot: [Math.PI / 2, 0, 0], mat: "brushed-steel", failures: ["Bearing stiffness out of range"], maintenance: "Torque check per campaign." }),
    part(`${id}.SEG`, `${name} soft goods`, "Restraint and bladder layers (representative).", { shape: cyl(r, len, r * 0.9, 24), at: [0, -len / 2, 0], mat }),
  ], { at, rot });

export const SUITS: Assembly = {
  id: "iva-eva-simulation-suits",
  system: "iva-eva-simulation-suits",
  name: "IVA and EVA Simulation Suits — representative IVA and EVA simulation suits",
  view: { target: [-0.65, 1.1, 0], distance: 5, az: 25, el: 10 },
  // Both visors rest open (no simulation drives them).
  drivers: { visor: 0 },
  notes: ["Representative IVA and EVA simulation suits on donning stands; neither is a flight-qualified suit.", "Joint layout and sizing are representative; the selected fit and characteristics are set at the RFP."],
  root: group("SUIT", "IVA and EVA simulation suits", "Simulation suits reproducing the fit, mobility, ergonomic and operational characteristics of intra-vehicular (IVA) and extra-vehicular (EVA) suits, with cooling, communications, monitoring and suspension interfaces.", [
   group("SUIT.EVA", "EVA simulation suit", "Extra-vehicular suit: hard upper torso, bearings at every major joint, life-support interface frame and suspension ring.", [
    group("SUIT.HELMET", "Helmet assembly", "Head enclosure with visor and comms.", [
      part("SUIT.HELMET.SHELL", "Helmet bubble", "Pressure-shell-shaped helmet (not pressurised).", { shape: sphere(0.17), at: [0, 0, 0], mat: "glass" }),
      part("SUIT.HELMET.VISOR", "Sun visor", "Glare protection.", { shape: sphere(0.18, 0.45), at: [0, 0.01, 0.01], rot: [-0.4, 0, 0], mat: "visor", joint: { kind: "revolute", axis: [1, 0, 0], driver: "visor" } }),
      part("SUIT.HELMET.COMMS", "Comms cap", "Headset and microphones.", { shape: sphere(0.13, 0.55), at: [0, 0.02, -0.01], mat: "plastic-dark", internal: true, interfaces: [{ kind: "Data", direction: "both", to: "mission-control-software" }] }),
      part("SUIT.NECKRING", "Neck ring", "Helmet-to-torso interface.", { shape: torus(0.15, 0.025), at: [0, -0.16, 0], rot: [Math.PI / 2, 0, 0], mat: "aluminium" }),
    ], { at: [0, 1.62, 0], explode: [0, 0.6, 0] }),
    group("SUIT.TORSO", "Hard upper torso", "Carries arms, helmet and life-support interfaces.", [
      part("SUIT.HUT", "Torso shell", "Rigid torso structure (representative).", { shape: lathe([[0.16, 0], [0.24, 0.05], [0.25, 0.25], [0.22, 0.42], [0.15, 0.48]], 48), at: [0, 1.0, 0], mat: "fabric-white" }),
      part("SUIT.DCM", "Display and control module", "Chest-mounted controls (representative).", { shape: box(0.22, 0.12, 0.08), at: [0, 1.25, 0.24], mat: "plastic-grey" }),
      part("SUIT.PLSS", "Backpack interface frame", "Mount for cooling and monitoring umbilicals.", { shape: box(0.4, 0.55, 0.18), at: [0, 1.22, -0.3], mat: "white-paint", interfaces: [{ kind: "Fluid", direction: "in", to: "bas-airlock-module" }] }),
      part("SUIT.SUSP", "Suspension interface ring", "Attachment point for SsET 06/10 offload.", { shape: torus(0.06, 0.015), at: [0, 1.55, -0.3], mat: "safety-yellow", interfaces: [{ kind: "Mechanical", direction: "both", to: "internal-gravity-offload-system" }, { kind: "Mechanical", direction: "both", to: "eva-mobility-simulation-systems" }] }),
      part("SUIT.COOLING", "Cooling-garment connector", "Liquid cooling inlet/outlet.", { shape: cyl(0.03, 0.08), instances: [[0.08, 1.0, 0.22], [-0.08, 1.0, 0.22]], rot: ALONG_Z, mat: "safety-red", interfaces: [{ kind: "Fluid", direction: "both", to: "iot-frameworks" }] }),
      part("SUIT.BIOMED", "Monitoring sensor pod", "Representative physiological monitoring interface (no data collected here).", { shape: box(0.08, 0.05, 0.03), at: [0.12, 1.15, 0.22], mat: "pcb", internal: true, interfaces: [{ kind: "Data", direction: "out", to: "specialized-sensor-arrays" }] }),
    ], { explode: [0, 0, 0] }),
    group("SUIT.ARMS", "Arm assemblies", "Shoulder, elbow and wrist bearings with soft segments.", [
      limb("SUIT.LUA", "Left upper arm", [-0.29, 1.38, 0], 0.3, 0.07, "Shoulder", [0, 0, 0.25]),
      limb("SUIT.LLA", "Left lower arm", [-0.36, 1.08, 0.02], 0.28, 0.06, "Elbow", [0.2, 0, 0.1]),
      limb("SUIT.RUA", "Right upper arm", [0.29, 1.38, 0], 0.3, 0.07, "Shoulder", [0, 0, -0.25]),
      limb("SUIT.RLA", "Right lower arm", [0.36, 1.08, 0.02], 0.28, 0.06, "Elbow", [0.2, 0, -0.1]),
      part("SUIT.GLOVES", "Gloves with wrist disconnects", "Hand mobility and grip.", { shape: sphere(0.065), instances: [[-0.38, 0.75, 0.08], [0.38, 0.75, 0.08]], mat: "fabric-white" }),
      part("SUIT.WRIST", "Wrist bearings", "Wrist rotation.", { shape: torus(0.055, 0.012), instances: [[-0.38, 0.81, 0.07], [0.38, 0.81, 0.07]], rot: [Math.PI / 2, 0, 0], mat: "brushed-steel" }),
    ], { explode: [0, 0, 0.4] }),
    group("SUIT.LEGS", "Lower torso and legs", "Hip, knee and ankle mobility.", [
      part("SUIT.BRIEF", "Brief and waist bearing", "Waist rotation.", { shape: cyl(0.2, 0.2, 0.18, 32), at: [0, 0.9, 0], mat: "fabric-white" }),
      limb("SUIT.LTH", "Left thigh", [-0.11, 0.8, 0], 0.38, 0.09, "Hip"),
      limb("SUIT.LSH", "Left shin", [-0.11, 0.42, 0], 0.32, 0.075, "Knee"),
      limb("SUIT.RTH", "Right thigh", [0.11, 0.8, 0], 0.38, 0.09, "Hip"),
      limb("SUIT.RSH", "Right shin", [0.11, 0.42, 0], 0.32, 0.075, "Knee"),
      part("SUIT.BOOTS", "Boots", "Footwear with restraint cleats.", { shape: box(0.12, 0.1, 0.28), instances: [[-0.11, 0.05, 0.04], [0.11, 0.05, 0.04]], mat: "fabric-white" }),
    ], { explode: [0, -0.3, 0] }),
    part("SUIT.STAND", "Donning stand", "Holds the suit for inspection.", { shape: cyl(0.03, 1.6), at: [0, 0.8, -0.45], mat: "brushed-steel" }),
   ]),
   group("SUIT.IVA", "IVA simulation suit", "Intra-vehicular suit: soft full-body suit worn seated in the crew module, with ventilation/cooling, communications and monitoring connections.", [
    part("SUIT.IVA.HELMET", "Soft helmet", "Fabric hood with a hinged visor (representative).", { shape: sphere(0.15), at: [0, 1.64, 0], mat: "fabric-white" }),
    part("SUIT.IVA.VISOR", "Visor", "Hinged face visor.", { shape: sphere(0.155, 0.45), at: [0, 1.65, 0.02], rot: [-0.5, 0, 0], mat: "glass", joint: { kind: "revolute", axis: [1, 0, 0], driver: "visor" } }),
    part("SUIT.IVA.TORSO", "Torso coverall", "Soft torso with chest pressure-relief and connector panel (representative).", { shape: lathe([[0.13, 0], [0.18, 0.06], [0.195, 0.3], [0.185, 0.46], [0.12, 0.56]], 40), at: [0, 0.96, 0], mat: "fabric-white" }),
    part("SUIT.IVA.NECK", "Helmet ring", "Hood-to-torso closure.", { shape: torus(0.115, 0.02), at: [0, 1.52, 0], rot: [Math.PI / 2, 0, 0], mat: "aluminium" }),
    part("SUIT.IVA.BELT", "Waist belt", "Adjusts the fit at the waist.", { shape: torus(0.17, 0.022), at: [0, 0.99, 0], rot: [Math.PI / 2, 0, 0], mat: "plastic-dark" }),
    part("SUIT.IVA.CUFFS", "Wrist rings", "Glove disconnects.", { shape: torus(0.05, 0.012), instances: [[-0.25, 0.9, 0.02], [0.25, 0.9, 0.02]], rot: [Math.PI / 2, 0, 0], mat: "aluminium" }),
    part("SUIT.IVA.ARMS", "Arms", "Soft sleeves with wrist rings.", { shape: cyl(0.055, 0.58, 0.05, 20), instances: [[-0.25, 1.18, 0.02], [0.25, 1.18, 0.02]], mat: "fabric-white" }),
    part("SUIT.IVA.GLOVES", "Gloves", "Detachable gloves.", { shape: sphere(0.055), instances: [[-0.27, 0.85, 0.04], [0.27, 0.85, 0.04]], mat: "fabric-white" }),
    part("SUIT.IVA.LEGS", "Legs", "Soft legs with knee patches.", { shape: cyl(0.075, 0.82, 0.065, 20), instances: [[-0.1, 0.52, 0], [0.1, 0.52, 0]], mat: "fabric-white" }),
    part("SUIT.IVA.BOOTS", "Boots", "Soft boots.", { shape: rbox(0.11, 0.09, 0.26, 0.03), instances: [[-0.1, 0.05, 0.04], [0.1, 0.05, 0.04]], mat: "plastic-dark" }),
    part("SUIT.IVA.VENT", "Ventilation/cooling connectors", "Suit ventilation and cooling inlet/outlet at the thigh.", { shape: cyl(0.028, 0.07), instances: [[-0.12, 0.88, 0.12], [0.12, 0.88, 0.12]], rot: ALONG_Z, mat: "safety-red", interfaces: [{ kind: "Fluid", direction: "both", to: "gaganyaan-crew-module" }] }),
    part("SUIT.IVA.COMMS", "Communications lead", "Headset lead and connector.", { shape: cyl(0.015, 0.4), at: [0.14, 1.32, 0.15], mat: "plastic-dark", interfaces: [{ kind: "Data", direction: "both", to: "mission-control-software" }] }),
    part("SUIT.IVA.BIOMED", "Monitoring connector", "Representative physiological monitoring interface (no data collected here).", { shape: box(0.07, 0.04, 0.025), at: [-0.1, 1.3, 0.17], mat: "pcb", interfaces: [{ kind: "Data", direction: "out", to: "specialized-sensor-arrays" }] }),
    part("SUIT.IVA.STAND", "Donning stand", "Holds the suit for inspection.", { shape: cyl(0.03, 1.6), at: [0, 0.8, -0.35], mat: "brushed-steel" }),
   ], { at: [-1.3, 0, 0], explode: [-0.5, 0, 0] }),
  ], { model: undefined, material: "Representative textiles and aluminium bearings" }),
};

// ── SsET 02 Upper Torso Compression System ──
export const TORSO: Assembly = {
  id: "upper-torso-compression-system",
  system: "upper-torso-compression-system",
  name: "Upper Torso Compression System — seat-integrated, virtual mannequin",
  view: { target: [0, 1.0, 0], distance: 4, az: 40, el: 15 },
  drivers: { stroke: 0 },
  notes: ["Simulated on a virtual test mannequin; no human limit stated (RFP-SSET-06)."],
  root: group("UTC", "Upper Torso Compression System", "Seat-mounted compression hardware giving launch/ascent/abort/re-entry loading cues.", [
    part("UTC.SEAT", "Crew seat (reference)", "Seat structure the system mounts to.", { shape: box(0.6, 0.1, 0.7), at: [0, 0.5, 0], mat: "cushion" }),
    part("UTC.BACK", "Seat back", "Back support.", { shape: box(0.6, 0.9, 0.1), at: [0, 1.0, -0.33], mat: "cushion" }),
    part("UTC.MANNEQUIN", "Virtual test mannequin (torso)", "Stands in for a person; chest stiffness 8,000 N/m (representative).", { shape: box(0.4, 0.55, 0.22), at: [0, 1.05, -0.17], mat: "plastic-grey", model: "M-TORSO" }),
    group("UTC.ACT", "Actuator assembly", "Linear actuator that drives the chest pad.", [
      group("UTC.ACT.BODY", "Actuator body", "Electromechanical linear actuator: screw tube, parallel servo and belt housing (representative).", [
        part("UTC.ACT.BODY.TUBE", "Actuator tube", "Houses the screw and extending rod.", { shape: cyl(0.04, 0.3, undefined, 32), at: [0, 0, 0.22], rot: ALONG_Z, mat: "dark-anodised", kind: "actuator" }),
        part("UTC.ACT.BODY.BELT", "Belt housing", "Toothed belt from the servo to the screw.", { shape: rbox(0.1, 0.19, 0.05, 0.012), at: [0, -0.04, 0.395], mat: "aluminium", kind: "transmission" }),
        servoMotor("UTC.ACT.BODY.MOTOR", "Actuator servo", 0.065, 0.15, { at: [0, -0.08, 0.37], rot: [0, -Math.PI / 2, 0], fn: "Drives the screw through the belt; current limited." }),
      ], { kind: "actuator", failures: ["Jam (simulated)"], model: "M-TORSO" }),
      part("UTC.ACT.ROD", "Actuator rod and chest pad", "Applies the cue to the mannequin.", { shape: box(0.32, 0.26, 0.04), at: [0, 0, 0], mat: "cushion", joint: { kind: "prismatic", axis: [0, 0, -1], driver: "stroke" }, children: [
        part("UTC.ACT.ROD.SHAFT", "Extending rod", "Moves with the pad.", { shape: cyl(0.016, 0.06, undefined, 20), at: [0, 0, 0.07], rot: ALONG_Z, mat: "stainless", kind: "mechanism" }),
        part("UTC.ACT.LOADCELL", "Load cell", "Measures applied force for the software and hardware limiters.", { shape: cyl(0.04, 0.04), at: [0, 0, 0.03], rot: ALONG_Z, mat: "brushed-steel", sensors: ["Force"], kind: "sensor", interfaces: [{ kind: "Data", direction: "out", to: "telemetry-modules" }] }),
      ] }),
      part("UTC.ACT.ARM", "Support arm", "Holds the actuator from the seat structure.", { shape: box(0.05, 0.5, 0.05), at: [0.28, -0.2, 0.25], mat: "mild-steel" }),
    ], { at: [0, 1.1, 0.25], explode: [0, 0, 0.6] }),
    part("UTC.CTRL", "Controller", "Executes cue profiles and the software limit.", { shape: box(0.3, 0.2, 0.15), at: [0.45, 0.25, 0], mat: "plastic-dark", interfaces: [{ kind: "Data", direction: "in", to: "mission-control-software" }] }),
    part("UTC.ESTOP", "Hardware force limiter / e-stop", "Independent of software; removes drive power.", { shape: cyl(0.04, 0.04), at: [0.45, 0.38, 0.08], mat: "safety-red" }),
    cable("UTC.CABLE", "Actuator drive cable", [[0.3, 0.3, 0.05], [0.28, 0.3, 0.45], [0.28, 1.0, 0.6], [0.035, 1.03, 0.6]], "power", "UTC.CTRL", "UTC.ACT.BODY.MOTOR", 0.008),
  ], {}),
};

// ── SsET 03 Vibro-Acoustic Simulation System ──
const SHAKER_XZ: [number, number][] = [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]];
export const VIBRO: Assembly = {
  id: "vibro-acoustic-simulation-system",
  system: "vibro-acoustic-simulation-system",
  name: "Vibro-Acoustic Simulation System — seat on a shaker base",
  view: { target: [0, 0.8, 0], distance: 4.5, az: 35, el: 18 },
  drivers: { seatY: 0 },
  notes: ["Single-axis seat motion model (M-VIB-SDOF); acoustic field planned."],
  root: group("VAS", "Vibro-Acoustic Simulation System", "Seat vibration and cabin acoustic cues synchronised with the mission sequence.", [
    part("VAS.PLATFORM", "Base platform", "Reacts shaker forces to the floor.", { shape: box(1.6, 0.15, 1.6), at: [0, 0.075, 0], mat: "mild-steel" }),
    group("VAS.SHAKERS", "Shaker actuators (×4)", "Electrodynamic shakers that generate seat motion (representative).", [
      part("VAS.SHAKERS.BODY", "Shaker bodies", "Magnet and coil housings.", { shape: cyl(0.11, 0.2, undefined, 32), instances: SHAKER_XZ.map(([x, z]) => [x, 0.25, z] as V3), mat: "dark-anodised", kind: "actuator" }),
      part("VAS.SHAKERS.FINS", "Cooling fins", "Shed coil heat.", { shape: cyl(0.118, 0.008, undefined, 32), instances: SHAKER_XZ.flatMap(([x, z]) => [0.19, 0.23, 0.27, 0.31].map((y) => [x, y, z] as V3)), mat: "dark-anodised", feature: true, detail: 3, kind: "actuator" }),
      part("VAS.SHAKERS.FLEX", "Suspension flexures", "Centre the armature and carry static seat load.", { shape: annulus(0.1, 0.06, 0.006, 32), instances: SHAKER_XZ.map(([x, z]) => [x, 0.353, z] as V3), mat: "rubber", kind: "mechanism", detail: 2 }),
      part("VAS.SHAKERS.CONN", "Drive connectors", "Amplifier drive input.", { shape: cyl(0.018, 0.04, undefined, 16), instances: SHAKER_XZ.map(([x, z]) => [x + Math.sign(x) * 0.12, 0.22, z] as V3), rot: [0, 0, Math.PI / 2], mat: "brushed-steel", feature: true, detail: 3, kind: "fitting" }),
      { ...fasteners("VAS.SHAKERS.BOLTS", SHAKER_XZ.flatMap(([x, z]) => [[x - 0.13, 0.15, z] as V3, [x + 0.13, 0.15, z] as V3, [x, 0.15, z - 0.13] as V3, [x, 0.15, z + 0.13] as V3]), "M12", "y"), name: "Shaker hold-down bolts", fn: "Fix each shaker to the base platform." },
    ], { kind: "actuator", failures: ["Actuator fault (simulated)"], model: "M-VIB-SDOF" }),
    cable("VAS.CABLES", "Shaker drive cable", [[0.95, 0.06, -0.8], [0.84, 0.02, -0.8], [0.82, 0.02, -0.8], [0.82, 0.16, -0.8], [0.66, 0.2, -0.62]], "power", "VAS.AMP", "VAS.SHAKERS", 0.012),
    group("VAS.SEAT", "Moving seat assembly", "Seat + mannequin mass on the shakers.", [
      part("VAS.SEAT.PLATE", "Top plate", "Carries the seat.", { shape: box(1.3, 0.05, 1.3), at: [0, 0, 0], mat: "aluminium" }),
      part("VAS.SEAT.ARMATURES", "Armatures", "Moving coils that carry the seat; one per shaker.", { shape: cyl(0.06, 0.07, undefined, 24), instances: SHAKER_XZ.map(([x, z]) => [x, -0.045, z] as V3), mat: "aluminium", kind: "actuator" }),
      part("VAS.SEAT.PAN", "Seat", "Crew seat (reference).", { shape: box(0.6, 0.1, 0.65), at: [0, 0.3, 0], mat: "cushion" }),
      part("VAS.SEAT.BACK", "Seat back", "Back support.", { shape: box(0.6, 0.85, 0.1), at: [0, 0.75, -0.3], mat: "cushion" }),
      part("VAS.ACCEL", "Accelerometers (×2)", "Measure seat and base acceleration.", { shape: box(0.04, 0.03, 0.04), instances: [[0.5, 0.04, 0.5], [-0.5, 0.04, -0.5]], mat: "safety-yellow", sensors: ["Acceleration"], interfaces: [{ kind: "Data", direction: "out", to: "specialized-sensor-arrays" }] }),
    ], { at: [0, 0.43, 0], joint: { kind: "prismatic", axis: [0, 1, 0], driver: "seatY", scale: 20 }, explode: [0, 0.8, 0] }),
    part("VAS.SPEAKERS", "Acoustic transducers (×2)", "Cabin acoustic cues (planned model).", { shape: box(0.35, 0.5, 0.3), instances: [[-1.1, 0.8, 0.3], [1.1, 0.8, 0.3]], mat: "plastic-dark" }),
    part("VAS.AMP", "Amplifier and controller rack", "Drive signals synchronised with the mission phase.", { shape: box(0.5, 1.0, 0.5), at: [1.2, 0.5, -0.8], mat: "plastic-dark", interfaces: [{ kind: "Data", direction: "in", to: "mission-control-software" }] }),
    part("VAS.ESTOP", "Emergency stop", "Removes drive power.", { shape: cyl(0.04, 0.05), at: [1.2, 1.03, -0.6], mat: "safety-red" }),
  ]),
};

// ── SsET 04 Docking Simulation Kit ──
export const DOCKING_KIT: Assembly = {
  id: "docking-simulation-kit",
  system: "docking-simulation-kit",
  name: "Docking Simulation Kit — crew console with hand controllers",
  view: { target: [0, 1.0, 0], distance: 3.6, az: 25, el: 20 },
  drivers: { thcX: 0, rhcY: 0 },
  notes: ["Console layout representative; dynamics M-CW-REL."],
  root: group("DSK", "Docking Simulation Kit", "Crew console, hand controllers and real-time computing for rendezvous, proximity operations, docking and berthing.", [
    part("DSK.DESK", "Crew console", "Houses displays and controllers.", { shape: box(1.6, 0.8, 0.7), at: [0, 0.4, 0], mat: "plastic-dark" }),
    part("DSK.DISPLAYS", "Displays (×3)", "Docking camera view, relative-state readouts, approach corridor.", { shape: box(0.5, 0.32, 0.03), instances: [[-0.52, 1.15, 0.2], [0, 1.15, 0.24], [0.52, 1.15, 0.2]], mat: "screen", interfaces: [{ kind: "Data", direction: "in", to: "docking-simulation-kit" }] }),
    group("DSK.THC", "Translational hand controller", "Commands translation (x, y, z).", [
      part("DSK.THC.BASE", "THC base", "Housing with position sensors.", { shape: box(0.12, 0.08, 0.12), mat: "dark-anodised", sensors: ["Hall-effect position sensors (representative)"] }),
      part("DSK.THC.GRIP", "THC grip", "Handle.", { shape: cyl(0.03, 0.12), at: [0, 0.1, 0], mat: "rubber", joint: { kind: "revolute", axis: [0, 0, 1], driver: "thcX" } }),
    ], { at: [-0.5, 0.84, -0.15] }),
    group("DSK.RHC", "Rotational hand controller", "Commands attitude (roll, pitch, yaw).", [
      part("DSK.RHC.BASE", "RHC base", "Housing with gimbal sensors.", { shape: box(0.12, 0.08, 0.12), mat: "dark-anodised" }),
      part("DSK.RHC.GRIP", "RHC grip", "Pistol grip.", { shape: box(0.05, 0.16, 0.06), at: [0, 0.12, 0], mat: "rubber", joint: { kind: "revolute", axis: [1, 0, 0], driver: "rhcY" } }),
    ], { at: [0.5, 0.84, -0.15] }),
    part("DSK.COMPUTER", "Real-time computer", "Runs the relative-motion solver and drives the platform.", { shape: box(0.45, 0.45, 0.6), at: [0.5, 0.3, 0.1], mat: "plastic-grey", internal: true, model: "M-CW-REL", interfaces: [{ kind: "Data", direction: "out", to: "mechanical-docking-platform" }] }),
    part("DSK.MDPIF", "Docking-platform interface unit", "Links the console to the Mechanical Docking Platform (SsET 05.1): motion commands out, platform state and contact signals in.", { shape: box(0.3, 0.12, 0.25), at: [-0.5, 0.3, 0.1], mat: "dark-anodised", internal: true, interfaces: [{ kind: "Data", direction: "both", to: "mechanical-docking-platform" }] }),
    part("DSK.CHAIR", "Operator seat", "Seating.", { shape: box(0.55, 0.9, 0.55), at: [0, 0.45, -0.9], mat: "plastic-grey" }),
  ], { model: "M-CW-REL" }),
};

// SsET 05 Docking Adaptors and Hatches: see ./dock.ts (flagship detail).

// ── SsET 05.1 Mechanical Docking Platform ──
export const DOCK_PLATFORM: Assembly = {
  id: "mechanical-docking-platform",
  system: "mechanical-docking-platform",
  name: "Mechanical Docking Platform — representative three-axis stage plus yaw",
  view: { target: [0, 1.0, 0], distance: 10, az: 30, el: 22 },
  drivers: { px: 0, py: 0, pz: 0, yaw: 0 },
  notes: ["Degrees of freedom not specified (RFP-SSET-05); this stage is representative."],
  root: group("MDP", "Mechanical Docking Platform", "Brings a payload module through approach, alignment, contact, capture and undocking.", [
    part("MDP.BASE", "Base frame", "Foundation of the stage.", { shape: box(10, 0.2, 2.2), at: [0, 0.1, 0], mat: "mild-steel" }),
    group("MDP.RAILS", "Linear guides (approach axis)", "Two profile rails carry the approach carriage over the full stage length.", [
      profileRail("MDP.RAILS.N", 9.6, 0.055, { at: [-4.8, 0.2, 0.8] }),
      profileRail("MDP.RAILS.S", 9.6, 0.055, { at: [-4.8, 0.2, -0.8] }),
    ], { kind: "bearing", source: "estimate" }),
    d2(group("MDP.RACK", "Gear rack (approach axis)", "Fixed rack the carriage pinion drives along; suits long travel better than a screw.", [
      part("MDP.RACK.BAR", "Rack bar", "Hardened rack segments bolted to the base.", { shape: box(9.6, 0.04, 0.03), at: [0, 0.22, 1.05], mat: "brushed-steel", kind: "transmission" }),
      part("MDP.RACK.TEETH", "Rack teeth", "Straight-cut teeth (representative pitch).", { shape: box(0.006, 0.008, 0.03), instances: Array.from({ length: 600 }, (_, i) => [-4.8 + 0.008 + i * 0.016, 0.244, 1.05] as V3), mat: "brushed-steel", kind: "transmission", feature: true, detail: 3 }),
    ], { kind: "transmission", source: "representative" })),
    d2(group("MDP.LIMITS", "Over-travel limit switches", "Stop the approach axis before the hard stops; wired to the safety controller.", [
      limitSwitch("MDP.LIMITS.A", "Limit switch, retract end", { at: [-4.6, 0.2, 1.25] }),
      limitSwitch("MDP.LIMITS.B", "Limit switch, contact end", { at: [4.6, 0.2, 1.25], rot: [0, Math.PI, 0] }),
    ], { kind: "safety" })),
    group("MDP.CARRIAGE", "Approach carriage (X)", "Moves along the approach axis.", [
      part("MDP.CARRIAGE.PLATE", "Carriage", "Rides on the rails.", { shape: box(1.6, 0.15, 2.0), at: [0, 0.35, 0], mat: "dark-anodised", sensors: ["Linear encoder"] }),
      d2(group("MDP.CARRIAGE.BLOCKS", "Guide carriages", "Four ball-recirculating blocks under the carriage.", [-0.55, 0.55].flatMap((x) => [0.8, -0.8].map((z) => railCarriage(`MDP.CARRIAGE.BLOCKS.${x < 0 ? "R" : "F"}${z > 0 ? "N" : "S"}`, 0.055, [x, 0.247, z]))), { kind: "bearing" })),
      d2(group("MDP.DRIVE", "Approach-axis drive", "Servo, right-angle gear unit and pinion riding on the carriage; the pinion runs on the fixed rack.", [
        part("MDP.DRIVE.BRACKET", "Drive bracket", "Cantilevers the gear unit off the carriage edge.", { shape: box(0.18, 0.02, 0.26), at: [-0.5, 0.35, 1.12], mat: "mild-steel", kind: "structure" }),
        gearUnit("MDP.DRIVE.GEAR", "Approach-axis gear unit", 0.12, { at: [-0.5, 0.28, 1.15], rot: [0, Math.PI / 2, 0] }),
        servoMotor("MDP.DRIVE.MOTOR", "Approach-axis servo", 0.1, 0.22, { at: [-0.5, 0.28, 1.226], rot: [0, Math.PI / 2, 0] }),
        part("MDP.DRIVE.PINION", "Pinion", "Meshes with the rack.", { shape: cyl(0.036, 0.03, undefined, 24), at: [-0.5, 0.28, 1.05], rot: ALONG_Z, mat: "brushed-steel", kind: "transmission" }),
      ], { kind: "motor", source: "representative" })),
      d2(group("MDP.LATERAL.GUIDES", "Lateral guides and screw", "Rails, ball screw and servo on the carriage that move the lateral slide.", [
        profileRail("MDP.LATERAL.RAIL.L", 1.3, 0.025, { at: [-0.45, 0.425, 0.65], rot: [0, Math.PI / 2, 0] }),
        profileRail("MDP.LATERAL.RAIL.R", 1.3, 0.025, { at: [0.45, 0.425, 0.65], rot: [0, Math.PI / 2, 0] }),
        ballScrew("MDP.LATERAL.SCREW", 1.2, 0.02, { at: [0, 0.45, 0.6], rot: [0, Math.PI / 2, 0] }),
        servoMotor("MDP.LATERAL.MOTOR", "Lateral-axis servo", 0.07, 0.17, { at: [0, 0.45, 0.66], rot: [0, Math.PI / 2, 0] }),
      ], { kind: "transmission" })),
      group("MDP.LATERAL", "Lateral stage (Z)", "Lateral alignment.", [
        part("MDP.LATERAL.PLATE", "Lateral slide", "Cross slide.", { shape: box(1.2, 0.12, 1.2), at: [0, 0.53, 0], mat: "aluminium", kind: "structure" }),
        d2(part("MDP.LATERAL.BLOCKS", "Lateral guide carriages", "Ride on the lateral rails.", { shape: rbox(0.065, 0.019, 0.053, 0.002), instances: [-0.45, 0.45].flatMap((x) => [-0.4, 0.4].map((z) => [x, 0.4485, z] as V3)), mat: "stainless", kind: "bearing", detail: 2 })),
        d2(ballNut("MDP.LATERAL.NUT", 0.02, [0, 0.45, 0])),
        group("MDP.LIFT.SLEEVE", "Lift guide sleeve and drive", "Outer sleeve guiding the lift column, with its servo.", [
          part("MDP.LIFT.SLEEVE.BODY", "Guide sleeve", "Square tube with guide pads.", { shape: box(0.5, 0.42, 0.5), at: [0, 0.8, 0], mat: "machine-paint", kind: "structure" }),
          part("MDP.LIFT.SLEEVE.BRACKET", "Motor bracket", "Holds the lift servo.", { shape: box(0.12, 0.02, 0.12), at: [-0.31, 0.86, 0], mat: "mild-steel", kind: "structure", detail: 2 }),
          d2(servoMotor("MDP.LIFT.MOTOR", "Lift-axis servo", 0.08, 0.18, { at: [-0.31, 0.85, 0], rot: [0, 0, Math.PI / 2], fn: "Drives the lift jack screw inside the sleeve." })),
          fasteners("MDP.LIFT.SLEEVE.BOLTS", [-0.2, 0.2].flatMap((x) => [-0.2, 0.2].map((z) => [x, 0.59, z] as V3)), "M12", "y"),
        ], { kind: "structure" }),
        group("MDP.LIFT", "Lift stage (Y)", "Vertical alignment.", [
          part("MDP.LIFT.COLUMN", "Lift column", "Telescoping inner column of the vertical axis.", { shape: box(0.4, 0.8, 0.4), at: [0, 0.95, 0], mat: "dark-anodised", kind: "structure" }),
          d2(servoMotor("MDP.YAW.MOTOR", "Yaw-axis servo", 0.07, 0.15, { at: [0.2, 1.28, 0], rot: [0, Math.PI, 0], fn: "Drives the yaw table through a worm stage in the column head." })),
          group("MDP.YAW", "Yaw table", "Rotational alignment.", [
            part("MDP.YAW.TABLE", "Yaw table", "Rotary table.", { shape: cyl(0.45, 0.1), at: [0, 0, 0], mat: "aluminium" }),
            part("MDP.FT", "Force/torque sensor", "Measures contact loads; feeds the force limit.", { shape: cyl(0.12, 0.08), at: [0, 0.09, 0], mat: "brushed-steel", sensors: ["6-axis force/torque"], interfaces: [{ kind: "Data", direction: "out", to: "telemetry-modules" }] }),
            part("MDP.PAYLOAD", "Payload module mock-up", "Representative chaser vehicle forward section.", { shape: cyl(0.75, 1.4, 0.65, 48), at: [0.8, 0.75, 0], rot: [0, 0, -Math.PI / 2], mat: "white-paint" }),
            part("MDP.PAYLOAD.ADAPTOR", "Active docking half", "Mates with SsET 05.", { shape: torus(0.62, 0.05), at: [1.52, 0.75, 0], rot: [0, Math.PI / 2, 0], mat: "aluminium", interfaces: [{ kind: "Mechanical", direction: "both", to: "docking-adaptors-and-hatches" }] }),
          ], { at: [0, 1.4, 0], joint: { kind: "revolute", axis: [0, 1, 0], driver: "yaw" } }),
        ], { joint: { kind: "prismatic", axis: [0, 1, 0], driver: "py" } }),
      ], { joint: { kind: "prismatic", axis: [0, 0, 1], driver: "pz" } }),
    ], { at: [-2, 0, 0], joint: { kind: "prismatic", axis: [1, 0, 0], driver: "px" }, model: "M-CW-REL" }),
    { ...enclosure("MDP.CABINET", "Control cabinet", "Motion controller and independent safety controller.", 0.8, 1.8, 0.5, { at: [-4.4, 0, 1.6], rot: [0, Math.PI, 0], plinth: 0.1, louvres: true, glands: 4, window: true, inside: [
      dinRail("MDP.CABINET.RAIL1", [{ kind: "mcb", label: "Main isolator" }, { kind: "mcb", label: "Axis supply breakers" }, { kind: "psu", label: "Control power supply (DC)" }, { kind: "controller", label: "Motion controller" }, { kind: "controller", label: "Safety controller" }, { kind: "io", label: "Safety I/O" }], { at: [-0.34, 1.4, -0.22] }),
      dinRail("MDP.CABINET.RAIL2", [{ kind: "drive", label: "Approach-axis drive" }, { kind: "drive", label: "Lateral-axis drive" }, { kind: "drive", label: "Lift-axis drive" }, { kind: "drive", label: "Yaw-axis drive" }, { kind: "switch", label: "Network switch" }, { kind: "terminals", label: "Field terminals" }], { at: [-0.34, 0.85, -0.22] }),
    ] }), interfaces: [{ kind: "Data", direction: "in", to: "docking-simulation-kit" }] },
    d2(eStop("MDP.ESTOP", "Stage emergency stop", { at: [-4.4, 1.2, 1.346], rot: [0, Math.PI, 0] })),
    cable("MDP.CHAIN", "Drag-chain cable bundle", [[-4.1, 0.12, 1.35], [-3.6, 0.03, 1.35], [-2.6, 0.03, 1.35], [-2.5, 0.3, 1.35], [-2.5, 0.3, 1.2]], "power", "MDP.CABINET", "MDP.DRIVE", 0.03),
    part("MDP.CURTAIN", "Light-curtain posts", "Stop motion if anyone enters the stage.", { shape: box(0.08, 1.8, 0.08), instances: [[-5, 0.9, -1.3], [5, 0.9, -1.3], [-5, 0.9, 1.3], [5, 0.9, 1.3]], mat: "safety-yellow" }),
  ]),
};

// ── SsET 06 Internal Gravity Offload System ──
export const OFFLOAD: Assembly = {
  id: "internal-gravity-offload-system",
  system: "internal-gravity-offload-system",
  name: "Internal Gravity Offload System — rail, trolley and constant-tension winch",
  view: { target: [0, 1.2, 0], distance: 6, az: 30, el: 15 },
  drivers: { trolley: 0 },
  notes: ["Representative rig inside the BAS Lab Module (RFP-SSET-01); virtual mannequin only."],
  root: group("IGO", "Internal Gravity Offload System", "Body-weight offloading and movement tracking for microgravity translation, equipment handling and hatch operations.", [
    group("IGO.RAIL", "Ceiling rail", "I-section runway along the lab module (BLM interface); the trolley runs on its bottom flange.", [
      part("IGO.RAIL.WEB", "Rail web", "Carries the trolley load to the mounting brackets.", { shape: box(6, 0.116, 0.008), at: [0, 2.6, 0], mat: "brushed-steel", kind: "structure" }),
      part("IGO.RAIL.FLANGES", "Rail flanges", "Running surfaces for the trolley wheels.", { shape: box(6, 0.012, 0.12), instances: [[0, 2.536, 0], [0, 2.664, 0]], mat: "brushed-steel", kind: "structure" }),
      part("IGO.RAIL.BRACKETS", "Mounting brackets", "Fix the rail to the module structure.", { shape: box(0.1, 0.04, 0.16), instances: [-2.6, -1.3, 0, 1.3, 2.6].map((x) => [x, 2.69, 0] as V3), mat: "mild-steel", kind: "structure", detail: 2 }),
      part("IGO.RAIL.STOPS", "End buffers", "Stop the trolley at the rail ends.", { shape: cyl(0.03, 0.05, undefined, 16), instances: [[-2.98, 2.58, 0.04], [-2.98, 2.58, -0.04], [2.98, 2.58, 0.04], [2.98, 2.58, -0.04]], rot: ALONG_X, mat: "rubber", kind: "safety", detail: 2 }),
    ], { kind: "structure", interfaces: [{ kind: "Mechanical", direction: "in", to: "bas-lab-module" }] }),
    group("IGO.TROLLEY", "Tracking trolley", "Follows the subject along the rail.", [
      part("IGO.TROLLEY.BODY", "Trolley body", "Carries the winch.", { shape: box(0.4, 0.2, 0.3), at: [0, 2.42, 0], mat: "dark-anodised" }),
      part("IGO.WHEELS", "Rail wheels", "Low-friction rolling on the bottom flange.", { shape: cyl(0.045, 0.03, undefined, 24), instances: [[-0.15, 2.587, 0.04], [0.15, 2.587, 0.04], [-0.15, 2.587, -0.04], [0.15, 2.587, -0.04]], rot: ALONG_Z, mat: "plastic-dark", kind: "bearing" }),
      d2(part("IGO.TROLLEY.SIDES", "Side plates", "Carry the wheel axles and hang the trolley body below the rail.", { shape: box(0.38, 0.2, 0.01), instances: [[0, 2.5, 0.075], [0, 2.5, -0.075]], mat: "dark-anodised", kind: "structure" })),
      d2(servoMotor("IGO.TROLLEY.DRIVE", "Tracking drive", 0.07, 0.15, { at: [-0.2, 2.42, 0], fn: "Drives the trolley to follow the subject so the cable stays vertical." })),
      d2(group("IGO.WINCH", "Constant-tension winch", "Holds the commanded offload tension: drum, gear unit and servo.", [
        ropeDrum("IGO.WINCH.DRUM", 0.14, 0.2, { at: [0, 2.24, 0] }),
        gearUnit("IGO.WINCH.GEAR", "Winch gear unit", 0.08, { at: [0.17, 2.24, 0], rot: [0, Math.PI, 0] }),
        servoMotor("IGO.WINCH.MOTOR", "Winch servo", 0.08, 0.15, { at: [0.218, 2.24, 0], rot: [0, Math.PI, 0], fn: "Torque-controlled servo that sets the cable tension." }),
      ], { kind: "mechanism", model: "M-OFFLOAD" })),
      { ...d2(loadCell("IGO.LOADCELL", "Load cell", 0.06, { at: [0, 2.12, 0], model: "M-OFFLOAD" })), sensors: ["Cable tension"] },
      part("IGO.CABLE", "Cable", "Carries the offload force.", { shape: cyl(0.006, 0.5), at: [0, 1.81, 0], mat: "brushed-steel", kind: "cable" }),
      part("IGO.SPREADER", "Spreader bar", "Distributes load to the harness.", { shape: box(0.5, 0.03, 0.03), at: [0, 1.55, 0], mat: "aluminium" }),
      part("IGO.HARNESS", "Harness on mannequin", "Body harness with quick release.", { shape: box(0.4, 0.6, 0.25), at: [0, 1.2, 0], mat: "fabric-orange" }),
      part("IGO.MANNEQUIN", "Virtual test mannequin", "120 kg with suit (representative).", { shape: cyl(0.15, 1.5, 0.18), at: [0, 0.75, 0], mat: "plastic-grey" }),
    ], { joint: { kind: "prismatic", axis: [1, 0, 0], driver: "trolley" }, model: "M-OFFLOAD" }),
    part("IGO.TRACKER", "Movement-tracking cameras", "Track the subject so the trolley follows.", { shape: box(0.1, 0.08, 0.1), instances: [[-2.8, 2.4, 0.6], [2.8, 2.4, -0.6]], mat: "plastic-dark", sensors: ["Optical tracking"] }),
    part("IGO.FALLARREST", "Fall-arrest line", "Independent of the control loop.", { shape: cyl(0.01, 6), at: [0, 2.7, 0.2], rot: ALONG_X, mat: "safety-red" }),
  ]),
};

// SsET 07 Bharat Arm: see ./arm.ts (flagship detail).

// ── SsET 08 Non Precision Planar Air Bearing Floor and Miniature Robotic Arm ──
const puckParts = (id: string, color: "white-paint" | "gold-foil"): PartNode[] => [
  part(`${id}.BASE`, "Air-pad base", "Three air pads lift the model on a thin air film.", { shape: cyl(0.3, 0.08), at: [0, 0.04, 0], mat: "aluminium" }),
  part(`${id}.PADS`, "Air pads (×3)", "Porous air bearings.", { shape: cyl(0.07, 0.03), instances: ring(0.2, 3, 0.0), mat: "brushed-steel" }),
  part(`${id}.TANK`, "Compressed-air tank", "On-board air for pads and thrusters.", { shape: cyl(0.07, 0.35), at: [0, 0.3, -0.1], rot: ALONG_X, mat: "brushed-steel" }),
  part(`${id}.THRUSTERS`, "Cold-gas thrusters (×4)", "Small impulses for control-algorithm tests.", { shape: cyl(0.02, 0.05), instances: ring(0.3, 4, 0.12), mat: "dark-anodised" }),
  part(`${id}.BODY`, "Model body", "Representative spacecraft/module shape.", { shape: box(0.45, 0.35, 0.45), at: [0, 0.35, 0], mat: color }),
  part(`${id}.MARKERS`, "Tracking markers", "Motion-capture targets.", { shape: sphere(0.02), instances: [[0.2, 0.55, 0.2], [-0.2, 0.55, 0.2], [0, 0.55, -0.22]], mat: "led" }),
];

/** A floating model: Z stage → X stage → yaw, so drivers move it anywhere on the table. */
const floating = (id: string, name: string, fn: string, d: { x: string; z: string; r: string }, color: "white-paint" | "gold-foil"): PartNode =>
  group(id, name, fn, [group(`${id}.X`, `${name} — X`, "Planar translation along X.", [group(`${id}.R`, `${name} — yaw`, "Planar rotation.", puckParts(id, color), { joint: { kind: "revolute", axis: [0, 1, 0], driver: d.r } })], { joint: { kind: "prismatic", axis: [1, 0, 0], driver: d.x } })], { at: [0, 0.8, 0], joint: { kind: "prismatic", axis: [0, 0, 1], driver: d.z }, model: "M-AIRBEARING", explode: [0, 0.6, 0] });

export const AIR_BEARING: Assembly = {
  id: "planar-air-bearing-floor",
  system: "planar-air-bearing-floor",
  name: "Non Precision Planar Air Bearing Floor and Miniature Robotic Arm",
  view: { target: [0, 0.8, 0], distance: 8, az: 30, el: 35 },
  drivers: { aX: -1.5, aZ: 0.2, aR: 0, bX: 1.2, bZ: -0.1, bR: 0 },
  notes: ["Table and models representative; motion from M-AIRBEARING."],
  root: group("PAB", "Planar air-bearing floor", "Low-friction planar movement of spacecraft/module models.", [
    part("PAB.TABLE", "Flat table", "Levelled surface (non-precision).", { shape: box(6, 0.2, 4), at: [0, 0.7, 0], mat: "granite" }),
    part("PAB.LEGS", "Table supports", "Levelling supports.", { shape: box(0.2, 0.6, 0.2), instances: [[-2.7, 0.3, -1.8], [2.7, 0.3, -1.8], [-2.7, 0.3, 1.8], [2.7, 0.3, 1.8]], mat: "mild-steel" }),
    floating("PAB.A", "Floating model A (chaser)", "Chaser spacecraft model.", { x: "aX", z: "aZ", r: "aR" }, "white-paint"),
    floating("PAB.B", "Floating model B (target)", "Target module model.", { x: "bX", z: "bZ", r: "bR" }, "gold-foil"),
    group("PAB.MINIARM", "Miniature robotic arm", "Small arm for berthing tests on the table.", [
      part("PAB.MINIARM.BASE", "Base", "Mounted at the table edge.", { shape: cyl(0.12, 0.15), at: [0, 0.075, 0], mat: "dark-anodised" }),
      part("PAB.MINIARM.L1", "Link 1", "Upper link.", { shape: box(0.5, 0.06, 0.06), at: [0.22, 0.3, 0], rot: [0, 0, 0.6], mat: "white-paint" }),
      part("PAB.MINIARM.L2", "Link 2", "Forearm.", { shape: box(0.45, 0.05, 0.05), at: [0.6, 0.38, 0], rot: [0, 0, -0.3], mat: "white-paint" }),
      part("PAB.MINIARM.GRIP", "Gripper", "Grasps the model fixture.", { shape: box(0.08, 0.08, 0.1), at: [0.82, 0.3, 0], mat: "aluminium" }),
    ], { at: [2.6, 0.8, 1.5], rot: [0, Math.PI, 0] }),
    part("PAB.MOCAP", "Motion-capture cameras (×4)", "Measure model poses for control evaluation.", { shape: box(0.1, 0.08, 0.12), instances: [[-3.2, 2.6, -2.2], [3.2, 2.6, -2.2], [-3.2, 2.6, 2.2], [3.2, 2.6, 2.2]], mat: "plastic-dark", sensors: ["Optical tracking"], interfaces: [{ kind: "Data", direction: "out", to: "telemetry-modules" }] }),
    part("PAB.MASTS", "Camera masts", "Hold the cameras.", { shape: cyl(0.03, 2.6), instances: [[-3.2, 1.3, -2.2], [3.2, 1.3, -2.2], [-3.2, 1.3, 2.2], [3.2, 1.3, 2.2]], mat: "brushed-steel" }),
    part("PAB.AIR", "Air supply and dryer", "Charges the model tanks.", { shape: box(0.8, 1.0, 0.6), at: [-3.6, 0.5, 0], mat: "plastic-grey" }),
  ], { model: "M-AIRBEARING" }),
};
// ── SsET 09 Space Motion Sickness Induction Chair ──
export const SMS_CHAIR: Assembly = {
  id: "space-motion-sickness-induction-chair",
  system: "space-motion-sickness-induction-chair",
  name: "Space Motion Sickness Induction Chair — controlled yaw rotation",
  view: { target: [0, 0.9, 0], distance: 5, az: 30, el: 20 },
  drivers: { yaw: 0 },
  notes: ["Virtual test mannequin only; no human exposure protocol."],
  root: group("SMS", "Space Motion Sickness Induction Chair", "Controlled yaw rotation for vestibular adaptation and sensorimotor studies.", [
    part("SMS.BASE", "Base and drive housing", "Houses motor, brake and slew bearing.", { shape: cyl(0.6, 0.35, 0.55, 48), at: [0, 0.175, 0], mat: "dark-anodised" }),
    { ...servoMotor("SMS.MOTOR", "Drive motor", 0.13, 0.2, { at: [0.38, 0.27, 0], rot: [0, 0, Math.PI / 2], fn: "Torque-limited servo driving the slew ring through a pinion (representative)." }), internal: true, model: "M-SMS-YAW" },
    part("SMS.PINION", "Drive pinion", "Meshes with the slew-ring gear.", { shape: cyl(0.04, 0.04, undefined, 24), at: [0.38, 0.31, 0], mat: "brushed-steel", kind: "transmission", internal: true }),
    part("SMS.GEARRING", "Slew-ring gear", "External gear on the slewing bearing's rotating ring.", { shape: annulus(0.34, 0.26, 0.04), at: [0, 0.31, 0], mat: "brushed-steel", kind: "transmission", internal: true }),
    part("SMS.SLIPRING", "Slip ring", "Carries power and monitoring signals to the rotating chair.", { shape: cyl(0.05, 0.1, undefined, 24), at: [0, 0.2, 0], mat: "brass", kind: "electronics", internal: true }),
    part("SMS.FLANGE", "Base flange", "Anchors the drive housing to the floor.", { shape: annulus(0.7, 0.55, 0.025), at: [0, 0.0125, 0], mat: "dark-anodised", kind: "structure" }),
    { ...boltCircle("SMS.ANCHORS", 0.64, 8, "M16", "y", 0.025), name: "Anchor bolts", fn: "Fix the base flange to the floor." },
    part("SMS.BRAKE", "Brake", "Independent emergency brake.", { shape: torus(0.35, 0.03), at: [0, 0.3, 0], rot: [Math.PI / 2, 0, 0], mat: "safety-red", internal: true }),
    { ...encoder("SMS.ENCODER", "Encoder", 0.058, { at: [0, 0.36, 0], rot: [0, 0, Math.PI / 2] }), sensors: ["Angle", "Rate"], internal: true },
    group("SMS.ROTOR", "Rotating chair", "Turns about the vertical axis.", [
      part("SMS.SLEW", "Slew ring", "Rotating bearing face.", { shape: cyl(0.45, 0.06), at: [0, 0.38, 0], mat: "brushed-steel" }),
      { ...boltCircle("SMS.SLEWBOLTS", 0.4, 12, "M12", "y", 0.41), name: "Slew-ring bolts", fn: "Clamp the chair to the rotating ring." },
      part("SMS.SHELL", "Chair shell", "Seat structure.", { shape: box(0.6, 0.1, 0.6), at: [0, 0.7, 0], mat: "cushion" }),
      part("SMS.BACK", "Back and headrest", "Supports the head on the axis.", { shape: box(0.6, 1.0, 0.1), at: [0, 1.2, -0.28], mat: "cushion" }),
      part("SMS.RESTRAINT", "Restraint harness", "Occupant restraint; interlocked with the drive.", { shape: box(0.05, 0.6, 0.02), instances: [[-0.15, 1.1, -0.22], [0.15, 1.1, -0.22]], mat: "fabric-orange" }),
      part("SMS.FOOT", "Footrest", "Leg support.", { shape: box(0.5, 0.05, 0.35), at: [0, 0.45, 0.45], mat: "dark-anodised" }),
      part("SMS.MONITOR", "Occupant monitoring interface", "Connector for occupant monitoring sensors, carried through the slip ring (representative; no data is collected here).", { shape: box(0.12, 0.08, 0.05), at: [0.25, 1.0, -0.33], mat: "pcb", interfaces: [{ kind: "Data", direction: "out", to: "specialized-sensor-arrays" }] }),
      part("SMS.MANNEQUIN", "Virtual test mannequin", "Inertia stand-in (no physiology).", { shape: cyl(0.16, 0.9, 0.18), at: [0, 1.15, -0.05], mat: "plastic-grey" }),
    ], { joint: { kind: "revolute", axis: [0, 1, 0], driver: "yaw" }, model: "M-SMS-YAW" }),
    part("SMS.CONSOLE", "Operator console", "Supervision, profile selection and monitoring.", { shape: box(0.8, 1.0, 0.5), at: [1.6, 0.5, 0.8], mat: "plastic-dark", interfaces: [{ kind: "Data", direction: "both", to: "mission-control-software" }] }),
    part("SMS.ESTOP", "Emergency stop", "Operator-side e-stop.", { shape: cyl(0.05, 0.05), at: [1.6, 1.03, 0.95], mat: "safety-red" }),
    part("SMS.CAMMAST", "Observation camera mast", "Holds the occupant observation camera.", { shape: cyl(0.02, 1.4), at: [1.05, 0.7, 0.55], mat: "brushed-steel" }),
    part("SMS.CAMERA", "Occupant observation camera", "Lets the operator supervise the occupant throughout a profile.", { shape: rbox(0.1, 0.08, 0.14, 0.015), at: [1.05, 1.44, 0.55], rot: [0, -0.9, 0], mat: "white-paint", interfaces: [{ kind: "Data", direction: "out", to: "camera-system" }] }),
  ]),
};

// ── SsET 10 Extra Vehicular Activity Mobility Simulation Systems ──
export const EVA_MOBILITY: Assembly = {
  id: "eva-mobility-simulation-systems",
  system: "eva-mobility-simulation-systems",
  name: "Extra Vehicular Activity Mobility Simulation Systems — Skylift gantry",
  view: { target: [0, 3, 0], distance: 13, az: 30, el: 18 },
  drivers: { hoistX: 0, hoistY: 0 },
  notes: ["Representative gantry over an external task mock-up; offload per M-OFFLOAD. The static BAS solar-array assembly for EVA familiarisation is part of SsET 11."],
  root: group("EVA", "EVA Mobility Simulation Systems", "Skylift and suspended EVA configurations for maintenance familiarisation and gravity-offloaded translation.", [
    part("EVA.COLUMNS", "Gantry columns", "Support the bridge.", { shape: box(0.3, 8, 0.3), instances: [[-3.3, 4, -3.8], [3.3, 4, -3.8], [-3.3, 4, 3.8], [3.3, 4, 3.8]], mat: "safety-yellow" }),
    part("EVA.RUNWAYS", "Runway beams", "Carry the bridge.", { shape: box(0.3, 0.4, 7.9), instances: [[-3.3, 8.1, 0], [3.3, 8.1, 0]], mat: "safety-yellow" }),
    group("EVA.BRIDGE", "Bridge and hoist", "Positions the suspended subject.", [
      part("EVA.BRIDGE.BEAM", "Bridge beam", "Spans the runways.", { shape: box(6.9, 0.35, 0.3), at: [0, 7.9, 0], mat: "safety-yellow" }),
      group("EVA.HOIST", "Hoist and gimbal", "Constant-tension hoist with a three-axis gimbal.", [
        group("EVA.HOIST.UNIT", "Hoist unit", "Constant-tension drive: trolley frame, rope drum, gear unit and servo.", [
          part("EVA.HOIST.UNIT.FRAME", "Trolley frame", "Runs on the bridge beam; carries the hoist.", { shape: rbox(0.6, 0.06, 0.46, 0.01), at: [0, 7.69, 0], mat: "safety-yellow", kind: "structure" }),
          d2(part("EVA.HOIST.UNIT.SIDES", "Side plates", "Carry the drum bearings.", { shape: box(0.02, 0.24, 0.3), instances: [[-0.18, 7.55, 0], [0.18, 7.55, 0]], mat: "safety-yellow", kind: "structure" })),
          d2(part("EVA.HOIST.UNIT.WHEELS", "Trolley wheels", "Roll along the bridge beam.", { shape: cyl(0.05, 0.04, undefined, 24), instances: [[-0.22, 7.76, 0.2], [0.22, 7.76, 0.2], [-0.22, 7.76, -0.2], [0.22, 7.76, -0.2]], rot: ALONG_Z, mat: "plastic-dark", kind: "bearing" })),
          ropeDrum("EVA.HOIST.UNIT.DRUM", 0.2, 0.3, { at: [0, 7.5, 0] }),
          d2(gearUnit("EVA.HOIST.UNIT.GEAR", "Hoist gear unit", 0.12, { at: [0.27, 7.5, 0], rot: [0, Math.PI, 0] })),
          d2(servoMotor("EVA.HOIST.UNIT.MOTOR", "Hoist servo", 0.11, 0.22, { at: [0.342, 7.5, 0], rot: [0, Math.PI, 0], fn: "Torque-controlled servo that holds the offload tension." })),
          d2(sheave("EVA.HOIST.UNIT.SHEAVE", "Lead sheave", 0.12, { at: [0, 7.38, 0] })),
        ], { kind: "mechanism", model: "M-OFFLOAD" }),
        d2(loadCell("EVA.HOIST.LOADCELL", "Hoist load cell", 0.08, { at: [0, 7.26, 0], model: "M-OFFLOAD" })),
        part("EVA.HOIST.CABLE", "Cable", "Offload cable.", { shape: cyl(0.01, 4.0), at: [0, 5.17, 0], mat: "brushed-steel", kind: "cable" }),
        part("EVA.GIMBAL", "Gimbal", "Lets the subject rotate freely.", { shape: torus(0.45, 0.04), at: [0, 3.1, 0], rot: [Math.PI / 2, 0, 0], mat: "aluminium" }),
        part("EVA.SUBJECT", "Suited mannequin", "Virtual test mannequin in an EVA simulation suit.", { shape: cyl(0.2, 1.7, 0.24), at: [0, 2.15, 0], mat: "fabric-white" }),
        part("EVA.HELMET", "Helmet", "Suit helmet (reference).", { shape: sphere(0.17), at: [0, 3.15, 0], mat: "glass" }),
      ], { joint: { kind: "prismatic", axis: [1, 0, 0], driver: "hoistX" } }),
    ], { joint: { kind: "prismatic", axis: [0, 0, 1], driver: "hoistY" } }),
    group("EVA.TASK", "External task mock-up", "Representative module hull panel for maintenance familiarisation and external task positioning.", [
      part("EVA.TASK.PANEL", "Hull panel", "Representative external surface with an access cover.", { shape: rbox(3.0, 2.4, 0.1, 0.03), at: [0, 1.7, 2.7], mat: "white-paint" }),
      part("EVA.TASK.COVER", "Access cover", "Removable cover for maintenance rehearsal.", { shape: rbox(0.8, 0.6, 0.04, 0.015), at: [0.6, 1.9, 2.63], mat: "mmod" }),
      part("EVA.TASK.FRAME", "Support frame", "Holds the panel upright.", { shape: box(0.12, 0.5, 0.12), instances: [[-1.3, 0.25, 2.75], [1.3, 0.25, 2.75]], mat: "mild-steel" }),
      part("EVA.TASK.HANDRAILS", "Handrails", "Translation handrails on the panel.", { shape: cyl(0.018, 1.0), instances: [[-0.9, 1.7, 2.6], [-0.3, 1.7, 2.6]], mat: "safety-yellow" }),
    ]),
    group("EVA.RESTRAINT", "Portable foot restraint", "Holds the suited subject at the work site.", [
      part("EVA.RESTRAINT.POST", "Stanchion", "Sets the restraint height.", { shape: cyl(0.04, 0.5), at: [0, 0.25, 1.9], mat: "brushed-steel" }),
      part("EVA.RESTRAINT.PLATE", "Boot plate", "Captures both boots.", { shape: rbox(0.55, 0.06, 0.38, 0.02), at: [0, 0.52, 1.9], mat: "safety-yellow" }),
    ]),
    part("EVA.RECOVERY", "Recovery stretcher and platform", "Recovery arrangements.", { shape: box(2.0, 0.15, 0.7), at: [-2.2, 0.4, -2.5], mat: "safety-red" }),
  ]),
};

// ── SsET 11 Deployable Solar Array (on the SM) ──
const PANEL_L = 1.15;
const panel = (id: string, name: string): PartNode[] => [
  part(`${id}.SUB`, `${name} substrate`, "Honeycomb panel substrate (representative).", { shape: box(PANEL_L, 0.95, 0.03), at: [PANEL_L / 2, 0, 0], mat: "dark-anodised" }),
  part(`${id}.CELLS`, `${name} cells`, "Representative photovoltaic cell layout.", { shape: box(PANEL_L - 0.06, 0.88, 0.005), at: [PANEL_L / 2, 0, 0.018], mat: "solar-cell" }),
];
const wing = (id: string, side: 1 | -1): PartNode =>
  group(id, side === 1 ? "Wing +X" : "Wing −X", "Three-panel wing, deployed by the root-hinge drive.", [
    group(`${id}.ROOT`, "Root hinge with motor, gearbox and lock pin", "Drives the wing; locks at 90°.", [
      part(`${id}.ROOT.PIN`, "Hinge pin", "Carries the wing on the SM brackets.", { shape: cyl(0.06, 1.0), mat: "dark-anodised", kind: "bearing" }),
      part(`${id}.ROOT.BRACKETS`, "Hinge brackets", "Fix the hinge line to the SM structure.", { shape: box(0.11, 0.05, 0.1), instances: [[-0.055, 0.45, 0], [-0.055, 0, 0], [-0.055, -0.45, 0]], mat: "aluminium", kind: "structure" }),
      d2(gearUnit(`${id}.ROOT.GEAR`, "Hinge gearbox", 0.1, { at: [0, 0.57, 0], rot: [0, 0, -Math.PI / 2] })),
      d2(servoMotor(`${id}.ROOT.MOTOR`, "Hinge drive motor", 0.07, 0.13, { at: [0, 0.632, 0], rot: [0, 0, -Math.PI / 2], fn: "Drives the root hinge through the gearbox; stall is detected from its current." })),
      part(`${id}.ROOT.LOCK`, "Lock pin", "Spring-loaded pin that engages at 90°.", { shape: cyl(0.012, 0.07, undefined, 16), at: [-0.04, -0.5, 0.06], rot: ALONG_X, mat: "safety-red", kind: "mechanism", detail: 2 }),
      d2(limitSwitch(`${id}.ROOT.LIMIT`, "Lock-engaged limit switch", { at: [-0.1, -0.4, 0.06], rot: [0, 0, Math.PI / 2] })),
    ], { kind: "mechanism", sensors: ["Hinge angle", "Lock engaged"], failures: ["Hinge jam → stall"], model: "M-SOLAR-DEPLOY", interfaces: [{ kind: "Mechanical", direction: "in", to: "gaganyaan-service-module" }] }),
    group(`${id}.P1`, "Panel 1", "Inboard panel.", [
      ...panel(`${id}.P1`, "Panel 1"),
      group(`${id}.P2`, "Panel 2", "Middle panel (folds on a slaved hinge).", [
        part(`${id}.H2`, "Inter-panel hinge 1–2", "Slaved by the cable loop.", { shape: cyl(0.025, 0.95), mat: "brushed-steel" }),
        ...panel(`${id}.P2`, "Panel 2"),
        group(`${id}.P3`, "Panel 3", "Outboard panel.", [part(`${id}.H3`, "Inter-panel hinge 2–3", "Slaved by the cable loop.", { shape: cyl(0.025, 0.95), mat: "brushed-steel" }), ...panel(`${id}.P3`, "Panel 3")], { at: [PANEL_L, 0, 0.05], joint: { kind: "revolute", axis: [0, 1, 0], driver: "fold" } }),
      ], { at: [PANEL_L, 0, -0.05], joint: { kind: "revolute", axis: [0, 1, 0], driver: "fold", scale: -1 } }),
    ], { joint: { kind: "revolute", axis: [0, 1, 0], driver: "theta", offset: -Math.PI / 2 }, explode: [0.4 * side, 0, 0] }),
    part(`${id}.HARNESS`, "Wing harness", "Power and sensor wiring to the SM.", { shape: cyl(0.015, 0.4), at: [-0.1 * side, -0.4, 0], mat: "copper" }),
  ], { at: [1.48 * side, 1.0, 0], rot: [0, side === 1 ? 0 : Math.PI, 0] });

export const SOLAR: Assembly = {
  id: "deployable-solar-array",
  system: "deployable-solar-array",
  name: "Deployable Solar Array — SM deployment/stowage demonstrator and static BAS array",
  view: { target: [0, 1.2, 2.2], distance: 12.5, az: 28, el: 26 },
  drivers: { theta: Math.PI / 2, fold: 0 },
  notes: ["Panel size and count representative (RFP-SSET-02); hinge dynamics M-SOLAR-DEPLOY.", "Deployment/stowage demonstrator shown on the SM envelope (2.75 m Ø × 1.8 m); the static BAS solar-array assembly stands beside it for EVA familiarisation, inspection and maintenance rehearsal."],
  root: group("DSA", "Deployable Solar Array", "Electromechanical deployment/stowage demonstrator on the Gaganyaan SM mock-up, and a representative static BAS solar-array assembly.", [
    part("DSA.SM", "SM mock-up (reference)", "The AIM-02 envelope the wings mount to.", { shape: cyl(1.375, 1.8, 1.375, 64), at: [0, 0.9, 0], mat: "white-paint", fidelity: "EoI envelope", source: "eoi" }),
    wing("DSA.W1", 1),
    wing("DSA.W2", -1),
    group("DSA.BAS", "Static BAS solar-array assembly", "Representative static BAS solar-array assembly for EVA familiarisation, inspection and maintenance rehearsal (no deployment mechanism).", [
      part("DSA.BAS.BASE", "Base frame", "Floor-standing base.", { shape: rbox(1.2, 0.12, 1.2, 0.03), at: [0, 0.06, 0], mat: "dark-anodised" }),
      part("DSA.BAS.MAST", "Mast", "Carries the array yoke.", { shape: box(0.18, 2.9, 0.18), at: [0, 1.55, 0], mat: "aluminium" }),
      part("DSA.BAS.YOKE", "Yoke", "Holds the panels on either side of the mast.", { shape: box(5.6, 0.12, 0.12), at: [0, 2.95, 0.02], mat: "aluminium" }),
      part("DSA.BAS.FRAMES", "Panel frames", "Panel substrates and edge frames.", { shape: box(2.5, 1.36, 0.03), instances: [[-1.4, 2.15, 0.09], [1.4, 2.15, 0.09], [-1.4, 0.75, 0.09], [1.4, 0.75, 0.09]], mat: "aluminium" }),
      part("DSA.BAS.PANELS", "Static panels", "Representative BAS array cells (static; inspection and maintenance only).", { shape: box(2.4, 1.28, 0.04), instances: [[-1.4, 2.15, 0.12], [1.4, 2.15, 0.12], [-1.4, 0.75, 0.12], [1.4, 0.75, 0.12]], mat: "solar-cell" }),
      part("DSA.BAS.HANDRAILS", "EVA handrails", "Translation aids along the array.", { shape: cyl(0.018, 2.2), instances: [[-1.4, 1.45, 0.32], [1.4, 1.45, 0.32]], rot: ALONG_X, mat: "safety-yellow" }),
      part("DSA.BAS.JBOX", "Harness junction box", "Inspection point for the array harness.", { shape: rbox(0.22, 0.18, 0.1, 0.02), at: [0.22, 1.2, 0.12], mat: "white-paint" }),
    ], { at: [0, 0, 5.0] }),
    part("DSA.CTRL", "Deployment controller", "Sequencer and stall detection.", { shape: box(0.4, 0.3, 0.2), at: [0, 0.2, 1.5], mat: "plastic-dark", interfaces: [{ kind: "Data", direction: "out", to: "telemetry-modules" }] }),
  ], { model: "M-SOLAR-DEPLOY" }),
};

// ── SsET 12 Camera System ──
export const CAMERA: Assembly = {
  id: "camera-system",
  system: "camera-system",
  name: "Camera System — fixed module camera and portable unit",
  view: { target: [0, 1.0, 0], distance: 2.2, az: 35, el: 15 },
  drivers: { pan: 0.3, tilt: -0.2 },
  notes: ["Representative 1/1.8\" sensor, 4 mm lens (M-CAMERA)."],
  root: group("CAM", "Camera System", "Observation, monitoring, inspection and recording, routed to the MCC.", [
    group("CAM.FIXED", "Fixed module camera", "Wall-mounted pan/tilt camera.", [
      part("CAM.BRACKET", "Mounting bracket", "Fixes the camera to a module wall.", { shape: box(0.12, 0.25, 0.04), at: [0, 1.2, -0.1], mat: "brushed-steel" }),
      group("CAM.PANHEAD", "Pan/tilt head", "Points the camera.", [
        group("CAM.TILT", "Tilt stage", "Tilt axis.", [
          part("CAM.HOUSING", "Camera housing", "Encloses sensor and electronics.", { shape: box(0.12, 0.1, 0.18), at: [0, 0, 0.05], mat: "white-paint" }),
          part("CAM.LENS", "Lens barrel", "Optics (representative 4 mm).", { shape: cyl(0.035, 0.07), at: [0, 0, 0.17], rot: ALONG_Z, mat: "plastic-dark" }),
          part("CAM.GLASS", "Front glass", "Protective window.", { shape: cyl(0.03, 0.005), at: [0, 0, 0.205], rot: ALONG_Z, mat: "glass" }),
          part("CAM.SHIELD", "Sun shield", "Shades the front window.", { shape: rbox(0.14, 0.008, 0.24, 0.003), at: [0, 0.056, 0.08], mat: "white-paint", kind: "panel", detail: 2 }),
          part("CAM.RINGS", "Lens rings", "Focus and zoom rings.", { shape: cyl(0.037, 0.012, undefined, 28), instances: [[0, 0, 0.15], [0, 0, 0.185]], rot: ALONG_Z, mat: "rubber", kind: "fitting", feature: true, detail: 3 }),
          part("CAM.SENSOR", "Image sensor board", "1/1.8\" sensor (representative).", { shape: box(0.05, 0.05, 0.005), at: [0, 0, 0.12], mat: "pcb", internal: true, model: "M-CAMERA" }),
          part("CAM.PROC", "Processing board", "Encodes video.", { shape: box(0.09, 0.07, 0.005), at: [0, 0, 0.0], mat: "pcb", internal: true }),
          part("CAM.CONN", "PoE connector", "Power and data.", { shape: cyl(0.012, 0.03), at: [0, 0, -0.05], rot: ALONG_Z, mat: "copper", interfaces: [{ kind: "Data", direction: "out", to: "mission-control-centre" }, { kind: "Electrical", direction: "in", to: "facility-utilities" }] }),
        ], { joint: { kind: "revolute", axis: [1, 0, 0], driver: "tilt" } }),
      ], { at: [0, 1.2, 0], joint: { kind: "revolute", axis: [0, 1, 0], driver: "pan" } }),
    ]),
    group("CAM.PORTABLE", "Portable camera unit", "Hand-held inspection camera.", [
      part("CAM.P.BODY", "Body", "Camera body.", { shape: box(0.14, 0.1, 0.2), at: [0, 0, 0], mat: "plastic-dark" }),
      part("CAM.P.LENS", "Lens", "Zoom lens (representative).", { shape: cyl(0.04, 0.12), at: [0, 0, 0.15], rot: ALONG_Z, mat: "plastic-dark" }),
      part("CAM.P.HANDLE", "Handle", "Grip.", { shape: box(0.03, 0.12, 0.08), at: [0, 0.1, -0.02], mat: "rubber" }),
    ], { at: [0.4, 0.9, 0.2], explode: [0.4, 0, 0] }),
  ], { model: "M-CAMERA" }),
};

// ── SsET 13 Orbital Projection Screen ──
export const ORBITAL_SCREEN: Assembly = {
  id: "orbital-projection-screen",
  system: "orbital-projection-screen",
  name: "Orbital Projection Screen — viewport displays",
  view: { target: [0, 1.4, 0], distance: 4, az: 25, el: 10 },
  notes: ["Viewport positions representative (RFP-SSET-03); day/night from M-ORBIT-VIEW."],
  root: group("OPS", "Orbital Projection Screen", "Synchronised orbital Earth views, space backgrounds and day/night transitions.", [
    part("OPS.FRAME", "Viewport frame", "Window bezel in a module wall.", { shape: torus(0.5, 0.06), at: [0, 1.4, 0], mat: "brushed-steel" }),
    part("OPS.DISPLAY", "Display panel", "High-brightness display behind the window.", { shape: cyl(0.48, 0.03), at: [0, 1.4, -0.06], rot: ALONG_Z, mat: "screen", model: "M-ORBIT-VIEW" }),
    part("OPS.GLASS", "Window glass", "Front glazing.", { shape: cyl(0.46, 0.01), at: [0, 1.4, 0.03], rot: ALONG_Z, mat: "glass" }),
    part("OPS.WALL", "Module wall section", "Reference wall.", { shape: box(2, 2.4, 0.08), at: [0, 1.2, -0.12], mat: "white-paint" }),
    part("OPS.RENDER", "Render node", "Generates the synchronised view.", { shape: box(0.45, 0.45, 0.6), at: [0.7, 0.25, -0.5], mat: "plastic-grey", interfaces: [{ kind: "Data", direction: "in", to: "mission-control-software" }] }),
    part("OPS.SYNC", "Sync unit", "Keeps every viewport on the mission clock.", { shape: box(0.3, 0.1, 0.2), at: [-0.7, 0.1, -0.5], mat: "plastic-dark" }),
  ], { model: "M-ORBIT-VIEW" }),
};

// ── SsET 14 Health and Fitness System ──
export const HEALTH: Assembly = {
  id: "health-and-fitness-system",
  system: "health-and-fitness-system",
  name: "Health and Fitness System — representative environment",
  view: { target: [0, 0.8, 0], distance: 6, az: 30, el: 25 },
  notes: ["Final equipment and protocols to be confirmed by HSFC in the RFP (RFP-SSET-07). Synthetic data only."],
  root: group("HFS", "Health and Fitness System", "Exercise, physiological countermeasure and crew-monitoring hardware (representative).", [
    group("HFS.TREAD", "Treadmill with harness frame", "Representative exercise device.", [
      part("HFS.TREAD.DECK", "Deck and belt", "Running surface.", { shape: box(0.8, 0.2, 2.0), at: [0, 0.1, 0], mat: "rubber" }),
      part("HFS.TREAD.FRAME", "Harness frame", "Subject loading harness (representative).", { shape: box(0.06, 1.6, 0.06), instances: [[-0.45, 0.9, 0.6], [0.45, 0.9, 0.6]], mat: "brushed-steel" }),
    ], { at: [-1.2, 0, 0] }),
    part("HFS.CYCLE", "Cycle ergometer", "Representative exercise device.", { shape: box(0.5, 1.0, 1.2), at: [0.6, 0.5, 0.4], mat: "plastic-dark" }),
    part("HFS.RESIST", "Resistive exercise device", "Representative countermeasure device.", { shape: box(1.0, 1.8, 0.6), at: [1.6, 0.9, -1.2], mat: "brushed-steel" }),
    part("HFS.MONITOR", "Monitoring tablet and receivers", "Synthetic monitoring workflow only.", { shape: box(0.3, 0.2, 0.02), at: [0.6, 1.2, -0.2], mat: "screen", interfaces: [{ kind: "Data", direction: "out", to: "telemetry-modules" }] }),
  ]),
};

// ── SsET 15 Virtual Reality Systems ──
export const VR: Assembly = {
  id: "virtual-reality-systems",
  system: "virtual-reality-systems",
  name: "Virtual Reality Systems — representative VR station",
  view: { target: [0, 1.0, 0], distance: 5, az: 30, el: 22 },
  notes: ["Scenarios, hardware and integration to be confirmed in the RFP (RFP-SSET-07)."],
  root: group("VRS", "Virtual Reality Systems", "VR equipment and simulation interfaces for HSFC-specified scenarios.", [
    part("VRS.MAT", "Play-area mat", "Defines the tracked space.", { shape: box(3.5, 0.02, 3.5), at: [0, 0.01, 0], mat: "plastic-dark" }),
    part("VRS.HEADSET", "Headset", "Head-mounted display (representative).", { shape: box(0.2, 0.1, 0.12), at: [0, 1.65, 0], mat: "plastic-grey" }),
    part("VRS.CONTROLLERS", "Hand controllers (×2)", "Tracked controllers.", { shape: box(0.05, 0.15, 0.05), instances: [[-0.3, 1.1, 0.2], [0.3, 1.1, 0.2]], mat: "plastic-dark" }),
    part("VRS.BASES", "Tracking base stations", "Track headset and controllers.", { shape: box(0.1, 0.1, 0.08), instances: [[-1.7, 2.3, -1.7], [1.7, 2.3, 1.7]], mat: "plastic-dark", sensors: ["Optical tracking"] }),
    part("VRS.STANDS", "Base-station stands", "Hold the base stations.", { shape: cyl(0.02, 2.3), instances: [[-1.7, 1.15, -1.7], [1.7, 1.15, 1.7]], mat: "brushed-steel" }),
    part("VRS.PC", "Simulation computer", "Runs the 3D assemblies as VR content (planned WebXR).", { shape: box(0.25, 0.5, 0.5), at: [1.6, 0.25, -1.4], mat: "plastic-grey" }),
  ]),
};

export const SSET_ASSEMBLIES: Assembly[] = [SUITS, TORSO, VIBRO, DOCKING_KIT, DOCK_ADAPTOR, DOCK_PLATFORM, OFFLOAD, ARM_ASSEMBLY, AIR_BEARING, SMS_CHAIR, EVA_MOBILITY, SOLAR, CAMERA, ORBITAL_SCREEN, HEALTH, VR];
