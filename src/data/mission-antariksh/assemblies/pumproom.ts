// SI-07 Pump Room at component level (H2): duty/standby end-suction pump sets on fabricated
// baseplates, valved suction and discharge pipework on supports, instruments, the sand filter,
// the control panel with its DIN-rail fit-out, and the motor supply cables on ladder tray.
// Room frame: origin at the floor centre of the 5 m × 10 m room (door on the −z wall). The pool
// suction and return lines leave through a floor trench near that wall, towards the pool.
// Pipe sizes, flange series and fasteners are standard series ("estimate"); the arrangement is
// representative. No pump rating, pressure or flow is stated: the EoI gives none (decision HD7).
import { ALONG_X, box, cyl, group, part, sphere, torus } from "./build";
import { boltCircle, cable, cableTray, d2, dinRail, enclosure, eStop, fasteners, flowMeter, motor, motorShaftHeight, pipeRun, pipeSupport, PN16, pressureGauge, shaftGuard, coupling, valve, wiringDuct } from "./hardware";
import type { PartNode, V3 } from "./types";

/** Motor frame diameter and length, motor pedestal height, baseplate top. */
const MOTOR_D = 0.28;
const MOTOR_L = 0.5;
const BASE_TOP = 0.12;
const PEDESTAL = 0.05;
/** Shaft centre height above the floor (motor on its pedestal; the pump is set to match). */
export const SHAFT_H = BASE_TOP + PEDESTAL + motorShaftHeight(MOTOR_D);
/** Pump-set positions (baseplate centre) in the room. */
const SET_X = -1.0;
const SETS: { id: string; z: number; label: string }[] = [
  { id: "PUMP.P1", z: -2.5, label: "Circulation pump P-1 (duty)" },
  { id: "PUMP.P2", z: -0.5, label: "Circulation pump P-2 (standby)" },
];
/** Volute centre along the shaft (set frame) and its radius. */
const VOLUTE_X = 0.39;
const VOLUTE_R = 0.19;
/** The discharge nozzle is offset from the shaft plane (tangential outlet). */
const NOZZLE_Z = 0.09;
const SUCTION_FACE_X = SET_X + VOLUTE_X + 0.211;
const RISER_X = SET_X + VOLUTE_X;
const HEADER_Y = 1.9;
const SUCTION_HEADER_X = 0.2;
const FILTER: V3 = [1.2, 1.1, 2.6];
const FILTER_R = 0.8;

/** Insert points either side of each corner so the swept cable bends tightly instead of bulging. */
function tight(points: V3[], r = 0.12): V3[] {
  const out: V3[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [p, c, n] = [points[i - 1], points[i], points[i + 1]];
    const toward = (a: V3, b: V3, d: number): V3 => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
      const k = Math.min(d, L / 2) / L;
      return [b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k, b[2] + (a[2] - b[2]) * k];
    };
    out.push(toward(p, c, r), c, toward(n, c, r));
  }
  out.push(points[points.length - 1]);
  return out;
}

/** One end-suction pump set in its own frame: shaft along +X at SHAFT_H, baseplate centred on the origin. */
function pumpSet(id: string, z: number, label: string): PartNode {
  const H = SHAFT_H;
  const motorX = -0.42;
  const shaftTip = motorX + MOTOR_L * 0.53 + MOTOR_L * 0.08;
  const couplingX = shaftTip + 0.07;
  const frameStart = couplingX + 0.07;
  const frameEnd = VOLUTE_X - 0.09;
  const suction = PN16[125];
  const discharge = PN16[100];
  return group(id, label, "Circulates NBS water through the filter (duty/standby).", [
    group(`${id}.BASE`, "Baseplate", "Fabricated steel baseplate common to motor and pump, grouted and anchored.", [
      part(`${id}.BASE.PLATE`, "Base frame", "Channel-section frame with machined pads.", { shape: box(1.5, BASE_TOP, 0.62), at: [0, BASE_TOP / 2, 0], mat: "machine-paint", kind: "structure" }),
      part(`${id}.BASE.DRIP`, "Drip lip", "Collects seal leakage to the drain connection.", { shape: box(1.52, 0.02, 0.64), at: [0, BASE_TOP + 0.002, 0], mat: "machine-paint", kind: "structure", detail: 2 }),
      fasteners(`${id}.BASE.ANCHORS`, [[-0.68, BASE_TOP + 0.002, -0.24], [0.68, BASE_TOP + 0.002, -0.24], [-0.68, BASE_TOP + 0.002, 0.24], [0.68, BASE_TOP + 0.002, 0.24]], "M16", "y", false, "galvanised"),
      part(`${id}.BASE.PEDESTAL`, "Motor pedestal", "Raises the motor to the pump shaft height; shimmed for alignment.", { shape: box(0.44, PEDESTAL, 0.5), at: [motorX, BASE_TOP + PEDESTAL / 2, 0], mat: "machine-paint", kind: "structure" }),
    ], { kind: "structure" }),
    {
      ...motor(`${id}.MOTOR`, "Electric motor", MOTOR_D, MOTOR_L, { at: [motorX, H, 0], fn: "Drives the pump (totally enclosed, fan cooled)." }),
      interfaces: [{ kind: "Electrical", direction: "in", to: "facility-utilities", note: "Supply from the pump control panel" }],
      failures: ["Overload trip", "Bearing wear"],
    },
    coupling(`${id}.COUPLING`, 0.11, 0.14, { at: [couplingX, H, 0] }),
    d2(shaftGuard(`${id}.GUARD`, 0.11, 0.2, [couplingX, H, 0])),
    group(`${id}.FRAME`, "Bearing frame", "Carries the pump shaft on two rolling bearings (back pull-out construction).", [
      part(`${id}.FRAME.BODY`, "Bearing housing", "Oil-lubricated bearing housing.", { shape: cyl(0.075, frameEnd - frameStart, undefined, 32), at: [(frameStart + frameEnd) / 2, H, 0], rot: ALONG_X, mat: "cast-iron", kind: "bearing" }),
      d2(part(`${id}.FRAME.FOOT`, "Frame foot", "Supports the bearing frame on the baseplate.", { shape: box(0.12, H - 0.075 - BASE_TOP, 0.2), at: [(frameStart + frameEnd) / 2, BASE_TOP + (H - 0.075 - BASE_TOP) / 2, 0], mat: "cast-iron", kind: "structure" })),
      part(`${id}.FRAME.OILER`, "Constant-level oiler", "Keeps the bearing oil level.", { shape: cyl(0.02, 0.06, undefined, 16), at: [(frameStart + frameEnd) / 2, H + 0.1, 0.03], mat: "glass", feature: true, detail: 3, kind: "fitting" }),
    ], { kind: "bearing" }),
    part(`${id}.SHAFT`, "Shaft and seals", "Carries the impeller; mechanical seal at the casing (internal).", { shape: cyl(0.025, VOLUTE_X - couplingX, undefined, 20), at: [(couplingX + VOLUTE_X) / 2, H, 0], rot: ALONG_X, mat: "stainless", internal: true, kind: "mechanism", failures: ["Seal leak"], maintenance: "Seal inspection per schedule." }),
    group(`${id}.CASING`, "Volute casing", "Converts the impeller's velocity into pressure; back cover, nozzles and casing bolts.", [
      part(`${id}.CASING.VOLUTE`, "Volute", "Spiral casing (cast iron).", { shape: cyl(VOLUTE_R, 0.14, undefined, 48), rot: ALONG_X, mat: "cast-iron", kind: "valve" }),
      d2(part(`${id}.CASING.COVER`, "Casing cover", "Back cover carrying the seal chamber.", { shape: cyl(VOLUTE_R * 0.9, 0.03, undefined, 48), at: [-0.085, 0, 0], rot: ALONG_X, mat: "cast-iron", kind: "structure" })),
      boltCircle(`${id}.CASING.BOLTS`, VOLUTE_R * 0.8, 8, "M12", "x", -0.1, true),
      d2(part(`${id}.CASING.FOOT`, "Casing foot", "Supports the casing on the baseplate.", { shape: box(0.12, H - VOLUTE_R - BASE_TOP + 0.02, 0.18), at: [0, -(H - BASE_TOP) / 2 - VOLUTE_R / 2 + 0.01, 0], mat: "cast-iron", kind: "structure" })),
      d2(group(`${id}.SUCTION`, "Suction nozzle", "Axial suction branch with its PN16 flange.", [
        part(`${id}.SUCTION.NECK`, "Suction neck", "Axial inlet.", { shape: cyl(0.065, 0.12, undefined, 32), at: [0.13, 0, 0], rot: ALONG_X, mat: "cast-iron", kind: "fitting" }),
        d2(part(`${id}.SUCTION.FLANGE`, "Suction flange", "DN125 PN16 flange.", { shape: cyl(suction.D / 2, suction.t, undefined, 40), at: [0.2, 0, 0], rot: ALONG_X, mat: "cast-iron", kind: "fitting" })),
        boltCircle(`${id}.SUCTION.BOLTS`, suction.K / 2, suction.n, suction.bolt, "x", 0.211),
      ], { kind: "fitting", source: "estimate" })),
      d2(group(`${id}.DISCHARGE`, "Discharge nozzle", "Tangential outlet with its PN16 flange.", [
        part(`${id}.DISCHARGE.NECK`, "Discharge neck", "Tangential outlet.", { shape: cyl(0.055, 0.2, undefined, 32), at: [0, 0.2, 0], mat: "cast-iron", kind: "fitting" }),
        d2(part(`${id}.DISCHARGE.FLANGE`, "Discharge flange", "DN100 PN16 flange.", { shape: cyl(discharge.D / 2, discharge.t, undefined, 40), at: [0, 0.31, 0], mat: "cast-iron", kind: "fitting" })),
        boltCircle(`${id}.DISCHARGE.BOLTS`, discharge.K / 2, discharge.n, discharge.bolt, "y", 0.32),
      ], { at: [0, 0, NOZZLE_Z], kind: "fitting", source: "estimate" })),
      part(`${id}.IMPELLER`, "Impeller", "Adds energy to the water (internal).", { shape: cyl(0.13, 0.05, undefined, 32), rot: ALONG_X, mat: "brass", internal: true, kind: "mechanism", failures: ["Wear reduces head"] }),
      part(`${id}.CASING.SEAL`, "Mechanical seal", "Seals the shaft where it enters the casing (internal).", { shape: cyl(0.045, 0.04, undefined, 24), at: [-0.06, 0, 0], rot: ALONG_X, mat: "stainless", internal: true, kind: "seal" }),
    ], { at: [VOLUTE_X, H, 0], kind: "valve", model: "M-PUMP-OP" }),
  ], {
    at: [SET_X, 0, z],
    kind: "mechanism",
    specs: [
      { label: "Arrangement", value: "End-suction, back pull-out, on a common baseplate", source: "representative" },
      { label: "Connections", value: "DN125 suction, DN100 discharge, PN16", source: "estimate" },
      { label: "Duty", value: "Duty/standby pair; operating point from M-PUMP-OP", source: "assumption" },
    ],
  });
}

const zOf = (z: number) => z + NOZZLE_Z;

function pipework(): PartNode[] {
  const s125 = PN16[125].od;
  const s150 = PN16[150].od;
  const s100 = PN16[100].od;
  const H = SHAFT_H;
  return [
    group("PUMP.HEADERS", "Suction and discharge headers", "Pipework between pool, pumps and filter.", [
      pipeRun("PUMP.HEADERS.SUCTION", "Suction header", "Draws water from the pool to both pumps (DN150).", [[SUCTION_HEADER_X, -0.4, -4.2], [SUCTION_HEADER_X, H, -4.2], [SUCTION_HEADER_X, H, 0.05]], s150, "machine-paint", { specs: [{ label: "Size", value: "DN150", source: "representative" }] }),
      part("PUMP.HEADERS.SUCTION.CAP", "Blind flange", "Closes the end of the suction header.", { shape: cyl(PN16[150].D / 2, 0.022, undefined, 40), at: [SUCTION_HEADER_X, H, 0.06], rot: [Math.PI / 2, 0, 0], mat: "cast-iron", kind: "fitting", detail: 2 }),
      ...SETS.map((s) => pipeRun(`PUMP.HEADERS.${s.id.slice(5)}S`, `Suction branch ${s.id.slice(5)}`, "Header to pump suction (DN125).", [[SUCTION_FACE_X + 0.012, H, s.z], [SUCTION_HEADER_X, H, s.z]], s125, "machine-paint")),
      ...SETS.map((s) => pipeRun(`PUMP.HEADERS.${s.id.slice(5)}D`, `Discharge riser ${s.id.slice(5)}`, "Pump discharge to the discharge header (DN100).", [[RISER_X, H + 0.33, zOf(s.z)], [RISER_X, HEADER_Y, zOf(s.z)]], s100, "machine-paint")),
      pipeRun("PUMP.HEADERS.DISCHARGE", "Discharge header", "Carries both pumps' discharge to the sand filter (DN125).", [[RISER_X, HEADER_Y, -3.1], [RISER_X, HEADER_Y, FILTER[2]], [FILTER[0] - FILTER_R - 0.08, HEADER_Y, FILTER[2]]], s125, "machine-paint"),
      pipeRun("PUMP.HEADERS.RETURN", "Filtered-water return", "Returns filtered water to the pool (DN125).", [[FILTER[0], 0.4, FILTER[2] - FILTER_R - 0.06], [FILTER[0], 0.4, -4.6], [FILTER[0], -0.4, -4.6]], s125, "machine-paint"),
      ...[-3.4, -1.5].map((z, i) => d2(pipeSupport(`PUMP.HEADERS.SUP${i + 1}`, [SUCTION_HEADER_X, 0, z], s150, H))),
      ...[-1.5, 0.6].map((z, i) => d2(pipeSupport(`PUMP.HEADERS.SUP${i + 3}`, [RISER_X, 0, z], s125, HEADER_Y))),
      ...[-3.5, -1.0].map((z, i) => d2(pipeSupport(`PUMP.HEADERS.SUP${i + 5}`, [FILTER[0], 0, z], s125, 0.4))),
    ], { kind: "pipe", interfaces: [{ kind: "Fluid", direction: "both", to: "neutral-buoyancy-simulator" }], specs: [{ label: "Material and finish", value: "Painted carbon-steel pipe, PN16 flanged joints", source: "representative" }] }),
    group("PUMP.VALVES", "Isolation and check valves", "Isolate each pump and stop reverse flow through the standby pump.", [
      ...SETS.map((s) => valve(`PUMP.VALVES.${s.id.slice(5)}S`, `Suction isolating valve ${s.id.slice(5)}`, 125, "gate", { at: [(SUCTION_FACE_X + SUCTION_HEADER_X) / 2 + 0.02, H, s.z], fn: "Isolates the pump suction for maintenance." })),
      ...SETS.map((s) => valve(`PUMP.VALVES.${s.id.slice(5)}C`, `Discharge check valve ${s.id.slice(5)}`, 100, "check", { at: [RISER_X, H + 0.62, zOf(s.z)], rot: [0, 0, Math.PI / 2], fn: "Stops reverse flow through the idle pump." })),
      ...SETS.map((s) => valve(`PUMP.VALVES.${s.id.slice(5)}D`, `Discharge isolating valve ${s.id.slice(5)}`, 100, "gate", { at: [RISER_X, H + 1.0, zOf(s.z)], rot: [0, 0, -Math.PI / 2], fn: "Isolates the pump discharge for maintenance." })),
    ], { kind: "valve" }),
    d2(group("PUMP.GAUGES", "Pressure gauges and flow meter", "Discharge pressure and flow measurement.", [
      ...SETS.map((s) =>
        group(`PUMP.GAUGES.${s.id.slice(5)}`, `Discharge gauge ${s.id.slice(5)}`, "Local discharge pressure.", [
          part(`PUMP.GAUGES.${s.id.slice(5)}.STUB`, "Gauge tapping", "Tapping with isolating cock.", { shape: cyl(0.01, 0.12, undefined, 12), at: [0.06 + s100 / 2, 0, 0], rot: ALONG_X, mat: "stainless", kind: "fitting", detail: 2 }),
          pressureGauge(`PUMP.GAUGES.${s.id.slice(5)}.G`, "Pressure gauge", 0.1, { at: [0.12 + s100 / 2, 0.06, 0], rot: [0, Math.PI / 2, 0], driver: "gauge", model: "M-PUMP-OP" }),
        ], { at: [RISER_X, H + 1.38, zOf(s.z)], kind: "sensor" }),
      ),
      flowMeter("PUMP.GAUGES.FLOW", "Discharge flow meter", 125, { at: [RISER_X, HEADER_Y, 1.3], rot: [0, Math.PI / 2, 0] }),
    ], { kind: "sensor", sensors: ["Discharge pressure", "Flow"], interfaces: [{ kind: "Data", direction: "out", to: "specialized-sensor-arrays" }] })),
  ];
}

function filterVessel(): PartNode {
  return part("PUMP.FILTER", "Sand filter vessel", "Removes suspended solids from the NBS water.", {
    shape: cyl(FILTER_R, 2.2, undefined, 48),
    at: FILTER,
    mat: "plastic-grey",
    model: "M-PUMP-OP",
    kind: "valve",
    sensors: ["Filter ΔP"],
    failures: ["Clogging (raises system resistance)"],
    maintenance: "Backwash on ΔP alarm.",
    children: [
      part("PUMP.FILTER.MANWAY", "Top manway", "Access for media replacement.", { shape: cyl(0.22, 0.08, undefined, 32), at: [0, 1.1 + FILTER_R + 0.02, 0], mat: "plastic-dark", kind: "panel", detail: 2 }),
      d2(part("PUMP.FILTER.INLET", "Inlet nozzle", "Header connection (DN125).", { shape: cyl(PN16[125].D / 2, 0.08, undefined, 40), at: [-FILTER_R - 0.04, HEADER_Y - FILTER[1], 0], rot: ALONG_X, mat: "cast-iron", kind: "fitting" })),
      d2(part("PUMP.FILTER.OUTLET", "Outlet nozzle", "Return connection (DN125).", { shape: cyl(PN16[125].D / 2, 0.08, undefined, 40), at: [0, 0.4 - FILTER[1], -FILTER_R - 0.04], rot: [Math.PI / 2, 0, 0], mat: "cast-iron", kind: "fitting" })),
      d2(pressureGauge("PUMP.FILTER.GIN", "Filter inlet gauge", 0.1, { at: [0.3, 0.45, -0.775], rot: [0, Math.PI, 0] })),
      d2(pressureGauge("PUMP.FILTER.GOUT", "Filter outlet gauge", 0.1, { at: [-0.3, 0.45, -0.775], rot: [0, Math.PI, 0] })),
    ],
  });
}

function controlPanel(): PartNode {
  const W = 1.0;
  const Hp = 1.8;
  const D = 0.4;
  const plate = -D / 2 + 0.034;
  const panel = enclosure("PUMP.PANEL", "Pump control panel", "Duty/standby sequencing, motor starters and alarms.", W, Hp, D, {
    at: [1.9, 0, -4.2],
    plinth: 0.1,
    louvres: true,
    window: true,
    glands: 4,
    inside: [
      dinRail("PUMP.PANEL.RAIL1", [
        { kind: "mcb", label: "Incoming isolator" },
        { kind: "mcb", label: "P-1 motor circuit breaker" },
        { kind: "mcb", label: "P-2 motor circuit breaker" },
        { kind: "contactor", label: "P-1 contactor" },
        { kind: "relay", label: "P-1 overload relay" },
        { kind: "contactor", label: "P-2 contactor" },
        { kind: "relay", label: "P-2 overload relay" },
        { kind: "psu", label: "Control power supply (DC)" },
        { kind: "controller", label: "Duty/standby controller" },
        { kind: "io", label: "Analogue input module" },
      ], { at: [-0.44, 1.45, plate] }),
      wiringDuct("PUMP.PANEL.DUCT", 0.88, 0.04, 0.06, { at: [-0.44, 1.26, plate] }),
      dinRail("PUMP.PANEL.RAIL2", [
        { kind: "terminals", label: "Motor terminals" },
        { kind: "terminals", label: "Instrument terminals" },
        { kind: "terminals", label: "Alarm terminals" },
        { kind: "switch", label: "Network switch" },
      ], { at: [-0.44, 1.05, plate] }),
    ],
  });
  return {
    ...panel,
    interfaces: [{ kind: "Data", direction: "out", to: "iot-frameworks" }],
    specs: [{ label: "Function", value: "Duty/standby changeover on trip or schedule; filter ΔP alarm", source: "representative" }],
    children: [...(panel.children ?? []), d2(eStop("PUMP.PANEL.ESTOP", "Emergency stop", { at: [0.32, 1.42, D / 2 + 0.022] }))],
  };
}

function cabling(): PartNode[] {
  const trayY = 2.8;
  const cableY = trayY + 0.03;
  const panelTop: V3 = [1.72, 1.9, -4.26];
  return [
    d2(cableTray("PUMP.TRAY1", 3.0, 0.3, { at: [1.75, trayY, -4.3], rot: [0, Math.PI, 0], hangers: 3 })),
    d2(cableTray("PUMP.TRAY2", 3.75, 0.3, { at: [-1.4, trayY, -4.15], rot: [0, -Math.PI / 2, 0], hangers: 3 })),
    ...SETS.map((s, i) => {
      const x = SET_X - 0.42 + MOTOR_L * 0.05;
      const top = SHAFT_H + MOTOR_D / 2 + MOTOR_D * 0.19 + 0.006;
      const lane = -1.4 + (i === 0 ? -0.05 : 0.05);
      return cable(`PUMP.CABLE.${s.id.slice(5)}`, `Motor supply cable ${s.id.slice(5)}`, tight([panelTop.map((v, k) => (k === 0 ? v - i * 0.06 : v)) as V3, [panelTop[0] - i * 0.06, cableY, panelTop[2]], [lane, cableY, panelTop[2]], [lane, cableY, s.z], [x, cableY, s.z], [x, top, s.z]]), "power", "PUMP.PANEL", `${s.id}.MOTOR`, 0.012);
    }),
  ];
}

/** The equipment inside the pump room shell. */
export function pumpRoomContent(): PartNode[] {
  return [
    ...SETS.map((s) => pumpSet(s.id, s.z, s.label)),
    ...pipework(),
    filterVessel(),
    part("PUMP.FILTERDOME", "Filter dome", "Top of the vessel.", { shape: sphere(FILTER_R, 0.5), at: [FILTER[0], FILTER[1] + 1.1, FILTER[2]], mat: "plastic-grey", kind: "structure" }),
    controlPanel(),
    ...cabling(),
    part("PUMP.SUPPLY", "General water supply tank", "Facility water supply (EoI: general water supply).", {
      shape: cyl(0.7, 1.8, undefined, 40),
      at: [-1.4, 0.9, 3.6],
      mat: "white-paint",
      kind: "structure",
      children: [
        part("PUMP.SUPPLY.LID", "Inspection lid", "Access to the tank.", { shape: cyl(0.25, 0.04, undefined, 32), at: [0, 0.92, 0], mat: "plastic-dark", kind: "panel", detail: 2 }),
        part("PUMP.SUPPLY.LEVEL", "Level indicator", "Sight tube showing the water level.", { shape: cyl(0.015, 1.4, undefined, 12), at: [0.72, 0, 0], mat: "glass", kind: "sensor", detail: 2 }),
        part("PUMP.SUPPLY.BAND", "Hoop bands", "Stiffen the tank shell.", { shape: torus(0.705, 0.012), instances: [[0, -0.45, 0], [0, 0.45, 0]], rot: [Math.PI / 2, 0, 0], mat: "galvanised", feature: true, detail: 3, kind: "structure" }),
      ],
    }),
  ];
}
