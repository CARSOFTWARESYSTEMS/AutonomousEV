// The flagship cinematic: ten scenes, facility first, each with a camera shot, the EoI systems it shows,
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
import { PUMP_DEFAULTS, gaugeAngle, operatingPoint } from "@/lib/mission-antariksh/models/pumpSystem";
import { SUITED_SUBJECT, ballastToNeutral, hydrostatic } from "@/lib/mission-antariksh/models/buoyancy";
import { eclipseFraction, period } from "@/lib/mission-antariksh/models/orbitView";
import { checkLayout, AIM_ENVELOPES } from "@/lib/mission-antariksh/models/crfLayout";
import { analyse } from "@/lib/mission-antariksh/models/trussBeam";
import { PHASES, MISSION_END, cuesAt, phaseAt } from "@/lib/mission-antariksh/scenario";
import { simulate as torsoRun } from "@/lib/mission-antariksh/models/torsoCompression";
import { MODELS } from "@/data/mission-antariksh/models";
import { DEG } from "@/lib/mission-antariksh/models/numeric";
import { FACILITY_OFFSET } from "../three/frame";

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

/** The four authoritative EoI categories the scenes are grouped under (the stage's top navigation). */
export type SceneGroup = "CRF" | "AIM" | "SsET" | "SI";

/**
 * The anchored label of a scene: the hardware the shot is about, its requirement ID and one
 * engineering value (fixed from the EoI, or a live readout of the scene's model). `subject` names
 * the part the panel's "Inspect in the lab" link opens in the research workspace.
 */
export interface Callout {
  req: string;
  name: string;
  value?: string;
  /** Index into the scene's readouts for a live, model-driven value. */
  readout?: number;
  at: V3;
  subject?: string;
}

export interface SceneDef {
  id: string;
  group: SceneGroup;
  callout: Callout;
  number: string;
  title: string;
  caption: string;
  /** What the scene is, and is not. Always shown. */
  honesty: string;
  systems: string[];
  env: "orbit" | "facility";
  /** Shells drawn transparent so internal hardware shows (the "inside" scene). */
  xray?: boolean;
  /** A section box (facility frame, metres) whose contents are cut away, revealing interiors. */
  section?: { min: V3; max: V3 };
  /**
   * Highest hardware detail level drawn for assemblies that are not the scene's subjects
   * (decision HD5). Defaults to 1 (bodies and main construction) in every scene, which the H6
   * draw-call measurements required; set 2 only where a neighbour sits close to the camera.
   * Subjects (`inShot`) draw their construction (detail 2); the picked part's assembly draws in
   * full, fasteners included.
   */
  detail?: 1 | 2;
  /**
   * Subjects in shot; defaults to `systems`. Set it when a listed system is part of the scene's
   * story but out of shot (its hardware would only feed the shadow pass).
   */
  inShot?: string[];
  /** The shot for the open cutaway model (the mission simulator page frames its phases with it). */
  from: Shot;
  to: Shot;
  /**
   * The hero's shot inside the closed hall (facility scenes). `bounds` (facility frame) keeps the
   * camera inside when narrow frames pull it back; the lens widens instead. Defaults to the hall.
   */
  interior?: { from: Shot; to: Shot; bounds?: { min: V3; max: V3 }; /** Lens (vertical degrees); 36 by default. */ fov?: number };
  duration: number;
  narration: string;
}

/** The hall's interior, inset from the walls and below the ventilation fans (facility frame). */
export const HALL_BOUNDS: { min: V3; max: V3 } = { min: [0.8, 0.5, 0.6], max: [71.2, 14.8, 49.4] };

export const SCENES: SceneDef[] = [
  {
    id: "facility",
    group: "CRF",
    callout: { req: "CRF-02", name: "Closed Roof Facility", readout: 0, at: w(36, 0.4, 25) },
    number: "01",
    title: "Closed Roof Facility",
    caption: "The terrestrial engineering facility: one 72 × 50 m hangar, 15 m clear height, a 4 m peripheral corridor and three 6 × 6 m heavy-vehicle doors.",
    honesty: "Conceptual engineering layout pending the agency's reference drawing. Gallery, platforms, ducts, signage and workshop equipment are representative set dressing. Blackout (CRF-06) mid-scene; crane and forklift moves are demonstration sequences.",
    systems: ["closed-roof-facility", "facility-utilities"],
    env: "facility",
    from: { pos: w(-22, 56, -52), target: w(36, 0, 24) },
    to: { pos: w(84, 36, -30), target: w(38, 1, 22) },
    // A high corner of the hall over the docking bay, drifting left across the whole floor to the
    // flag and banner on the back wall.
    interior: { from: { pos: w(70.4, 12.4, 1.4), target: w(32, 2.6, 26) }, to: { pos: w(61, 13.6, 1.2), target: w(27, 2.2, 25) }, fov: 44 },
    duration: 12,
    narration: "Mission ANTARIKSH rehearses human spaceflight on the ground, inside one closed roof facility of at least three thousand six hundred square metres, with fifteen metres of clear height.",
  },
  {
    id: "gaganyaan",
    group: "AIM",
    callout: { req: "AIM-01", name: "Gaganyaan Crew Module", value: "3.0 m Ø × 3.0 m · 1:1", at: w(36, 4.55, 10), subject: "CM" },
    number: "02",
    title: "Gaganyaan Crew & Service Modules",
    caption: "The 3 m crew module stands on its 2.75 m service module; the service-module wings deploy and lock.",
    honesty: "EoI envelopes (AIM-01, AIM-02); shape, hatch, thrusters and interior are representative, not official geometry. Wing motion follows the hinge-dynamics model.",
    systems: ["gaganyaan-crew-module", "gaganyaan-service-module", "deployable-solar-array"],
    env: "facility",
    from: { pos: w(46, 6.8, -1.5), target: w(36, 2.6, 10) },
    to: { pos: w(40.5, 4.4, 2.6), target: w(36, 2.9, 10) },
    interior: { from: { pos: w(45, 6.2, 1.4), target: w(36, 2.6, 10) }, to: { pos: w(40.5, 4.0, 3.2), target: w(36, 2.9, 10) } },
    duration: 10,
    narration: "A full-scale Gaganyaan crew module stands on its service module, with a ladder for crew ingress. The service module's solar wings deploy and lock.",
  },
  {
    id: "station",
    group: "AIM",
    callout: { req: "AIM-04", name: "BAS Laboratory Module", value: "4 m Ø × 8.6 m", at: w(15.3, 5.3, 12), subject: "BLM" },
    number: "03",
    title: "BAS Station Modules",
    caption: "Airlock, Lab, Node and Utility modules on the mild-steel truss, with the Crew Support module alongside.",
    honesty: "EoI envelopes (AIM-03 to AIM-07, AIM-10); shield panels, handrails, berthing rings and grapple fixtures are representative.",
    systems: ["bas-airlock-module", "bas-lab-module", "bas-node-module", "bas-utility-module", "bas-crew-support-module", "supporting-structural-truss-system"],
    env: "facility",
    from: { pos: w(0, 12.5, -9), target: w(15, 3.0, 12) },
    to: { pos: w(32, 10.5, -7.5), target: w(20, 3.2, 13) },
    // A dolly along the front corridor, above the platform rail.
    interior: { from: { pos: w(4.5, 8.6, 1.0), target: w(14, 3.0, 12) }, to: { pos: w(31, 7.6, 1.2), target: w(21, 3.2, 13) }, fov: 46 },
    duration: 11,
    narration: "Full-scale replicas of the station's airlock, laboratory, node, utility and crew support modules sit on a reconfigurable mild-steel truss.",
  },
  {
    id: "inside",
    group: "AIM",
    callout: { req: "SsET 06", name: "Internal Gravity Offload", readout: 0, at: w(15.3, 4.9, 12), subject: "IGO" },
    number: "04",
    title: "Inside the Modules",
    caption: "A section through the Lab and Utility modules: racks, deck, handrails, ring frames and the gravity-offload trolley tracking a crew member along its ceiling rail.",
    honesty: "Interiors are representative (RFP-AIM-05). Trolley motion from the gravity-offload model; no payloads are specified by the EoI.",
    systems: ["bas-lab-module", "internal-gravity-offload-system", "bas-utility-module"],
    env: "facility",
    section: { min: [9.6, 0.35, 3], max: [30, 6.5, 12] },
    from: { pos: w(11.5, 5.2, 2.6), target: w(14.6, 2.9, 12) },
    to: { pos: w(19.5, 4.8, 3.2), target: w(17, 2.9, 12) },
    duration: 9,
    narration: "Inside, laboratory racks line the module, and a ceiling-rail trolley carries five sixths of a crew member's weight as they move.",
  },
  {
    id: "docking",
    group: "SsET",
    callout: { req: "SsET 05", name: "Docking Adaptor and Hatch", readout: 0, at: w(56.9, 2.35, 8.75), subject: "DAH" },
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
    id: "orbit",
    group: "SsET",
    callout: { req: "SsET 04", name: "Docking simulation · orbital context", readout: 2, at: [-3, 0.6, 3.2] },
    number: "06",
    title: "Orbital Context",
    caption: "The approach the docking platform reproduces: a representative crew vehicle closing on a representative station stack in low Earth orbit.",
    honesty: "Synchronised simulation context, not the facility's location. Representative configurations; the approach follows the Clohessy–Wiltshire model, time compressed.",
    systems: ["gaganyaan-crew-module", "gaganyaan-service-module", "bas-lab-module", "bas-node-module", "docking-simulation-kit"],
    env: "orbit",
    from: { pos: [34, 13, 44], target: [-4, -1, 4] },
    to: { pos: [23, 7, 30], target: [-3, -0.5, 6] },
    duration: 10,
    narration: "The same approach, as the simulation sees it in orbit: the crew vehicle closes on the station along the V-bar at a few centimetres per second.",
  },
  {
    id: "crew",
    group: "SsET",
    callout: { req: "SsET 09", name: "Motion Sickness Induction Chair", readout: 0, at: w(54, 2.1, 14.5), subject: "SMS" },
    number: "07",
    title: "Crew Training Systems",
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
    id: "eva",
    group: "AIM",
    callout: { req: "AIM-08", name: "Neutral Buoyancy Simulator", value: "10 × 10 × 5 m deep", at: w(36, 1.4, 23) },
    number: "08",
    title: "Neutral Buoyancy and EVA",
    caption: "A 10 × 10 × 5 m pool around the 3:4-scale static BAS module, served by the pump room.",
    honesty: "Neutral buoyancy is not microgravity: water drag and the body's weight inside the suit remain.",
    systems: ["neutral-buoyancy-simulator", "bas-static-module-nbl", "pump-room", "iva-eva-simulation-suits", "camera-system"],
    // The pump room serves the pool but stays out of shot for the whole camera move.
    inShot: ["neutral-buoyancy-simulator", "bas-static-module-nbl", "iva-eva-simulation-suits", "camera-system"],
    env: "facility",
    from: { pos: w(27, 13.5, 35), target: w(36, 2.2, 23) },
    to: { pos: w(46, 11.5, 33.5), target: w(36, 2.0, 23) },
    duration: 10,
    narration: "In the neutral buoyancy simulator, ballast trims a suited subject until they neither sink nor float, so external tasks on the static station module can be rehearsed.",
  },
  {
    id: "mcc",
    group: "SI",
    callout: { req: "SI-01", name: "Mission Control Centre", value: "45 m² · six operator stations", at: w(46.5, 2.7, 42.75), subject: "MCC" },
    number: "09",
    title: "Mission Control Centre",
    caption: "Six operator stations and a video wall run the integrated mission simulator.",
    honesty: "Every number shown comes from a named model and is labelled SIMULATED. No live spacecraft or facility data.",
    systems: ["mission-control-centre", "mission-control-software", "telemetry-modules", "camera-system"],
    env: "facility",
    from: { pos: w(46.5, 10, 33.5), target: w(46.5, 0.8, 43) },
    to: { pos: w(40.5, 9, 36.5), target: w(47, 0.8, 43.5) },
    // Inside the room, from behind the back row of consoles towards the video wall.
    interior: { from: { pos: w(43.6, 3.25, 39.9), target: w(47.2, 1.2, 45.4) }, to: { pos: w(49.4, 3.15, 40.0), target: w(45.8, 1.2, 45.4) }, bounds: { min: [43.2, 0.4, 39.7], max: [49.8, 3.5, 45.7] }, fov: 58 },
    duration: 9,
    narration: "The mission control centre brings it together: one mission clock, telemetry with its source on every value, events, faults and replay.",
  },
  {
    id: "overview",
    group: "CRF",
    callout: { req: "Appendix", name: "43 numbered entries mapped", value: "10 CRF · 10 AIM · 7 SI · 16 SsET", at: w(36, 6, 25) },
    number: "10",
    title: "One Integrated Facility",
    caption: "Every system in place, built and tested against its models on the engineering bench: IoT gateway, sensor arrays, telemetry and mission-control software.",
    honesty: "Virtual HIL interface only: no physical hardware is connected. Models are verified by automated tests; nothing is physically validated yet. Hall fit-out beyond the EoI systems is representative.",
    systems: ["closed-roof-facility", "iot-frameworks", "specialized-sensor-arrays", "telemetry-modules", "mission-control-software"],
    env: "facility",
    from: { pos: w(98, 44, -28), target: w(36, 0, 25) },
    to: { pos: w(28, 66, -50), target: w(36, 0, 24) },
    // A high crane move along the back of the hall, over the support rooms, looking back across it.
    interior: { from: { pos: w(70.4, 11.8, 44.2), target: w(32, 2.0, 14) }, to: { pos: w(52, 12.4, 44.8), target: w(28, 2.0, 16) }, fov: 42, bounds: { min: [0.8, 0.5, 0.6], max: [71.2, 12.6, 46.2] } },
    duration: 11,
    narration: "One integrated facility, every system in place, and the in-house software that ties it together, built and tested against the engineering models.",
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
  if (sceneId === "orbit") {
    out.orbit = { approach: Math.max(0, at(T.approach, u * approachEnd).y) };
  }
  if (sceneId === "facility") {
    out.facility = { blackout: u > 0.55 && u < 0.88 ? 1 : 0, doors: 1, forklift: -6 * u, crane: 8 * Math.sin(u * Math.PI) };
  }
  if (sceneId === "gaganyaan") {
    const th = at(T.solar, Math.min(solarEnd, u * 1.15 * solarEnd)).theta;
    out["deployable-solar-array"] = { theta: th, fold: panelAngles(th, ARRAY_DEFAULTS.lockAngle).fold };
  } else {
    // Elsewhere the wings rest deployed and locked (the model's end state).
    const th = T.solar[T.solar.length - 1].theta;
    out["deployable-solar-array"] = { theta: th, fold: panelAngles(th, ARRAY_DEFAULTS.lockAngle).fold };
  }
  if (sceneId === "crew") {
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
  if (sceneId === "inside" || sceneId === "station" || sceneId === "crew") {
    const offEnd = T.offload[T.offload.length - 1].t;
    out["internal-gravity-offload-system"] = { trolley: at(T.offload, u * offEnd).xt - 1.75 };
  }
  // SI-07: the discharge gauges read the M-PUMP-OP duty head. In the facility blackout (CRF-06)
  // the pumps trip and the gauges fall back to the static head.
  const tripped = sceneId === "facility" && u > 0.55 && u < 0.88;
  out["pump-room"] = { gauge: gaugeAngle(tripped ? PUMP_DEFAULTS.Hstatic : operatingPoint().h) };
  return out;
}

const f = (v: number, d = 1) => v.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });

/** The numbers a scene shows, each with its model. */
export function readoutsAt(sceneId: string, t: number, duration: number): Readout[] {
  const T = timelines();
  const u = Math.max(0, Math.min(1, t / duration));
  const approachEnd = T.approach[T.approach.length - 1].t;
  switch (sceneId) {
    case "orbit": {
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
    case "gaganyaan": {
      const solarEnd = T.solar[T.solar.length - 1].t;
      const th = at(T.solar, Math.min(solarEnd, u * 1.15 * solarEnd)).theta;
      return [
        { label: "SM wing hinge angle", value: `${f(th / DEG)}° ${th >= ARRAY_DEFAULTS.lockAngle - 1e-6 ? "· locked" : ""}`, model: "M-SOLAR-DEPLOY" },
        { label: "Crew module envelope", value: "3.0 m Ø × 3.0 m", model: "EoI AIM-01" },
        { label: "Service module envelope", value: "2.75 m Ø × 1.8 m", model: "EoI AIM-02" },
      ];
    }
    case "station": {
      const bcm = AIM_ENVELOPES.bcm;
      const beam = analyse();
      return [
        { label: "BCM floor area per crew member", value: `${f((bcm.length * bcm.width) / bcm.crew, 2)} m²`, model: "M-CRF-LAYOUT" },
        { label: "Truss bearer deflection / limit", value: `${f(beam.maxDeflection * 1000, 2)} mm / ${f(beam.limitDeflection * 1000, 1)} mm`, model: "M-SSTS-BEAM" },
        { label: "Bearer stress utilisation", value: `${f(beam.utilisation * 100, 0)} %`, model: "M-SSTS-BEAM" },
      ];
    }
    case "inside": {
      const offEnd = T.offload[T.offload.length - 1].t;
      const o = at(T.offload, u * offEnd);
      return [
        { label: "Offload residual weight (5/6 offload)", value: `${f(Math.max(0, o.residual), 0)} N`, model: "M-OFFLOAD" },
        { label: "Trolley position on the rail", value: `${f(o.xt, 2)} m`, model: "M-OFFLOAD" },
        { label: "Interior arrangement", value: "Representative (RFP-AIM-05)", model: "Requirements baseline" },
      ];
    }
    case "crew": {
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
