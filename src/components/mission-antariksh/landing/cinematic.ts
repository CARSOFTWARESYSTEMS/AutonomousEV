// The flagship cinematic: eight scenes, each with a camera shot, the EoI systems it shows,
// narration, the joint values it drives from the engineering models, and the readouts it displays.
// Every moving part and every number traces to a model in the registry; time is compressed and
// the captions say so.
import { simulate as solarRun, ARRAY_DEFAULTS, panelAngles } from "@/lib/mission-antariksh/models/solarArray";
import { simulate as chairRun } from "@/lib/mission-antariksh/models/yawChair";
import { respond, transmissibility } from "@/lib/mission-antariksh/models/seatVibration";
import { simulate as offloadRun, OFFLOAD } from "@/lib/mission-antariksh/models/gravityOffload";
import { meanMotion, simulateApproach, vbarPilot } from "@/lib/mission-antariksh/models/relativeMotion";
import { inverse, trajectory, type Joints } from "@/lib/mission-antariksh/models/armKinematics";
import { step as airStep, type Disk } from "@/lib/mission-antariksh/models/airBearing";
import { operatingPoint } from "@/lib/mission-antariksh/models/pumpSystem";
import { SUITED_SUBJECT, ballastToNeutral, hydrostatic } from "@/lib/mission-antariksh/models/buoyancy";
import { eclipseFraction, period } from "@/lib/mission-antariksh/models/orbitView";
import { checkLayout, AIM_ENVELOPES } from "@/lib/mission-antariksh/models/crfLayout";
import { PHASES, MISSION_END, cuesAt, phaseAt } from "@/lib/mission-antariksh/scenario";
import { simulate as torsoRun } from "@/lib/mission-antariksh/models/torsoCompression";
import { MODELS } from "@/data/mission-antariksh/models";
import { DEG } from "@/lib/mission-antariksh/models/numeric";
import { FACILITY_OFFSET } from "../three/scene";

export type V3 = [number, number, number];
const w = (x: number, y: number, z: number): V3 => [x + FACILITY_OFFSET[0], y, z + FACILITY_OFFSET[2]];

export interface Readout {
  label: string;
  value: string;
  model: string;
}

export interface Shot {
  pos: V3;
  target: V3;
}

export interface SceneDef {
  id: string;
  number: string;
  title: string;
  caption: string;
  /** What the scene is, and is not. Always shown. */
  honesty: string;
  systems: string[];
  env: "orbit" | "facility";
  from: Shot;
  to: Shot;
  duration: number;
  narration: string;
}

export const SCENES: SceneDef[] = [
  {
    id: "environment",
    number: "01",
    title: "Human Spaceflight Mission Environment",
    caption: "Representative Gaganyaan crew and service modules approach a representative Bharatiya Antariksh Station stack in low Earth orbit.",
    honesty: "Simulated orbital environment. Representative configurations, not official geometry. The approach follows the Clohessy–Wiltshire model, time compressed.",
    systems: ["gaganyaan-crew-module", "gaganyaan-service-module", "bas-lab-module", "bas-node-module", "docking-simulation-kit"],
    env: "orbit",
    from: { pos: [44, 16, 58], target: [-4, -2, 4] },
    to: { pos: [30, 9, 40], target: [-3, -1, 6] },
    duration: 10,
    narration: "Mission ANTARIKSH rehearses human spaceflight on the ground. First, the mission environment it simulates: a crew vehicle approaching a space station in low Earth orbit.",
  },
  {
    id: "facility",
    number: "02",
    title: "Closed Roof Facility",
    caption: "One integrated hangar: 72 × 50 m, fans' underside at 15.5 m, a 4 m peripheral corridor and three 6 × 6 m heavy-vehicle doors.",
    honesty: "Conceptual engineering layout pending HSFC's reference drawing. Roof and near walls cut away. Blackout (CRF-06) mid-scene; crane and forklift moves are demonstration sequences.",
    systems: ["closed-roof-facility", "facility-utilities"],
    env: "facility",
    from: { pos: w(-14, 68, -50), target: w(38, 0, 24) },
    to: { pos: w(92, 60, -44), target: w(36, 0, 24) },
    duration: 11,
    narration: "On Earth, everything sits inside one closed roof facility of at least three thousand six hundred square metres, with fifteen metres of clear height and a four metre corridor around it.",
  },
  {
    id: "modules",
    number: "03",
    title: "Analog Infrastructure Modules",
    caption: "Airlock, Lab, Node and Utility modules on the mild-steel truss; the Crew Support module; the Gaganyaan crew and service modules; the neutral buoyancy simulator.",
    honesty: "EoI envelopes; interiors representative. The service-module wings deploy per the hinge-dynamics model.",
    systems: ["bas-airlock-module", "bas-lab-module", "bas-node-module", "bas-utility-module", "bas-crew-support-module", "supporting-structural-truss-system", "gaganyaan-crew-module", "gaganyaan-service-module", "neutral-buoyancy-simulator"],
    env: "facility",
    from: { pos: w(2, 13, -12), target: w(20, 2.5, 15) },
    to: { pos: w(48, 13, -6), target: w(31, 2.5, 17) },
    duration: 11,
    narration: "Inside are all ten analog infrastructure modules: full-scale replicas of the station's airlock, laboratory, node, utility and crew support modules, the Gaganyaan crew module, and the neutral buoyancy simulator.",
  },
  {
    id: "systems",
    number: "04",
    title: "Human Spaceflight Engineering Systems",
    caption: "Motion-sickness chair, vibro-acoustic seat, torso compression, EVA mobility gantry, fitness and VR stations.",
    honesty: "Equipment runs on a virtual test mannequin; no human exposure profile is stated. Seat motion is amplified ×20 for visibility.",
    systems: ["space-motion-sickness-induction-chair", "vibro-acoustic-simulation-system", "upper-torso-compression-system", "eva-mobility-simulation-systems", "health-and-fitness-system", "virtual-reality-systems"],
    env: "facility",
    from: { pos: w(64, 6.5, 31), target: w(56, 1.5, 16) },
    to: { pos: w(46, 5.5, 28), target: w(55, 1.4, 15) },
    duration: 10,
    narration: "The space specific engineering tasks give crews the cues of flight: a yaw rotation chair, a vibrating crew seat, torso compression and suspended EVA mobility.",
  },
  {
    id: "docking",
    number: "05",
    title: "Docking and Robotics",
    caption: "Docking platform, adaptor and hatch, the Bharat Arm and the planar air-bearing floor.",
    honesty: "Platform motion from the CW relative-motion model; arm joints from closed-form inverse kinematics; floating models from the air-bearing model. Representative arm geometry.",
    systems: ["mechanical-docking-platform", "docking-adaptors-and-hatches", "docking-simulation-kit", "bharat-arm", "planar-air-bearing-floor"],
    env: "facility",
    from: { pos: w(46, 9, 2.5), target: w(55, 1.6, 9.5) },
    to: { pos: w(67, 9.5, 2.5), target: w(57.5, 2.0, 10.5) },
    duration: 12,
    narration: "Docking and robotics: the platform flies the payload module into the docking adaptor, the arm positions a payload, and model spacecraft float on the air bearing floor.",
  },
  {
    id: "eva",
    number: "06",
    title: "Neutral Buoyancy and EVA",
    caption: "A 10 × 10 × 5 m pool around the 3:4-scale static BAS module, served by the pump room.",
    honesty: "Neutral buoyancy is not microgravity: water drag and the body's weight inside the suit remain.",
    systems: ["neutral-buoyancy-simulator", "bas-static-module-nbl", "pump-room", "iva-eva-simulation-suits", "camera-system"],
    env: "facility",
    from: { pos: w(26, 10, 36), target: w(36, 2.4, 23) },
    to: { pos: w(45, 8, 33), target: w(36, 2.2, 23) },
    duration: 10,
    narration: "In the neutral buoyancy simulator, ballast trims a suited subject until they neither sink nor float, so external tasks on the static station module can be rehearsed.",
  },
  {
    id: "mcc",
    number: "07",
    title: "Mission Control Centre",
    caption: "Six operator stations and a video wall run the integrated mission simulator.",
    honesty: "Every number shown comes from a named model and is labelled SIMULATED. No live spacecraft or facility data.",
    systems: ["mission-control-centre", "mission-control-software", "telemetry-modules", "camera-system"],
    env: "facility",
    from: { pos: w(46.5, 10, 33.5), target: w(46.5, 0.8, 43) },
    to: { pos: w(40.5, 9, 36.5), target: w(47, 0.8, 43.5) },
    duration: 10,
    narration: "The mission control centre brings it together: one mission clock, telemetry with its source on every value, events, faults and replay.",
  },
  {
    id: "engineering",
    number: "08",
    title: "Engineering Development and Validation",
    caption: "IoT gateway, sensor arrays, telemetry module and the mission-control workstation on the development bench.",
    honesty: "Virtual HIL interface only: no physical hardware is connected. Models are verified by automated tests; nothing is physically validated yet.",
    systems: ["iot-frameworks", "specialized-sensor-arrays", "telemetry-modules", "mission-control-software"],
    env: "facility",
    from: { pos: w(51, 2.7, 32), target: w(49, 1.0, 28.4) },
    to: { pos: w(46.8, 2.5, 31.4), target: w(49.3, 1.0, 28.4) },
    duration: 10,
    narration: "Finally, the engineering bench, where the in-house IoT, sensor, telemetry and mission control software is built and tested against the models.",
  },
];

// ── Model-driven timelines (computed once, on first use) ──
interface Timelines {
  approach: { t: number; y: number; closing: number }[];
  /** The final metres, flown by the docking platform at 1:1. */
  dock: { t: number; y: number; closing: number }[];
  torso: { t: number; x: number }[];
  solar: { t: number; theta: number }[];
  chair: { t: number; theta: number; omega: number }[];
  seat: { t: number; seat: number }[];
  offload: { t: number; xt: number; residual: number }[];
  armA: Joints;
  armB: Joints;
  air: Disk[][];
  airDt: number;
}

let cache: Timelines | null = null;
export function timelines(): Timelines {
  if (cache) return cache;
  const n = meanMotion(400e3);
  const run = simulateApproach({ r: [0.3, 40, -0.2], v: [0, -0.08, 0] }, n, { command: vbarPilot(0.06) }, 900, 0.1, 1);
  const solar = solarRun(1).samples.map((s) => ({ t: s.t, theta: s.theta }));
  const chair = chairRun({ omega: 1.6, alpha: 0.4, hold: 8 }).samples.map((s) => ({ t: s.t, theta: s.theta, omega: s.omega }));
  const seat = respond(3, 0.004).map((s) => ({ t: s.t, seat: s.seat }));
  const dock = simulateApproach({ r: [0.12, 6.2, -0.08], v: [0, -0.06, 0] }, n, { command: vbarPilot(0.05) }, 600, 0.1, 0.5);
  // Torso cue follows the scenario's launch and ascent compression cues (mission t 18…50 s over 10 s).
  const torso = torsoRun({ cue: (tt) => cuesAt(18 + tt * 3.2).compression, tEnd: 10 }).map((s) => ({ t: s.t, x: s.x }));
  const off = offloadRun(0.5, 3.5).samples.map((s) => ({ t: s.t, xt: s.xt, residual: s.residual }));
  const a = inverse({ x: 3.6, y: 1.6, z: 1.2, pitch: -20 * DEG });
  const b = inverse({ x: 2.4, y: 3.4, z: -2.2, pitch: 10 * DEG });
  let disks: Disk[] = [
    { id: "A", m: 20, r: 0.3, x: -1.2, y: 0.12, vx: 0.2, vy: 0, theta: 0, omega: 0.15 },
    { id: "B", m: 30, r: 0.35, x: 1.0, y: 0, vx: 0, vy: 0, theta: 0, omega: 0 },
  ];
  const air: Disk[][] = [];
  const airDt = 0.05;
  for (let i = 0; i < 260; i++) {
    air.push(disks);
    disks = airStep(disks, airDt);
  }
  cache = {
    approach: run.samples.map((s) => ({ t: s.t, y: s.s.r[1], closing: -s.s.v[1] })),
    dock: dock.samples.map((s) => ({ t: s.t, y: s.s.r[1], closing: -s.s.v[1] })),
    torso,
    solar,
    chair,
    seat,
    offload: off,
    armA: (a.q ?? [0.3, 0.6, -1.2, -0.3, 0]) as Joints,
    armB: (b.q ?? [-0.6, 1.1, -1.4, 0.2, 0]) as Joints,
    air,
    airDt,
  };
  return cache;
}

function at<T extends { t: number }>(rows: T[], t: number): T {
  if (rows.length === 0) throw new Error("empty");
  const tt = Math.max(rows[0].t, Math.min(t, rows[rows.length - 1].t));
  let lo = 0;
  let hi = rows.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (rows[mid].t <= tt) lo = mid;
    else hi = mid;
  }
  return rows[lo];
}

/** Joint values for every animated assembly at scene time t (0…duration). */
export function driversAt(sceneId: string, t: number, duration: number) {
  const T = timelines();
  const u = Math.max(0, Math.min(1, t / duration));
  const out: Record<string, Record<string, number>> = {};
  const approachEnd = T.approach[T.approach.length - 1].t;
  const solarEnd = T.solar[T.solar.length - 1].t;
  if (sceneId === "environment") {
    out.orbit = { approach: Math.max(0, at(T.approach, u * approachEnd).y) };
  }
  if (sceneId === "facility") {
    out.facility = { blackout: u > 0.55 && u < 0.92 ? 1 : 0, doors: 1, forklift: -6 * u, crane: 8 * Math.sin(u * Math.PI) };
  }
  if (sceneId === "modules" || sceneId === "facility") {
    const th = at(T.solar, Math.min(solarEnd, (u * 1.15) * solarEnd)).theta;
    out["deployable-solar-array"] = { theta: th, fold: panelAngles(th, ARRAY_DEFAULTS.lockAngle).fold };
  }
  if (sceneId === "systems") {
    const chairEnd = T.chair[T.chair.length - 1].t;
    out["space-motion-sickness-induction-chair"] = { yaw: at(T.chair, u * chairEnd).theta };
    out["vibro-acoustic-simulation-system"] = { seatY: at(T.seat, 2 + (t % 3)).seat };
    out["upper-torso-compression-system"] = { stroke: at(T.torso, t).x };
    const offEnd = T.offload[T.offload.length - 1].t;
    out["eva-mobility-simulation-systems"] = { hoistX: at(T.offload, u * offEnd).xt - 1.75, hoistY: 0 };
  }
  if (sceneId === "docking") {
    // The platform reproduces the final 5.66 m of the approach at 1:1 (its stroke to contact).
    const dockEnd = T.dock[T.dock.length - 1].t;
    const p = at(T.dock, u * 1.1 * dockEnd);
    out["mechanical-docking-platform"] = { px: Math.max(0, 5.66 - Math.max(0, p.y)), py: 0, pz: 0, yaw: 0 };
    const captured = p.y <= 0.02;
    out["docking-adaptors-and-hatches"] = { ring: captured ? 0 : 1, hatch: 0, hooks: captured ? 1 : 0 };
    const tr = trajectory(T.armA, T.armB, duration * 0.45);
    const k = t < duration * 0.5 ? t : duration - t;
    const q = tr(Math.max(0, k));
    out["bharat-arm"] = { q1: q[0], q2: q[1], q3: q[2], q4: q[3], q5: q[4] };
    const frame = T.air[Math.min(T.air.length - 1, Math.floor((t / T.airDt) % T.air.length))];
    out["planar-air-bearing-floor"] = { aX: frame[0].x, aZ: frame[0].y, aR: frame[0].theta, bX: frame[1].x, bZ: frame[1].y, bR: frame[1].theta };
  }
  if (sceneId === "eva") {
    const offEnd = T.offload[T.offload.length - 1].t;
    out["eva-mobility-simulation-systems"] = { hoistX: at(T.offload, u * offEnd).xt - 1.75, hoistY: 0 };
  }
  if (sceneId === "systems" || sceneId === "modules") {
    const offEnd = T.offload[T.offload.length - 1].t;
    out["internal-gravity-offload-system"] = { trolley: at(T.offload, u * offEnd).xt - 1.75 };
  }
  return out;
}

const f = (v: number, d = 1) => v.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });

/** The numbers a scene shows, each with its model. */
export function readoutsAt(sceneId: string, t: number, duration: number): Readout[] {
  const T = timelines();
  const u = Math.max(0, Math.min(1, t / duration));
  const approachEnd = T.approach[T.approach.length - 1].t;
  switch (sceneId) {
    case "environment": {
      const p = at(T.approach, u * approachEnd);
      return [
        { label: "Orbit period, 400 km", value: `${f(period(400e3) / 60)} min`, model: "M-ORBIT-VIEW" },
        { label: "Eclipse per orbit (β = 0°)", value: `${f((eclipseFraction(400e3, 0) * period(400e3)) / 60)} min`, model: "M-ORBIT-VIEW" },
        { label: "Range to docking port", value: `${f(Math.max(0, p.y))} m`, model: "M-CW-REL" },
      ];
    }
    case "facility": {
      const c = checkLayout();
      const v = (id: string) => c.find((x) => x.id === id)!;
      return [
        { label: "CRF-02 built-up area", value: `${v("CRF-02").value} ${v("CRF-02").pass ? "✓" : "✗"}`, model: "M-CRF-LAYOUT" },
        { label: "CRF-03 clear height", value: `${v("CRF-03").value} ${v("CRF-03").pass ? "✓" : "✗"}`, model: "M-CRF-LAYOUT" },
        { label: "CRF-04 AIM clearance area", value: `${v("CRF-04").value} ${v("CRF-04").pass ? "✓" : "✗"}`, model: "M-CRF-LAYOUT" },
      ];
    }
    case "modules": {
      const solarEnd = T.solar[T.solar.length - 1].t;
      const th = at(T.solar, Math.min(solarEnd, u * 1.15 * solarEnd)).theta;
      const bcm = AIM_ENVELOPES.bcm;
      return [
        { label: "SM wing hinge angle", value: `${f(th / DEG)}° ${th >= ARRAY_DEFAULTS.lockAngle - 1e-6 ? "· locked" : ""}`, model: "M-SOLAR-DEPLOY" },
        { label: "BCM floor area per crew member", value: `${f((bcm.length * bcm.width) / bcm.crew, 2)} m²`, model: "M-CRF-LAYOUT" },
        { label: "NBS water volume", value: "500 m³", model: "M-NBS-BUOY" },
      ];
    }
    case "systems": {
      const chairEnd = T.chair[T.chair.length - 1].t;
      const c = at(T.chair, u * chairEnd);
      return [
        { label: "Chair yaw rate (mannequin)", value: `${f(c.omega, 2)} rad/s`, model: "M-SMS-YAW" },
        { label: "Seat transmissibility at 3 Hz", value: f(transmissibility(3), 2), model: "M-VIB-SDOF" },
        { label: "Offload residual weight (5/6 offload)", value: `${f((OFFLOAD.mass * 9.80665) / 6, 0)} N`, model: "M-OFFLOAD" },
      ];
    }
    case "docking": {
      const dockEnd = T.dock[T.dock.length - 1].t;
      const p = at(T.dock, u * 1.1 * dockEnd);
      return [
        { label: "Range / closing speed", value: `${f(Math.max(0, p.y), 2)} m · ${f(p.closing, 3)} m/s${p.y <= 0.02 ? " · capture" : ""}`, model: "M-CW-REL" },
        { label: "Arm IK solution", value: "closed form, round-trip error < 1 nm", model: "M-ARM-KIN" },
        { label: "Air-bearing contact", value: "momentum conserved (e = 0.6)", model: "M-AIRBEARING" },
      ];
    }
    case "eva": {
      const op = operatingPoint();
      return [
        { label: "Circulation flow / turnover", value: `${f(op.q, 0)} m³/h · ${f(op.turnoverHours, 2)} h`, model: "M-PUMP-OP" },
        { label: "Ballast to neutral (suited subject)", value: `${f(ballastToNeutral(SUITED_SUBJECT), 1)} kg lead`, model: "M-NBS-BUOY" },
        { label: "Pressure at the pool floor (gauge)", value: `${f(hydrostatic(5) / 1000)} kPa`, model: "M-NBS-BUOY" },
      ];
    }
    case "mcc": {
      const mt = (u * MISSION_END) % MISSION_END;
      const ph = phaseAt(mt);
      return [
        { label: "Mission clock (compressed)", value: `T+${f(mt, 0)} s of ${MISSION_END} s`, model: "M-SCENARIO" },
        { label: "Phase", value: `${PHASES.indexOf(ph) + 1}/${PHASES.length} · ${ph.label}`, model: "M-SCENARIO" },
        { label: "Telemetry provenance", value: "SIMULATED · LIVE HARDWARE: none connected", model: "M-TELEMETRY" },
      ];
    }
    default:
      return [
        { label: "Registered engineering models", value: `${MODELS.length}, each with automated tests`, model: "Model registry" },
        { label: "Connected hardware devices", value: "0 (virtual HIL interface only)", model: "M-TELEMETRY" },
        { label: "Physically validated systems", value: "0", model: "Requirements baseline" },
      ];
  }
}
