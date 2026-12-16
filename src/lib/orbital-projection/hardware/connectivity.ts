// Engineering connectivity graph of the representative SsET 13 facility: every power, video, network,
// timing and optical connection, port to port. Flow animations, the hardware behaviour and the display
// clients' degraded states are all evaluated from this graph, so they cannot disagree.
import type { HardwareFaults } from "../engine/mission";
import type { ProfileId } from "../engine/viewports";

export type EdgeKind = "power" | "video" | "network" | "timing" | "optical";

export interface GraphNode {
  id: string;
  name: string;
  /** Hardware registry component id for selection in the explorer. */
  component: string;
  /** Number of independent power inputs needed (1 of n for redundant supplies). */
  power: "source" | "ups" | "load" | "passive";
  location: "control room" | "render rack" | "mockup" | "eva bay" | "electrical room";
}

export interface Edge {
  id: string;
  kind: EdgeKind;
  from: string;
  fromPort: string;
  to: string;
  toPort: string;
  connector: string;
  medium: string;
  lengthM: number;
  note?: string;
  /** Planned but not part of the tested POC (frame-lock). */
  planned?: boolean;
}

export const NODES: GraphNode[] = [
  { id: "GRID", name: "Facility mains (415 V 3-phase)", component: "PWR-DB", power: "source", location: "electrical room" },
  { id: "DB-1", name: "Distribution board", component: "PWR-DB", power: "passive", location: "electrical room" },
  { id: "UPS-1", name: "Online UPS 10 kVA", component: "PWR-UPS", power: "ups", location: "render rack" },
  { id: "PDU-A", name: "Rack PDU A", component: "PWR-PDU-A", power: "passive", location: "render rack" },
  { id: "PDU-B", name: "Rack PDU B", component: "PWR-PDU-B", power: "passive", location: "render rack" },
  { id: "PDU-M", name: "Mockup power distribution", component: "PWR-PDU-M", power: "passive", location: "mockup" },
  { id: "MCW-1", name: "Mission Control workstation (simulation host)", component: "MCW-PC", power: "load", location: "control room" },
  { id: "SW-1", name: "10 GbE switch with PTP", component: "NET-SW", power: "load", location: "render rack" },
  { id: "GM-1", name: "PTP grandmaster (GNSS)", component: "NET-GM", power: "load", location: "render rack" },
  { id: "ANT-1", name: "GNSS antenna (roof)", component: "NET-ANT", power: "passive", location: "render rack" },
  { id: "RN-1", name: "Render node 1 (nadir)", component: "RN", power: "load", location: "render rack" },
  { id: "RN-2", name: "Render node 2 (zenith)", component: "RN", power: "load", location: "render rack" },
  { id: "RN-3", name: "Render node 3 (forward, aft)", component: "RN", power: "load", location: "render rack" },
  { id: "RN-4", name: "Render node 4 (EVA projection)", component: "RN", power: "load", location: "render rack" },
  ...[1, 2, 3, 4, 5, 6, 7].map((i): GraphNode => ({ id: `FTX-${i}`, name: `DP-over-fibre transmitter ${i}`, component: "NET-FTX", power: "load", location: "render rack" })),
  ...[1, 2, 3, 4].map((i): GraphNode => ({ id: `FRX-${i}`, name: `DP-over-fibre receiver ${i}`, component: "VPD-RX", power: "load", location: "mockup" })),
  ...[5, 6, 7].map((i): GraphNode => ({ id: `FRX-${i}`, name: `DP-over-fibre receiver ${i}`, component: "VPD-RX", power: "load", location: "eva bay" })),
  { id: "VPD-N", name: "Nadir viewport display (55-inch)", component: "VPD", power: "load", location: "mockup" },
  { id: "VPD-Z", name: "Zenith viewport display", component: "VPD", power: "load", location: "mockup" },
  { id: "VPD-F", name: "Forward viewport display", component: "VPD", power: "load", location: "mockup" },
  { id: "VPD-A", name: "Aft viewport display", component: "VPD", power: "load", location: "mockup" },
  { id: "PJ-1", name: "Projector 1 (left)", component: "PJ", power: "load", location: "eva bay" },
  { id: "PJ-2", name: "Projector 2 (centre)", component: "PJ", power: "load", location: "eva bay" },
  { id: "PJ-3", name: "Projector 3 (right)", component: "PJ", power: "load", location: "eva bay" },
  { id: "SCR-1", name: "Cylindrical EVA screen", component: "SCR", power: "passive", location: "eva bay" },
  { id: "CAL-1", name: "Calibration camera", component: "CAL-CAM", power: "load", location: "eva bay" },
];

const pw = (id: string, from: string, fromPort: string, to: string, toPort: string, connector: string, lengthM: number, note?: string): Edge => ({ id, kind: "power", from, fromPort, to, toPort, connector, medium: connector.startsWith("Hard") ? "4 mm² Cu, 3-core + E" : "1.5 mm² H05VV-F", lengthM, note });
const net = (id: string, from: string, fromPort: string, to: string, toPort: string, lengthM: number, note?: string): Edge => ({ id, kind: "network", from, fromPort, to, toPort, connector: "RJ45 8P8C", medium: "Cat 6A S/FTP", lengthM, note });
const dp = (id: string, from: string, fromPort: string, to: string, toPort: string, lengthM: number): Edge => ({ id, kind: "video", from, fromPort, to, toPort, connector: "DisplayPort (latching)", medium: "DP 1.4 passive copper", lengthM });
const fib = (id: string, from: string, to: string, lengthM: number): Edge => ({ id, kind: "video", from, fromPort: "LC duplex", to, toPort: "LC duplex", connector: "LC duplex", medium: "OM3 multimode fibre", lengthM });

export const EDGES: Edge[] = [
  // Power: mains → distribution board → UPS → rack PDUs (A/B) → redundant supplies; mockup and projectors on their own circuits.
  pw("P-01", "GRID", "Incomer", "DB-1", "Main switch 63 A", "Hard-wired", 12),
  pw("P-02", "DB-1", "MCB-3 32 A C", "UPS-1", "Input terminals", "Hard-wired", 9),
  pw("P-03", "UPS-1", "Output C19 #1", "PDU-A", "C20 inlet", "IEC C19 / C20", 2),
  pw("P-04", "UPS-1", "Output C19 #2", "PDU-B", "C20 inlet", "IEC C19 / C20", 2),
  ...(["RN-1", "RN-2", "RN-3", "RN-4"] as const).flatMap((n, i) => [pw(`P-1${i}A`, "PDU-A", `C13 #${i + 1}`, n, "PSU 1 C14", "IEC C13 / C14", 1.5), pw(`P-1${i}B`, "PDU-B", `C13 #${i + 1}`, n, "PSU 2 C14", "IEC C13 / C14", 1.5)]),
  pw("P-20A", "PDU-A", "C13 #6", "SW-1", "PSU 1 C14", "IEC C13 / C14", 1),
  pw("P-20B", "PDU-B", "C13 #6", "SW-1", "PSU 2 C14", "IEC C13 / C14", 1),
  pw("P-21", "PDU-A", "C13 #7", "GM-1", "C14", "IEC C13 / C14", 1),
  ...[1, 2, 3, 4, 5, 6, 7].map((i) => pw(`P-3${i}`, "PDU-B", `C13 #${7 + i}`, `FTX-${i}`, "DC adaptor", "IEC C13 / 12 V DC adaptor", 1)),
  pw("P-40", "DB-1", "MCB-4 16 A C + RCD 30 mA", "PDU-M", "Inlet", "Hard-wired", 24),
  ...(["VPD-N", "VPD-Z", "VPD-F", "VPD-A"] as const).map((d, i) => pw(`P-4${i + 1}`, "PDU-M", `Outlet ${i + 1}`, d, "C8/C14 inlet", "IEC C13 / C14", 2)),
  ...[1, 2, 3, 4].map((i) => pw(`P-5${i}`, "PDU-M", `Outlet ${4 + i}`, `FRX-${i}`, "DC adaptor", "IEC C13 / 12 V DC adaptor", 2)),
  ...[1, 2, 3].map((i) => pw(`P-6${i}`, "DB-1", `MCB-${4 + i} 16 A C + RCD`, `PJ-${i}`, "C20 inlet", "IEC C19 / C20", 18, "1,880 W class load on a dedicated 16 A circuit")),
  ...[5, 6, 7].map((i) => pw(`P-6${i + 2}`, "DB-1", "MCB-8 16 A C", `FRX-${i}`, "DC adaptor", "IEC C13 / 12 V DC adaptor", 18)),
  pw("P-70", "PDU-B", "C13 #15", "MCW-1", "C14", "IEC C13 / C14", 15, "UPS-backed circuit to the control room"),
  pw("P-71", "SW-1", "Port 20 PoE+ (802.3at)", "CAL-1", "GigE PoE input", "RJ45 PoE+", 18, "Power over the same Cat 6A cable as N-30"),
  // Network: star on SW-1; state distribution, control and monitoring.
  net("N-01", "MCW-1", "NIC 10GbE", "SW-1", "Port 1", 15, "Simulation host: authoritative state out"),
  ...[1, 2, 3, 4].map((i) => net(`N-0${i + 1}`, `RN-${i}`, "NIC port 0", "SW-1", `Port ${i + 1}`, 1.5, "State in, telemetry out")),
  net("N-06", "GM-1", "PTP port", "SW-1", "Port 24 (PTP boundary clock)", 1, "IEEE 1588 PTP"),
  ...[1, 2, 3].map((i) => net(`N-1${i}`, `PJ-${i}`, "RJ45 control", "SW-1", `Port ${10 + i}`, 20, "Projector control and status")),
  ...(["VPD-N", "VPD-Z", "VPD-F", "VPD-A"] as const).map((d, i) => net(`N-2${i + 1}`, d, "RJ45 control", "SW-1", `Port ${14 + i}`, 25, "Display power and input control")),
  net("N-30", "CAL-1", "GigE PoE", "SW-1", "Port 20 (PoE)", 18, "Calibration images"),
  net("N-31", "UPS-1", "Network card", "SW-1", "Port 21", 1, "UPS status (SNMP)"),
  // Timing.
  { id: "T-01", kind: "timing", from: "ANT-1", fromPort: "N-type", to: "GM-1", toPort: "SMA antenna in", connector: "N-type / SMA", medium: "LMR-400 coax", lengthM: 30, note: "GNSS time reference" },
  ...[1, 2, 3].map((i): Edge => ({ id: `T-1${i}`, kind: "timing", from: `RN-${i}`, fromPort: "Sync card port 2", to: `RN-${i + 1}`, toPort: "Sync card port 1", connector: "RJ45 frame-lock", medium: "Cat 5e", lengthM: 0.5, planned: true, note: "Frame-lock chain (Quadro Sync II class); planned, not tested" })),
  // Video: render node → fibre transmitter → OM3 → receiver → display/projector.
  dp("V-01", "RN-1", "GPU DP 1", "FTX-1", "DP in", 1),
  fib("F-01", "FTX-1", "FRX-1", 30),
  dp("V-11", "FRX-1", "DP out", "VPD-N", "DP in", 1),
  dp("V-02", "RN-2", "GPU DP 1", "FTX-2", "DP in", 1),
  fib("F-02", "FTX-2", "FRX-2", 30),
  dp("V-12", "FRX-2", "DP out", "VPD-Z", "DP in", 1),
  dp("V-03", "RN-3", "GPU DP 1", "FTX-3", "DP in", 1),
  fib("F-03", "FTX-3", "FRX-3", 32),
  dp("V-13", "FRX-3", "DP out", "VPD-F", "DP in", 1),
  dp("V-04", "RN-3", "GPU DP 2", "FTX-4", "DP in", 1),
  fib("F-04", "FTX-4", "FRX-4", 34),
  dp("V-14", "FRX-4", "DP out", "VPD-A", "DP in", 1),
  ...[1, 2, 3].flatMap((k) => [dp(`V-0${4 + k}`, "RN-4", `GPU DP ${k}`, `FTX-${4 + k}`, "DP in", 1), fib(`F-0${4 + k}`, `FTX-${4 + k}`, `FRX-${4 + k}`, 22), dp(`V-1${4 + k}`, `FRX-${4 + k}`, "DP out", `PJ-${k}`, "DP in", 1)]),
  // Optical: projector light onto the screen.
  ...[1, 2, 3].map((k): Edge => ({ id: `O-0${k}`, kind: "optical", from: `PJ-${k}`, fromPort: "Projection lens", to: "SCR-1", toPort: `Segment ${k}`, connector: "Free-space light path", medium: "Air", lengthM: 3.6 })),
];

export const node = (id: string) => NODES.find((n) => n.id === id);
export const edge = (id: string) => EDGES.find((e) => e.id === id);

/** Physical chain behind each display profile. */
export const PROFILE_CHAIN: Partial<Record<ProfileId, { renderNode: string; outputs: { display: string; path: string[] }[] }>> = {
  nadir: { renderNode: "RN-1", outputs: [{ display: "VPD-N", path: ["V-01", "F-01", "V-11"] }] },
  zenith: { renderNode: "RN-2", outputs: [{ display: "VPD-Z", path: ["V-02", "F-02", "V-12"] }] },
  forward: { renderNode: "RN-3", outputs: [{ display: "VPD-F", path: ["V-03", "F-03", "V-13"] }] },
  aft: { renderNode: "RN-3", outputs: [{ display: "VPD-A", path: ["V-04", "F-04", "V-14"] }] },
  eva: { renderNode: "RN-4", outputs: [1, 2, 3].map((k) => ({ display: `PJ-${k}`, path: [`V-0${4 + k}`, `F-0${4 + k}`, `V-1${4 + k}`] })) },
  overview: { renderNode: "MCW-1", outputs: [] },
};

export interface FacilityState {
  powered: Set<string>;
  onBattery: boolean;
  /** Nodes that receive the mission state from the host over the network. */
  reachable: Set<string>;
  /** Edges carrying current (for flow animation), by kind. */
  live: Set<string>;
  /** Display/projector → video status. */
  video: Map<string, "ok" | "no-signal" | "off">;
  /** Per display profile: what the physical display shows. */
  profile: Map<ProfileId, { video: "ok" | "no-signal" | "off" | "partial"; state: "receiving" | "no-state" | "host"; reasons: string[] }>;
  misaligned: Record<string, [number, number]>;
  notes: string[];
}

/** Evaluate power, network reachability and video signal from the faults. */
export function evaluate(f: HardwareFaults): FacilityState {
  const cut = new Set(f.cables), off = new Set(f.unpowered);
  const ok = (e: Edge) => !cut.has(e.id) && !e.planned;
  const powered = new Set<string>(), live = new Set<string>();
  const notes: string[] = [];
  // Power: propagate from sources. A UPS keeps its outputs live on battery when its input is lost.
  const mainsUp = !off.has("GRID");
  if (mainsUp) powered.add("GRID");
  let onBattery = false;
  let changed = true;
  while (changed) {
    changed = false;
    for (const e of EDGES) {
      if (e.kind !== "power" || !ok(e) || powered.has(e.to) || off.has(e.to)) continue;
      if (powered.has(e.from)) {
        powered.add(e.to);
        live.add(e.id);
        changed = true;
      }
    }
    const ups = node("UPS-1")!;
    if (!powered.has(ups.id) && !off.has(ups.id)) {
      onBattery = true;
      powered.add(ups.id);
      changed = true;
    }
  }
  for (const e of EDGES) if (e.kind === "power" && ok(e) && powered.has(e.from) && powered.has(e.to)) live.add(e.id);
  if (onBattery) notes.push("UPS-1 has lost its input and is supplying the rack from its battery.");
  // Network: reachable from the host through powered devices.
  const reachable = new Set<string>();
  if (powered.has("MCW-1")) {
    reachable.add("MCW-1");
    let grew = true;
    while (grew) {
      grew = false;
      for (const e of EDGES) {
        if (e.kind !== "network" || !ok(e)) continue;
        const [a, b] = [e.from, e.to];
        if (reachable.has(a) && !reachable.has(b) && powered.has(b)) {
          reachable.add(b);
          live.add(e.id);
          grew = true;
        } else if (reachable.has(b) && !reachable.has(a) && powered.has(a)) {
          reachable.add(a);
          live.add(e.id);
          grew = true;
        }
      }
    }
  }
  for (const e of EDGES) if (e.kind === "timing" && ok(e) && powered.has(e.to)) live.add(e.id);
  // Video: each chain needs every cable connected and every active device powered.
  const video = new Map<string, "ok" | "no-signal" | "off">();
  const profile: FacilityState["profile"] = new Map();
  for (const [pid, chain] of Object.entries(PROFILE_CHAIN) as [ProfileId, NonNullable<(typeof PROFILE_CHAIN)[ProfileId]>][]) {
    const reasons: string[] = [];
    const rnUp = powered.has(chain.renderNode);
    if (!rnUp) reasons.push(`${chain.renderNode} has no power`);
    const gotState = chain.renderNode === "MCW-1" ? true : reachable.has(chain.renderNode);
    if (rnUp && !gotState) reasons.push(`${chain.renderNode} cannot reach the simulation host`);
    const outs: ("ok" | "no-signal" | "off")[] = [];
    for (const o of chain.outputs) {
      let v: "ok" | "no-signal" | "off" = "ok";
      if (!powered.has(o.display)) {
        v = "off";
        reasons.push(`${o.display} has no power`);
      } else if (!rnUp) v = "no-signal";
      else
        for (const id of o.path) {
          const e = edge(id)!;
          if (cut.has(id)) {
            v = "no-signal";
            reasons.push(`${id} disconnected (${e.from} ${e.fromPort} → ${e.to} ${e.toPort})`);
            break;
          }
          const dev = e.to === o.display ? null : e.to;
          if (dev && !powered.has(dev)) {
            v = "no-signal";
            reasons.push(`${dev} has no power`);
            break;
          }
        }
      if (v === "ok") for (const id of o.path) live.add(id);
      if (v === "ok" && o.display.startsWith("PJ")) live.add(`O-0${o.display.slice(3)}`);
      video.set(o.display, v);
      outs.push(v);
    }
    const agg = outs.length === 0 ? "ok" : outs.every((x) => x === "ok") ? "ok" : outs.every((x) => x === "off") ? "off" : outs.some((x) => x === "ok") ? "partial" : "no-signal";
    profile.set(pid, { video: agg, state: chain.renderNode === "MCW-1" ? "host" : gotState && rnUp ? "receiving" : "no-state", reasons });
  }
  return { powered, onBattery, reachable, live, video, profile, misaligned: f.misaligned, notes };
}

/** Faults that the operator can inject from the console, with plain descriptions. */
export const FAULT_PRESETS: { id: string; label: string; detail: string; faults: Partial<HardwareFaults> }[] = [
  { id: "video-nadir", label: "Unplug nadir video", detail: "V-11 (fibre receiver → nadir display) disconnected: the display loses its input; RN-1 keeps rendering.", faults: { cables: ["V-11"] } },
  { id: "net-rn3", label: "Unplug RN-3 network", detail: "N-04 (RN-3 → switch) disconnected: forward and aft stop receiving state, go STALE then LOST.", faults: { cables: ["N-04"] } },
  { id: "pdu-a", label: "Remove PDU-A power", detail: "Rack PDU A off: render nodes and the switch stay up on their second supply; GM-1 and the PDU-A-only loads stop.", faults: { unpowered: ["PDU-A"] } },
  { id: "mains", label: "Mains failure", detail: "Facility mains lost: the UPS carries the rack on battery; the mockup displays and projectors go dark.", faults: { unpowered: ["GRID"] } },
  { id: "pj2-misalign", label: "Knock projector 2", detail: "PJ-2 yawed 1.2° and pitched −0.6°: its image shifts on the screen and the blend seams break.", faults: { misaligned: { "PJ-2": [1.2, -0.6] } } },
];
