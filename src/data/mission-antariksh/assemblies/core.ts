// The engineering development bench for the critical in-house subsystems (8a(e)): IoT gateway,
// sensor-array boards, telemetry module and the mission-control workstation, with a virtual HIL
// interface. Representative; no physical hardware is connected to this demonstrator.
import type { Assembly } from "./types";
import { ALONG_X, box, cyl, group, part, row } from "./build";
import { accelerometer, cable, d2, dinRail, loadCell, pcb, wiringDuct } from "./hardware";

export const BENCH: Assembly = {
  id: "engineering-bench",
  system: "iot-frameworks",
  name: "Engineering development bench — IoT, sensors, telemetry, mission control (representative)",
  view: { target: [0, 1.0, 0], distance: 3.6, az: 25, el: 30 },
  notes: ["Representative bench for hardware/software development and virtual HIL. No device is connected: every value in the demonstrator is SIMULATED or SYNTHETIC."],
  root: group("BENCH", "Engineering development bench", "Where IoT, sensor, telemetry and mission-control software is developed and tested against the models.", [
    part("BENCH.TABLE", "ESD workbench", "Work surface with ESD mat.", { shape: box(2.4, 0.05, 0.9), at: [0, 0.9, 0], mat: "plastic-dark" }),
    part("BENCH.LEGS", "Bench frame", "Supports.", { shape: box(0.06, 0.9, 0.8), instances: [[-1.15, 0.45, 0], [1.15, 0.45, 0]], mat: "brushed-steel" }),
    group("BENCH.GW", "IoT gateway", "Device identity, adapters, timestamping, edge buffering (IoT frameworks), built up on a DIN-rail test panel.", [
      part("BENCH.GW.PANEL", "DIN-rail test panel", "Galvanised plate carrying the gateway, I/O and network modules.", { shape: box(0.46, 0.32, 0.008), at: [0, 0.2, -0.15], mat: "galvanised", kind: "structure" }),
      part("BENCH.GW.FOOT", "Panel foot", "Stands the test panel on the bench.", { shape: box(0.46, 0.03, 0.14), at: [0, 0.015, -0.1], mat: "dark-anodised", kind: "structure" }),
      d2(dinRail("BENCH.GW.RAIL", [
        { kind: "psu", label: "DC power supply" },
        { kind: "controller", label: "IoT gateway controller" },
        { kind: "io", label: "Analogue input module" },
        { kind: "io", label: "Digital I/O module" },
        { kind: "switch", label: "Network switch" },
        { kind: "terminals", label: "Field terminals" },
      ], { at: [-0.2, 0.23, -0.146] })),
      d2(wiringDuct("BENCH.GW.DUCT", 0.42, 0.04, 0.05, { at: [-0.21, 0.08, -0.146] })),
      pcb("BENCH.GW.BOARD", "Gateway development board", "gateway", 0.16, 0.1, { at: [0, 0.012, 0.07] }),
      part("BENCH.GW.STANDOFFS", "Board standoffs", "Lift the development board off the ESD mat.", { shape: cyl(0.003, 0.012, undefined, 10), instances: [[-0.074, 0.006, 0.026], [0.074, 0.006, 0.026], [-0.074, 0.006, 0.114], [0.074, 0.006, 0.114]], mat: "brass", kind: "fastener", feature: true, detail: 3 }),
    ], { at: [-0.7, 0.925, 0.05], model: "M-TELEMETRY", explode: [0, 0.3, 0], kind: "electronics" }),
    group("BENCH.SENS", "Sensor-array boards", "Specialised sensor arrays under development (specialised sensor arrays), with the transducers they read.", [
      pcb("BENCH.SENS.IMU", "IMU front-end board", "sensor", 0.1, 0.07, { at: [-0.16, 0.012, 0] }),
      pcb("BENCH.SENS.LOAD", "Load-cell front-end board", "sensor", 0.1, 0.07, { at: [-0.03, 0.012, 0] }),
      pcb("BENCH.SENS.ENV", "Environmental sensor board", "sensor", 0.1, 0.07, { at: [0.1, 0.012, 0] }),
      d2(loadCell("BENCH.SENS.LC", "Load cell under test", 0.05, { at: [0.22, 0.032, 0], model: "M-OFFLOAD" })),
      d2(accelerometer("BENCH.SENS.ACC", "Accelerometer under test", { at: [0.22, 0, -0.08] })),
    ], { at: [-0.1, 0.925, 0.25], explode: [0, 0.3, 0.2], kind: "sensor", sensors: ["Acceleration", "Force", "Temperature", "Humidity"] }),
    group("BENCH.TLM", "Telemetry module", "Schema validation, quality flags, recording (telemetry modules).", [
      part("BENCH.TLM.ENCL", "Telemetry unit", "Recorder/forwarder.", { shape: box(0.22, 0.06, 0.16), mat: "brushed-steel", kind: "enclosure" }),
      part("BENCH.TLM.LED", "Status LEDs", "Link and recording state.", { shape: box(0.01, 0.01, 0.01), instances: row([-0.08, 0.035, 0.08], [0.0, 0.035, 0.08], 4), mat: "led", kind: "light" }),
      part("BENCH.TLM.PORTS", "Network and serial ports", "Links to the gateway and the MCC network.", { shape: box(0.014, 0.012, 0.004), instances: row([0.02, 0.0, 0.081], [0.09, 0.0, 0.081], 4), mat: "plastic-grey", kind: "fitting", feature: true, detail: 3 }),
    ], { at: [0.45, 0.96, 0.15], model: "M-TELEMETRY", kind: "electronics" }),
    group("BENCH.WS", "Mission-control workstation", "Runs the mission control software against the models (virtual HIL).", [
      part("BENCH.WS.SCREEN", "Monitors (×2)", "Telemetry, events and model state.", { shape: box(0.6, 0.36, 0.03), instances: [[-0.33, 0.25, 0], [0.33, 0.25, 0]], mat: "screen" }),
      part("BENCH.WS.STAND", "Monitor stand", "Support.", { shape: box(0.06, 0.3, 0.06), at: [0, 0.07, 0.05], mat: "dark-anodised" }),
      part("BENCH.WS.KEYS", "Keyboard", "Input.", { shape: box(0.45, 0.02, 0.15), at: [0, -0.06, 0.3], mat: "plastic-dark" }),
    ], { at: [0.2, 1.0, -0.25], model: "M-SCENARIO" }),
    cable("BENCH.HARNESS", "Test harness", [[-0.25, 0.94, 0.25], [-0.35, 0.94, 0.2], [-0.46, 0.94, 0.05], [-0.48, 1.0, -0.06], [-0.5, 1.1, -0.07]], "signal", "BENCH.SENS", "BENCH.GW", 0.005),
    cable("BENCH.LINK", "Gateway–telemetry link", [[-0.52, 1.12, -0.06], [-0.3, 0.94, 0.0], [0.2, 0.94, 0.1], [0.34, 0.96, 0.15]], "data", "BENCH.GW", "BENCH.TLM", 0.004),
    part("BENCH.PSU", "Bench power supply", "Powers devices under test.", { shape: box(0.25, 0.14, 0.3), at: [0.95, 0.99, 0.15], mat: "plastic-grey" }),
    part("BENCH.SCOPE", "Oscilloscope", "Signal inspection.", { shape: box(0.32, 0.18, 0.18), at: [0.95, 1.16, -0.2], mat: "plastic-grey" }),
    part("BENCH.CABLE", "Network uplink", "To the MCC network (planned segregation).", { shape: cyl(0.008, 1.0), at: [-1.0, 0.45, -0.4], mat: "plastic-dark" }),
    part("BENCH.RACK", "Shelf", "Spares.", { shape: box(2.2, 0.03, 0.3), at: [0, 1.55, -0.38], mat: "brushed-steel" }),
    part("BENCH.BINS", "Component bins", "Parts storage.", { shape: box(0.2, 0.12, 0.25), instances: row([-0.9, 1.63, -0.38], [0.9, 1.63, -0.38], 7), mat: "plastic-grey" }),
    part("BENCH.LAMP", "Task lamp", "Bench lighting.", { shape: cyl(0.06, 0.06), at: [-1.0, 1.3, 0.2], rot: ALONG_X, mat: "led" }),
  ]),
};
