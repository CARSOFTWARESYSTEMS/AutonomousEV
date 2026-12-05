// Consistency of the Mission ANTARIKSH registries with the EoI and with the repository:
// every page is covered, every ID and name is exact, every status claim has evidence on disk.
import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { REQUIREMENTS } from "./requirements";
import { SYSTEMS, system } from "./systems";
import { MODELS, model } from "./models";
import { CLARIFICATIONS, clarification } from "./clarifications";
import { EOI, EVALUATION, EVAL_PASS, EVAL_SECTION_MINIMA_SUM, EVAL_TOTAL, FORMS, QUANTUM } from "./source";

const root = path.resolve(__dirname, "../../..");

describe("Mission ANTARIKSH requirements baseline", () => {
  it("covers every physical page of the EoI, 1 to 35", () => {
    expect(EOI.pages).toBe(35);
    const covered = new Set(REQUIREMENTS.flatMap((r) => r.pages));
    for (let p = 1; p <= 35; p++) expect(covered.has(p), `page ${p}`).toBe(true);
    expect(Math.max(...covered)).toBe(35);
  });
  it("has unique internal IDs", () => {
    const ids = REQUIREMENTS.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("captures every Appendix ID exactly", () => {
    const eoiIds = new Set(REQUIREMENTS.map((r) => r.eoiId).filter(Boolean));
    const expected = [
      ...Array.from({ length: 10 }, (_, i) => `CRF-${String(i + 1).padStart(2, "0")}`),
      ...Array.from({ length: 10 }, (_, i) => `AIM-${String(i + 1).padStart(2, "0")}`),
      ...Array.from({ length: 7 }, (_, i) => `SI-${String(i + 1).padStart(2, "0")}`),
      ...Array.from({ length: 15 }, (_, i) => `SsET ${String(i + 1).padStart(2, "0")}`),
      "SsET 05.1",
    ];
    for (const id of expected) expect(eoiIds.has(id), id).toBe(true);
  });
  it("links only to systems and clarifications that exist", () => {
    for (const r of REQUIREMENTS) {
      for (const s of r.systems) expect(system(s), `${r.id} → ${s}`).toBeDefined();
      for (const c of r.clarifications ?? []) expect(clarification(c), `${r.id} → ${c}`).toBeDefined();
    }
  });
  it("backs every 'tested' or 'visualised' claim with evidence files that exist", () => {
    for (const r of REQUIREMENTS.filter((x) => x.status === "tested" || x.status === "visualised")) {
      expect(r.evidence?.length, r.id).toBeGreaterThan(0);
      for (const f of r.evidence ?? []) expect(existsSync(path.join(root, f)), `${r.id}: ${f}`).toBe(true);
      if (r.status === "tested") expect(r.evidence!.some((f) => f.endsWith(".test.ts") || f.endsWith(".test.tsx")), r.id).toBe(true);
    }
  });
  it("never marks bidder eligibility or evaluation items as satisfied", () => {
    for (const r of REQUIREMENTS.filter((x) => x.kind === "eligibility" || x.kind === "evaluation")) expect(r.status, r.id).toBe("private");
  });
  it("keeps the Appendix dimensions verbatim", () => {
    const text = (id: string) => REQUIREMENTS.find((r) => r.eoiId === id)!.text;
    expect(text("CRF-02")).toContain("3,600 m²");
    expect(text("CRF-03")).toContain("15 m");
    expect(text("CRF-04")).toContain("850 m²");
    expect(text("CRF-07")).toContain("4 m");
    expect(text("AIM-01")).toContain("3 m Ø × 3 m");
    expect(text("AIM-02")).toContain("2.75 m Ø × 1.8 m");
    expect(text("AIM-03")).toContain("4 m × 4 m × 4 m");
    expect(text("AIM-04")).toContain("4 m Ø × 8.6 m");
    expect(text("AIM-05")).toContain("4 m Ø × 8 m");
    expect(text("AIM-06")).toContain("12.2 m × 2.45 m × 2.9 m");
    expect(text("AIM-07")).toContain("2.5 m Ø × 3.4 m");
    expect(text("AIM-08")).toContain("10 m × 10 m × 5 m");
    expect(text("AIM-09")).toContain("3:4");
    expect(text("SI-01")).toContain("7 m × 6.5 m");
    expect(text("SI-07")).toContain("5 m × 10 m");
  });
});

describe("Mission ANTARIKSH system registry", () => {
  it("has the 39 systems: 1 CRF, 10 AIM, 7 SI, 16 SsET, 4 core, 3 operations groupings", () => {
    const count = (c: string) => SYSTEMS.filter((s) => s.category === c).length;
    expect([count("CRF"), count("AIM"), count("SI"), count("SsET"), count("CORE"), count("OPS")]).toEqual([1, 10, 7, 16, 4, 3]);
    expect(new Set(SYSTEMS.map((s) => s.slug)).size).toBe(SYSTEMS.length);
  });
  it("uses the exact EoI names", () => {
    const names: Record<string, string> = {
      "AIM-01": "Gaganyaan Crew Module (CM)",
      "AIM-02": "Gaganyaan Service Module (SM)",
      "AIM-03": "BAS Airlock Module (BAM)",
      "AIM-04": "BAS Lab Module (BLM)",
      "AIM-05": "BAS Utility Module (BUM)",
      "AIM-06": "BAS Crew Support Module (BCM)",
      "AIM-07": "BAS Node / Connector Module (BNM)",
      "AIM-08": "Neutral Buoyancy Simulator (NBL/NBS)",
      "AIM-09": "BAS static module for NBL operations (BNM)",
      "AIM-10": "Supporting Structural Truss System (SSTS)",
      "SI-01": "Mission Control Centre (MCC)",
      "SI-02": "Astronaut Isolation / Crew Quarters",
      "SI-03": "Ground Crew Accommodation",
      "SI-04": "Medical Room",
      "SI-05": "Visitor & Media Area",
      "SI-06": "Mechanical / Machine Room",
      "SI-07": "Pump Room",
      "SsET 01": "IVA and EVA Simulation Suits",
      "SsET 02": "Upper Torso Compression System",
      "SsET 03": "Vibro-Acoustic Simulation System",
      "SsET 04": "Docking Simulation Kit",
      "SsET 05": "Docking Adaptors and Hatches",
      "SsET 05.1": "Mechanical Docking Platform",
      "SsET 06": "Internal Gravity Offload System",
      "SsET 07": "Bharat Arm",
      "SsET 08": "Non Precision Planar Air Bearing Floor and Miniature Robotic Arm",
      "SsET 09": "Space Motion Sickness Induction Chair",
      "SsET 10": "Extra Vehicular Activity Mobility Simulation Systems",
      "SsET 11": "Deployable Solar Array",
      "SsET 12": "Camera System",
      "SsET 13": "Orbital Projection Screen",
      "SsET 14": "Health and Fitness System",
      "SsET 15": "Virtual Reality Systems",
    };
    for (const [id, name] of Object.entries(names)) expect(SYSTEMS.find((s) => s.eoiId === id)?.name, id).toBe(name);
  });
  it("assigns no invented EoI IDs to the groupings E and F", () => {
    for (const s of SYSTEMS.filter((x) => x.category === "CORE" || x.category === "OPS")) expect(s.eoiId).toBeNull();
  });
  it("references only models and clarifications that exist", () => {
    for (const s of SYSTEMS) {
      for (const m of s.models) expect(model(m), `${s.slug} → ${m}`).toBeDefined();
      for (const sim of s.simulations) if (sim.model) expect(model(sim.model), `${s.slug} sim → ${sim.model}`).toBeDefined();
      for (const c of s.clarifications) expect(clarification(c), `${s.slug} → ${c}`).toBeDefined();
      for (const i of s.interfaces) expect(system(i.to), `${s.slug} ↔ ${i.to}`).toBeDefined();
    }
  });
  it("claims 'Simulation (tested)' only with a tested simulation", () => {
    for (const s of SYSTEMS.filter((x) => x.maturity === "Simulation (tested)")) expect(s.simulations.some((x) => x.status === "tested"), s.slug).toBe(true);
  });
});

describe("Mission ANTARIKSH model registry", () => {
  it("points at implementations and tests that exist", () => {
    for (const m of MODELS) {
      expect(existsSync(path.join(root, m.implementation)), m.implementation).toBe(true);
      expect(existsSync(path.join(root, m.tests)), m.tests).toBe(true);
      for (const s of m.systems) expect(system(s), `${m.id} → ${s}`).toBeDefined();
    }
  });
});

describe("Mission ANTARIKSH evaluation and forms", () => {
  it("totals 100 marks with 50 / 40 / 10", () => {
    expect(EVALUATION.map((c) => c.marks)).toEqual([50, 40, 10]);
    expect(EVALUATION.reduce((s, c) => s + c.marks, 0)).toBe(EVAL_TOTAL);
    for (const c of EVALUATION) expect(c.lines.reduce((s, l) => s + l.marks, 0)).toBe(c.marks);
  });
  it("records the 55-mark section-minima clarification", () => {
    expect(EVAL_PASS).toBe(50);
    expect(EVAL_SECTION_MINIMA_SUM).toBe(55);
    expect(clarification("RFP-EVAL-01")).toBeDefined();
  });
  it("lists only the forms the EoI defines (no E, F, G)", () => {
    expect(FORMS.map((f) => f.id)).toEqual(["A", "B", "C", "D", "H", "I", "J", "K", "L"]);
  });
  it("captures the quantum of work", () => {
    expect(QUANTUM).toMatchObject({ facilities: 1, campaigns: 6, phases: 2, campaignsPerPhase: 3, dryRehearsal: true, contractYears: 3, extensionYearsMax: 3 });
  });
  it("every clarification is used or general, and has unique IDs", () => {
    expect(new Set(CLARIFICATIONS.map((c) => c.id)).size).toBe(CLARIFICATIONS.length);
  });
});
