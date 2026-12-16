"use client";
// Live readouts shared by the opening, the Experience and Mission Control. Every value is read from the
// runtime at render time (engine-derived or measured); nothing here is a fixed number.
import { fmtMet } from "@/lib/orbital-projection/engine/engine";
import { attitudeOf } from "@/lib/orbital-projection/engine/mission";
import type { Runtime } from "../runtime";
import type { Fact } from "../experience/scenes";

/** True while a display client shows its identify card. */
export const identifying = (c: { identifyUntil: number }) => c.identifyUntil > performance.now();

export const fmtT = (s: number) => {
  const a = Math.abs(s);
  const m = Math.floor(a / 60), sec = Math.floor(a % 60);
  return `${s < 0 ? "−" : ""}${m}:${String(sec).padStart(2, "0")}`;
};

export function lightLabel(state: string) {
  return state === "sunlit" ? "Sunlit" : state === "penumbra" ? "Penumbra" : "Eclipse (umbra)";
}

/** Next eclipse entry/exit relative to now. */
export function nextTransition(rt: Runtime) {
  const q = rt.engine.schedule.query(rt.engine.config, rt.d.met);
  const n = q.next;
  return n ? { kind: n.kind, inS: n.t - rt.d.met } : null;
}

/**
 * Host-side view of the display clients: counts by link state, the worst MET difference (what a client
 * shows minus the host's MET at the same instant: zero in steady state by construction, non-zero while a
 * client holds, slews or extrapolates a state the host has already changed) and the worst clock
 * uncertainty, ±RTT/2 of each client's best ping.
 */
export function clientSummary(rt: Runtime) {
  const now = rt.engine.now();
  let ok = 0, stale = 0, lost = 0, worst: number | null = null, uncertainty: number | null = null;
  for (const c of rt.host.clients.values()) {
    if (c.closed) continue;
    const l = rt.host.link(c, now);
    if (l === "connected") ok++;
    else if (l === "stale") stale++;
    else lost++;
    const a = rt.host.alignmentMs(c);
    if (a !== null && l === "connected") worst = worst === null ? Math.abs(a) : Math.max(worst, Math.abs(a));
    const rtt = c.status?.rttMs;
    if (rtt !== null && rtt !== undefined && l === "connected") uncertainty = Math.max(uncertainty ?? 0, rtt / 2);
  }
  return { ok, stale, lost, total: ok + stale + lost, worstAlignmentMs: worst, clockUncertaintyMs: uncertainty };
}

export function factValue(rt: Runtime, f: Fact): { v: string; l: string } {
  const d = rt.d;
  switch (f) {
    case "altitude":
      return { v: `${d.altitudeKm.toFixed(0)} km`, l: "Altitude" };
    case "speed":
      return { v: `${d.speedKms.toFixed(2)} km/s`, l: "Orbital speed" };
    case "period":
      return { v: `${(d.periodS / 60).toFixed(1)} min`, l: "Period" };
    case "subpoint":
      return { v: `${Math.abs(d.latDeg).toFixed(1)}° ${d.latDeg >= 0 ? "N" : "S"}, ${Math.abs(d.lonDeg).toFixed(1)}° ${d.lonDeg >= 0 ? "E" : "W"}`, l: "Below the station" };
    case "light":
      return { v: lightLabel(d.light.state), l: "Illumination" };
    case "next": {
      const n = nextTransition(rt);
      return n ? { v: `${n.kind === "entry" ? "Sunset" : "Sunrise"} in ${fmtT(n.inS)}`, l: "Next transition" } : { v: "None this orbit", l: "Next transition" };
    }
    case "beta":
      return { v: `${d.betaDeg.toFixed(1)}°`, l: "Beta angle" };
    case "eclipse":
      return { v: d.eclipseS > 0 ? `${(d.eclipseS / 60).toFixed(1)} min` : "None", l: "Eclipse per orbit" };
    case "sunlit":
      return { v: `${((d.periodS - d.eclipseS) / 60).toFixed(1)} min`, l: "Sunlight per orbit" };
    case "met":
      return { v: fmtMet(d.met), l: "Mission elapsed" };
    case "rate":
      return { v: `${rt.engine.clock.rate}×`, l: "Time rate" };
    case "attitude": {
      const a = attitudeOf(d);
      return { v: `${a.yawDeg.toFixed(0)}° · ${a.pitchDeg.toFixed(0)}° · ${a.rollDeg.toFixed(0)}°`, l: "Yaw · pitch · roll" };
    }
    case "quat": {
      const q = d.qLvlhBody;
      return { v: `[${q.map((x) => x.toFixed(3)).join(", ")}]`, l: "q LVLH→body (x, y, z, w)" };
    }
    case "clients": {
      const c = clientSummary(rt);
      return { v: `${c.ok} of ${c.total} live`, l: "Display clients" };
    }
    case "alignment": {
      const c = clientSummary(rt);
      return { v: c.worstAlignmentMs === null ? "—" : `${c.worstAlignmentMs.toFixed(1)} ms`, l: "Worst MET difference" };
    }
    case "fps": {
      const s = rt.renderer?.stats;
      return { v: s ? `${s.fps} fps` : "—", l: "Measured on this device" };
    }
  }
}
