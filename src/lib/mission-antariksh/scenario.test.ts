import { describe, expect, it } from "vitest";
import { FAULTS, MISSION_END, PHASES, campaignPlan, contractTimeline, cuesAt, eventsUntil, phaseAt } from "./scenario";
import { SYSTEMS } from "@/data/mission-antariksh/systems";

describe("M-SCENARIO", () => {
  it("builds the EoI quantum: dry rehearsal, then six campaigns in two phases of three", () => {
    const plan = campaignPlan();
    expect(plan[0]).toMatchObject({ id: "DR", phase: 0 });
    expect(plan.filter((c) => c.phase > 0)).toHaveLength(6);
    expect(plan.filter((c) => c.phase === 1)).toHaveLength(3);
    expect(plan.filter((c) => c.phase === 2)).toHaveLength(3);
  });
  it("contract is 12 + 24 months, extendable by up to 36", () => {
    const tl = contractTimeline();
    expect(tl.map((x) => [x.from, x.to])).toEqual([[0, 12], [12, 36], [36, 72]]);
  });
  it("phases are contiguous and cover the mission clock", () => {
    for (let i = 1; i < PHASES.length; i++) expect(PHASES[i].from).toBe(PHASES[i - 1].to);
    expect(PHASES[0].from).toBe(0);
    expect(MISSION_END).toBe(PHASES.at(-1)!.to);
  });
  it("covers the activities of Section 1.6 and every phase names real EoI systems", () => {
    const slugs = new Set(SYSTEMS.map((s) => s.slug));
    for (const p of PHASES) for (const s of p.systems) expect(slugs.has(s)).toBe(true);
    for (const f of FAULTS) expect(slugs.has(f.system)).toBe(true);
    const ids = PHASES.map((p) => p.id);
    for (const a of ["launch", "ascent", "orbit", "rendezvous", "docking", "transfer", "robotics", "eva", "reentry", "descent", "splashdown"]) expect(ids).toContain(a);
  });
  it("phaseAt is defined everywhere on the clock", () => {
    for (let t = 0; t < MISSION_END; t += 0.5) expect(phaseAt(t)).toBeDefined();
  });
  it("events are time-ordered and include injected faults only", () => {
    const ev = eventsUntil(300, ["F-ARRAY-JAM"]);
    expect(ev.filter((e) => e.kind === "fault")).toHaveLength(1);
    for (let i = 1; i < ev.length; i++) expect(ev[i].t).toBeGreaterThanOrEqual(ev[i - 1].t);
  });
  it("launch raises the cues; the abort fault saturates them during ascent", () => {
    expect(cuesAt(25).vibration).toBeGreaterThan(0.9);
    expect(cuesAt(45).compression).toBeLessThan(1);
    expect(cuesAt(45, ["F-ABORT"]).compression).toBe(1);
  });
});
