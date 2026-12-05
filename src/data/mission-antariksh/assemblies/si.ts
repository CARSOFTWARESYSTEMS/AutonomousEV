// SI-01 … SI-07 room assemblies (Appendix C, page 33). Room footprints are the EoI dimensions;
// fit-out is representative. Origin at the floor centre; ceilings omitted for visibility. The
// room's x is its first EoI dimension, z the second; the door is on the −z wall.
import type { Assembly, PartNode, V3 } from "./types";
import { box, cyl, group, part, row, sphere } from "./build";

function shell(id: string, w: number, d: number, h: number, door = 1.2): PartNode[] {
  const side = (w - door) / 2;
  return [
    part(`${id}.FLOOR`, "Floor finish", "Room floor on the CRF slab.", { shape: box(w, 0.04, d), at: [0, 0.02, 0], mat: "epoxy-floor", dims: `${w} m × ${d} m`, fidelity: "EoI envelope", source: "eoi" }),
    part(`${id}.WALLB`, "Partition wall (back)", "Modular, reversible partition (CRF-10).", { shape: box(w, h, 0.1), at: [0, h / 2, d / 2], mat: "cladding" }),
    part(`${id}.WALLS`, "Partition walls (sides)", "Modular, reversible partitions (CRF-10).", { shape: box(0.1, h, d), instances: [[-w / 2, h / 2, 0], [w / 2, h / 2, 0]], mat: "cladding" }),
    part(`${id}.WALLF`, "Partition wall (front)", "Front partition either side of the door.", { shape: box(side, h, 0.1), instances: [[-(door + side) / 2, h / 2, -d / 2], [(door + side) / 2, h / 2, -d / 2]], mat: "cladding" }),
    part(`${id}.DOOR`, "Door", "Room access and egress (8a(m)).", { shape: box(door - 0.1, 2.2, 0.06), at: [0, 1.1, -d / 2], mat: "plastic-grey", states: ["closed", "open"] }),
  ];
}

const room = (id: string, system: string, name: string, w: number, d: number, h: number, fn: string, content: PartNode[], notes: string[], view = { distance: Math.max(w, d) * 1.7, az: 30, el: 42 }): Assembly => ({
  id: system,
  system,
  name,
  view: { target: [0, 1, 0], ...view },
  notes,
  root: group(id, name, fn, [group(`${id}.SHELL`, "Room shell", "Partitions, floor and door at the EoI dimensions.", shell(id, w, d, h), { fidelity: "EoI envelope", source: "eoi" }), ...content], { fidelity: "EoI envelope", source: "eoi", dims: `${w} m × ${d} m` }),
});

const consoleXs = [-2.2, 0, 2.2];
export const MCC = room("MCC", "mission-control-centre", "Mission Control Centre (MCC)", 7, 6.5, 3.8, "Mission monitoring, operator stations, communication and telemetry infrastructure.", [
  group("MCC.CONSOLES", "Operator stations (×6)", "Two rows of three consoles facing the video wall (representative).", [
    part("MCC.DESK", "Console desks", "Operator work surface and equipment bay.", { shape: box(1.9, 0.75, 0.8), instances: consoleXs.flatMap((x) => [[x, 0.375, -0.6] as V3, [x, 0.375, -2.1] as V3]), mat: "plastic-dark" }),
    part("MCC.MONITORS", "Console monitors", "Subsystem displays fed by the mission control software.", { shape: box(0.55, 0.34, 0.03), instances: consoleXs.flatMap((x) => [-0.6, 0, 0.6].flatMap((dx) => [[x + dx, 1.0, -0.35] as V3, [x + dx, 1.0, -1.85] as V3])), mat: "screen", interfaces: [{ kind: "Data", direction: "in", to: "mission-control-software" }] }),
    part("MCC.CHAIRS", "Operator chairs", "Seating.", { shape: box(0.5, 0.9, 0.5), instances: consoleXs.flatMap((x) => [[x, 0.45, -1.2] as V3, [x, 0.45, -2.7] as V3]), mat: "plastic-grey" }),
  ]),
  part("MCC.WALL", "Video wall", "Camera feeds, mission timeline and integrated status.", { shape: box(6.0, 2.0, 0.08), at: [0, 1.9, 3.1], mat: "screen", interfaces: [{ kind: "Data", direction: "in", to: "camera-system" }] }),
  part("MCC.RACKS", "Equipment racks", "Servers, network switches and recorders.", { shape: box(0.6, 2.0, 1.0), instances: [[-3.1, 1.0, 1.6], [-3.1, 1.0, 0.4]], mat: "plastic-dark", failures: ["Network switch failure (planned scenario)"], interfaces: [{ kind: "Data", direction: "both", to: "telemetry-modules" }] }),
  part("MCC.TRAY", "Cable tray", "Routes cables from every module.", { shape: box(6.6, 0.08, 0.3), at: [0, 3.4, 0], mat: "brushed-steel" }),
  part("MCC.INTERCOM", "Intercom panel", "Voice loop with crew and modules (planned).", { shape: box(0.3, 0.4, 0.06), at: [3.4, 1.4, -2.5], mat: "plastic-grey" }),
], ["7 m × 6.5 m, stated 45 m² (product 45.5 m², RFP-SI-01).", "Console arrangement is representative."]);

export const CREW_QUARTERS = room("CQ", "astronaut-isolation-crew-quarters", "Astronaut Isolation / Crew Quarters", 7, 7.2, 3.5, "Isolation accommodation for four crew with all six listed elements.", [
  part("CQ.PODS", "Sleeping pods (×4)", "Private sleeping enclosures.", { shape: box(2.2, 1.1, 1.1), instances: [[-2.3, 0.55, 2.8], [-2.3, 1.75, 2.8], [-2.3, 0.55, 1.6], [-2.3, 1.75, 1.6]], mat: "white-paint", source: "eoi" }),
  part("CQ.TOILETS", "Toilets (×2)", "Sanitation cubicles.", { shape: box(1.2, 2.2, 1.6), instances: [[2.8, 1.1, 2.75], [1.55, 1.1, 2.75]], mat: "cladding", source: "eoi" }),
  part("CQ.SHOWERS", "Showers (×2)", "Shower cubicles.", { shape: box(1.2, 2.2, 1.2), instances: [[2.8, 1.1, 1.3], [1.55, 1.1, 1.3]], mat: "glass", source: "eoi" }),
  part("CQ.GALLEY", "Galley", "Food preparation counter.", { shape: box(2.4, 0.9, 0.6), at: [2.0, 0.45, -1.2], mat: "brushed-steel", source: "eoi" }),
  part("CQ.LOUNGE", "Lounge", "Shared recreation seating.", { shape: box(2.4, 0.45, 0.9), instances: [[-1.6, 0.225, -1.4], [-1.6, 0.225, -2.6]], mat: "cushion", source: "eoi" }),
  part("CQ.TRAINER", "Tabletop trainer", "Desk-top procedure trainer.", { shape: box(1.8, 0.75, 1.2), at: [0.2, 0.375, -2.4], mat: "plastic-dark", source: "eoi" }),
  part("CQ.TRAINERSCREEN", "Trainer displays", "Procedure screens of the tabletop trainer.", { shape: box(0.6, 0.4, 0.03), instances: [[-0.1, 0.95, -2.7], [0.5, 0.95, -2.7]], mat: "screen" }),
], ["7 m × 7.2 m, stated 50 m² (product 50.4 m², RFP-SI-01).", "All six EoI elements placed; zone areas checked by crewQuartersFit()."]);

const bedPos = row([-3.6, 0.3, 3.6], [3.6, 0.3, 3.6], 5).concat(row([-3.6, 0.3, 0.8], [3.6, 0.3, 0.8], 5));
export const GROUND_CREW = room("GCA", "ground-crew-accommodation", "Ground Crew Accommodation", 10, 10, 3.5, "Accommodation for ten personnel with segregated sanitation.", [
  part("GCA.BEDS", "Beds (×10)", "Sleeping areas.", { shape: box(0.9, 0.5, 2.0), instances: bedPos, mat: "cushion", source: "eoi" }),
  part("GCA.LOCKERS", "Lockers (×10)", "Personal stowage.", { shape: box(0.5, 1.9, 0.5), instances: row([-4.2, 0.95, -0.9], [0.6, 0.95, -0.9], 10).map(([x, y, z]) => [x * 0.98, y, z] as V3), mat: "brushed-steel", source: "eoi" }),
  part("GCA.SANITATION", "Segregated sanitation blocks (×2)", "Separate sanitation facilities as required.", { shape: box(2.6, 2.4, 2.8), instances: [[-3.3, 1.2, -3.4], [3.3, 1.2, -3.4]], mat: "cladding", source: "eoi" }),
], ["10 m × 10 m, 100 m² (SI-03)."]);

export const MEDICAL = room("MED", "medical-room", "Medical Room", 7, 7.2, 3.5, "Medical assessment, emergency stabilisation and treatment (equipment conceptual).", [
  part("MED.BED", "Examination/treatment bed", "Assessment and treatment (conceptual).", { shape: box(0.8, 0.75, 2.0), at: [-1.2, 0.375, 0.8], mat: "cushion" }),
  part("MED.CART", "Monitoring cart", "Vital-signs monitoring (conceptual; no specification claimed).", { shape: box(0.6, 1.3, 0.5), at: [-0.2, 0.65, 1.6], mat: "plastic-grey" }),
  part("MED.CABINET", "Supply cabinets", "Consumables storage (conceptual).", { shape: box(2.4, 2.0, 0.5), at: [2.0, 1.0, 3.2], mat: "white-paint" }),
  part("MED.STRETCHER", "Stretcher", "Casualty transfer to the exit.", { shape: box(0.6, 0.9, 2.0), at: [2.2, 0.45, -0.8], mat: "safety-red" }),
  part("MED.SINK", "Hand-wash station", "Hygiene.", { shape: box(1.0, 0.9, 0.5), at: [3.0, 0.45, 1.0], mat: "brushed-steel" }),
], ["7 m × 7.2 m, stated 50 m² (RFP-SI-01). Equipment shown conceptually only (RFP-SI-03)."]);

export const VISITOR = room("VIS", "visitor-media-area", "Visitor & Media Area", 12, 6, 3.2, "Controlled visitor reception and observation (representative gallery).", [
  part("VIS.DESK", "Reception desk", "Visitor check-in and access control.", { shape: box(2.4, 1.05, 0.7), at: [-3.5, 0.525, -1.6], mat: "wood" }),
  part("VIS.GATES", "Access gates", "Controlled entry to the gallery.", { shape: box(0.2, 1.0, 0.9), instances: [[-1.6, 0.5, -1.6], [-0.8, 0.5, -1.6]], mat: "brushed-steel" }),
  part("VIS.GLAZING", "Observation glazing", "Viewing over the AIM zone; covered for blackout runs (CRF-06).", { shape: box(11.6, 2.2, 0.05), at: [0, 1.6, 2.95], mat: "glass" }),
  part("VIS.SCREENS", "Media screens", "Public mission information (no live data).", { shape: box(1.6, 0.9, 0.05), instances: [[2.5, 1.6, -2.9], [4.6, 1.6, -2.9]], mat: "screen" }),
  part("VIS.SEATS", "Seating", "Visitor seating.", { shape: box(3.0, 0.45, 0.6), instances: [[2.5, 0.225, 0.8], [2.5, 0.225, -0.6]], mat: "cushion" }),
], ["Area \"as required\" (SI-05); 12 × 6 m gallery is representative (RFP-SI-02)."]);

export const MACHINE = room("MECH", "mechanical-machine-room", "Mechanical / Machine Room", 10, 10, 4.5, "Generator, mechanical services, maintenance and equipment storage.", [
  group("MECH.GEN", "Standby generator set", "Back-up power for the facility (rating not specified).", [
    part("MECH.GEN.BASE", "Base frame and fuel tank", "Carries the set; day tank in the base.", { shape: box(4.2, 0.35, 1.5), at: [0, 0.175, 0], mat: "mild-steel" }),
    part("MECH.GEN.ENGINE", "Engine", "Prime mover (representative).", { shape: box(2.0, 1.3, 1.1), at: [-0.6, 1.0, 0], mat: "safety-yellow" }),
    part("MECH.GEN.ALT", "Alternator", "Generates the standby supply.", { shape: cyl(0.55, 1.1), at: [1.1, 1.0, 0], rot: [0, 0, Math.PI / 2], mat: "dark-anodised", interfaces: [{ kind: "Electrical", direction: "out", to: "facility-utilities" }] }),
    part("MECH.GEN.RAD", "Radiator", "Engine cooling.", { shape: box(0.25, 1.3, 1.3), at: [-1.85, 1.0, 0], mat: "brushed-steel" }),
    part("MECH.GEN.EXHAUST", "Exhaust stack", "Exhaust to outside.", { shape: cyl(0.12, 3.0), at: [-0.6, 3.0, 0.3], mat: "brushed-steel" }),
  ], { at: [-1.5, 0, 2.6], failures: ["Fails to start on demand (planned scenario)"], maintenance: "Monthly run test; service per maker's schedule." }),
  part("MECH.SWITCHGEAR", "Switchgear panels", "Distribution and change-over.", { shape: box(3.6, 2.2, 0.8), at: [3.0, 1.1, 4.4], mat: "cladding" }),
  part("MECH.HVAC", "HVAC plant", "Air handling for the facility (8a(c)).", { shape: box(2.4, 1.8, 1.4), at: [3.4, 0.9, 0.6], mat: "brushed-steel" }),
  part("MECH.BENCH", "Maintenance workbench", "Inter-mission servicing.", { shape: box(2.4, 0.9, 0.8), at: [-2.8, 0.45, -2.6], mat: "wood" }),
  part("MECH.RACKS", "Storage racking", "Spares and equipment storage.", { shape: box(3.0, 2.4, 0.6), instances: [[1.8, 1.2, -4.4], [-1.6, 1.2, -4.4]], mat: "mild-steel" }),
], ["10 m × 10 m, 100 m² (SI-06). Generator rating not specified."]);

const pumpSet = (id: string, z: number, label: string): PartNode =>
  group(id, label, "Circulates NBS water through the filter (duty/standby).", [
    part(`${id}.MOTOR`, "Electric motor", "Drives the pump.", { shape: cyl(0.22, 0.6), at: [-0.55, 0.45, 0], rot: [0, 0, Math.PI / 2], mat: "dark-anodised", interfaces: [{ kind: "Electrical", direction: "in", to: "facility-utilities" }] }),
    part(`${id}.COUPLING`, "Coupling and guard", "Transmits torque to the pump shaft.", { shape: cyl(0.1, 0.18), at: [-0.16, 0.45, 0], rot: [0, 0, Math.PI / 2], mat: "safety-yellow" }),
    part(`${id}.CASING`, "Volute casing", "Converts velocity to pressure.", { shape: cyl(0.3, 0.26), at: [0.12, 0.45, 0], rot: [0, 0, Math.PI / 2], mat: "aluminium", model: "M-PUMP-OP" }),
    part(`${id}.IMPELLER`, "Impeller", "Adds energy to the water (internal).", { shape: cyl(0.22, 0.06), at: [0.12, 0.45, 0], rot: [0, 0, Math.PI / 2], mat: "copper", internal: true, failures: ["Wear reduces head"] }),
    part(`${id}.SHAFT`, "Shaft and seals", "Carries the impeller; mechanical seal (internal).", { shape: cyl(0.03, 0.5), at: [-0.05, 0.45, 0], rot: [0, 0, Math.PI / 2], mat: "brushed-steel", internal: true, failures: ["Seal leak"], maintenance: "Seal inspection per schedule." }),
    part(`${id}.SUCTION`, "Suction and discharge flanges", "Connect to the headers.", { shape: cyl(0.1, 0.3), instances: [[0.42, 0.45, 0], [0.12, 0.8, 0]], mat: "brushed-steel" }),
    part(`${id}.BASE`, "Baseplate", "Common base for motor and pump.", { shape: box(1.3, 0.15, 0.6), at: [-0.15, 0.075, 0], mat: "mild-steel" }),
  ], { at: [-1.0, 0, z] });

export const PUMP = room("PUMP", "pump-room", "Pump Room", 5, 10, 4, "General water supply, NBL water services and pumping equipment.", [
  pumpSet("PUMP.P1", -2.5, "Circulation pump P-1 (duty)"),
  pumpSet("PUMP.P2", -0.5, "Circulation pump P-2 (standby)"),
  part("PUMP.FILTER", "Sand filter vessel", "Removes suspended solids from the NBS water.", { shape: cyl(0.8, 2.2), at: [1.2, 1.1, 2.6], mat: "plastic-grey", model: "M-PUMP-OP", sensors: ["Filter ΔP"], failures: ["Clogging (raises system resistance)"], maintenance: "Backwash on ΔP alarm." }),
  part("PUMP.FILTERDOME", "Filter dome", "Top of the vessel.", { shape: sphere(0.8, 0.5), at: [1.2, 2.2, 2.6], mat: "plastic-grey" }),
  part("PUMP.HEADERS", "Suction and discharge headers", "Pipework between pool, pumps and filter.", { shape: cyl(0.1, 8.5), instances: [[-0.4, 1.4, 0.5], [0.3, 1.9, 0.5]], rot: [Math.PI / 2, 0, 0], mat: "plastic-grey", interfaces: [{ kind: "Fluid", direction: "both", to: "neutral-buoyancy-simulator" }] }),
  part("PUMP.VALVES", "Isolation valves", "Isolate pumps and filter for maintenance.", { shape: cyl(0.14, 0.18), instances: [[-0.4, 1.4, -2.5], [-0.4, 1.4, -0.5], [0.3, 1.9, 2.6]], mat: "safety-red" }),
  part("PUMP.GAUGES", "Pressure gauges and flow meter", "Discharge pressure and flow measurement.", { shape: cyl(0.08, 0.04), instances: [[0.3, 2.15, -2.5], [0.3, 2.15, -0.5], [0.3, 2.15, 1.0]], rot: [Math.PI / 2, 0, 0], mat: "white-paint", sensors: ["Discharge pressure", "Flow"], interfaces: [{ kind: "Data", direction: "out", to: "specialized-sensor-arrays" }] }),
  part("PUMP.PANEL", "Pump control panel", "Duty/standby sequencing and alarms.", { shape: box(1.2, 1.8, 0.4), at: [1.9, 0.9, -4.2], mat: "cladding", interfaces: [{ kind: "Data", direction: "out", to: "iot-frameworks" }] }),
  part("PUMP.SUPPLY", "General water supply tank", "Facility water supply (EoI: general water supply).", { shape: cyl(0.7, 1.8), at: [-1.4, 0.9, 3.6], mat: "white-paint" }),
], ["5 m × 10 m, 50 m² (SI-07). Pump and filter selection representative."], { distance: 15, az: 25, el: 45 });

export const SI_ASSEMBLIES: Assembly[] = [MCC, CREW_QUARTERS, GROUND_CREW, MEDICAL, VISITOR, MACHINE, PUMP];
