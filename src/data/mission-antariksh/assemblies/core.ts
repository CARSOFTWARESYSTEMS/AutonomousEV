// The engineering development bench for the critical in-house subsystems (8a(e)): IoT gateway,
// sensor-array boards, telemetry module and the mission-control workstation, with a virtual HIL
// interface. Representative; no physical hardware is connected to this demonstrator.
import type { Assembly, V3 } from "./types";
import { ALONG_X, box, cyl, group, part, pipe, row } from "./build";

export const BENCH: Assembly = {
  id: "engineering-bench",
  system: "iot-frameworks",
  name: "Engineering development bench — IoT, sensors, telemetry, mission control (representative)",
  view: { target: [0, 1.0, 0], distance: 3.6, az: 25, el: 30 },
  notes: ["Representative bench for hardware/software development and virtual HIL. No device is connected: every value in the demonstrator is SIMULATED or SYNTHETIC."],
  root: group("BENCH", "Engineering development bench", "Where IoT, sensor, telemetry and mission-control software is developed and tested against the models.", [
    part("BENCH.TABLE", "ESD workbench", "Work surface with ESD mat.", { shape: box(2.4, 0.05, 0.9), at: [0, 0.9, 0], mat: "plastic-dark" }),
    part("BENCH.LEGS", "Bench frame", "Supports.", { shape: box(0.06, 0.9, 0.8), instances: [[-1.15, 0.45, 0], [1.15, 0.45, 0]], mat: "brushed-steel" }),
    group("BENCH.GW", "IoT gateway", "Device identity, adapters, timestamping, edge buffering (IoT frameworks).", [
      part("BENCH.GW.ENCL", "Gateway enclosure", "DIN-rail enclosure.", { shape: box(0.3, 0.08, 0.2), mat: "plastic-grey" }),
      part("BENCH.GW.BOARD", "Gateway board", "Processor and network interfaces (representative).", { shape: box(0.26, 0.01, 0.16), at: [0, 0.045, 0], mat: "pcb", internal: true }),
      part("BENCH.GW.PORTS", "Field connectors", "Sensor and actuator I/O.", { shape: box(0.03, 0.02, 0.03), instances: row([-0.12, 0.05, 0.1], [0.12, 0.05, 0.1], 6), mat: "copper" }),
    ], { at: [-0.7, 0.97, 0.1], model: "M-TELEMETRY", explode: [0, 0.3, 0] }),
    group("BENCH.SENS", "Sensor-array boards", "Specialised sensor arrays under development (specialised sensor arrays).", [
      part("BENCH.SENS.PCB", "Sensor boards (×3)", "IMU, load and environmental sensor front-ends (representative).", { shape: box(0.12, 0.01, 0.09), instances: [[-0.15, 0, 0], [0, 0, 0], [0.15, 0, 0]], mat: "pcb", sensors: ["Acceleration", "Force", "Temperature", "Humidity"] }),
      part("BENCH.SENS.CHIPS", "Sensor ICs", "Measurement devices.", { shape: box(0.025, 0.006, 0.025), instances: [[-0.15, 0.008, 0], [0, 0.008, 0], [0.15, 0.008, 0]], mat: "plastic-dark" }),
    ], { at: [-0.1, 0.93, 0.25], explode: [0, 0.3, 0.2] }),
    group("BENCH.TLM", "Telemetry module", "Schema validation, quality flags, recording (telemetry modules).", [
      part("BENCH.TLM.ENCL", "Telemetry unit", "Recorder/forwarder.", { shape: box(0.22, 0.06, 0.16), mat: "brushed-steel" }),
      part("BENCH.TLM.LED", "Status LEDs", "Link and recording state.", { shape: box(0.01, 0.01, 0.01), instances: row([-0.08, 0.035, 0.08], [0.0, 0.035, 0.08], 4), mat: "led" }),
    ], { at: [0.45, 0.96, 0.15], model: "M-TELEMETRY" }),
    group("BENCH.WS", "Mission-control workstation", "Runs the mission control software against the models (virtual HIL).", [
      part("BENCH.WS.SCREEN", "Monitors (×2)", "Telemetry, events and model state.", { shape: box(0.6, 0.36, 0.03), instances: [[-0.33, 0.25, 0], [0.33, 0.25, 0]], mat: "screen" }),
      part("BENCH.WS.STAND", "Monitor stand", "Support.", { shape: box(0.06, 0.3, 0.06), at: [0, 0.07, 0.05], mat: "dark-anodised" }),
      part("BENCH.WS.KEYS", "Keyboard", "Input.", { shape: box(0.45, 0.02, 0.15), at: [0, -0.06, 0.3], mat: "plastic-dark" }),
    ], { at: [0.2, 1.0, -0.25], model: "M-SCENARIO" }),
    part("BENCH.HARNESS", "Test harness", "Connects boards to the gateway.", { shape: pipe([[-0.55, 0.96, 0.15], [-0.35, 0.96, 0.3], [-0.2, 0.95, 0.27]] as V3[], 0.006), mat: "copper" }),
    part("BENCH.PSU", "Bench power supply", "Powers devices under test.", { shape: box(0.25, 0.14, 0.3), at: [0.95, 0.99, 0.15], mat: "plastic-grey" }),
    part("BENCH.SCOPE", "Oscilloscope", "Signal inspection.", { shape: box(0.32, 0.18, 0.18), at: [0.95, 1.16, -0.2], mat: "plastic-grey" }),
    part("BENCH.CABLE", "Network uplink", "To the MCC network (planned segregation).", { shape: cyl(0.008, 1.0), at: [-1.0, 0.45, -0.4], mat: "plastic-dark" }),
    part("BENCH.RACK", "Shelf", "Spares.", { shape: box(2.2, 0.03, 0.3), at: [0, 1.55, -0.38], mat: "brushed-steel" }),
    part("BENCH.BINS", "Component bins", "Parts storage.", { shape: box(0.2, 0.12, 0.25), instances: row([-0.9, 1.63, -0.38], [0.9, 1.63, -0.38], 7), mat: "plastic-grey" }),
    part("BENCH.LAMP", "Task lamp", "Bench lighting.", { shape: cyl(0.06, 0.06), at: [-1.0, 1.3, 0.2], rot: ALONG_X, mat: "led" }),
  ]),
};
