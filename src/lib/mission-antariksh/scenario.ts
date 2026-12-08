// M-SCENARIO · Mission control software slice: the campaign plan built from the EoI quantum, and a
// representative integrated mission rehearsal on one mission clock, where every event names the
// EoI system that realises it. Scenarios are representative; official ones come from HSFC (8b(d)).
import { QUANTUM } from "@/data/mission-antariksh/source";
import { neutralise } from "@/data/mission-antariksh/naming";

// ── Campaign plan (Section 6, page 13; Section 2, page 10) ──
export interface CampaignItem {
  id: string;
  label: string;
  /** 0 = preparatory dry rehearsal, then 1 and 2. */
  phase: 0 | 1 | 2;
}

export function campaignPlan(q = QUANTUM): CampaignItem[] {
  const items: CampaignItem[] = [];
  if (q.dryRehearsal) items.push({ id: "DR", label: "Preparatory dry rehearsal", phase: 0 });
  let n = 1;
  for (let p = 1; p <= q.phases; p++) for (let c = 0; c < q.campaignsPerPhase; c++) items.push({ id: `C${n}`, label: `Analog mission campaign ${n++}`, phase: p as 1 | 2 });
  return items;
}

/** Contract timeline in months from award: realisation, operations, possible extension. */
export function contractTimeline(q = QUANTUM) {
  const realisation = q.realisationYears * 12;
  const operations = q.operationsYears * 12;
  return [
    { id: "REAL", label: "Facility realisation and commissioning", from: 0, to: realisation },
    { id: "OPS", label: "Mission operations and inter-mission maintenance", from: realisation, to: realisation + operations },
    { id: "EXT", label: "Possible extension of operations (if required by HSFC)", from: realisation + operations, to: realisation + operations + q.extensionYearsMax * 12, optional: true },
  ];
}

// ── Integrated mission rehearsal ──
export type PhaseId = "prelaunch" | "launch" | "ascent" | "orbit" | "rendezvous" | "docking" | "transfer" | "robotics" | "eva" | "reentry" | "descent" | "splashdown";

export interface Phase {
  id: PhaseId;
  label: string;
  /** Start and end on the mission clock, s (compressed demonstration time). */
  from: number;
  to: number;
  /** Systems that act in this phase (registry slugs). */
  systems: string[];
  /** Cue amplitudes 0…1 for SsET 02 (compression) and SsET 03 (vibration). */
  compression: number;
  vibration: number;
}

export const PHASES: Phase[] = [
  { id: "prelaunch", label: "Crew ingress & pre-launch checks", from: 0, to: 20, systems: ["gaganyaan-crew-module", "mission-control-centre", "camera-system"], compression: 0, vibration: 0 },
  { id: "launch", label: "Launch cues", from: 20, to: 32, systems: ["upper-torso-compression-system", "vibro-acoustic-simulation-system", "gaganyaan-crew-module"], compression: 0.8, vibration: 1 },
  { id: "ascent", label: "Ascent cues", from: 32, to: 50, systems: ["upper-torso-compression-system", "vibro-acoustic-simulation-system"], compression: 0.5, vibration: 0.6 },
  { id: "orbit", label: "Orbital operations & solar-array deployment", from: 50, to: 80, systems: ["deployable-solar-array", "gaganyaan-service-module", "orbital-projection-screen"], compression: 0, vibration: 0 },
  { id: "rendezvous", label: "Rendezvous & proximity operations", from: 80, to: 120, systems: ["docking-simulation-kit", "orbital-projection-screen", "planar-air-bearing-floor"], compression: 0, vibration: 0 },
  { id: "docking", label: "Docking: contact, capture, hard latch", from: 120, to: 150, systems: ["mechanical-docking-platform", "docking-adaptors-and-hatches", "docking-simulation-kit"], compression: 0, vibration: 0.1 },
  { id: "transfer", label: "Crew transfer through the node", from: 150, to: 175, systems: ["bas-node-module", "bas-lab-module", "bas-crew-support-module", "internal-gravity-offload-system"], compression: 0, vibration: 0 },
  { id: "robotics", label: "Robotic operations: Bharat Arm berthing", from: 175, to: 210, systems: ["bharat-arm", "camera-system", "bas-utility-module"], compression: 0, vibration: 0 },
  { id: "eva", label: "EVA rehearsal in the Neutral Buoyancy Simulator", from: 210, to: 250, systems: ["neutral-buoyancy-simulator", "bas-static-module-nbl", "pump-room", "eva-mobility-simulation-systems", "iva-eva-simulation-suits"], compression: 0, vibration: 0 },
  { id: "reentry", label: "Re-entry cues", from: 250, to: 266, systems: ["upper-torso-compression-system", "vibro-acoustic-simulation-system"], compression: 0.9, vibration: 0.7 },
  { id: "descent", label: "Descent cues", from: 266, to: 278, systems: ["vibro-acoustic-simulation-system"], compression: 0.2, vibration: 0.4 },
  { id: "splashdown", label: "Splashdown cue & crew egress", from: 278, to: 290, systems: ["vibro-acoustic-simulation-system", "gaganyaan-crew-module", "medical-room"], compression: 0.1, vibration: 0.8 },
];

export const MISSION_END = PHASES[PHASES.length - 1].to;

export interface Fault {
  id: string;
  at: number;
  system: string;
  text: string;
}

/** Faults a rehearsal can inject. Each names a model that reproduces it. */
export const FAULTS: Fault[] = [
  { id: "F-ABORT", at: 40, system: "vibro-acoustic-simulation-system", text: "Abort contingency during ascent: abort cue profile" },
  { id: "F-ARRAY-JAM", at: 60, system: "deployable-solar-array", text: "Solar-array hinge jam: stall detected (M-SOLAR-DEPLOY)" },
  { id: "F-RANGE-DROP", at: 100, system: "docking-simulation-kit", text: "Range-sensor dropout: telemetry UNAVAILABLE (M-CW-REL)" },
  { id: "F-LATCH-JAM", at: 140, system: "docking-adaptors-and-hatches", text: "Hatch latch jam: reset required (M-HATCH)" },
  { id: "F-ARM-KEEPOUT", at: 190, system: "bharat-arm", text: "Arm approaches keep-out volume: interlock trips (M-ARM-KIN)" },
  { id: "F-FILTER", at: 230, system: "pump-room", text: "Filter clogging: flow falls, turnover rises (M-PUMP-OP)" },
];

export interface MissionEvent {
  t: number;
  kind: "phase" | "fault";
  text: string;
  system: string;
}

export function phaseAt(t: number): Phase {
  const tt = Math.max(0, Math.min(t, MISSION_END - 1e-9));
  return PHASES.find((p) => tt >= p.from && tt < p.to) ?? PHASES[PHASES.length - 1];
}

/** Events up to time t, with the injected faults that have fired. */
export function eventsUntil(t: number, injected: string[] = []): MissionEvent[] {
  const ev: MissionEvent[] = [];
  for (const p of PHASES) if (p.from <= t) ev.push({ t: p.from, kind: "phase", text: p.label, system: p.systems[0] });
  for (const f of FAULTS) if (injected.includes(f.id) && f.at <= t) ev.push({ t: f.at, kind: "fault", text: f.text, system: f.system });
  return ev.sort((a, b) => a.t - b.t || (a.kind === "phase" ? -1 : 1));
}

/** Cue levels at time t, with a 2 s ramp at phase boundaries; the abort fault raises the ascent cue. */
export function cuesAt(t: number, injected: string[] = []) {
  const p = phaseAt(t);
  const idx = PHASES.indexOf(p);
  const prev = idx > 0 ? PHASES[idx - 1] : p;
  const k = Math.min(1, (t - p.from) / 2);
  let compression = prev.compression + (p.compression - prev.compression) * k;
  let vibration = prev.vibration + (p.vibration - prev.vibration) * k;
  if (injected.includes("F-ABORT") && t >= 40 && t < 50) {
    compression = Math.max(compression, 1);
    vibration = Math.max(vibration, 1);
  }
  return { compression, vibration };
}

neutralise([PHASES, FAULTS]);
