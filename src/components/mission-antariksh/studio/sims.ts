// Simulation definitions for the Engineering Studio: editable parameters → a run of the tested
// model → time series, joint drivers for the 3D assembly, readouts and events. Every number the
// Studio shows is computed here from src/lib/mission-antariksh; nothing is keyframed or random.
import { ARM, forward, interlock, inverse, trajectory, type Joints } from "@/lib/mission-antariksh/models/armKinematics";
import { ARRAY_DEFAULTS, panelAngles, simulate as solarRun } from "@/lib/mission-antariksh/models/solarArray";
import { CAPTURE, meanMotion, simulateApproach, vbarPilot } from "@/lib/mission-antariksh/models/relativeMotion";
import { advance, advanceDock, airlockPermissive, command, dock, dockPermissive, hatch, onContact, type Hatch } from "@/lib/mission-antariksh/models/hatchMechanism";
import { SUITED_SUBJECT, anchoringLoad, ballastToNeutral, hydrostatic, netBuoyancy, poolVolume, riseOrSink, terminalVelocity, withBallast } from "@/lib/mission-antariksh/models/buoyancy";
import { PUMP_DEFAULTS, fillHours, gaugeAngle, operatingPoint, pumpCurve, systemCurve } from "@/lib/mission-antariksh/models/pumpSystem";
import { BEAM, LIMITS, analyse } from "@/lib/mission-antariksh/models/trussBeam";
import { CHAIR, simulate as chairRun, stopTimeAnalytic } from "@/lib/mission-antariksh/models/yawChair";
import { SEAT, peakFrequency, respond, transmissibility } from "@/lib/mission-antariksh/models/seatVibration";
import { betaCritical, eclipseFraction, orbitTimeline } from "@/lib/mission-antariksh/models/orbitView";
import { OFFLOAD, simulate as offloadRun } from "@/lib/mission-antariksh/models/gravityOffload";
import { FLOOR, kinetic, momentum, step as airStep, type Disk } from "@/lib/mission-antariksh/models/airBearing";
import { TORSO, simulate as torsoRun } from "@/lib/mission-antariksh/models/torsoCompression";
import { fov, footprint, inView, MODULE_CAMERA } from "@/lib/mission-antariksh/models/cameraCoverage";
import { checkLayout, crewQuartersFit } from "@/lib/mission-antariksh/models/crfLayout";
import { Recorder, sensor, type Channel, type Sample } from "@/lib/mission-antariksh/telemetry";
import { FAULTS, MISSION_END, PHASES, cuesAt, eventsUntil, phaseAt, campaignPlan } from "@/lib/mission-antariksh/scenario";
import { DEG, G0 } from "@/lib/mission-antariksh/models/numeric";

export interface Param {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
  /** Shown beside the control: why this parameter matters. */
  note?: string;
}

export interface Series {
  name: string;
  unit: string;
  points: { t: number; v: number }[];
  limit?: number;
}

export interface Readout {
  label: string;
  value: string;
  model: string;
  tone?: "ok" | "warn" | "bad";
}

export interface Run {
  duration: number;
  /** x-axis label of the series (time unless stated). */
  xLabel?: string;
  series: Series[];
  driversAt: (t: number) => Record<string, number>;
  readouts: (t: number) => Readout[];
  events: { t: number; text: string; tone?: "warn" | "bad" | "ok" }[];
  /** Static result table (layout checks). */
  table?: { head: string[]; rows: string[][] };
}

export interface SimDef {
  model: string;
  title: string;
  /** What the run demonstrates, in one line. */
  what: string;
  params: Param[];
  run: (p: Record<string, number>) => Run;
  /** Optional discrete options (e.g. a fault toggle). */
  toggles?: { key: string; label: string }[];
}

const f = (v: number, d = 2) => (Number.isFinite(v) ? v.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d }) : "—");
const lookup = <T extends { t: number }>(rows: T[], t: number): T => {
  let lo = 0;
  let hi = rows.length - 1;
  if (t <= rows[0].t) return rows[0];
  if (t >= rows[hi].t) return rows[hi];
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (rows[m].t <= t) lo = m;
    else hi = m;
  }
  return rows[lo];
};

const ARM_SIM: SimDef = {
  model: "M-ARM-KIN",
  title: "Payload positioning to a berthing pose",
  what: "Closed-form IK to a target, a quintic joint-space move, and the keep-out interlock.",
  params: [
    { key: "x", label: "Target x", unit: "m", min: -4, max: 5, step: 0.1, value: 3.2 },
    { key: "y", label: "Target height y", unit: "m", min: 0, max: 5.5, step: 0.1, value: 3.0 },
    { key: "z", label: "Target z", unit: "m", min: -4, max: 4, step: 0.1, value: -1.6 },
    { key: "pitch", label: "Tool pitch", unit: "°", min: -90, max: 60, step: 1, value: -10 },
    { key: "duration", label: "Move duration", unit: "s", min: 2, max: 30, step: 1, value: 10 },
    { key: "keepout", label: "Keep-out sphere radius", unit: "m", min: 0, max: 1.5, step: 0.05, value: 0.6, note: "A module volume the arm must not enter (protective interlock)." },
  ],
  run: (p) => {
    const q0: Joints = [0.3, 0.9, -1.5, -0.6, 0];
    const ik = inverse({ x: p.x, y: p.y, z: p.z, pitch: p.pitch * DEG });
    const q1 = (ik.ok ? ik.q : q0) as Joints;
    const tr = trajectory(q0, q1, p.duration);
    const zones = [{ id: "module", centre: { x: 2.6, y: 2.4, z: 1.8 }, radius: p.keepout }];
    const series: Series[] = [0, 1, 2, 3].map((j) => ({ name: `q${j + 1}`, unit: "°", points: [] as { t: number; v: number }[] }));
    const clearance: Series = { name: "Interlock clearance", unit: "m", points: [], limit: 0.25 };
    const events: Run["events"] = [];
    let tripped = -1;
    for (let i = 0; i <= 100; i++) {
      const t = (p.duration * i) / 100;
      const q = tr(t);
      q.slice(0, 4).forEach((v, j) => series[j].points.push({ t, v: v / DEG }));
      const il = interlock(q, zones);
      clearance.points.push({ t, v: Math.max(-1, Math.min(3, il.clearance)) });
      if (il.tripped && tripped < 0) {
        tripped = t;
        events.push({ t, text: `Interlock: ${f(il.clearance)} m from the keep-out volume — motion stopped`, tone: "bad" });
      }
    }
    if (!ik.ok) events.unshift({ t: 0, text: ik.reason === "unreachable" ? "Target unreachable: outside the representative workspace" : `Target needs joint ${(ik.joint ?? 0) + 1} beyond its limit`, tone: "warn" });
    else events.unshift({ t: 0, text: "IK solved (elbow-up); quintic move starts at rest", tone: "ok" });
    const stopAt = tripped >= 0 ? tripped : Infinity;
    return {
      duration: p.duration,
      series: [...series, clearance],
      events,
      driversAt: (t) => {
        const q = tr(Math.min(t, stopAt));
        return { q1: q[0], q2: q[1], q3: q[2], q4: q[3], q5: q[4] };
      },
      readouts: (t) => {
        const q = tr(Math.min(t, stopAt));
        const fk = forward(q);
        return [
          { label: "Tool position", value: `${f(fk.tool.x)}, ${f(fk.tool.y)}, ${f(fk.tool.z)} m`, model: "M-ARM-KIN" },
          { label: "Joints q1…q4", value: q.slice(0, 4).map((v) => `${f(v / DEG, 1)}°`).join(" · "), model: "M-ARM-KIN" },
          { label: "IK", value: ik.ok ? "solved" : ik.reason === "unreachable" ? "unreachable" : `joint ${(ik.joint ?? 0) + 1} limit`, model: "M-ARM-KIN", tone: ik.ok ? "ok" : "warn" },
          { label: "Interlock", value: t >= stopAt ? "TRIPPED — stopped" : "clear", model: "M-ARM-KIN", tone: t >= stopAt ? "bad" : "ok" },
          { label: "Max reach (representative)", value: `${f(ARM.l1 + ARM.l2 + ARM.l3)} m`, model: "M-ARM-KIN" },
        ];
      },
    };
  },
};

const SOLAR_SIM: SimDef = {
  model: "M-SOLAR-DEPLOY",
  title: "Wing deployment and lock-in",
  what: "Hinge dynamics through the gearbox to lock-in at 90°, or a jam caught by stall detection.",
  params: [
    { key: "omega", label: "Commanded hinge speed", unit: "°/s", min: 1, max: 8, step: 0.1, value: Math.round((ARRAY_DEFAULTS.omegaCmd / DEG) * 10) / 10 },
    { key: "tauMax", label: "Motor torque limit", unit: "N·m", min: 0.1, max: 1, step: 0.01, value: ARRAY_DEFAULTS.tauMax },
    { key: "tauF", label: "Hinge friction", unit: "N·m", min: 0, max: 20, step: 0.5, value: ARRAY_DEFAULTS.tauF },
    { key: "jam", label: "Jam at angle (0 = no jam)", unit: "°", min: 0, max: 85, step: 1, value: 0, note: "Fault injection: the hinge seizes at this angle." },
  ],
  run: (p) => {
    const params = { ...ARRAY_DEFAULTS, omegaCmd: p.omega * DEG, tauMax: p.tauMax, tauF: p.tauF };
    const r = solarRun(1, params, p.jam > 0 ? { jamAt: p.jam * DEG } : {}, 90);
    const s = r.samples;
    const duration = s[s.length - 1].t;
    const events: Run["events"] = [];
    if (r.lockTime !== null) events.push({ t: r.lockTime, text: `Locked at 90° after ${f(r.lockTime, 1)} s`, tone: "ok" });
    if (r.stallTime !== null) events.push({ t: r.stallTime, text: `Stall detected at ${f(lookup(s, r.stallTime).theta / DEG, 1)}° — drive stopped`, tone: "bad" });
    if (r.lockTime === null && r.stallTime === null) events.push({ t: duration, text: "Did not lock within 90 s: torque too low for the friction", tone: "warn" });
    return {
      duration,
      series: [
        { name: "Hinge angle θ", unit: "°", points: s.map((x) => ({ t: x.t, v: x.theta / DEG })), limit: 90 },
        { name: "Hinge torque", unit: "N·m", points: s.map((x) => ({ t: x.t, v: x.tauHinge })) },
      ],
      events,
      driversAt: (t) => {
        const th = lookup(s, t).theta;
        return { theta: th, fold: panelAngles(th).fold };
      },
      readouts: (t) => {
        const x = lookup(s, t);
        return [
          { label: "Hinge angle", value: `${f(x.theta / DEG, 1)}°`, model: "M-SOLAR-DEPLOY" },
          { label: "Hinge rate", value: `${f(x.omega / DEG, 2)} °/s`, model: "M-SOLAR-DEPLOY" },
          { label: "Hinge torque", value: `${f(x.tauHinge, 1)} N·m`, model: "M-SOLAR-DEPLOY" },
          { label: "State", value: x.state, model: "M-SOLAR-DEPLOY", tone: x.state === "stalled" ? "bad" : x.state === "locked" ? "ok" : undefined },
          { label: "Peak hinge torque", value: `${f(r.peakHingeTorque, 1)} N·m`, model: "M-SOLAR-DEPLOY" },
        ];
      },
    };
  },
};

const CW_SIM: SimDef = {
  model: "M-CW-REL",
  title: "Final approach along V-bar to capture",
  what: "CW relative motion with a closing-speed pilot; capture envelope check; optional range-sensor dropout.",
  params: [
    { key: "range", label: "Start range (V-bar)", unit: "m", min: 3, max: 60, step: 1, value: 20 },
    { key: "radial", label: "Radial offset", unit: "m", min: -1, max: 1, step: 0.01, value: 0.3 },
    { key: "cross", label: "Cross-track offset", unit: "m", min: -1, max: 1, step: 0.01, value: -0.2 },
    { key: "closing", label: "Target closing speed", unit: "m/s", min: 0.01, max: 0.3, step: 0.005, value: 0.06, note: `Capture needs ${CAPTURE.closingMin}–${CAPTURE.closingMax} m/s and ≤ ${CAPTURE.lateral} m lateral (representative).` },
    { key: "gain", label: "Pilot gain", unit: "1/s", min: 0.005, max: 0.2, step: 0.005, value: 0.05 },
    { key: "dropout", label: "Range-sensor dropout length", unit: "s", min: 0, max: 60, step: 5, value: 0 },
  ],
  run: (p) => {
    const n = meanMotion(400e3);
    const drop: [number, number][] = p.dropout > 0 ? [[20, 20 + p.dropout]] : [];
    const r = simulateApproach({ r: [p.radial, p.range, p.cross], v: [0, -p.closing, 0] }, n, { command: vbarPilot(p.closing, p.gain), dropouts: drop }, 1800, 0.1, 0.5);
    const s = r.samples;
    const duration = s[s.length - 1].t;
    const events: Run["events"] = drop.length ? [{ t: drop[0][0], text: `Range sensor UNAVAILABLE for ${p.dropout} s`, tone: "warn" }] : [];
    events.push(r.check.contact ? { t: r.t, text: r.check.capture ? `Contact: capture (lateral ${f(r.check.lateral, 3)} m, closing ${f(r.check.closing, 3)} m/s)` : `Contact: capture refused — ${r.check.reason}`, tone: r.check.capture ? "ok" : "bad" } : { t: duration, text: "No contact within 30 min", tone: "warn" });
    return {
      duration,
      series: [
        { name: "Range", unit: "m", points: s.map((x) => ({ t: x.t, v: x.range })) },
        { name: "Lateral offset", unit: "m", points: s.map((x) => ({ t: x.t, v: Math.hypot(x.s.r[0], x.s.r[2]) })), limit: CAPTURE.lateral },
        { name: "Closing speed", unit: "m/s", points: s.map((x) => ({ t: x.t, v: -x.s.v[1] })), limit: CAPTURE.closingMax },
      ],
      events,
      driversAt: (t) => {
        const x = lookup(s, t);
        return { px: Math.max(0, 5.66 - Math.max(0, x.s.r[1])), pz: Math.max(-0.5, Math.min(0.5, x.s.r[2])), py: Math.max(-0.5, Math.min(0.5, x.s.r[0])), yaw: 0, thcX: Math.max(-0.4, Math.min(0.4, x.s.v[1] * 3)), rhcY: 0 };
      },
      readouts: (t) => {
        const x = lookup(s, t);
        return [
          { label: "Range", value: x.sensorValid ? `${f(x.range, 2)} m` : "UNAVAILABLE", model: "M-CW-REL", tone: x.sensorValid ? undefined : "warn" },
          { label: "Range rate", value: x.sensorValid ? `${f(x.rangeRate, 3)} m/s` : "UNAVAILABLE", model: "M-CW-REL", tone: x.sensorValid ? undefined : "warn" },
          { label: "Radial / cross-track", value: `${f(x.s.r[0], 3)} / ${f(x.s.r[2], 3)} m`, model: "M-CW-REL" },
          { label: "Mean motion (400 km)", value: `${f(n * 1000, 4)} × 10⁻³ rad/s`, model: "M-CW-REL" },
          { label: "Result", value: r.check.contact ? (r.check.capture ? "capture" : `refused: ${r.check.reason}`) : "in approach", model: "M-CW-REL", tone: r.check.contact ? (r.check.capture ? "ok" : "bad") : undefined },
        ];
      },
    };
  },
};

const HATCH_SIM: SimDef = {
  model: "M-HATCH",
  title: "Capture, hard latch and hatch opening",
  what: "Docking capture sequence, then the hatch may unlatch and open only when hard-latched; airlock interlock; latch jam.",
  params: [{ key: "jam", label: "Inject latch jam (0/1)", unit: "", min: 0, max: 1, step: 1, value: 0, note: "Fault: the hatch latch seizes half-way." }],
  run: (p) => {
    const dt = 0.1;
    let d = onContact(dock(), true);
    let h: Hatch = hatch("adaptor hatch", p.jam ? "unlatching" : undefined);
    let outer: Hatch = hatch("outer");
    const rows: { t: number; dock: string; hooks: number; hatch: string; open: number; latch: number; outerRefused: boolean }[] = [];
    const events: Run["events"] = [{ t: 0, text: "Contact: capture permitted (from the CW check)", tone: "ok" }];
    let opened = false;
    let refusedOuter = false;
    for (let i = 0; i <= 400; i++) {
      const t = i * dt;
      const prev = d.state;
      d = advanceDock(d, dt);
      if (d.state !== prev) events.push({ t, text: `Docking interface: ${d.state}`, tone: d.state === "hard-latched" ? "ok" : undefined });
      if (d.state === "hard-latched" && h.state === "closed-latched") {
        const c = command(h, "unlatch", dockPermissive(d));
        if (c.accepted) events.push({ t, text: "Hatch unlatch accepted (interface hard-latched)" });
        h = c.hatch;
      }
      if (h.state === "closed-unlatched" && !opened) {
        h = command(h, "open").hatch;
        opened = true;
        events.push({ t, text: "Hatch opening" });
        const o = command(outer, "unlatch", airlockPermissive(h));
        refusedOuter = !o.accepted;
        if (refusedOuter) events.push({ t, text: `Airlock outer hatch command refused — ${o.reason}`, tone: "warn" });
        outer = o.hatch;
      }
      const prevH = h.state;
      h = advance(h, dt);
      if (h.state === "jammed" && prevH !== "jammed") events.push({ t, text: "Latch jam: hatch stopped half-way; reset required", tone: "bad" });
      if (h.state === "open" && prevH !== "open") events.push({ t, text: "Hatch open: crew transfer permitted", tone: "ok" });
      rows.push({ t, dock: d.state, hooks: d.hooks, hatch: h.state, open: h.open, latch: h.latch, outerRefused: refusedOuter });
    }
    return {
      duration: 40,
      series: [
        { name: "Hooks closed", unit: "0–1", points: rows.map((r) => ({ t: r.t, v: r.hooks })) },
        { name: "Hatch latch", unit: "0–1", points: rows.map((r) => ({ t: r.t, v: r.latch })) },
        { name: "Hatch open", unit: "0–1", points: rows.map((r) => ({ t: r.t, v: r.open })) },
      ],
      events,
      driversAt: (t) => {
        const r = lookup(rows, t);
        return { ring: r.dock === "contact" || r.dock === "soft-capture" ? 1 : 1 - r.hooks, hooks: r.hooks, hatch: -r.open * 1.6, innerHatch: -r.open * 1.6, outerHatch: 0, portA: -r.open * 1.6, portB: 0, portC: 0 };
      },
      readouts: (t) => {
        const r = lookup(rows, t);
        return [
          { label: "Docking interface", value: r.dock, model: "M-HATCH", tone: r.dock === "hard-latched" ? "ok" : undefined },
          { label: "Hooks closed", value: `${f(r.hooks * 100, 0)} %`, model: "M-HATCH" },
          { label: "Hatch", value: r.hatch, model: "M-HATCH", tone: r.hatch === "jammed" ? "bad" : r.hatch === "open" ? "ok" : undefined },
          { label: "Airlock interlock", value: r.outerRefused ? "outer hatch refused (inner open)" : "permissive", model: "M-HATCH", tone: r.outerRefused ? "warn" : undefined },
        ];
      },
    };
  },
};

const BUOY_SIM: SimDef = {
  model: "M-NBS-BUOY",
  title: "Ballast trim and vertical motion",
  what: "Net buoyancy, ballast to neutral, and the rise or sink of a subject with the chosen ballast.",
  params: [
    { key: "mass", label: "Suited subject mass", unit: "kg", min: 80, max: 200, step: 1, value: SUITED_SUBJECT.mass },
    { key: "volume", label: "Displaced volume", unit: "L", min: 80, max: 250, step: 1, value: SUITED_SUBJECT.volume * 1000 },
    { key: "trim", label: "Ballast added (% of neutral)", unit: "%", min: 0, max: 150, step: 1, value: 80, note: "100 % is exactly neutral." },
  ],
  run: (p) => {
    const body = { ...SUITED_SUBJECT, mass: p.mass, volume: p.volume / 1000 };
    const neutral = ballastToNeutral(body);
    const b = withBallast(body, (neutral * p.trim) / 100);
    const run = riseOrSink(b, 30);
    return {
      duration: 30,
      series: [
        { name: "Height change", unit: "m", points: run.map((x) => ({ t: x.t, v: x.z })) },
        { name: "Vertical speed", unit: "m/s", points: run.map((x) => ({ t: x.t, v: x.v })) },
      ],
      events: [{ t: 0, text: Math.abs(p.trim - 100) < 0.5 ? "Neutral: subject holds depth" : p.trim < 100 ? "Positively buoyant: subject rises" : "Negatively buoyant: subject sinks", tone: Math.abs(p.trim - 100) < 0.5 ? "ok" : "warn" }],
      driversAt: () => ({}),
      readouts: (t) => {
        const x = lookup(run, t);
        return [
          { label: "Ballast for neutral", value: `${f(neutral, 1)} kg lead`, model: "M-NBS-BUOY" },
          { label: "Net buoyancy (with ballast)", value: `${f(netBuoyancy(b), 1)} N`, model: "M-NBS-BUOY" },
          { label: "Terminal speed", value: `${f(terminalVelocity(b), 3)} m/s`, model: "M-NBS-BUOY" },
          { label: "Height change", value: `${f(x.z, 2)} m`, model: "M-NBS-BUOY" },
          { label: "Pool volume · floor pressure", value: `${poolVolume()} m³ · ${f(hydrostatic(5) / 1000, 1)} kPa`, model: "M-NBS-BUOY" },
          { label: "AIM-09 anchoring load", value: `${f(anchoringLoad() / 1000, 2)} kN`, model: "M-NBS-BUOY" },
        ];
      },
    };
  },
};

const PUMP_SIM: SimDef = {
  model: "M-PUMP-OP",
  title: "Circulation operating point and filter clogging",
  what: "Pump curve against system curve; turnover of the 500 m³ pool; affinity laws.",
  params: [
    { key: "speed", label: "Pump speed", unit: "% of nominal", min: 30, max: 120, step: 1, value: 100 },
    { key: "clog", label: "Filter clogging", unit: "× clean resistance", min: 0, max: 3, step: 0.1, value: 0 },
    { key: "eta", label: "Pump efficiency", unit: "%", min: 40, max: 90, step: 1, value: 70 },
  ],
  run: (p) => {
    const params = { ...PUMP_DEFAULTS, speed: p.speed / 100, clog: p.clog, eta: p.eta / 100 };
    const op = operatingPoint(params);
    const qs = Array.from({ length: 81 }, (_, i) => i * 2.5);
    return {
      duration: 200,
      xLabel: "Flow Q (m³/h)",
      series: [
        { name: "Pump curve H(Q)", unit: "m", points: qs.map((q) => ({ t: q, v: Math.max(0, pumpCurve(q, params)) })) },
        { name: "System curve H(Q)", unit: "m", points: qs.map((q) => ({ t: q, v: systemCurve(q, params) })) },
      ],
      events: [{ t: op.q, text: op.deadhead ? "Dead-head: shut-off head below static head" : `Operating point Q* = ${f(op.q, 1)} m³/h`, tone: op.deadhead ? "bad" : "ok" }],
      driversAt: () => ({ gauge: gaugeAngle(op.h, params) }),
      readouts: () => [
        { label: "Flow Q*", value: `${f(op.q, 1)} m³/h`, model: "M-PUMP-OP" },
        { label: "Head H*", value: `${f(op.h, 2)} m`, model: "M-PUMP-OP" },
        { label: "Shaft power", value: `${f(op.power / 1000, 2)} kW`, model: "M-PUMP-OP" },
        { label: "Pool turnover", value: op.deadhead ? "—" : `${f(op.turnoverHours, 2)} h`, model: "M-PUMP-OP", tone: op.turnoverHours > 6 ? "warn" : "ok" },
        { label: "Fill to 5 m at Q*", value: op.deadhead ? "—" : `${f(fillHours(op.q), 1)} h`, model: "M-PUMP-OP" },
      ],
    };
  },
};

const BEAM_SIM: SimDef = {
  model: "M-SSTS-BEAM",
  title: "Bearer deflection under module loads",
  what: "Euler–Bernoulli superposition: self-weight plus two saddle loads; span/300 and stress checks (illustrative).",
  params: [
    { key: "mass", label: "Module mass on the bearer pair", unit: "kg", min: 0, max: 20000, step: 100, value: 6000 },
    { key: "span", label: "Span", unit: "m", min: 3, max: 12, step: 0.1, value: BEAM.L },
    { key: "I", label: "Second moment I", unit: "×10⁻⁴ m⁴", min: 0.5, max: 6, step: 0.05, value: BEAM.I * 1e4 },
  ],
  run: (p) => {
    const b = { ...BEAM, L: p.span, I: p.I * 1e-4 };
    const loads = [
      { a: b.L * 0.225, P: (p.mass * G0) / 4 },
      { a: b.L * 0.775, P: (p.mass * G0) / 4 },
    ];
    const r = analyse(loads, b);
    return {
      duration: b.L,
      xLabel: "Position along span (m)",
      series: [
        { name: "Deflection", unit: "mm", points: r.points.map((x) => ({ t: x.x, v: -x.deflection * 1000 })), limit: -r.limitDeflection * 1000 },
        { name: "Bending moment", unit: "kN·m", points: r.points.map((x) => ({ t: x.x, v: x.moment / 1000 })) },
      ],
      events: [{ t: b.L / 2, text: r.pass ? "Within span/300 and the stress allowable (illustrative)" : "Exceeds span/300 or the stress allowable", tone: r.pass ? "ok" : "bad" }],
      driversAt: () => ({}),
      readouts: () => [
        { label: "Max deflection", value: `${f(r.maxDeflection * 1000, 2)} mm (limit ${f(r.limitDeflection * 1000, 1)} mm)`, model: "M-SSTS-BEAM", tone: r.maxDeflection <= r.limitDeflection ? "ok" : "bad" },
        { label: "Max moment", value: `${f(r.maxMoment / 1000, 1)} kN·m`, model: "M-SSTS-BEAM" },
        { label: "Bending stress", value: `${f(r.stress / 1e6, 1)} MPa (allowable ${f(r.allowable / 1e6, 0)} MPa)`, model: "M-SSTS-BEAM", tone: r.stress <= r.allowable ? "ok" : "bad" },
        { label: "Utilisation", value: `${f(r.utilisation * 100, 0)} %`, model: "M-SSTS-BEAM" },
        { label: "Assumptions", value: `E 200 GPa, fy ${LIMITS.yield / 1e6} MPa, FoS ${LIMITS.safetyFactor}`, model: "M-SSTS-BEAM" },
      ],
    };
  },
};

const CHAIR_SIM: SimDef = {
  model: "M-SMS-YAW",
  title: "Yaw profile and emergency stop (virtual mannequin)",
  what: "Torque-limited speed tracking of a trapezoidal profile; e-stop braking to rest.",
  params: [
    { key: "omega", label: "Target speed", unit: "rad/s", min: 0.2, max: 4, step: 0.1, value: 1.6 },
    { key: "alpha", label: "Ramp rate", unit: "rad/s²", min: 0.05, max: 2, step: 0.05, value: 0.4 },
    { key: "hold", label: "Hold", unit: "s", min: 0, max: 30, step: 1, value: 8 },
    { key: "estop", label: "E-stop at (0 = none)", unit: "s", min: 0, max: 40, step: 0.5, value: 0 },
  ],
  run: (p) => {
    const r = chairRun({ omega: p.omega, alpha: p.alpha, hold: p.hold }, CHAIR, p.estop > 0 ? p.estop : null);
    const s = r.samples;
    const duration = s[s.length - 1].t;
    const events: Run["events"] = [];
    if (p.estop > 0) {
      const w0 = lookup(s, p.estop).omega;
      events.push({ t: p.estop, text: `E-stop at ${f(w0, 2)} rad/s: analytic stop ${f(stopTimeAnalytic(w0), 2)} s`, tone: "warn" });
      if (r.stoppedAt) events.push({ t: r.stoppedAt, text: `At rest after ${f(r.stoppedAt - p.estop, 2)} s`, tone: "ok" });
    }
    return {
      duration,
      series: [
        { name: "Speed ω", unit: "rad/s", points: s.map((x) => ({ t: x.t, v: x.omega })) },
        { name: "Reference", unit: "rad/s", points: s.map((x) => ({ t: x.t, v: x.ref })) },
        { name: "Drive torque", unit: "N·m", points: s.map((x) => ({ t: x.t, v: x.tau })), limit: CHAIR.tauMax },
      ],
      events,
      driversAt: (t) => ({ yaw: lookup(s, t).theta }),
      readouts: (t) => {
        const x = lookup(s, t);
        return [
          { label: "Speed", value: `${f(x.omega, 2)} rad/s (${f((x.omega * 60) / (2 * Math.PI), 1)} rpm)`, model: "M-SMS-YAW" },
          { label: "Angle", value: `${f(x.theta / (2 * Math.PI), 2)} rev`, model: "M-SMS-YAW" },
          { label: "Torque", value: `${f(x.tau, 1)} N·m`, model: "M-SMS-YAW" },
          { label: "E-stop", value: x.estop ? "ACTIVE — braking" : "armed", model: "M-SMS-YAW", tone: x.estop ? "warn" : undefined },
        ];
      },
    };
  },
};

const VIB_SIM: SimDef = {
  model: "M-VIB-SDOF",
  title: "Seat response to a shaker cue (virtual mannequin)",
  what: "Base-excited single-degree-of-freedom seat: transmissibility and time response.",
  params: [
    { key: "f", label: "Cue frequency", unit: "Hz", min: 0.5, max: 20, step: 0.1, value: 3 },
    { key: "Y", label: "Base amplitude", unit: "mm", min: 0.1, max: 10, step: 0.1, value: 4 },
    { key: "fn", label: "Seat natural frequency", unit: "Hz", min: 2, max: 15, step: 0.1, value: SEAT.fn },
    { key: "zeta", label: "Damping ratio", unit: "", min: 0.02, max: 0.8, step: 0.01, value: SEAT.zeta },
  ],
  run: (p) => {
    const seat = { ...SEAT, fn: p.fn, zeta: p.zeta };
    const out = respond(p.f, p.Y / 1000, seat, 6);
    return {
      duration: 6,
      series: [
        { name: "Seat displacement", unit: "mm", points: out.map((x) => ({ t: x.t, v: x.seat * 1000 })) },
        { name: "Base displacement", unit: "mm", points: out.map((x) => ({ t: x.t, v: x.base * 1000 })) },
      ],
      events: [],
      driversAt: (t) => ({ seatY: lookup(out, t).seat }),
      readouts: (t) => [
        { label: "Transmissibility at the cue", value: f(transmissibility(p.f, seat), 2), model: "M-VIB-SDOF" },
        { label: "Peak at", value: `${f(peakFrequency(seat), 2)} Hz`, model: "M-VIB-SDOF" },
        { label: "Seat acceleration", value: `${f(lookup(out, t).accel / G0, 3)} g`, model: "M-VIB-SDOF" },
        { label: "Note", value: "3D seat motion amplified ×20", model: "Visual" },
      ],
    };
  },
};

const OFFLOAD_SIM: SimDef = {
  model: "M-OFFLOAD",
  title: "Offloaded translation along the rail",
  what: "Constant-tension cable and trolley tracking a moving subject.",
  params: [
    { key: "fraction", label: "Offload fraction", unit: "%", min: 0, max: 95, step: 1, value: Math.round(OFFLOAD.fraction * 100) },
    { key: "speed", label: "Subject speed", unit: "m/s", min: 0, max: 1.5, step: 0.05, value: 0.5 },
    { key: "dist", label: "Distance", unit: "m", min: 0, max: 5, step: 0.1, value: 3.5 },
  ],
  run: (p) => {
    const r = offloadRun(p.speed, p.dist, { ...OFFLOAD, fraction: p.fraction / 100 });
    const s = r.samples;
    const duration = s[s.length - 1].t;
    return {
      duration,
      series: [
        { name: "Residual weight", unit: "N", points: s.map((x) => ({ t: x.t, v: x.residual })) },
        { name: "Tracking error", unit: "m", points: s.map((x) => ({ t: x.t, v: x.xs - x.xt })) },
        { name: "Lateral force", unit: "N", points: s.map((x) => ({ t: x.t, v: x.lateral })) },
      ],
      events: [],
      driversAt: (t) => {
        const x = lookup(s, t);
        return { trolley: x.xt - p.dist / 2, hoistX: x.xt - p.dist / 2, hoistY: 0 };
      },
      readouts: (t) => {
        const x = lookup(s, t);
        return [
          { label: "Cable tension", value: `${f(x.tension, 0)} N (target ${f(r.target, 0)} N)`, model: "M-OFFLOAD" },
          { label: "Residual weight", value: `${f(x.residual, 0)} N = ${f(x.residual / r.weight, 3)} g-equivalent`, model: "M-OFFLOAD" },
          { label: "Tracking error", value: `${f((x.xs - x.xt) * 100, 1)} cm`, model: "M-OFFLOAD" },
          { label: "Lateral force", value: `${f(x.lateral, 1)} N`, model: "M-OFFLOAD" },
        ];
      },
    };
  },
};

const AIR_SIM: SimDef = {
  model: "M-AIRBEARING",
  title: "Floating models: approach and contact",
  what: "Planar motion with small viscous friction; impulsive contact with restitution; momentum conserved.",
  params: [
    { key: "v", label: "Chaser speed", unit: "m/s", min: 0.02, max: 0.5, step: 0.01, value: 0.2 },
    { key: "e", label: "Restitution e", unit: "", min: 0, max: 1, step: 0.05, value: FLOOR.e },
    { key: "offset", label: "Lateral offset", unit: "m", min: 0, max: 0.6, step: 0.01, value: 0.12 },
  ],
  run: (p) => {
    let ds: Disk[] = [
      { id: "A", m: 20, r: 0.3, x: -1.6, y: p.offset, vx: p.v, vy: 0, theta: 0, omega: 0.1 },
      { id: "B", m: 30, r: 0.35, x: 1.0, y: 0, vx: 0, vy: 0, theta: 0, omega: 0 },
    ];
    const dt = 0.05;
    const frames: { t: number; ds: Disk[] }[] = [];
    let contact = -1;
    for (let i = 0; i <= 400; i++) {
      const t = i * dt;
      frames.push({ t, ds });
      const before = ds[1].vx;
      ds = airStep(ds, dt, { ...FLOOR, e: p.e });
      if (contact < 0 && ds[1].vx !== before) contact = t;
    }
    const p0 = momentum(frames[0].ds);
    return {
      duration: 20,
      series: [
        { name: "Chaser x", unit: "m", points: frames.map((x) => ({ t: x.t, v: x.ds[0].x })) },
        { name: "Target x", unit: "m", points: frames.map((x) => ({ t: x.t, v: x.ds[1].x })) },
        { name: "Kinetic energy", unit: "J", points: frames.map((x) => ({ t: x.t, v: kinetic(x.ds) })) },
      ],
      events: contact >= 0 ? [{ t: contact, text: `Contact (e = ${p.e}); momentum before ${f(p0[0], 3)} kg·m/s`, tone: "ok" }] : [{ t: 20, text: "No contact", tone: "warn" }],
      driversAt: (t) => {
        const fr = lookup(frames, t).ds;
        return { aX: Math.max(-2.7, Math.min(2.7, fr[0].x)), aZ: fr[0].y, aR: fr[0].theta, bX: Math.max(-2.7, Math.min(2.7, fr[1].x)), bZ: fr[1].y, bR: fr[1].theta };
      },
      readouts: (t) => {
        const fr = lookup(frames, t).ds;
        const m = momentum(fr);
        return [
          { label: "Momentum (x)", value: `${f(m[0], 4)} kg·m/s`, model: "M-AIRBEARING" },
          { label: "Kinetic energy", value: `${f(kinetic(fr), 4)} J`, model: "M-AIRBEARING" },
          { label: "Target speed", value: `${f(Math.hypot(fr[1].vx, fr[1].vy), 3)} m/s`, model: "M-AIRBEARING" },
        ];
      },
    };
  },
};

const TORSO_SIM: SimDef = {
  model: "M-TORSO",
  title: "Compression cue on the virtual mannequin",
  what: "Actuator follows the scenario's launch/ascent cue; the test-rig force limit clamps the command.",
  params: [
    { key: "limit", label: "Test-rig force limit (not a human limit)", unit: "N", min: 50, max: 400, step: 10, value: TORSO.forceLimit },
    { key: "gain", label: "Cue scale", unit: "%", min: 10, max: 150, step: 5, value: 100 },
    { key: "jam", label: "Actuator jam at (0 = none)", unit: "s", min: 0, max: 10, step: 0.5, value: 0 },
  ],
  run: (p) => {
    const out = torsoRun({ cue: (t) => (cuesAt(18 + t * 3.2).compression * p.gain) / 100, tEnd: 10, jamAt: p.jam > 0 ? p.jam : undefined }, { ...TORSO, forceLimit: p.limit });
    const firstLimit = out.find((x) => x.limited);
    const events: Run["events"] = [];
    if (firstLimit) events.push({ t: firstLimit.t, text: "Command clamped at the test-rig force limit", tone: "warn" });
    if (p.jam > 0) events.push({ t: p.jam, text: "Actuator jam: stroke frozen", tone: "bad" });
    return {
      duration: 10,
      series: [
        { name: "Mannequin force", unit: "N", points: out.map((x) => ({ t: x.t, v: x.force })), limit: p.limit },
        { name: "Stroke", unit: "mm", points: out.map((x) => ({ t: x.t, v: x.x * 1000 })) },
      ],
      events,
      driversAt: (t) => ({ stroke: lookup(out, t).x }),
      readouts: (t) => {
        const x = lookup(out, t);
        return [
          { label: "Mission phase (cue source)", value: phaseAt(18 + t * 3.2).label, model: "M-SCENARIO" },
          { label: "Stroke", value: `${f(x.x * 1000, 1)} mm`, model: "M-TORSO" },
          { label: "Mannequin force", value: `${f(x.force, 0)} N`, model: "M-TORSO", tone: x.limited ? "warn" : undefined },
          { label: "Limiter", value: x.limited ? "clamping" : "inactive", model: "M-TORSO" },
        ];
      },
    };
  },
};

const CAMERA_SIM: SimDef = {
  model: "M-CAMERA",
  title: "Field of view and coverage",
  what: "Pinhole optics: angles, footprint at distance, and whether the target sits in the frustum.",
  params: [
    { key: "f", label: "Focal length", unit: "mm", min: 1.5, max: 50, step: 0.1, value: MODULE_CAMERA.f },
    { key: "d", label: "Distance to scene", unit: "m", min: 0.5, max: 30, step: 0.5, value: 4 },
    { key: "pan", label: "Pan", unit: "°", min: -90, max: 90, step: 1, value: 15 },
    { key: "tilt", label: "Tilt", unit: "°", min: -60, max: 30, step: 1, value: -10 },
  ],
  run: (p) => {
    const lens = { ...MODULE_CAMERA, f: p.f };
    const a = fov(lens);
    const fp = footprint(lens, p.d);
    const pan = p.pan * DEG;
    const tilt = p.tilt * DEG;
    const forward: [number, number, number] = [Math.sin(pan) * Math.cos(tilt), Math.sin(tilt), Math.cos(pan) * Math.cos(tilt)];
    const target: [number, number, number] = [0, 0, p.d];
    const visible = inView({ at: [0, 0, 0], forward, up: [0, 1, 0], lens }, target);
    const ds = Array.from({ length: 61 }, (_, i) => 0.5 + i * 0.5);
    return {
      duration: 30,
      xLabel: "Distance (m)",
      series: [{ name: "Footprint width", unit: "m", points: ds.map((d) => ({ t: d, v: footprint(lens, d).width })) }],
      events: [{ t: p.d, text: visible ? "Target in view" : "Target outside the frustum", tone: visible ? "ok" : "warn" }],
      driversAt: () => ({ pan, tilt }),
      readouts: () => [
        { label: "HFOV · VFOV", value: `${f(a.h / DEG, 1)}° · ${f(a.v / DEG, 1)}°`, model: "M-CAMERA" },
        { label: `Footprint at ${p.d} m`, value: `${f(fp.width, 2)} × ${f(fp.height, 2)} m`, model: "M-CAMERA" },
        { label: "Target straight ahead at that distance", value: visible ? "in view" : "out of view", model: "M-CAMERA", tone: visible ? "ok" : "warn" },
      ],
    };
  },
};

const ORBIT_SIM: SimDef = {
  model: "M-ORBIT-VIEW",
  title: "Viewport day/night over one orbit",
  what: "Period, eclipse fraction and the sunlit flag that drives the viewport displays.",
  params: [
    { key: "alt", label: "Altitude", unit: "km", min: 200, max: 1200, step: 10, value: 400 },
    { key: "beta", label: "Beta angle", unit: "°", min: 0, max: 80, step: 1, value: 0 },
  ],
  run: (p) => {
    const tl = orbitTimeline(p.alt * 1000, p.beta * DEG, 360);
    const T = tl.period;
    const ef = eclipseFraction(p.alt * 1000, p.beta * DEG);
    return {
      duration: T / 60,
      series: [{ name: "Sunlit (1) / shadow (0)", unit: "", points: tl.samples.map((s) => ({ t: s.t / 60, v: s.sunlit ? 1 : 0 })) }],
      events: [{ t: 0, text: ef > 0 ? `Eclipse ${f((ef * T) / 60, 1)} min per orbit` : "No eclipse at this beta angle", tone: ef > 0 ? undefined : "ok" }],
      driversAt: () => ({}),
      readouts: (t) => [
        { label: "Period", value: `${f(T / 60, 1)} min`, model: "M-ORBIT-VIEW" },
        { label: "Eclipse", value: `${f((ef * T) / 60, 1)} min (${f(ef * 100, 1)} %)`, model: "M-ORBIT-VIEW" },
        { label: "Critical beta", value: `${f(betaCritical(p.alt * 1000) / DEG, 1)}°`, model: "M-ORBIT-VIEW" },
        { label: "Viewport now", value: lookup(tl.samples.map((s) => ({ ...s, t: s.t / 60 })), t).sunlit ? "day" : "night", model: "M-ORBIT-VIEW" },
      ],
    };
  },
};

const LAYOUT_SIM: SimDef = {
  model: "M-CRF-LAYOUT",
  title: "Facility requirement checks",
  what: "Every CRF and SI dimension check of the conceptual layout, recomputed from its geometry.",
  params: [],
  run: () => {
    const c = checkLayout();
    const cq = crewQuartersFit();
    return {
      duration: 1,
      series: [],
      events: [],
      driversAt: () => ({}),
      readouts: () => [
        { label: "Checks passed", value: `${c.filter((x) => x.pass).length} of ${c.length}`, model: "M-CRF-LAYOUT", tone: c.every((x) => x.pass) ? "ok" : "bad" },
        { label: "SI-02 zones (6 elements)", value: `${f(cq.used, 1)} of ${f(cq.available, 1)} m² used`, model: "M-CRF-LAYOUT" },
      ],
      table: { head: ["Check", "Requirement", "Value", "Limit", "Result"], rows: c.map((x) => [x.id, x.requirement, x.value, x.limit, x.pass ? "Pass" : "Fail"]) },
    };
  },
};

const TELEMETRY_SIM: SimDef = {
  model: "M-TELEMETRY",
  title: "A sensor channel with provenance",
  what: "Seeded noise, bias and drift on a model truth; a dropout; limit alarms; recording and replay.",
  params: [
    { key: "sigma", label: "Noise σ", unit: "mm", min: 0, max: 30, step: 1, value: 6 },
    { key: "drift", label: "Drift", unit: "mm/min", min: 0, max: 20, step: 0.5, value: 2 },
    { key: "seed", label: "Seed", unit: "", min: 1, max: 99, step: 1, value: 7 },
    { key: "dropout", label: "Dropout length", unit: "s", min: 0, max: 60, step: 5, value: 20 },
  ],
  run: (p) => {
    const ch: Channel = { id: "NBS-LEVEL", name: "NBS water level", unit: "m", system: "neutral-buoyancy-simulator", component: "NBS.LEVEL", model: "M-PUMP-OP", warn: [4.9, 5.05], alarm: [4.8, 5.1] };
    const m = sensor(ch, { bias: 0.004, drift: p.drift / 1000 / 60, sigma: p.sigma / 1000, resolution: 0.001, seed: p.seed, dropouts: p.dropout > 0 ? [[120, 120 + p.dropout]] : [] });
    const rec = new Recorder();
    const samples: Sample[] = [];
    for (let t = 0; t <= 300; t += 2) {
      const truth = 5.0 - 0.12 * (t / 300);
      const s = m(truth, t);
      samples.push(s);
      rec.add(s);
    }
    const alarm = samples.find((s) => s.quality === "SUSPECT");
    return {
      duration: 300,
      series: [{ name: "Measured level", unit: "m", points: samples.filter((s) => s.value !== null).map((s) => ({ t: s.t, v: s.value as number })), limit: 4.9 }],
      events: [
        ...(p.dropout > 0 ? [{ t: 120, text: `Sensor UNAVAILABLE for ${p.dropout} s (quality MISSING)`, tone: "warn" as const }] : []),
        ...(alarm ? [{ t: alarm.t, text: "Level below the alarm limit: sample flagged SUSPECT", tone: "bad" as const }] : []),
      ],
      driversAt: () => ({}),
      readouts: (t) => {
        const s = lookup(samples, t);
        return [
          { label: "Value", value: s.value === null ? "—" : `${f(s.value, 3)} m`, model: "M-TELEMETRY" },
          { label: "Source · quality", value: `${s.source} · ${s.quality}`, model: "M-TELEMETRY", tone: s.quality === "GOOD" ? undefined : "warn" },
          { label: "Recorded samples", value: String(rec.size), model: "M-TELEMETRY" },
          { label: "Live hardware", value: "none connected", model: "M-TELEMETRY" },
        ];
      },
    };
  },
};

const SCENARIO_SIM: SimDef = {
  model: "M-SCENARIO",
  title: "Integrated rehearsal timeline",
  what: "Phases on one mission clock mapped to EoI systems, cue levels, and fault injection.",
  params: [
    { key: "abort", label: "Inject abort contingency (0/1)", unit: "", min: 0, max: 1, step: 1, value: 0 },
    { key: "faults", label: "Inject the other five faults (0/1)", unit: "", min: 0, max: 1, step: 1, value: 1 },
  ],
  run: (p) => {
    const injected = [...(p.abort ? ["F-ABORT"] : []), ...(p.faults ? FAULTS.filter((x) => x.id !== "F-ABORT").map((x) => x.id) : [])];
    const ts = Array.from({ length: MISSION_END + 1 }, (_, i) => i);
    const ev = eventsUntil(MISSION_END, injected).map((e) => ({ t: e.t, text: e.text, tone: e.kind === "fault" ? ("bad" as const) : undefined }));
    return {
      duration: MISSION_END,
      series: [
        { name: "Compression cue", unit: "0–1", points: ts.map((t) => ({ t, v: cuesAt(t, injected).compression })) },
        { name: "Vibration cue", unit: "0–1", points: ts.map((t) => ({ t, v: cuesAt(t, injected).vibration })) },
      ],
      events: ev,
      driversAt: () => ({}),
      readouts: (t) => {
        const ph = phaseAt(t);
        return [
          { label: "Mission clock", value: `T+${f(t, 0)} s`, model: "M-SCENARIO" },
          { label: "Phase", value: `${PHASES.indexOf(ph) + 1}. ${ph.label}`, model: "M-SCENARIO" },
          { label: "Campaign plan", value: campaignPlan().map((c) => c.id).join(" → "), model: "M-SCENARIO" },
        ];
      },
    };
  },
};

export const SIMS: Record<string, SimDef> = {
  "M-ARM-KIN": ARM_SIM,
  "M-SOLAR-DEPLOY": SOLAR_SIM,
  "M-CW-REL": CW_SIM,
  "M-HATCH": HATCH_SIM,
  "M-NBS-BUOY": BUOY_SIM,
  "M-PUMP-OP": PUMP_SIM,
  "M-SSTS-BEAM": BEAM_SIM,
  "M-SMS-YAW": CHAIR_SIM,
  "M-VIB-SDOF": VIB_SIM,
  "M-OFFLOAD": OFFLOAD_SIM,
  "M-AIRBEARING": AIR_SIM,
  "M-TORSO": TORSO_SIM,
  "M-CAMERA": CAMERA_SIM,
  "M-ORBIT-VIEW": ORBIT_SIM,
  "M-CRF-LAYOUT": LAYOUT_SIM,
  "M-TELEMETRY": TELEMETRY_SIM,
  "M-SCENARIO": SCENARIO_SIM,
};

export const defaults = (d: SimDef) => Object.fromEntries(d.params.map((p) => [p.key, p.value]));
