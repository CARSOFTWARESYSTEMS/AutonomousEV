// Reference records for the hardware assemblies (H1, decision HD1). Each record names a class of
// public engineering practice, not a source by name (the site's naming rule), says what it
// informed and how the resulting data is classified. Every mesh and texture is procedural: no
// third-party geometry, drawing or texture is used, so every record carries the same licence.
import type { Classification } from "../types";

export interface ReferenceRecord {
  id: string;
  /** Generic description of the practice or literature consulted. */
  title: string;
  /** What the reference informed in the model. */
  informs: string;
  /** Dominant classification of the values it produced. */
  classification: Classification;
  licence: "Procedural geometry authored in this repository; no third-party asset";
}

const P = "Procedural geometry authored in this repository; no third-party asset" as const;

export const REFERENCES: ReferenceRecord[] = [
  { id: "REF-EOI", title: "The EoI baseline (Appendix A–D and Sections 4–9)", informs: "Every envelope, area, height and quantity marked EoI-specified", classification: "eoi", licence: P },
  { id: "REF-PORTAL-FRAME", title: "Steel portal-frame building practice", informs: "Column, base-plate, anchor-bolt and roof-truss arrangement; member sizes are representative, not structurally certified", classification: "representative", licence: P },
  { id: "REF-OVERHEAD-CRANE", title: "Overhead travelling bridge-crane practice", informs: "Bridge, end carriages, crab with hoist drum and hook block", classification: "representative", licence: P },
  { id: "REF-ELEC-DIST", title: "Low-voltage distribution and cable-management practice", informs: "Distribution boards, ladder cable trays, drops and glands", classification: "representative", licence: P },
  { id: "REF-FIRE-SAFETY", title: "Building fire-detection and first-response practice", informs: "Smoke detectors, call points and extinguisher stations", classification: "representative", licence: P },
  { id: "REF-CAPSULE-MOCKUP", title: "Public imagery of crew-capsule ground mock-ups", informs: "Silhouette, hatch and interior arrangement; never official geometry", classification: "representative", licence: P },
  { id: "REF-MODULE-MOCKUP", title: "Public imagery of station-module ground mock-ups", informs: "Ring frames, shield panels, berthing hardware, racks and handrails", classification: "representative", licence: P },
  { id: "REF-NBL", title: "Public literature on neutral-buoyancy training pools", informs: "Pool fittings, underwater lighting and cameras, access and handling", classification: "representative", licence: P },
  { id: "REF-END-SUCTION-PUMP", title: "End-suction centrifugal pump practice (back-pull-out construction)", informs: "Volute casing, closed impeller, bearing frame, mechanical seal, spacer coupling and guard, motor and baseplate", classification: "representative", licence: P },
  { id: "REF-PN16-PIPING", title: "PN16 flanged piping, valve and instrument practice", informs: "Flange outside diameters, bolt circles and bolt counts; valve and gauge arrangement", classification: "estimate", licence: P },
  { id: "REF-METRIC-FASTENERS", title: "Metric hexagon bolt, nut and washer dimensional series", informs: "Head across-flats, washer and bolt sizes", classification: "estimate", licence: P },
  { id: "REF-STEEL-SECTIONS", title: "Hot-rolled steel sections and bolted end-plate connections", informs: "Truss members, end plates, gussets and bolt groups", classification: "representative", licence: P },
  { id: "REF-GRAVITY-OFFLOAD", title: "Public gravity-offload research systems", informs: "Overhead track, tracking trolley with guide bogies, constant-tension winch, sheave and load sensing", classification: "representative", licence: P },
  { id: "REF-LINEAR-STAGE", title: "Multi-axis linear positioning stage practice", informs: "Profile rail guides and carriages, ball screws with support bearings, servo motors with encoders, limit switches and cable carrier", classification: "representative", licence: P },
  { id: "REF-DOCKING-MECH", title: "Public descriptions of androgynous docking mechanisms", informs: "Guide ring and petals, structural hooks, actuators and hatch", classification: "representative", licence: P },
  { id: "REF-ROBOT-JOINT", title: "Industrial and space robotic-arm joint practice", informs: "Joint module (motor, reducer, encoder, brake) and cable routing; the five-joint configuration is kept", classification: "representative", licence: P },
  { id: "REF-AIR-BEARING", title: "Planar air-bearing test-bed practice", informs: "Flat table, porous pads, air tanks and regulators on floating bodies", classification: "representative", licence: P },
  { id: "REF-ROTARY-CHAIR", title: "Rotating-chair test practice", informs: "Motor and gear unit, slew bearing, slip ring, encoder, brake, restraints and emergency stop", classification: "representative", licence: P },
  { id: "REF-VIBRATION-TEST", title: "Electrodynamic exciter, isolation and vibration-measurement practice", informs: "Exciters, isolation mounts, accelerometers, amplifier and data acquisition", classification: "representative", licence: P },
  { id: "REF-LINEAR-ACTUATOR", title: "Electromechanical linear actuator practice", informs: "Motor, belt or screw drive, guide rods, load cell and controller; no force or exposure values", classification: "representative", licence: P },
  { id: "REF-SOLAR-DEPLOY", title: "Deployable solar-array mechanism practice", informs: "Hinge pins and springs, drive unit, latch, limit switches, cell interconnects and harness loops", classification: "representative", licence: P },
  { id: "REF-CAMERA", title: "Fixed and pan-tilt camera installation practice", informs: "Lens and housing, mounts, connectors and cable routes", classification: "representative", licence: P },
  { id: "REF-CONTROL-PANEL", title: "DIN-rail control-panel practice (35 mm top-hat rail)", informs: "Gateway, power supply, I/O, network switch, terminal blocks and wiring duct", classification: "estimate", licence: P },
  { id: "REF-PCB", title: "Printed-circuit-board functional layout practice", informs: "Placement by function: power entry and regulation, microcontroller, transceiver, signal conditioning, connectors and mounting holes", classification: "representative", licence: P },
  { id: "REF-SENSORS", title: "Industrial sensor families and mounting practice", informs: "Temperature, pressure, flow, load, acceleration, position, proximity, current and limit sensing", classification: "representative", licence: P },
  { id: "REF-19IN-RACK", title: "19-inch equipment rack practice", informs: "Rack units, servers, network switch, patch panel and UPS", classification: "estimate", licence: P },
  { id: "REF-EXERCISE-VR", title: "Exercise-equipment and head-mounted-display practice", informs: "Treadmill, ergometer, resistive device, headset and tracking stations", classification: "representative", licence: P },
];

export const reference = (id: string) => REFERENCES.find((r) => r.id === id);

/** Reference records per assembly ID. Every assembly carries REF-EOI for its envelope. */
export const ASSEMBLY_REFS: Record<string, string[]> = {
  facility: ["REF-EOI", "REF-PORTAL-FRAME", "REF-OVERHEAD-CRANE", "REF-ELEC-DIST", "REF-FIRE-SAFETY", "REF-METRIC-FASTENERS"],
  "gaganyaan-crew-module": ["REF-EOI", "REF-CAPSULE-MOCKUP"],
  "gaganyaan-service-module": ["REF-EOI", "REF-CAPSULE-MOCKUP"],
  "bas-airlock-module": ["REF-EOI", "REF-MODULE-MOCKUP"],
  "bas-lab-module": ["REF-EOI", "REF-MODULE-MOCKUP", "REF-ELEC-DIST"],
  "bas-utility-module": ["REF-EOI", "REF-MODULE-MOCKUP", "REF-ELEC-DIST"],
  "bas-crew-support-module": ["REF-EOI", "REF-MODULE-MOCKUP"],
  "bas-node-module": ["REF-EOI", "REF-MODULE-MOCKUP", "REF-METRIC-FASTENERS"],
  "neutral-buoyancy-simulator": ["REF-EOI", "REF-NBL", "REF-PN16-PIPING", "REF-CAMERA"],
  "bas-static-module-nbl": ["REF-EOI", "REF-NBL"],
  "supporting-structural-truss-system": ["REF-EOI", "REF-STEEL-SECTIONS", "REF-METRIC-FASTENERS"],
  "mission-control-centre": ["REF-EOI", "REF-19IN-RACK", "REF-ELEC-DIST"],
  "astronaut-isolation-crew-quarters": ["REF-EOI"],
  "ground-crew-accommodation": ["REF-EOI"],
  "medical-room": ["REF-EOI"],
  "visitor-media-area": ["REF-EOI"],
  "mechanical-machine-room": ["REF-EOI", "REF-ELEC-DIST"],
  "pump-room": ["REF-EOI", "REF-END-SUCTION-PUMP", "REF-PN16-PIPING", "REF-METRIC-FASTENERS", "REF-SENSORS", "REF-CONTROL-PANEL"],
  "iva-eva-simulation-suits": ["REF-EOI", "REF-GRAVITY-OFFLOAD"],
  "upper-torso-compression-system": ["REF-EOI", "REF-LINEAR-ACTUATOR", "REF-SENSORS"],
  "vibro-acoustic-simulation-system": ["REF-EOI", "REF-VIBRATION-TEST", "REF-SENSORS"],
  "docking-simulation-kit": ["REF-EOI", "REF-CONTROL-PANEL"],
  "docking-adaptors-and-hatches": ["REF-EOI", "REF-DOCKING-MECH", "REF-SENSORS"],
  "mechanical-docking-platform": ["REF-EOI", "REF-LINEAR-STAGE", "REF-SENSORS", "REF-CONTROL-PANEL"],
  "internal-gravity-offload-system": ["REF-EOI", "REF-GRAVITY-OFFLOAD", "REF-SENSORS", "REF-CONTROL-PANEL"],
  "bharat-arm": ["REF-EOI", "REF-ROBOT-JOINT"],
  "planar-air-bearing-floor": ["REF-EOI", "REF-AIR-BEARING"],
  "space-motion-sickness-induction-chair": ["REF-EOI", "REF-ROTARY-CHAIR", "REF-SENSORS"],
  "eva-mobility-simulation-systems": ["REF-EOI", "REF-GRAVITY-OFFLOAD", "REF-OVERHEAD-CRANE"],
  "deployable-solar-array": ["REF-EOI", "REF-SOLAR-DEPLOY", "REF-SENSORS"],
  "camera-system": ["REF-EOI", "REF-CAMERA"],
  "orbital-projection-screen": ["REF-EOI", "REF-CAMERA"],
  "health-and-fitness-system": ["REF-EOI", "REF-EXERCISE-VR"],
  "virtual-reality-systems": ["REF-EOI", "REF-EXERCISE-VR"],
  "engineering-bench": ["REF-EOI", "REF-CONTROL-PANEL", "REF-PCB", "REF-SENSORS"],
};
