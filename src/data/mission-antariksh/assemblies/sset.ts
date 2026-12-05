// SsET 01 … 15 and SsET 05.1 engineering assemblies (Appendix, pages 33–35). Each is a distinct,
// representative engineering assembly; articulated parts carry joints driven by the simulations.
// Origin at the floor centre of each system.
import type { Assembly, PartNode, V3 } from "./types";
import { ALONG_X, ALONG_Z, box, cyl, group, lathe, part, ring, sphere, torus } from "./build";
import { ARM } from "@/lib/mission-antariksh/models/armKinematics";


// ── SsET 01 IVA and EVA Simulation Suits ──
const limb = (id: string, name: string, at: V3, len: number, r: number, joint: string, rot: V3 = [0, 0, 0], mat: "fabric-white" | "fabric-orange" = "fabric-white"): PartNode =>
  group(id, name, `Soft segment with a ${joint} bearing; reproduces mobility of the reference suit.`, [
    part(`${id}.BEARING`, `${joint} bearing`, "Rotary bearing that sets the joint's range of motion.", { shape: torus(r + 0.01, 0.018), rot: [Math.PI / 2, 0, 0], mat: "brushed-steel", failures: ["Bearing stiffness out of range"], maintenance: "Torque check per campaign." }),
    part(`${id}.SEG`, `${name} soft goods`, "Restraint and bladder layers (representative).", { shape: cyl(r, len, r * 0.9, 24), at: [0, -len / 2, 0], mat }),
  ], { at, rot });

export const SUITS: Assembly = {
  id: "iva-eva-simulation-suits",
  system: "iva-eva-simulation-suits",
  name: "IVA and EVA Simulation Suits — representative EVA simulation suit",
  view: { target: [0, 1.1, 0], distance: 4, az: 25, el: 10 },
  notes: ["Representative EVA simulation suit on a stand; not a flight-qualified spacesuit.", "Joint layout and sizing are representative."],
  root: group("SUIT", "EVA simulation suit", "Reproduces fit, mobility, ergonomics and handling characteristics for training.", [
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
      part("UTC.ACT.BODY", "Actuator body", "Electromechanical linear actuator (representative).", { shape: cyl(0.05, 0.35), at: [0, 0, 0.2], rot: ALONG_Z, mat: "dark-anodised", failures: ["Jam (simulated)"], model: "M-TORSO" }),
      part("UTC.ACT.ROD", "Actuator rod and chest pad", "Applies the cue to the mannequin.", { shape: box(0.32, 0.26, 0.04), at: [0, 0, 0], mat: "cushion", joint: { kind: "prismatic", axis: [0, 0, -1], driver: "stroke" } }),
      part("UTC.ACT.LOADCELL", "Load cell", "Measures applied force for the software and hardware limiters.", { shape: cyl(0.04, 0.04), at: [0, 0, 0.03], rot: ALONG_Z, mat: "brushed-steel", sensors: ["Force"], interfaces: [{ kind: "Data", direction: "out", to: "telemetry-modules" }] }),
      part("UTC.ACT.ARM", "Support arm", "Holds the actuator from the seat structure.", { shape: box(0.05, 0.5, 0.05), at: [0.28, -0.2, 0.25], mat: "mild-steel" }),
    ], { at: [0, 1.1, 0.25], explode: [0, 0, 0.6] }),
    part("UTC.CTRL", "Controller", "Executes cue profiles and the software limit.", { shape: box(0.3, 0.2, 0.15), at: [0.45, 0.25, 0], mat: "plastic-dark", interfaces: [{ kind: "Data", direction: "in", to: "mission-control-software" }] }),
    part("UTC.ESTOP", "Hardware force limiter / e-stop", "Independent of software; removes drive power.", { shape: cyl(0.04, 0.04), at: [0.45, 0.38, 0.08], mat: "safety-red" }),
  ], {}),
};

// ── SsET 03 Vibro-Acoustic Simulation System ──
export const VIBRO: Assembly = {
  id: "vibro-acoustic-simulation-system",
  system: "vibro-acoustic-simulation-system",
  name: "Vibro-Acoustic Simulation System — seat on a shaker base",
  view: { target: [0, 0.8, 0], distance: 4.5, az: 35, el: 18 },
  drivers: { seatY: 0 },
  notes: ["Single-axis seat motion model (M-VIB-SDOF); acoustic field planned."],
  root: group("VAS", "Vibro-Acoustic Simulation System", "Seat vibration and cabin acoustic cues synchronised with the mission sequence.", [
    part("VAS.PLATFORM", "Base platform", "Reacts shaker forces to the floor.", { shape: box(1.6, 0.15, 1.6), at: [0, 0.075, 0], mat: "mild-steel" }),
    part("VAS.SHAKERS", "Shaker actuators (×4)", "Generate seat motion (representative).", { shape: cyl(0.1, 0.25), instances: [[-0.55, 0.28, -0.55], [0.55, 0.28, -0.55], [-0.55, 0.28, 0.55], [0.55, 0.28, 0.55]], mat: "dark-anodised", failures: ["Actuator fault (simulated)"], model: "M-VIB-SDOF" }),
    group("VAS.SEAT", "Moving seat assembly", "Seat + mannequin mass on the shakers.", [
      part("VAS.SEAT.PLATE", "Top plate", "Carries the seat.", { shape: box(1.3, 0.05, 1.3), at: [0, 0, 0], mat: "aluminium" }),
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
    part("DSK.CHAIR", "Operator seat", "Seating.", { shape: box(0.55, 0.9, 0.55), at: [0, 0.45, -0.9], mat: "plastic-grey" }),
  ], { model: "M-CW-REL" }),
};

// ── SsET 05 Docking Adaptors and Hatches ──
export const DOCK_ADAPTOR: Assembly = {
  id: "docking-adaptors-and-hatches",
  system: "docking-adaptors-and-hatches",
  name: "Docking Adaptors and Hatches — representative androgynous-style adaptor",
  view: { target: [0, 1.4, 0], distance: 4.5, az: 35, el: 15 },
  drivers: { hatch: 0, ring: 0, hooks: 0 },
  notes: ["Representative adaptor and hatch; no official interface geometry."],
  root: group("DAH", "Docking adaptor and hatch", "Capture, latch and crew-transfer interface at a module port.", [
    part("DAH.FLANGE", "Structural flange", "Bolts to the module port.", { shape: cyl(0.9, 0.12, 0.9, 64), at: [0, 1.4, 0], rot: ALONG_Z, mat: "brushed-steel" }),
    part("DAH.TUNNEL", "Adaptor tunnel", "Crew transfer passage.", { shape: cyl(0.6, 0.6, 0.6, 48), at: [0, 1.4, 0.36], rot: ALONG_Z, mat: "white-paint" }),
    group("DAH.RING", "Guide ring and petals", "Aligns the mating halves at contact.", [
      part("DAH.RING.BODY", "Capture ring", "Extends for capture, retracts to pull the halves together.", { shape: torus(0.7, 0.05), mat: "aluminium" }),
      part("DAH.PETALS", "Guide petals (×3)", "Coarse alignment.", { shape: box(0.25, 0.35, 0.05), instances: ring(0.72, 3, 0, "y", Math.PI / 2).map(([x, , z]) => [x, z, 0.12] as V3), mat: "aluminium" }),
    ], { at: [0, 1.4, 0.72], rot: [0, 0, 0], joint: { kind: "prismatic", axis: [0, 0, 1], driver: "ring", scale: 0.3 }, explode: [0, 0, 0.8], model: "M-HATCH" }),
    part("DAH.HOOKS", "Structural latch hooks (×12)", "Hard-latch the interface after retraction.", { shape: box(0.06, 0.12, 0.08), instances: ring(0.62, 12, 0, "y").map(([x, , z]) => [x, 1.4 + z, 0.66] as V3), mat: "safety-yellow", model: "M-HATCH", failures: ["Hook fails to close (simulated jam)"] }),
    group("DAH.HATCH", "Hatch assembly", "Opens for crew transfer only when hard-latched.", [
      part("DAH.HATCH.DOOR", "Hatch door", "Closes the tunnel.", { shape: cyl(0.55, 0.06), at: [0.55, 0, 0], rot: ALONG_Z, mat: "white-paint" }),
      part("DAH.HATCH.HANDLE", "Latch handle", "Manual operation.", { shape: box(0.3, 0.05, 0.05), at: [0.55, 0, 0.05], mat: "safety-yellow" }),
      part("DAH.HATCH.HINGE", "Hinge", "Hatch pivot.", { shape: cyl(0.03, 0.4), at: [0, 0, 0], mat: "brushed-steel" }),
    ], { at: [-0.55, 1.4, 0.05], joint: { kind: "revolute", axis: [0, 1, 0], driver: "hatch" }, model: "M-HATCH" }),
    part("DAH.SENSORS", "Position sensors", "Ring extension, hooks closed, hatch closed.", { shape: box(0.05, 0.05, 0.05), instances: [[0.75, 1.9, 0.5], [-0.75, 0.9, 0.5]], mat: "plastic-dark", interfaces: [{ kind: "Data", direction: "out", to: "telemetry-modules" }] }),
    part("DAH.STAND", "Test stand", "Holds the adaptor at port height for the platform.", { shape: box(1.2, 0.8, 0.6), at: [0, 0.4, -0.1], mat: "mild-steel" }),
  ], { model: "M-HATCH" }),
};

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
    part("MDP.RAILS", "Linear rails (approach axis)", "Guide the carriage along the approach axis.", { shape: box(10, 0.06, 0.08), instances: [[0, 0.23, -0.8], [0, 0.23, 0.8]], mat: "brushed-steel" }),
    group("MDP.CARRIAGE", "Approach carriage (X)", "Moves along the approach axis.", [
      part("MDP.CARRIAGE.PLATE", "Carriage", "Rides on the rails.", { shape: box(1.6, 0.15, 2.0), at: [0, 0.35, 0], mat: "dark-anodised", sensors: ["Linear encoder"] }),
      part("MDP.DRIVE", "Axis drive motors", "Servo drives (representative).", { shape: cyl(0.1, 0.3), instances: [[-0.7, 0.55, 0.85]], rot: ALONG_X, mat: "dark-anodised" }),
      group("MDP.LATERAL", "Lateral stage (Z)", "Lateral alignment.", [
        part("MDP.LATERAL.PLATE", "Lateral slide", "Cross slide.", { shape: box(1.2, 0.12, 1.2), at: [0, 0.5, 0], mat: "aluminium" }),
        group("MDP.LIFT", "Lift stage (Y)", "Vertical alignment.", [
          part("MDP.LIFT.COLUMN", "Lift column", "Vertical axis.", { shape: box(0.4, 0.8, 0.4), at: [0, 0.95, 0], mat: "dark-anodised" }),
          group("MDP.YAW", "Yaw table", "Rotational alignment.", [
            part("MDP.YAW.TABLE", "Yaw table", "Rotary table.", { shape: cyl(0.45, 0.1), at: [0, 0, 0], mat: "aluminium" }),
            part("MDP.FT", "Force/torque sensor", "Measures contact loads; feeds the force limit.", { shape: cyl(0.12, 0.08), at: [0, 0.09, 0], mat: "brushed-steel", sensors: ["6-axis force/torque"], interfaces: [{ kind: "Data", direction: "out", to: "telemetry-modules" }] }),
            part("MDP.PAYLOAD", "Payload module mock-up", "Representative chaser vehicle forward section.", { shape: cyl(0.75, 1.4, 0.65, 48), at: [0.8, 0.75, 0], rot: [0, 0, -Math.PI / 2], mat: "white-paint" }),
            part("MDP.PAYLOAD.ADAPTOR", "Active docking half", "Mates with SsET 05.", { shape: torus(0.62, 0.05), at: [1.52, 0.75, 0], rot: [0, Math.PI / 2, 0], mat: "aluminium", interfaces: [{ kind: "Mechanical", direction: "both", to: "docking-adaptors-and-hatches" }] }),
          ], { at: [0, 1.4, 0], joint: { kind: "revolute", axis: [0, 1, 0], driver: "yaw" } }),
        ], { joint: { kind: "prismatic", axis: [0, 1, 0], driver: "py" } }),
      ], { joint: { kind: "prismatic", axis: [0, 0, 1], driver: "pz" } }),
    ], { at: [-2, 0, 0], joint: { kind: "prismatic", axis: [1, 0, 0], driver: "px" }, model: "M-CW-REL" }),
    part("MDP.CABINET", "Control cabinet", "Motion controller and independent safety PLC.", { shape: box(0.8, 1.8, 0.5), at: [-4.4, 0.9, 1.6], mat: "cladding", interfaces: [{ kind: "Data", direction: "in", to: "docking-simulation-kit" }] }),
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
    part("IGO.RAIL", "Ceiling rail", "Runs along the lab module (BLM interface).", { shape: box(6, 0.14, 0.12), at: [0, 2.6, 0], mat: "brushed-steel", interfaces: [{ kind: "Mechanical", direction: "in", to: "bas-lab-module" }] }),
    group("IGO.TROLLEY", "Tracking trolley", "Follows the subject along the rail.", [
      part("IGO.TROLLEY.BODY", "Trolley body", "Carries the winch.", { shape: box(0.4, 0.2, 0.3), at: [0, 2.42, 0], mat: "dark-anodised" }),
      part("IGO.WHEELS", "Rail wheels", "Low-friction rolling.", { shape: cyl(0.05, 0.04), instances: [[-0.15, 2.55, 0.08], [0.15, 2.55, 0.08], [-0.15, 2.55, -0.08], [0.15, 2.55, -0.08]], rot: ALONG_Z, mat: "plastic-dark" }),
      part("IGO.WINCH", "Constant-tension winch", "Holds the commanded offload tension.", { shape: cyl(0.08, 0.25), at: [0, 2.28, 0], rot: ALONG_Z, mat: "aluminium", model: "M-OFFLOAD" }),
      part("IGO.LOADCELL", "Load cell", "Tension feedback.", { shape: cyl(0.03, 0.05), at: [0, 2.16, 0], mat: "brushed-steel", sensors: ["Cable tension"] }),
      part("IGO.CABLE", "Cable", "Carries the offload force.", { shape: cyl(0.006, 0.6), at: [0, 1.85, 0], mat: "brushed-steel" }),
      part("IGO.SPREADER", "Spreader bar", "Distributes load to the harness.", { shape: box(0.5, 0.03, 0.03), at: [0, 1.55, 0], mat: "aluminium" }),
      part("IGO.HARNESS", "Harness on mannequin", "Body harness with quick release.", { shape: box(0.4, 0.6, 0.25), at: [0, 1.2, 0], mat: "fabric-orange" }),
      part("IGO.MANNEQUIN", "Virtual test mannequin", "120 kg with suit (representative).", { shape: cyl(0.15, 1.5, 0.18), at: [0, 0.75, 0], mat: "plastic-grey" }),
    ], { joint: { kind: "prismatic", axis: [1, 0, 0], driver: "trolley" }, model: "M-OFFLOAD" }),
    part("IGO.TRACKER", "Movement-tracking cameras", "Track the subject so the trolley follows.", { shape: box(0.1, 0.08, 0.1), instances: [[-2.8, 2.4, 0.6], [2.8, 2.4, -0.6]], mat: "plastic-dark", sensors: ["Optical tracking"] }),
    part("IGO.FALLARREST", "Fall-arrest line", "Independent of the control loop.", { shape: cyl(0.01, 6), at: [0, 2.7, 0.2], rot: ALONG_X, mat: "safety-red" }),
  ]),
};

// ── SsET 07 Bharat Arm (representative five-joint arm) ──
export const ARM_ASSEMBLY: Assembly = {
  id: "bharat-arm",
  system: "bharat-arm",
  name: "Bharat Arm — representative five-joint manipulator",
  view: { target: [2.0, 2.0, 0], distance: 11, az: 35, el: 18 },
  drivers: { q1: 0.3, q2: 0.9, q3: -1.5, q4: -0.6, q5: 0 },
  notes: ["Geometry from M-ARM-KIN (representative; RFP-SSET-04): shoulder 1.4 m, upper boom 2.4 m, lower boom 2.2 m, wrist-to-tool 0.6 m.", "Joint angles in the 3D view are the model's q1…q5."],
  root: group("ARM", "Bharat Arm", "Payload positioning, alignment and representative berthing, manual or automated.", [
    part("ARM.PEDESTAL", "Pedestal", "Mounts the arm to the floor.", { shape: cyl(0.35, 0.9, 0.3, 32), at: [0, 0.45, 0], mat: "mild-steel" }),
    part("ARM.BASEPLATE", "Base plate and anchors", "Fixes the pedestal.", { shape: cyl(0.55, 0.05, 0.55, 32), at: [0, 0.025, 0], mat: "mild-steel" }),
    group("ARM.J1", "Joint 1 — base yaw", "Turns the arm about the vertical axis.", [
      part("ARM.J1.HOUSING", "Yaw joint housing", "Encloses bearing, motor, gearbox, encoder.", { shape: cyl(0.3, 0.4), at: [0, 1.1, 0], mat: "white-paint" }),
      part("ARM.J1.MOTOR", "Yaw motor and gearbox", "Drives joint 1 (representative).", { shape: cyl(0.1, 0.3), at: [0.25, 1.0, 0.18], mat: "dark-anodised", internal: true, failures: ["Motor overcurrent"] }),
      part("ARM.J1.ENCODER", "Yaw encoder", "Joint angle feedback.", { shape: cyl(0.06, 0.05), at: [0, 1.32, 0], mat: "plastic-dark", sensors: ["Absolute encoder"], internal: true }),
      group("ARM.J2", "Joint 2 — shoulder pitch", "Raises the upper boom.", [
        part("ARM.J2.HOUSING", "Shoulder housing", "Bearing, motor, harmonic gearbox (representative).", { shape: cyl(0.22, 0.5), rot: ALONG_Z, mat: "white-paint", failures: ["Encoder fault"] }),
        part("ARM.BOOM1", "Upper boom", "Link 1 (2.4 m).", { shape: cyl(0.12, ARM.l1 - 0.3), at: [ARM.l1 / 2, 0, 0], rot: ALONG_X, mat: "carbon", dims: `${ARM.l1} m`, source: "assumption" }),
        part("ARM.HARNESS1", "Cable harness", "Power and data to the outboard joints.", { shape: cyl(0.02, ARM.l1 - 0.4), at: [ARM.l1 / 2, 0.13, 0], rot: ALONG_X, mat: "copper" }),
        group("ARM.J3", "Joint 3 — elbow pitch", "Bends the arm.", [
          part("ARM.J3.HOUSING", "Elbow housing", "Bearing, motor, gearbox.", { shape: cyl(0.18, 0.42), rot: ALONG_Z, mat: "white-paint" }),
          part("ARM.BOOM2", "Lower boom", "Link 2 (2.2 m).", { shape: cyl(0.1, ARM.l2 - 0.25), at: [ARM.l2 / 2, 0, 0], rot: ALONG_X, mat: "carbon", dims: `${ARM.l2} m`, source: "assumption" }),
          group("ARM.J4", "Joint 4 — wrist pitch", "Orients the end-effector.", [
            part("ARM.J4.HOUSING", "Wrist pitch housing", "Bearing and drive.", { shape: cyl(0.14, 0.34), rot: ALONG_Z, mat: "white-paint" }),
            group("ARM.J5", "Joint 5 — wrist roll", "Rolls the end-effector about its axis.", [
              part("ARM.J5.HOUSING", "Wrist roll housing", "Bearing and drive.", { shape: cyl(0.12, 0.2), at: [0.15, 0, 0], rot: ALONG_X, mat: "white-paint" }),
              group("ARM.EE", "End-effector", "Grapples the payload fixture.", [
                part("ARM.EE.BODY", "End-effector body", "Snare/grapple housing (representative).", { shape: cyl(0.14, 0.3), at: [0.4, 0, 0], rot: ALONG_X, mat: "aluminium" }),
                part("ARM.EE.FINGERS", "Grapple fingers (×3)", "Capture the payload grapple fixture.", { shape: box(0.12, 0.03, 0.04), instances: ring(0.1, 3, 0.6, "x").map(([x, y, z]) => [x, y, z] as V3), mat: "brushed-steel", failures: ["Finger fails to close"] }),
                part("ARM.EE.CAMERA", "End-effector camera", "Alignment view for the operator (SsET 12).", { shape: box(0.06, 0.06, 0.08), at: [0.45, 0.16, 0], mat: "plastic-dark", interfaces: [{ kind: "Data", direction: "out", to: "camera-system" }] }),
              ], { explode: [0.6, 0, 0] }),
            ], { at: [0.05, 0, 0], joint: { kind: "revolute", axis: [1, 0, 0], driver: "q5" } }),
          ], { at: [ARM.l2, 0, 0], joint: { kind: "revolute", axis: [0, 0, 1], driver: "q4" } }),
        ], { at: [ARM.l1, 0, 0], joint: { kind: "revolute", axis: [0, 0, 1], driver: "q3" } }),
      ], { at: [0, ARM.h0, 0], joint: { kind: "revolute", axis: [0, 0, 1], driver: "q2" } }),
    ], { joint: { kind: "revolute", axis: [0, 1, 0], driver: "q1" }, model: "M-ARM-KIN" }),
    part("ARM.CABINET", "Arm controller and safety controller", "Joint servo control, interlock supervisor, e-stop.", { shape: box(0.8, 1.6, 0.5), at: [-1.6, 0.8, -1.2], mat: "cladding", interfaces: [{ kind: "Data", direction: "both", to: "mission-control-software" }] }),
    part("ARM.HANDCTRL", "Operator hand controllers", "Manual mode.", { shape: box(0.6, 0.9, 0.5), at: [-1.6, 0.45, 1.2], mat: "plastic-dark" }),
  ], { model: "M-ARM-KIN", source: "assumption" }),
};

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
    part("SMS.MOTOR", "Drive motor", "Torque-limited drive (representative).", { shape: cyl(0.14, 0.3), at: [0.32, 0.18, 0], mat: "aluminium", internal: true, model: "M-SMS-YAW" }),
    part("SMS.BRAKE", "Brake", "Independent emergency brake.", { shape: torus(0.35, 0.03), at: [0, 0.3, 0], rot: [Math.PI / 2, 0, 0], mat: "safety-red", internal: true }),
    part("SMS.ENCODER", "Encoder", "Angle and rate feedback.", { shape: cyl(0.06, 0.05), at: [0, 0.37, 0], mat: "plastic-dark", sensors: ["Angle", "Rate"], internal: true }),
    group("SMS.ROTOR", "Rotating chair", "Turns about the vertical axis.", [
      part("SMS.SLEW", "Slew ring", "Rotating bearing face.", { shape: cyl(0.45, 0.06), at: [0, 0.38, 0], mat: "brushed-steel" }),
      part("SMS.SHELL", "Chair shell", "Seat structure.", { shape: box(0.6, 0.1, 0.6), at: [0, 0.7, 0], mat: "cushion" }),
      part("SMS.BACK", "Back and headrest", "Supports the head on the axis.", { shape: box(0.6, 1.0, 0.1), at: [0, 1.2, -0.28], mat: "cushion" }),
      part("SMS.RESTRAINT", "Restraint harness", "Occupant restraint; interlocked with the drive.", { shape: box(0.05, 0.6, 0.02), instances: [[-0.15, 1.1, -0.22], [0.15, 1.1, -0.22]], mat: "fabric-orange" }),
      part("SMS.FOOT", "Footrest", "Leg support.", { shape: box(0.5, 0.05, 0.35), at: [0, 0.45, 0.45], mat: "dark-anodised" }),
      part("SMS.MANNEQUIN", "Virtual test mannequin", "Inertia stand-in (no physiology).", { shape: cyl(0.16, 0.9, 0.18), at: [0, 1.15, -0.05], mat: "plastic-grey" }),
    ], { joint: { kind: "revolute", axis: [0, 1, 0], driver: "yaw" }, model: "M-SMS-YAW" }),
    part("SMS.CONSOLE", "Operator console", "Supervision, profile selection and monitoring.", { shape: box(0.8, 1.0, 0.5), at: [1.6, 0.5, 0.8], mat: "plastic-dark", interfaces: [{ kind: "Data", direction: "both", to: "mission-control-software" }] }),
    part("SMS.ESTOP", "Emergency stop", "Operator-side e-stop.", { shape: cyl(0.05, 0.05), at: [1.6, 1.03, 0.95], mat: "safety-red" }),
  ]),
};

// ── SsET 10 Extra Vehicular Activity Mobility Simulation Systems ──
export const EVA_MOBILITY: Assembly = {
  id: "eva-mobility-simulation-systems",
  system: "eva-mobility-simulation-systems",
  name: "Extra Vehicular Activity Mobility Simulation Systems — Skylift gantry",
  view: { target: [0, 3, 0], distance: 13, az: 30, el: 18 },
  drivers: { hoistX: 0, hoistY: 0 },
  notes: ["Representative gantry over static BAS solar-array mock-ups; offload per M-OFFLOAD."],
  root: group("EVA", "EVA Mobility Simulation Systems", "Skylift and suspended EVA configurations for maintenance familiarisation and gravity-offloaded translation.", [
    part("EVA.COLUMNS", "Gantry columns", "Support the bridge.", { shape: box(0.3, 8, 0.3), instances: [[-3.3, 4, -3.8], [3.3, 4, -3.8], [-3.3, 4, 3.8], [3.3, 4, 3.8]], mat: "safety-yellow" }),
    part("EVA.RUNWAYS", "Runway beams", "Carry the bridge.", { shape: box(0.3, 0.4, 7.9), instances: [[-3.3, 8.1, 0], [3.3, 8.1, 0]], mat: "safety-yellow" }),
    group("EVA.BRIDGE", "Bridge and hoist", "Positions the suspended subject.", [
      part("EVA.BRIDGE.BEAM", "Bridge beam", "Spans the runways.", { shape: box(6.9, 0.35, 0.3), at: [0, 7.9, 0], mat: "safety-yellow" }),
      group("EVA.HOIST", "Hoist and gimbal", "Constant-tension hoist with a three-axis gimbal.", [
        part("EVA.HOIST.UNIT", "Hoist unit", "Constant-tension drive.", { shape: box(0.5, 0.4, 0.4), at: [0, 7.5, 0], mat: "dark-anodised", model: "M-OFFLOAD" }),
        part("EVA.HOIST.CABLE", "Cable", "Offload cable.", { shape: cyl(0.01, 4.2), at: [0, 5.2, 0], mat: "brushed-steel" }),
        part("EVA.GIMBAL", "Gimbal", "Lets the subject rotate freely.", { shape: torus(0.45, 0.04), at: [0, 3.1, 0], rot: [Math.PI / 2, 0, 0], mat: "aluminium" }),
        part("EVA.SUBJECT", "Suited mannequin", "Virtual test mannequin in an EVA simulation suit.", { shape: cyl(0.2, 1.7, 0.24), at: [0, 2.15, 0], mat: "fabric-white" }),
        part("EVA.HELMET", "Helmet", "Suit helmet (reference).", { shape: sphere(0.17), at: [0, 3.15, 0], mat: "glass" }),
      ], { joint: { kind: "prismatic", axis: [1, 0, 0], driver: "hoistX" } }),
    ], { joint: { kind: "prismatic", axis: [0, 0, 1], driver: "hoistY" } }),
    group("EVA.ARRAYS", "Static BAS solar-array assemblies (SsET 11)", "EVA familiarisation, inspection and maintenance rehearsal.", [
      part("EVA.ARRAYS.MAST", "Array mast", "Holds the static panels.", { shape: box(0.2, 3.6, 0.2), at: [0, 1.8, 2.6], mat: "aluminium" }),
      part("EVA.ARRAYS.PANELS", "Static panels", "Representative BAS array panels.", { shape: box(2.4, 1.4, 0.04), instances: [[-1.3, 2.6, 2.6], [1.3, 2.6, 2.6], [-1.3, 1.1, 2.6], [1.3, 1.1, 2.6]], mat: "solar-cell" }),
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
    part(`${id}.ROOT`, "Root hinge with motor, gearbox and lock pin", "Drives the wing; locks at 90°.", { shape: cyl(0.06, 1.0), mat: "dark-anodised", sensors: ["Hinge angle", "Lock engaged"], failures: ["Hinge jam → stall"], model: "M-SOLAR-DEPLOY", interfaces: [{ kind: "Mechanical", direction: "in", to: "gaganyaan-service-module" }] }),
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
  name: "Deployable Solar Array — SM deployment/stowage demonstrator",
  view: { target: [0, 1.0, 0], distance: 9, az: 20, el: 30 },
  drivers: { theta: Math.PI / 2, fold: 0 },
  notes: ["Panel size and count representative (RFP-SSET-02); hinge dynamics M-SOLAR-DEPLOY.", "Shown on the SM envelope (2.75 m Ø × 1.8 m)."],
  root: group("DSA", "Deployable Solar Array", "Electromechanical deployment/stowage demonstrator on the Gaganyaan SM mock-up.", [
    part("DSA.SM", "SM mock-up (reference)", "The AIM-02 envelope the wings mount to.", { shape: cyl(1.375, 1.8, 1.375, 64), at: [0, 0.9, 0], mat: "white-paint", fidelity: "EoI envelope", source: "eoi" }),
    wing("DSA.W1", 1),
    wing("DSA.W2", -1),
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
