// AIM-01 … AIM-10 engineering assemblies at the EoI envelopes (Appendix B, pages 32–33).
// Outer envelopes are EoI values; every internal arrangement is representative (RFP-AIM-05).
// Cylindrical BAS modules have their origin on the module axis at mid-length; floor-standing
// items have their origin at the floor centre.
import type { Assembly, PartNode, V3 } from "./types";
import { ALONG_X, ALONG_Z, annulus, box, cyl, frameEdges, group, lathe, part, pipe, rbox, ring, row, torus, tube } from "./build";
import { boltCircle, fasteners } from "./hardware";

const NS = "Not specified in EoI";

// ── AIM-01 Gaganyaan Crew Module (CM) — 3 m Ø × 3 m, ladder ──
const CM_PROFILE: [number, number][] = [[0, 0.12], [1.42, 0.12], [1.5, 0.2], [1.46, 0.42], [1.05, 1.75], [0.66, 2.55], [0.52, 2.78], [0.32, 2.94], [0, 3.0]];
const HATCH_TILT = Math.atan2(1.46 - 1.05, 1.75 - 0.42);

const crewSeat = (id: string, at: V3, yaw: number): PartNode =>
  group(`${id}`, "Crew seat assembly", "Holds one crew member in the launch/re-entry posture; carries SsET 02 and SsET 03 interfaces.", [
    part(`${id}.PAN`, "Seat pan", "Supports the crew member.", { shape: rbox(0.55, 0.1, 0.62), at: [0, 0.32, 0], mat: "cushion", material: "Representative foam on composite" }),
    part(`${id}.BACK`, "Backrest", "Supports the back under loading cues.", { shape: rbox(0.55, 0.85, 0.1), at: [0, 0.72, -0.3], rot: [0.35, 0, 0], mat: "cushion" }),
    part(`${id}.HEAD`, "Headrest", "Supports the head.", { shape: rbox(0.3, 0.25, 0.1), at: [0, 1.24, -0.48], rot: [0.35, 0, 0], mat: "cushion" }),
    part(`${id}.HARNESS`, "Five-point restraint harness", "Restrains the crew member during cues.", { shape: rbox(0.06, 0.7, 0.02), instances: [[-0.15, 0.7, -0.24], [0.15, 0.7, -0.24]], rot: [0.35, 0, 0], mat: "fabric-orange", failures: ["Buckle fails to release"], maintenance: "Inspect webbing and buckle before each run." }),
    part(`${id}.MOUNT`, "Seat mounting interface", "Bolts the seat to the pallet; carries the SsET 02/03 actuator brackets.", { shape: rbox(0.5, 0.26, 0.5), at: [0, 0.13, 0], mat: "dark-anodised", interfaces: [{ kind: "Mechanical", direction: "both", to: "upper-torso-compression-system" }, { kind: "Mechanical", direction: "in", to: "vibro-acoustic-simulation-system" }] }),
  ], { at, rot: [0, yaw, 0], internal: true, explode: [at[0] * 0.6, 0.6, at[2] * 0.6] });

export const CM: Assembly = {
  id: "gaganyaan-crew-module",
  system: "gaganyaan-crew-module",
  name: "Gaganyaan Crew Module (CM) — representative ground simulation module",
  view: { target: [0.4, 1.2, 0], distance: 7.5, az: 35, el: 14 },
  drivers: { hatch: 0 },
  notes: ["3 m Ø × 3 m envelope and ladder from AIM-01; outer shape, hatch and interior are representative.", "Origin at the CM base; the CM sits on the SM (1.8 m) in the facility, and the ladder reaches the floor."],
  root: group("CM", "Gaganyaan Crew Module (CM)", "1:1-scale ground simulation module for ingress/egress, seat interaction and cue sequences.", [
    group("CM.STRUCT", "Primary structure", "Carries the shell, seats and equipment.", [
      part("CM.SHELL", "Outer shell", "Outer mould line of the crew module at the EoI envelope.", { shape: lathe(CM_PROFILE, 96), mat: "white-paint", dims: "3.0 m Ø × 3.0 m", fidelity: "EoI envelope", source: "eoi", material: NS, failures: ["Panel damage at the hatch frame"], maintenance: "Inspect panel joints between campaigns." }),
      part("CM.HEATSHIELD", "Heat-shield mock-up", "Visual representation of the aft heat shield; non-functional.", { shape: lathe([[0, 0.12], [1.2, 0.1], [1.44, 0.06], [1.52, 0.0], [1.5, -0.02], [0, -0.02]], 96), at: [0, 0, 0], mat: "ablative", explode: [0, -0.8, 0] }),
      part("CM.SHOULDER", "Shoulder ring", "Closes the joint between the heat shield and the back shell; seats on the CM–SM interface.", { shape: torus(1.47, 0.045), at: [0, 0.16, 0], rot: [Math.PI / 2, 0, 0], mat: "brushed-steel", interfaces: [{ kind: "Mechanical", direction: "both", to: "gaganyaan-service-module" }] }),
      part("CM.FRAMES", "Ring frames", "Stiffen the shell and carry the equipment mounts.", { shape: torus(1.2, 0.04), at: [0, 0, 0], instances: [[0, 0.6, 0], [0, 1.4, 0], [0, 2.2, 0]], rot: [Math.PI / 2, 0, 0], mat: "aluminium", internal: true }),
      group("CM.APEX", "Apex section (representative)", "Top closure of the back shell: apex cover over the recovery-system bay and its interface ring.", [
        part("CM.APEX.RING", "Apex interface ring", "Mates the apex cover to the back shell.", { shape: torus(0.5, 0.035), at: [0, 2.8, 0], rot: [Math.PI / 2, 0, 0], mat: "aluminium" }),
        part("CM.APEX.COVER", "Apex cover", "Covers the recovery-system bay (visual; no recovery system is modelled).", { shape: lathe([[0.52, 0], [0.48, 0.12], [0.34, 0.22], [0, 0.27]], 64), at: [0, 2.78, 0], mat: "silver-foil", explode: [0, 0.8, 0] }),
      ], { explode: [0, 0.5, 0] }),
      part("CM.RCS", "Reaction-control thruster pods (visual)", "Positions of attitude thrusters on the back shell; non-functional on the ground article.", { shape: cyl(0.085, 0.3, 0.07, 24), instances: [[0, 1.05, 1.27], [0, 1.05, -1.27], [1.27, 1.05, 0], [-1.27, 1.05, 0]], mat: "dark-anodised" }),
      part("CM.LUGS", "Lifting lugs", "Crane hoisting points for installation on the SM (CRF-09).", { shape: torus(0.07, 0.02), instances: [[0.62, 2.5, 0], [-0.31, 2.5, 0.54], [-0.31, 2.5, -0.54]], mat: "safety-yellow" }),
      part("CM.UMBILICAL", "Ground umbilical panel", "Facility power, data and cooling connections to the ground article.", { shape: rbox(0.06, 0.32, 0.42), at: [-1.33, 0.7, 0.45], rot: [0, 0, HATCH_TILT], mat: "dark-anodised", interfaces: [{ kind: "Electrical", direction: "both", to: "facility-utilities" }, { kind: "Data", direction: "both", to: "iot-frameworks" }] }),
      part("CM.WINDOWS.FRAMES", "Window frames", "Retain the window panes in the back shell.", { shape: torus(0.14, 0.018), instances: [[-0.95, 1.85, 0.62], [-0.95, 1.85, -0.62]], rot: [0, Math.PI / 2 - HATCH_TILT, 0], mat: "aluminium" }),
      part("CM.RCS.NOZZLES", "Thruster nozzles (visual)", "Nozzle exits of the thruster pods.", { shape: cyl(0.045, 0.06, 0.03, 20), instances: [[0, 0.88, 1.27], [0, 0.88, -1.27], [1.27, 0.88, 0], [-1.27, 0.88, 0]], mat: "brushed-steel" }),
      part("CM.WINDOWS", "Viewing windows", "Crew view; carry SsET 13 viewport displays.", { shape: cyl(0.13, 0.05), instances: [[-0.95, 1.85, 0.62], [-0.95, 1.85, -0.62]], rot: [0, 0, -HATCH_TILT - Math.PI / 2], mat: "glass", interfaces: [{ kind: "Data", direction: "in", to: "orbital-projection-screen" }] }),
    ]),
    group("CM.HATCH", "Side hatch assembly", "Crew ingress and egress opening.", [
      part("CM.HATCH.FRAME", "Hatch frame", "Reinforces the opening.", { shape: rbox(0.08, 0.95, 0.82), at: [0, 0, 0], mat: "aluminium" }),
      part("CM.HATCH.DOOR", "Hatch door", "Closes the opening; hinged on its forward edge.", { shape: rbox(0.06, 0.82, 0.7), at: [0.04, 0, 0.0], mat: "white-paint", joint: { kind: "revolute", axis: [0, 1, 0], driver: "hatch" }, states: ["closed", "open"], failures: ["Latch does not engage"], model: "M-HATCH" }),
      part("CM.HATCH.HANDLE", "Latch handle", "Operates the hatch latch from inside and outside.", { shape: rbox(0.05, 0.05, 0.22), at: [0.09, 0.1, 0.2], mat: "safety-yellow" }),
      part("CM.HATCH.BOLTS", "Frame fasteners", "Fix the hatch frame to the shell.", { shape: cyl(0.012, 0.02, undefined, 6), instances: [...row([0.045, -0.44, -0.38], [0.045, 0.44, -0.38], 7), ...row([0.045, -0.44, 0.38], [0.045, 0.44, 0.38], 7)], rot: ALONG_X, mat: "brushed-steel" }),
      part("CM.HATCH.HINGES", "Hatch hinges", "Carry the door on its forward edge.", { shape: cyl(0.025, 0.14, undefined, 20), instances: [[0.08, 0.28, -0.36], [0.08, -0.28, -0.36]], mat: "brushed-steel" }),
      part("CM.HATCH.SENSOR", "Hatch position sensor", "Reports closed/open to the MCC.", { shape: rbox(0.04, 0.06, 0.04), at: [0.05, 0.42, -0.36], mat: "plastic-dark", sensors: ["Proximity switch (representative)"], interfaces: [{ kind: "Data", direction: "out", to: "telemetry-modules" }] }),
    ], { at: [1.18, 1.15, 0], rot: [0, 0, HATCH_TILT], explode: [1.2, 0, 0] }),
    group("CM.INTERIOR", "Cabin interior", "Representative interior architecture (RFP-AIM-05).", [
      part("CM.PALLET", "Seat pallet", "Common floor for the three seats.", { shape: cyl(1.25, 0.06, 1.25, 64), at: [0, 0.32, 0], mat: "dark-anodised", internal: true }),
      crewSeat("CM.SEAT1", [-0.15, 0.35, -0.62], 0.35),
      crewSeat("CM.SEAT2", [-0.3, 0.35, 0], 0),
      crewSeat("CM.SEAT3", [-0.15, 0.35, 0.62], -0.35),
      group("CM.PANEL", "Control and display panel", "Representative controls and displays for panel operations.", [
        part("CM.PANEL.BOARD", "Panel structure", "Mounts displays and switches.", { shape: rbox(0.06, 0.5, 1.2), mat: "plastic-dark" }),
        part("CM.PANEL.DISPLAY", "Display units", "Show mission-sequence state from the MCC.", { shape: rbox(0.02, 0.28, 0.36), instances: [[-0.035, 0.05, -0.25], [-0.035, 0.05, 0.25]], mat: "screen", interfaces: [{ kind: "Data", direction: "in", to: "mission-control-software" }] }),
        part("CM.PANEL.SWITCHES", "Switch rows", "Representative switch/indicator I/O to the IoT gateway.", { shape: rbox(0.03, 0.03, 0.03), instances: row([-0.035, -0.18, -0.45], [-0.035, -0.18, 0.45], 9), mat: "safety-yellow", interfaces: [{ kind: "Electrical", direction: "out", to: "iot-frameworks" }] }),
      ], { at: [0.55, 1.55, 0], rot: [0, 0, 0.5], internal: true, explode: [0.8, 0.5, 0] }),
      part("CM.HARNESS", "Wiring harness", "Carries power and data from the panel to the bulkhead connector.", { shape: pipe([[0.5, 1.4, 0.4], [0.7, 0.9, 0.7], [0.9, 0.5, 0.9]], 0.02), mat: "copper", internal: true }),
      part("CM.CONNECTOR", "Bulkhead connector plate", "Electrical and data pass-through to the facility.", { shape: rbox(0.25, 0.2, 0.06), at: [1.0, 0.5, 0.95], mat: "brushed-steel", internal: true, interfaces: [{ kind: "Electrical", direction: "both", to: "facility-utilities" }, { kind: "Data", direction: "both", to: "iot-frameworks" }] }),
      part("CM.CAMERA", "Cabin camera", "Crew observation for the MCC (SsET 12).", { shape: rbox(0.08, 0.08, 0.1), at: [-0.6, 2.3, 0], mat: "plastic-dark", internal: true, interfaces: [{ kind: "Data", direction: "out", to: "camera-system" }] }),
    ]),
    group("CM.LADDER", "Crew ingress ladder", "EoI-required compatible crew ingress ladder from the floor to the hatch sill.", [
      part("CM.LADDER.STRINGERS", "Ladder stringers", "Side members of the ladder.", { shape: rbox(0.06, 2.75, 0.06), instances: [[0, -0.48, -0.3], [0, -0.48, 0.3]], mat: "safety-yellow" }),
      part("CM.LADDER.RUNGS", "Rungs", "Steps at 0.3 m pitch.", { shape: cyl(0.02, 0.6), instances: row([0, -1.6, 0], [0, 0.5, 0], 8), rot: ALONG_Z, mat: "brushed-steel" }),
      part("CM.LADDER.PLATFORM", "Access platform", "Standing platform at the hatch sill.", { shape: rbox(1.2, 0.08, 1.2), at: [-0.2, 0.86, 0], mat: "mild-steel" }),
      part("CM.LADDER.RAILS", "Handrails", "Fall protection on the platform.", { shape: rbox(0.04, 1.0, 1.2), instances: [[0.4, 1.4, 0]], mat: "safety-yellow" }),
    ], { at: [2.25, 0, 0], fidelity: "EoI envelope", source: "eoi", explode: [1.2, 0, 0] }),
  ], { fidelity: "EoI envelope", source: "eoi", dims: "3 m Ø × 3 m height", model: "M-SCENARIO" }),
};

// ── AIM-02 Gaganyaan Service Module (SM) — 2.75 m Ø × 1.8 m, visually representative ──
export const SM: Assembly = {
  id: "gaganyaan-service-module",
  system: "gaganyaan-service-module",
  name: "Gaganyaan Service Module (SM) — scaled-down visual mock-up",
  view: { target: [0, 0.9, 0], distance: 6.5, az: 30, el: 15 },
  notes: ["2.75 m Ø × 1.8 m from AIM-02. Visual mock-up: no propulsion is modelled."],
  root: group("SM", "Gaganyaan Service Module (SM)", "Visually representative mock-up integrated with the CM; carries the SsET 11 demonstrator.", [
    part("SM.SHELL", "Shell", "External structural shell at the EoI envelope.", { shape: cyl(1.375, 1.8, 1.375, 96), at: [0, 0.9, 0], mat: "white-paint", dims: "2.75 m Ø × 1.8 m", fidelity: "EoI envelope", source: "eoi", material: NS }),
    part("SM.RADIATOR", "Radiator panel band (visual)", "Visual representation of radiator panels.", { shape: tube(1.385, 1.05), at: [0, 1.0, 0], mat: "radiator" }),
    part("SM.MLI", "Aft insulation skirt (visual)", "Multi-layer insulation around the aft bay.", { shape: tube(1.39, 0.32), at: [0, 0.22, 0], mat: "gold-foil" }),
    part("SM.RCSQUADS", "Thruster quads (visual)", "Positions of reaction-control quads; non-functional.", { shape: box(0.22, 0.26, 0.22), instances: [[0.98, 1.66, 0.98], [-0.98, 1.66, 0.98], [0.98, 1.66, -0.98], [-0.98, 1.66, -0.98]], mat: "dark-anodised" }),
    part("SM.FRAMES", "Internal frames", "Support the shell and the CM interface.", { shape: torus(1.3, 0.04), instances: [[0, 0.3, 0], [0, 1.5, 0]], rot: [Math.PI / 2, 0, 0], mat: "aluminium", internal: true }),
    part("SM.IFRING", "CM–SM interface ring", "Mechanical interface to the crew module.", { shape: torus(1.35, 0.06), at: [0, 1.8, 0], rot: [Math.PI / 2, 0, 0], mat: "brushed-steel", interfaces: [{ kind: "Mechanical", direction: "both", to: "gaganyaan-crew-module" }], explode: [0, 0.6, 0] }),
    part("SM.BRACKETS", "Solar-array hinge brackets", "Root-hinge mounts for the SsET 11 wings.", { shape: box(0.16, 0.6, 0.3), instances: [[1.43, 1.0, 0], [-1.43, 1.0, 0]], mat: "dark-anodised", interfaces: [{ kind: "Mechanical", direction: "out", to: "deployable-solar-array" }], explode: [0, 0, 0.6] }),
    part("SM.PASSTHRU", "Harness pass-through", "Routes array harnesses into the SM.", { shape: box(0.12, 0.12, 0.2), instances: [[1.4, 0.55, 0.25], [-1.4, 0.55, -0.25]], mat: "plastic-dark", interfaces: [{ kind: "Electrical", direction: "both", to: "deployable-solar-array" }] }),
    part("SM.CLOSEOUT", "Aft close-out panel", "Closes the aft end of the mock-up.", { shape: cyl(1.3, 0.04, 1.3, 64), at: [0, 0.02, 0], mat: "dark-anodised", explode: [0, -0.6, 0] }),
  ], { fidelity: "EoI envelope", source: "eoi", dims: "2.75 m Ø × 1.8 m" }),
};

// ── AIM-03 BAS Airlock Module (BAM) — 4 × 4 × 4 m ──
const hatchSet = (id: string, at: V3, rotY: number, driver: string, name: string): PartNode =>
  group(id, name, "Crew transfer opening with hatch, hinge and latch; part of the airlock interlock.", [
    part(`${id}.FRAME`, "Hatch frame", "Reinforced opening.", { shape: torus(0.55, 0.06), rot: [0, Math.PI / 2, 0], mat: "brushed-steel" }),
    part(`${id}.DOOR`, "Hatch door", "Seals the opening (no pressure capability).", { shape: cyl(0.52, 0.06), rot: [0, 0, Math.PI / 2], at: [0.04, 0, 0], mat: "white-paint", joint: { kind: "revolute", axis: [0, 1, 0], driver }, states: ["closed-latched", "closed-unlatched", "open", "jammed"], model: "M-HATCH", failures: ["Latch jam"] }),
    part(`${id}.LATCH`, "Latch ring", "Locks the door in its frame.", { shape: torus(0.42, 0.025), rot: [0, Math.PI / 2, 0], at: [0.08, 0, 0], mat: "safety-yellow", model: "M-HATCH" }),
    part(`${id}.SENSOR`, "Position sensors", "Report hatch and latch state.", { shape: box(0.05, 0.05, 0.05), instances: [[0.06, 0.6, 0], [0.06, -0.6, 0]], mat: "plastic-dark", sensors: ["Hatch closed switch", "Latch engaged switch"], interfaces: [{ kind: "Data", direction: "out", to: "telemetry-modules" }] }),
  ], { at, rot: [0, rotY, 0], explode: [Math.cos(rotY) * 1.2, 0, -Math.sin(rotY) * 1.2] });

export const BAM: Assembly = {
  id: "bas-airlock-module",
  system: "bas-airlock-module",
  name: "BAS Airlock Module (BAM) — 1:1 terrestrial simulation module",
  view: { target: [0, 2, 0], distance: 9, az: 40, el: 18 },
  drivers: { innerHatch: 0, outerHatch: 0 },
  notes: ["4 × 4 × 4 m from AIM-03. Not a pressure vessel; any virtual pressure would be a simulation assumption only."],
  root: group("BAM", "BAS Airlock Module (BAM)", "Hatch operation, EVA preparation and crew transfer rehearsal.", [
    group("BAM.STRUCT", "Cubic frame", "Primary structure at the EoI envelope.", frameEdges(4, 4, 4, 0.14, "aluminium", "BAM.FRAME"), { fidelity: "EoI envelope", source: "eoi", dims: "4 × 4 × 4 m" }),
    part("BAM.WALLS", "Wall panels", "Enclose the airlock volume.", { shape: box(3.72, 3.72, 0.05), instances: [[0, 2, -1.97], [0, 2, 1.97]], mat: "white-paint", explode: [0, 0, 0] }),
    part("BAM.ROOF", "Roof and floor panels", "Close the top and bottom.", { shape: box(3.72, 0.05, 3.72), instances: [[0, 3.95, 0], [0, 0.05, 0]], mat: "white-paint" }),
    hatchSet("BAM.INNER", [1.98, 1.6, 0], 0, "innerHatch", "Inner hatch (to the station)"),
    hatchSet("BAM.OUTER", [-1.98, 1.6, 0], Math.PI, "outerHatch", "Outer hatch (EVA side)"),
    part("BAM.HANDHOLDS", "Handholds", "Crew restraint and translation aids.", { shape: cyl(0.02, 0.4), instances: [[1, 2.6, -1.9], [-1, 2.6, -1.9], [1, 2.6, 1.9], [-1, 2.6, 1.9], [0, 3.8, 1], [0, 3.8, -1]], rot: ALONG_X, mat: "safety-yellow", internal: true }),
    group("BAM.EVAPREP", "EVA preparation station", "Suit donning and check-out area.", [
      part("BAM.EVAPREP.STAND", "Suit stand", "Holds an EVA simulation suit for donning.", { shape: cyl(0.05, 1.8), at: [0, 0.9, 0], mat: "brushed-steel", interfaces: [{ kind: "Mechanical", direction: "out", to: "iva-eva-simulation-suits" }] }),
      part("BAM.EVAPREP.YOKE", "Suit yoke", "Supports the suit torso.", { shape: box(0.6, 0.08, 0.3), at: [0, 1.75, 0], mat: "dark-anodised" }),
      part("BAM.EVAPREP.UMB", "Umbilical panel", "Cooling, comms and monitoring connections for the suit.", { shape: box(0.4, 0.5, 0.08), at: [0, 1.2, -0.5], mat: "plastic-grey", interfaces: [{ kind: "Fluid", direction: "out", to: "iva-eva-simulation-suits" }, { kind: "Data", direction: "both", to: "iot-frameworks" }] }),
    ], { at: [0, 0.1, 1.2], internal: true, explode: [0, 0, 1.5] }),
    part("BAM.LIGHTS", "Light panels", "Cabin lighting.", { shape: box(0.8, 0.03, 0.2), instances: [[0, 3.9, 0.8], [0, 3.9, -0.8]], mat: "led", internal: true }),
    part("BAM.CAMERA", "Airlock camera", "Observation for the MCC (SsET 12).", { shape: box(0.08, 0.08, 0.1), at: [-1.8, 3.6, 1.8], mat: "plastic-dark", internal: true, interfaces: [{ kind: "Data", direction: "out", to: "camera-system" }] }),
  ], { fidelity: "EoI envelope", source: "eoi", dims: "4 m × 4 m × 4 m", model: "M-HATCH" }),
};

// ── Cylindrical BAS module builder (BLM, BUM) ──
function basCylinder(o: { id: string; name: string; fn: string; length: number; adapter: number; racks: number; utility: boolean }): PartNode {
  const L = o.length;
  const main = L - o.adapter;
  const x0 = -L / 2;
  const rackXs = row([x0 + 1.0, 0, 0], [x0 + main - 1.0, 0, 0], o.racks / 2).map((p) => p[0]);
  return group(o.id, o.name, o.fn, [
    group(`${o.id}.STRUCT`, "Pressure-shell-shaped structure", "Cylindrical structure at the EoI envelope (not a pressure vessel).", [
      part(`${o.id}.SHELL`, "Cylindrical shell", "Outer skin of the module, clad in bolted shield panels (representative).", { shape: tube(2, main), at: [x0 + main / 2, 0, 0], rot: ALONG_X, mat: "mmod", dims: `4.0 m Ø × ${main.toFixed(2)} m barrel`, fidelity: "EoI envelope", source: "eoi", material: NS }),
      part(`${o.id}.BLANKET`, "Thermal-blanket bands (visual)", "Visual representation of exterior blankets at the end cones.", { shape: tube(2.02, 0.55), instances: [[x0 + 0.45, 0, 0], [x0 + main - 0.45, 0, 0]], rot: ALONG_X, mat: "thermal-blanket" }),
      part(`${o.id}.FRAMES`, "Ring frames", "Stiffen the shell; carry rack and rail loads.", { shape: torus(1.96, 0.05), instances: row([x0 + 0.3, 0, 0], [x0 + main - 0.3, 0, 0], 6), rot: [0, Math.PI / 2, 0], mat: "aluminium", internal: true }),
      part(`${o.id}.ADAPTER`, "Adapter extension", "Conical adapter to the node interface (EoI: \"with adapter extension\").", { shape: cyl(2, o.adapter, 1.25, 64), at: [x0 + main + o.adapter / 2, 0, 0], rot: [0, 0, -Math.PI / 2], mat: "white-paint", fidelity: "EoI envelope", source: "eoi", explode: [1.2, 0, 0], interfaces: [{ kind: "Mechanical", direction: "both", to: "bas-node-module" }] }),
      part(`${o.id}.BULKHEAD`, "End bulkhead", "Closes the far end.", { shape: lathe([[0, 0], [1.4, 0.15], [1.98, 0.35], [2, 0.42]], 64), at: [x0, 0, 0], rot: [0, 0, Math.PI / 2], mat: "white-paint", explode: [-1.2, 0, 0] }),
      part(`${o.id}.ADAPTER.BERTH`, "Berthing ring", "Bolted ring at the adapter face that mates with the node port.", { shape: torus(1.24, 0.07), at: [x0 + L - 0.04, 0, 0], rot: [0, Math.PI / 2, 0], mat: "brushed-steel", interfaces: [{ kind: "Mechanical", direction: "both", to: "bas-node-module" }] }),
      part(`${o.id}.ADAPTER.BOLTS`, "Berthing bolts", "Ring of powered bolts (visual).", { shape: cyl(0.035, 0.12), instances: ring(1.24, 16, x0 + L - 0.04, "x"), rot: ALONG_X, mat: "dark-anodised" }),
      part(`${o.id}.HANDRAILS.EXT`, "External handrails", "Translation aids for EVA rehearsal along the module.", { shape: cyl(0.022, 1.1), instances: [...row([x0 + 1.2, 1.94, 0.62], [x0 + main - 1.2, 1.94, 0.62], 4), ...row([x0 + 1.2, 1.94, -0.62], [x0 + main - 1.2, 1.94, -0.62], 4)], rot: ALONG_X, mat: "safety-yellow" }),
      part(`${o.id}.HANDRAILS.FEET`, "Handrail standoffs", "Mount each handrail to the shield panels.", { shape: box(0.05, 0.12, 0.05), instances: [...row([x0 + 0.7, 1.9, 0.62], [x0 + main - 0.7, 1.9, 0.62], 8), ...row([x0 + 0.7, 1.9, -0.62], [x0 + main - 0.7, 1.9, -0.62], 8)], mat: "aluminium" }),
      group(`${o.id}.GRAPPLE`, "Grapple fixture (representative)", "Target the Bharat Arm end effector captures for module handling rehearsals.", [
        part(`${o.id}.GRAPPLE.BASE`, "Fixture base plate", "Bolts to the shell.", { shape: box(0.55, 0.06, 0.55), at: [0, 0, 0], mat: "aluminium" }),
        part(`${o.id}.GRAPPLE.PIN`, "Grapple shaft", "Captured by the end effector.", { shape: cyl(0.045, 0.34), at: [0, 0.2, 0], mat: "brushed-steel" }),
        part(`${o.id}.GRAPPLE.CAM`, "Cam arm", "Rigidises the capture.", { shape: box(0.3, 0.05, 0.08), at: [0, 0.34, 0], mat: "dark-anodised" }),
        part(`${o.id}.GRAPPLE.TARGET`, "Visual target", "Camera alignment target for the operator.", { shape: box(0.2, 0.2, 0.02), at: [0, 0.18, 0.24], mat: "plastic-dark" }),
      ], { at: [x0 + main * 0.5, 2.0, 0], interfaces: [{ kind: "Mechanical", direction: "in", to: "bharat-arm" }], explode: [0, 0.8, 0] }),
      part(`${o.id}.WINDOW`, "Window assembly", "Viewport with shutter; carries the SsET 13 display inside.", { shape: cyl(0.26, 0.09), at: [x0 + main * 0.62, 0.3, 1.97], rot: ALONG_Z, mat: "glass" }),
      part(`${o.id}.WINDOW.FRAME`, "Window frame", "Frames the viewport.", { shape: torus(0.27, 0.045), at: [x0 + main * 0.62, 0.3, 1.99], mat: "aluminium" }),
      part(`${o.id}.SADDLE`, "Saddle pads", "Bear on the SSTS saddles.", { shape: box(0.5, 0.2, 2.6), instances: [[x0 + main * 0.22, -1.95, 0], [x0 + main * 0.78, -1.95, 0]], mat: "rubber", interfaces: [{ kind: "Mechanical", direction: "out", to: "supporting-structural-truss-system" }] }),
    ], { fidelity: "EoI envelope", source: "eoi" }),
    group(`${o.id}.INTERIOR`, "Interior outfitting", "Representative interior (RFP-AIM-05).", [
      part(`${o.id}.DECK`, "Floor deck", "Walking surface on standoffs.", { shape: box(main - 0.4, 0.06, 2.6), at: [x0 + main / 2, -1.3, 0], mat: "plastic-grey", internal: true }),
      part(`${o.id}.RACKS`, o.utility ? "Utility equipment racks" : "Laboratory racks", o.utility ? "House representative utility equipment (contents await reference data)." : "House representative laboratory workstations (no payloads are specified).", { shape: box(0.95, 1.9, 0.8), instances: rackXs.flatMap((x) => [[x, -0.3, 1.25] as V3, [x, -0.3, -1.25] as V3]), mat: o.utility ? "plastic-dark" : "plastic-grey", internal: true, failures: ["Rack power loss (simulated)"], maintenance: "Front access; quick-release fasteners.", interfaces: [{ kind: "Electrical", direction: "in", to: "facility-utilities" }, { kind: "Data", direction: "out", to: "iot-frameworks" }] }),
      part(`${o.id}.RACKFACE`, "Rack front panels", "Operator interfaces and access doors.", { shape: box(0.9, 1.7, 0.03), instances: rackXs.flatMap((x) => [[x, -0.3, 0.84] as V3, [x, -0.3, -0.84] as V3]), mat: o.utility ? "brushed-steel" : "white-paint", internal: true }),
      part(`${o.id}.HANDRAILS`, "Handrails", "Translation aids.", { shape: cyl(0.025, main - 1), instances: [[x0 + main / 2, 1.1, 0.8], [x0 + main / 2, 1.1, -0.8]], rot: ALONG_X, mat: "safety-yellow", internal: true }),
      part(`${o.id}.LIGHTS`, "Light strips", "Cabin lighting.", { shape: box(main - 1.2, 0.03, 0.12), instances: [[x0 + main / 2, 1.55, 0.45], [x0 + main / 2, 1.55, -0.45]], mat: "led", internal: true }),
      ...(o.utility
        ? [
            part(`${o.id}.ACCESS`, "Exterior access panels", "Maintenance access to utility equipment.", { shape: box(0.8, 0.8, 0.04), instances: [[x0 + 2, 0.6, 1.96], [x0 + 4.5, 0.6, 1.96]], rot: [0.3, 0, 0], mat: "brushed-steel", maintenance: "Panel removal with captive fasteners." }),
            part(`${o.id}.SENSORS`, "Equipment monitoring sensors", "Temperature, current and vibration points on utility racks.", { shape: box(0.06, 0.06, 0.04), instances: rackXs.map((x) => [x, 0.75, 0.84] as V3), mat: "led", internal: true, sensors: ["Temperature", "Current", "Vibration"], model: "M-TELEMETRY", interfaces: [{ kind: "Data", direction: "out", to: "specialized-sensor-arrays" }] }),
          ]
        : [
            part(`${o.id}.RAIL`, "Gravity-offload ceiling rail", "Track for the SsET 06 trolley.", { shape: box(main - 0.6, 0.14, 0.12), at: [x0 + main / 2, 1.7, 0], mat: "brushed-steel", internal: true, interfaces: [{ kind: "Mechanical", direction: "out", to: "internal-gravity-offload-system" }], model: "M-OFFLOAD" }),
            part(`${o.id}.VIEWPORT`, "Viewport display", "SsET 13 orbital view in a representative window position.", { shape: box(0.9, 0.6, 0.04), at: [x0 + main / 2, 0.6, -1.7], mat: "screen", internal: true, interfaces: [{ kind: "Data", direction: "in", to: "orbital-projection-screen" }] }),
          ]),
    ]),
  ], { fidelity: "EoI envelope", source: "eoi", dims: `4 m Ø × ${L} m length` });
}

export const BLM: Assembly = {
  id: "bas-lab-module",
  system: "bas-lab-module",
  name: "BAS Lab Module (BLM) — 1:1 with adapter extension",
  view: { target: [0, 0, 0], distance: 13, az: 30, el: 18 },
  notes: ["4 m Ø × 8.6 m (including the adapter extension) from AIM-04. Origin on the module axis at mid-length."],
  root: basCylinder({ id: "BLM", name: "BAS Lab Module (BLM)", fn: "Laboratory workspace for crew task positioning, equipment handling and gravity-offloaded work.", length: 8.6, adapter: 1.2, racks: 8, utility: false }),
};

export const BUM: Assembly = {
  id: "bas-utility-module",
  system: "bas-utility-module",
  name: "BAS Utility Module (BUM) — 1:1 with adapter extension",
  view: { target: [0, 0, 0], distance: 12.5, az: 30, el: 18 },
  notes: ["4 m Ø × 8 m (including the adapter extension) from AIM-05; described as a \"laboratory module\" in the EoI (RFP-AIM-01)."],
  root: basCylinder({ id: "BUM", name: "BAS Utility Module (BUM)", fn: "Utility equipment operations, access, replacement and fault scenarios.", length: 8, adapter: 1.0, racks: 6, utility: true }),
};

// ── AIM-06 BAS Crew Support Module (BCM) — 12.2 × 2.45 × 2.9 m cuboid, four crew ──
const crewZ = [-4.2, -2.4, -0.6, 1.2];
export const BCM: Assembly = {
  id: "bas-crew-support-module",
  system: "bas-crew-support-module",
  name: "BAS Crew Support Module (BCM) — cuboidal, four astronauts",
  view: { target: [0, 1.45, 0], distance: 15, az: 55, el: 22 },
  notes: ["12.2 × 2.45 × 2.9 m from AIM-06 (length along local z). Distinct from SI-02 Crew Quarters."],
  root: group("BCM", "BAS Crew Support Module (BCM)", "Accommodation and crew support for four astronauts.", [
    group("BCM.STRUCT", "Cuboidal structure", "Frame and panels at the EoI envelope.", [
      ...frameEdges(2.45, 2.9, 12.2, 0.12, "aluminium", "BCM.FRAME"),
      part("BCM.WALLS", "Side wall panels", "Enclose the module.", { shape: box(0.04, 2.66, 11.96), instances: [[-1.2, 1.45, 0], [1.2, 1.45, 0]], mat: "white-paint", explode: [0, 0, 0] }),
      part("BCM.ROOF", "Roof panel", "Closes the top.", { shape: box(2.21, 0.04, 11.96), at: [0, 2.88, 0], mat: "white-paint", explode: [0, 1.6, 0] }),
      part("BCM.FLOOR", "Floor", "Walking surface.", { shape: box(2.21, 0.06, 11.96), at: [0, 0.12, 0], mat: "plastic-grey" }),
    ], { fidelity: "EoI envelope", source: "eoi", dims: "12.2 × 2.45 × 2.9 m" }),
    group("BCM.CREW", "Crew stations (×4)", "Sleep, personal stowage and work position for each astronaut.", [
      part("BCM.BUNK", "Sleep bunks", "One sleeping position per crew member.", { shape: box(0.85, 0.5, 1.9), instances: crewZ.map((z) => [-0.75, 0.45, z] as V3), mat: "cushion", internal: true }),
      part("BCM.DESK", "Fold-down desks", "Personal work surface.", { shape: box(0.6, 0.05, 0.9), instances: crewZ.map((z) => [0.85, 0.95, z] as V3), mat: "plastic-grey", internal: true }),
      part("BCM.LOCKERS", "Personal lockers", "Personal stowage.", { shape: box(0.5, 1.2, 0.5), instances: crewZ.map((z) => [0.95, 1.9, z + 0.6] as V3), mat: "brushed-steel", internal: true }),
    ], { explode: [0, 0, 0] }),
    part("BCM.HYGIENE", "Hygiene compartment", "Representative hygiene enclosure.", { shape: box(1.4, 2.4, 1.6), at: [-0.4, 1.35, 3.4], mat: "white-paint", internal: true, explode: [0, 0, 1.5] }),
    part("BCM.GALLEY", "Galley unit", "Representative food preparation unit.", { shape: box(0.7, 1.1, 1.6), at: [0.75, 0.7, 4.9], mat: "brushed-steel", internal: true }),
    part("BCM.LIGHTS", "Light strips", "Cabin lighting.", { shape: box(0.12, 0.03, 11.2), instances: [[0.5, 2.8, 0], [-0.5, 2.8, 0]], mat: "led", internal: true }),
    part("BCM.ENV", "Environmental sensors", "Temperature, humidity and CO₂ monitoring points (planned telemetry).", { shape: box(0.08, 0.08, 0.04), instances: [[1.15, 2.2, -3.5], [1.15, 2.2, 0], [1.15, 2.2, 3.5]], mat: "led", internal: true, sensors: ["Temperature", "Humidity", "CO₂"], interfaces: [{ kind: "Data", direction: "out", to: "specialized-sensor-arrays" }] }),
    part("BCM.PORT", "Node-side hatch", "Connection to the BAS Node.", { shape: box(1.0, 1.9, 0.08), at: [0, 1.2, -6.06], mat: "brushed-steel", interfaces: [{ kind: "Mechanical", direction: "both", to: "bas-node-module" }] }),
  ], { fidelity: "EoI envelope", source: "eoi", model: "M-CRF-LAYOUT" }),
};

// ── AIM-07 BAS Node / Connector Module (BNM) — 2.5 m Ø × 3.4 m ──
export const BNM: Assembly = {
  id: "bas-node-module",
  system: "bas-node-module",
  name: "BAS Node / Connector Module (BNM)",
  view: { target: [0, 0, 0.6], distance: 8, az: 35, el: 22 },
  drivers: { portA: 0, portB: 0, portC: 0 },
  notes: ["2.5 m Ø × 3.4 m from AIM-07; axial ports to BLM and BUM, radial port to BCM (representative)."],
  root: group("BNM", "BAS Node / Connector Module (BNM)", "Joins the Lab, Utility and Crew Support modules.", [
    part("BNM.SHELL", "Node shell", "Structure at the EoI envelope, clad in shield panels (representative).", { shape: tube(1.25, 3.4), rot: ALONG_X, mat: "mmod", dims: "2.5 m Ø × 3.4 m", fidelity: "EoI envelope", source: "eoi", material: NS }),
    part("BNM.FLANGES", "Axial port flanges", "Interfaces to BLM (−x) and BUM (+x).", { shape: torus(1.22, 0.08), instances: [[-1.7, 0, 0], [1.7, 0, 0]], rot: [0, Math.PI / 2, 0], mat: "brushed-steel", interfaces: [{ kind: "Mechanical", direction: "both", to: "bas-lab-module" }, { kind: "Mechanical", direction: "both", to: "bas-utility-module" }] }),
    group("BNM.COLLARS", "Port bolting collars", "External collars at each axial port; the mating module flange bolts through them.", [
      part("BNM.COLLARS.RING", "Collar rings", "Bolting lip outside the shell.", { shape: annulus(1.42, 1.25, 0.04), instances: [[-1.66, 0, 0], [1.66, 0, 0]], rot: [0, 0, Math.PI / 2], mat: "brushed-steel", kind: "structure", detail: 2 }),
      { ...boltCircle("BNM.COLLARS.BOLTS.A", 1.34, 24, "M16", "x", -1.64), name: "Port A bolts", fn: "24 bolts on the BLM-side collar (count representative)." },
      { ...boltCircle("BNM.COLLARS.BOLTS.B", 1.34, 24, "M16", "x", 1.64, true), name: "Port B bolts", fn: "24 bolts on the BUM-side collar (count representative)." },
    ], { kind: "structure", source: "representative" }),
    part("BNM.RADIAL", "Radial port collar", "Interface to the BCM.", { shape: cyl(0.62, 0.35), at: [0, 0, 1.38], rot: ALONG_Z, mat: "brushed-steel", interfaces: [{ kind: "Mechanical", direction: "both", to: "bas-crew-support-module" }], explode: [0, 0, 1] }),
    part("BNM.HATCHES", "Port hatches (×3)", "Close each port; operated per the hatch model.", { shape: cyl(0.55, 0.05), instances: [[-1.62, 0, 0], [1.62, 0, 0]], rot: [0, 0, Math.PI / 2], mat: "white-paint", model: "M-HATCH", internal: true }),
    part("BNM.RADIALHATCH", "Radial hatch", "Closes the BCM port.", { shape: cyl(0.55, 0.05), at: [0, 0, 1.2], rot: ALONG_Z, mat: "white-paint", model: "M-HATCH", internal: true }),
    part("BNM.TRAYS", "Cable trays", "Route power and data between modules.", { shape: box(3.0, 0.06, 0.25), instances: [[0, 1.0, -0.5], [0, -1.0, -0.5]], mat: "brushed-steel", internal: true }),
    part("BNM.HANDRAILS", "Handrails", "Transfer aids through the node.", { shape: cyl(0.02, 2.6), instances: [[0, 0.9, 0.6], [0, 0.9, -0.6]], rot: ALONG_X, mat: "safety-yellow", internal: true }),
  ], { fidelity: "EoI envelope", source: "eoi" }),
};

// ── AIM-09 BAS static module for NBL operations — 3:4 scale, external structure only ──
const STATIC_L = 6.45;
export const STATIC: Assembly = {
  id: "bas-static-module-nbl",
  system: "bas-static-module-nbl",
  name: "BAS static module for NBL operations (BNM) — 3:4 scale, external only",
  view: { target: [0, 1.8, 0], distance: 11, az: 35, el: 20 },
  notes: ["3:4 scale and external-only from AIM-09; reference module assumed to be the BLM → 3.0 m Ø × 6.45 m (RFP-AIM-04).", "Flooded structure: no interior habitat."],
  root: group("BSM", "BAS static module for NBL operations (BNM)", "External structure for underwater EVA task rehearsal.", [
    part("BSM.FRAMES", "Ring frames", "Flooded primary structure.", { shape: torus(1.5, 0.06), instances: row([-STATIC_L / 2 + 0.2, 1.8, 0], [STATIC_L / 2 - 0.2, 1.8, 0], 6), rot: [0, Math.PI / 2, 0], mat: "aluminium", dims: "3.0 m Ø (assumed)", source: "assumption" }),
    part("BSM.LONGERONS", "Longerons", "Join the ring frames.", { shape: box(STATIC_L - 0.2, 0.08, 0.08), instances: ring(1.48, 8, 0, "x").map(([, y, z]) => [0, y + 1.8, z] as V3), mat: "aluminium" }),
    part("BSM.SKIN", "Perforated skin panels", "External surface with flood holes.", { shape: tube(1.52, STATIC_L * 0.8), at: [0, 1.8, 0], rot: ALONG_X, mat: "white-paint", explode: [0, 1.5, 0] }),
    part("BSM.HANDRAILS", "EVA handrails", "Translation paths for suited subjects.", { shape: cyl(0.03, 1.2), instances: row([-2.4, 3.42, 0.3], [2.4, 3.42, 0.3], 5), rot: ALONG_X, mat: "safety-yellow", explode: [0, 1.0, 0] }),
    part("BSM.SOCKETS", "Foot-restraint sockets", "Work-site restraint points.", { shape: cyl(0.06, 0.12), instances: [[-1.5, 3.35, -0.6], [1.5, 3.35, -0.6]], mat: "safety-red" }),
    part("BSM.TASKPANEL", "EVA task panel", "Representative connectors and fasteners for task practice.", { shape: box(1.0, 0.7, 0.08), at: [0.8, 2.4, 1.5], rot: [0, 0, 0], mat: "dark-anodised", explode: [0, 0, 1.2] }),
    part("BSM.CRADLES", "Floor cradles", "Hold the module on the pool floor.", { shape: box(0.4, 0.6, 2.8), instances: [[-2, 0.3, 0], [2, 0.3, 0]], mat: "mild-steel" }),
    part("BSM.ANCHORS", "Floor anchors", "React the net weight in water.", { shape: cyl(0.06, 0.25), instances: [[-2, 0.05, 1.2], [-2, 0.05, -1.2], [2, 0.05, 1.2], [2, 0.05, -1.2]], mat: "brushed-steel", model: "M-NBS-BUOY" }),
    part("BSM.LIFT", "Lifting eyes", "Crane interface for installation (CRF-09).", { shape: torus(0.12, 0.03), instances: [[-2, 3.4, 0], [2, 3.4, 0]], mat: "safety-yellow" }),
  ], { fidelity: "Representative", source: "assumption", dims: "3:4 scale" }),
};

// ── AIM-08 Neutral Buoyancy Simulator — 10 × 10 × 5 m ──
const NBS_H = 5.4;
const nbsPosts: V3[] = [];
// Post caps stand 2 cm proud of the wall top: level with it, the two tops z-fought (flickering squares).
const NBS_POST_H = NBS_H + 0.02;
for (const s of [-5.15, 5.15]) for (let k = -5; k <= 5; k += 2.5) nbsPosts.push([s, NBS_POST_H / 2, k], [k, NBS_POST_H / 2, s]);
export const NBS: Assembly = {
  id: "neutral-buoyancy-simulator",
  system: "neutral-buoyancy-simulator",
  name: "Neutral Buoyancy Simulator (NBL/NBS) — 10 × 10 × 5 m",
  view: { target: [0, 2.5, 0], distance: 22, az: 35, el: 26 },
  notes: ["10 × 10 × 5 m depth from AIM-08; modular above-floor tank (representative, a pit is equally valid).", "Water at 5.0 m depth: 500 m³. The diagram referenced by the EoI is not included (RFP-AIM-03)."],
  root: group("NBS", "Neutral Buoyancy Simulator (NBL/NBS)", "Aquatic simulator for EVA rehearsal around the static BAS module.", [
    group("NBS.TANK", "Modular tank", "Holds 500 m³ of water.", [
      part("NBS.WALLS", "Wall panels", "Modular steel panels with internal liner.", { shape: box(10.6, NBS_H, 0.3), instances: [[0, NBS_H / 2, -5.15], [0, NBS_H / 2, 5.15]], mat: "cladding", dims: "10 m × 10 m internal", fidelity: "EoI envelope", source: "eoi" }),
      part("NBS.WALLS2", "Wall panels (sides)", "Modular steel panels with internal liner.", { shape: box(0.3, NBS_H, 10.0), instances: [[-5.15, NBS_H / 2, 0], [5.15, NBS_H / 2, 0]], mat: "cladding" }),
      part("NBS.POSTS", "Wall posts", "Carry hydrostatic load to the floor.", { shape: box(0.25, NBS_POST_H, 0.25), instances: nbsPosts, mat: "mild-steel" }),
      part("NBS.WINDOWS", "Viewing windows", "Underwater observation from outside the tank.", { shape: box(1.6, 1.2, 0.08), instances: [[-2.5, 2.2, 5.32], [2.5, 2.2, 5.32]], mat: "glass", explode: [0, 0, 0.8] }),
      part("NBS.FLOOR", "Tank floor", "Bears ≈ 500 t of water on the CRF floor.", { shape: box(10.6, 0.2, 10.6), at: [0, 0.1, 0], mat: "cladding", interfaces: [{ kind: "Mechanical", direction: "out", to: "closed-roof-facility" }] }),
    ], { fidelity: "EoI envelope", source: "eoi" }),
    part("NBS.WATER", "Water volume", "500 m³ fresh water at 5 m depth.", { shape: box(10, 5, 10), at: [0, 2.7, 0], mat: "water", dims: "10 × 10 × 5 m = 500 m³", fidelity: "EoI envelope", source: "eoi", model: "M-NBS-BUOY", sensors: ["Level", "Temperature", "Turbidity (planned)"] }),
    group("NBS.SERVICES", "Water services", "Dedicated supply, filtration, circulation and drainage (EoI).", [
      part("NBS.INLETS", "Return inlets", "Filtered water returns to the pool.", { shape: cyl(0.08, 0.3), instances: [[-4.95, 4.2, -3], [-4.95, 4.2, 0], [-4.95, 4.2, 3]], rot: ALONG_X, mat: "brushed-steel", interfaces: [{ kind: "Fluid", direction: "in", to: "pump-room" }] }),
      part("NBS.DRAIN", "Floor drain sump", "Suction to the circulation pumps and full drainage.", { shape: box(0.8, 0.2, 0.8), at: [3.5, 0.25, 3.5], mat: "brushed-steel", interfaces: [{ kind: "Fluid", direction: "out", to: "pump-room" }] }),
      part("NBS.SKIMMER", "Skimmers", "Surface water to the filters.", { shape: box(0.5, 0.3, 0.2), instances: [[4.8, 4.9, -2], [4.8, 4.9, 2]], mat: "plastic-grey" }),
      part("NBS.LEVEL", "Level sensor stilling tube", "Water-level measurement.", { shape: cyl(0.05, 5), at: [4.7, 2.7, 4.7], mat: "plastic-grey", sensors: ["Water level"], model: "M-PUMP-OP" }),
      part("NBS.PIPES", "Supply and return lines", "Connect the pool to the Pump Room.", { shape: pipe([[-5.3, 4.2, 0], [-6.5, 4.2, 0], [-6.5, 0.3, 0], [-6.5, 0.3, 8]], 0.1), mat: "plastic-grey" }),
    ], { source: "representative", explode: [0, 0, 0] }),
    group("NBS.ACCESS", "Access and safety", "Deck, ladder and lighting.", [
      part("NBS.DECK", "Perimeter deck", "Walkway for divers and operators.", { shape: box(12, 0.1, 1.2), instances: [[0, NBS_H, -5.9], [0, NBS_H, 5.9]], mat: "mild-steel" }),
      part("NBS.LADDER", "Pool ladder", "Entry and exit.", { shape: box(0.6, 5.4, 0.1), at: [0, 2.7, -4.95], mat: "brushed-steel" }),
      group("NBS.RAILS", "Guardrails", "Fall protection at the deck edge: top rail, mid rail and posts.", [
        part("NBS.RAILS.TOP", "Top rails", "1.1 m high handrail.", { shape: cyl(0.025, 12), instances: [[0, NBS_H + 1.1, -6.45], [0, NBS_H + 1.1, 6.45]], rot: ALONG_X, mat: "safety-yellow" }),
        part("NBS.RAILS.MID", "Mid rails", "Knee rail.", { shape: cyl(0.02, 12), instances: [[0, NBS_H + 0.55, -6.45], [0, NBS_H + 0.55, 6.45]], rot: ALONG_X, mat: "safety-yellow" }),
        part("NBS.RAILS.POSTS", "Posts", "Carry the rails at 1.5 m pitch.", { shape: cyl(0.025, 1.1), instances: [-6.45, 6.45].flatMap((z) => row([-6, NBS_H + 0.55, z], [6, NBS_H + 0.55, z], 9)), mat: "safety-yellow" }),
        part("NBS.RAILS.TOE", "Toe boards", "Stop tools rolling off the deck.", { shape: box(12, 0.12, 0.02), instances: [[0, NBS_H + 0.11, -6.45], [0, NBS_H + 0.11, 6.45]], mat: "safety-yellow" }),
      ]),
      part("NBS.LIGHTS", "Underwater lights", "Visibility for EVA tasks and cameras.", { shape: cyl(0.15, 0.08), instances: [[-4.95, 1.5, -2.5], [-4.95, 1.5, 2.5], [4.95, 1.5, -2.5], [4.95, 1.5, 2.5]], rot: ALONG_X, mat: "led" }),
      part("NBS.CAMERAS", "Underwater cameras", "Observation for the MCC (SsET 12).", { shape: box(0.15, 0.15, 0.2), instances: [[-4.9, 3, -4.9], [4.9, 3, 4.9]], mat: "plastic-dark", interfaces: [{ kind: "Data", direction: "out", to: "camera-system" }] }),
    ]),
    group("NBS.STATIC", "Submerged static BAS module (AIM-09)", "See AIM-09 for its assembly.", STATIC.root.children ?? [], { at: [0, 0.2, 0], source: "eoi", explode: [0, 3, 0] }),
  ], { fidelity: "EoI envelope", source: "eoi", model: "M-NBS-BUOY" }),
};

// ── AIM-10 Supporting Structural Truss System — mild steel ──
const SSTS_L = 24;
const colXs = row([-SSTS_L / 2 + 0.6, 0, 0], [SSTS_L / 2 - 0.6, 0, 0], 7).map((p) => p[0]);
const TOP = 1.0; // top of bearers below the module saddles (module axis at 3.2 m, radius 2 → 1.2 m; bearer top 1.0 m + saddle 0.2 m)
const COL_TOP = TOP - 0.42; // columns stop under the bearer; a 20 mm cap plate seats the bottom flange
const BEARER_Z = [-1.6, 1.6];
const SADDLE_XS = [-12 + 5.9, -12 + 10.8, -12 + 17.2, -12 + 21.8];
const CROSS_L = 3.2 - 0.016 - 0.03; // between the bearer webs, less two end plates
const BAY = colXs[1] - colXs[0];
// Braces run from a column foot (y 0.08) to the next column head (just under the cap), face to face.
const BRACE = (() => {
  const dx = BAY - 0.25;
  const dy = COL_TOP - 0.06 - 0.08;
  return { length: Math.hypot(dx, dy), angle: Math.atan2(dy, dx), y: 0.08 + dy / 2 };
})();
/** Two bolts at each end of every brace, on the cleat face at z. */
const braceBolts = (z: number): V3[] =>
  colXs.slice(0, -1).flatMap((x) => [0.16, 0.24, BAY - 0.24, BAY - 0.16].map((d) => [x + d, BRACE.y + (d - BAY / 2) * Math.tan(BRACE.angle), z] as V3));
/** Four bolts per cross-beam end plate, on the outer face of the bearer web at z. */
const endBolts = (z: number): V3[] => colXs.flatMap((x) => [-0.07, 0.07].flatMap((dx) => [-0.1, 0.1].map((dy) => [x + dx, TOP - 0.2 + dy, z] as V3)));
export const SSTS: Assembly = {
  id: "supporting-structural-truss-system",
  system: "supporting-structural-truss-system",
  name: "Supporting Structural Truss System (SSTS) — mild-steel frame",
  view: { target: [0, 1.0, 0], distance: 22, az: 30, el: 28 },
  notes: ["Mild-steel frame from AIM-10; members, spacing and sections are representative (RFP-AIM-06)."],
  root: group("SSTS", "Supporting Structural Truss System (SSTS)", "Carries the BAS modules at working height; bolted for reconfiguration (CRF-10).", [
    part("SSTS.COLUMNS", "Columns", "Carry module loads to the floor.", { shape: box(0.25, COL_TOP, 0.25), instances: colXs.flatMap((x) => [[x, COL_TOP / 2, -1.6] as V3, [x, COL_TOP / 2, 1.6] as V3]), mat: "mild-steel", material: "Mild steel (EoI); section representative", source: "eoi", kind: "structure", failures: ["Base-plate anchor loosening"], maintenance: "Torque-check anchors between campaigns." }),
    part("SSTS.CAPS", "Column cap plates", "Seat each bearer on its column; the bearer bottom flange bolts down to the cap.", { shape: box(0.32, 0.02, 0.32), instances: colXs.flatMap((x) => [[x, COL_TOP + 0.01, -1.6] as V3, [x, COL_TOP + 0.01, 1.6] as V3]), mat: "mild-steel", kind: "structure", detail: 2 }),
    { ...fasteners("SSTS.CAPBOLTS", colXs.flatMap((x) => BEARER_Z.flatMap((z) => [-0.07, 0.07].flatMap((dx) => [-0.07, 0.07].map((dz) => [x + dx, TOP - 0.378, z + dz] as V3)))), "M20", "y", false, "galvanised"), name: "Column cap bolts", fn: "Clamp the bearer bottom flange to each column cap (four per joint)." },
    group("SSTS.BEARERS", "Longitudinal bearers", "Span between columns; modelled in M-SSTS-BEAM.", [
      part("SSTS.BEARERS.WEB", "Bearer webs", "Carry shear between the flanges.", { shape: box(SSTS_L, 0.36, 0.016), instances: [[0, TOP - 0.2, -1.6], [0, TOP - 0.2, 1.6]], mat: "mild-steel", kind: "structure" }),
      part("SSTS.BEARERS.FLANGES", "Bearer flanges", "Carry bending as tension and compression.", { shape: box(SSTS_L, 0.022, 0.2), instances: [[0, TOP - 0.011, -1.6], [0, TOP - 0.389, -1.6], [0, TOP - 0.011, 1.6], [0, TOP - 0.389, 1.6]], mat: "mild-steel", kind: "structure" }),
      part("SSTS.BEARERS.STIFF", "Web stiffeners", "Stiffen the web over each column and under each saddle.", { shape: box(0.012, 0.334, 0.18), instances: [...colXs, ...SADDLE_XS].flatMap((x) => [[x, TOP - 0.2, -1.6] as V3, [x, TOP - 0.2, 1.6] as V3]), mat: "mild-steel", kind: "structure", detail: 2 }),
    ], { model: "M-SSTS-BEAM", dims: "Representative 0.4 m deep I-section (I = 2.04 × 10⁻⁴ m⁴)", source: "assumption", kind: "structure" }),
    group("SSTS.CROSS", "Cross beams", "Tie the two bearer lines; end plates bolt to the bearer webs.", [
      part("SSTS.CROSS.BEAM", "Cross-beam sections", "Span between the bearer webs.", { shape: box(0.2, 0.3, CROSS_L), instances: colXs.map((x) => [x, TOP - 0.2, 0] as V3), mat: "mild-steel", kind: "structure" }),
      part("SSTS.CROSS.ENDPLATES", "End plates", "Welded to each cross-beam end; bolted to the bearer web.", { shape: box(0.24, 0.32, 0.015), instances: colXs.flatMap((x) => [[x, TOP - 0.2, -(CROSS_L / 2 + 0.0075)] as V3, [x, TOP - 0.2, CROSS_L / 2 + 0.0075] as V3]), mat: "mild-steel", kind: "structure", detail: 2 }),
      { ...fasteners("SSTS.CROSS.BOLTS.N", endBolts(1.608), "M16", "z", false, "galvanised"), name: "End-plate bolts (north bearer)" },
      { ...fasteners("SSTS.CROSS.BOLTS.S", endBolts(-1.608), "M16", "z", true, "galvanised"), name: "End-plate bolts (south bearer)" },
    ], { kind: "structure" }),
    group("SSTS.BRACING", "Diagonal bracing", "Longitudinal stability; each brace laps a cleat on the column face.", [
      part("SSTS.BRACING.MEMBERS", "Brace members", "Run from one column foot to the next column head.", { shape: box(BRACE.length, 0.08, 0.08), instances: colXs.slice(0, -1).flatMap((x) => [[x + BAY / 2, BRACE.y, -1.6] as V3, [x + BAY / 2, BRACE.y, 1.6] as V3]), rot: [0, 0, BRACE.angle], mat: "mild-steel", kind: "structure" }),
      part("SSTS.BRACING.CLEATS", "Cleats", "Fin plates welded to the column faces.", { shape: box(0.15, 0.12, 0.01), instances: colXs.slice(0, -1).flatMap((x) => BEARER_Z.flatMap((z) => [[x + 0.2, 0.1, z + Math.sign(z) * 0.045] as V3, [x + BAY - 0.2, COL_TOP - 0.07, z + Math.sign(z) * 0.045] as V3])), mat: "mild-steel", kind: "structure", detail: 2 }),
      { ...fasteners("SSTS.BRACING.BOLTS.N", braceBolts(1.65), "M16", "z", false, "galvanised"), name: "Brace bolts (north line)" },
      { ...fasteners("SSTS.BRACING.BOLTS.S", braceBolts(-1.65), "M16", "z", true, "galvanised"), name: "Brace bolts (south line)" },
    ], { kind: "structure" }),
    group("SSTS.SADDLES", "Module saddles", "Cradles that receive the module saddle pads; each bolts to both bearer top flanges.", [
      part("SSTS.SADDLES.BODY", "Saddle bodies", "Bear on both bearer lines.", { shape: box(0.5, 0.2, 3.4), instances: SADDLE_XS.map((x) => [x, TOP + 0.1, 0] as V3), mat: "safety-yellow", kind: "structure" }),
      { ...fasteners("SSTS.SADDLES.BOLTS", SADDLE_XS.flatMap((x) => BEARER_Z.flatMap((z) => [-0.18, 0.18].flatMap((dx) => [-0.06, 0.06].map((dz) => [x + dx, TOP + 0.2, z + dz] as V3)))), "M20", "y", false, "galvanised"), name: "Saddle bolts", fn: "Fix each saddle to the bearer top flanges (four per bearer)." },
    ], { kind: "structure", interfaces: [{ kind: "Mechanical", direction: "in", to: "bas-lab-module" }, { kind: "Mechanical", direction: "in", to: "bas-utility-module" }] }),
    part("SSTS.BASEPLATES", "Base plates", "Spread column loads into the floor.", { shape: box(0.5, 0.03, 0.5), instances: colXs.flatMap((x) => [[x, 0.015, -1.6] as V3, [x, 0.015, 1.6] as V3]), mat: "mild-steel", kind: "structure" }),
    { ...fasteners("SSTS.BOLTS", colXs.flatMap((x) => [[x - 0.18, 0.03, -1.78] as V3, [x + 0.18, 0.03, -1.42] as V3, [x - 0.18, 0.03, 1.42] as V3, [x + 0.18, 0.03, 1.78] as V3]), "M20", "y", false, "galvanised"), name: "Anchor bolts", fn: "Fix base plates to the floor; removable for relocation.", failures: ["Anchor loosening"], maintenance: "Torque-check between campaigns." },
  ], { fidelity: "Representative", source: "eoi", model: "M-SSTS-BEAM" }),
};

export const AIM_ASSEMBLIES: Assembly[] = [CM, SM, BAM, BLM, BUM, BCM, BNM, NBS, STATIC, SSTS];
