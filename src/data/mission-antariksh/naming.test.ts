// The public naming rule (R2): Mission ANTARIKSH pages name no company and no country other than
// India / Bharat, and only Gamyaa Aero Systems or EV.ENGINEER as organisations. Every string the
// registries and the cinematic publish is scanned after the naming pass has run.
import { describe, expect, it } from "vitest";
import { FORBIDDEN_PUBLIC_NAMES, neutral } from "./naming";
import { SYSTEMS } from "./systems";
import { REQUIREMENTS } from "./requirements";
import { MODELS } from "./models";
import { CLARIFICATIONS } from "./clarifications";
import { ASSEMBLIES } from "./assemblies";
import { CATEGORY, CLASSIFICATIONS, KIND_LABEL, STATUS_LABEL } from "./types";
import { EOI, ELIGIBILITY, EVALUATION, FORMS, PROCUREMENT_STEPS, QUANTUM } from "./source";
import { FAULTS, PHASES } from "@/lib/mission-antariksh/scenario";
import { SCENES } from "@/components/mission-antariksh/landing/cinematic";

/** Every string reachable from a value, with its path. */
function strings(value: unknown, path = "$", out: [string, string][] = []): [string, string][] {
  if (typeof value === "string") out.push([path, value]);
  else if (Array.isArray(value)) value.forEach((v, i) => strings(v, `${path}[${i}]`, out));
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) if (typeof v !== "function") strings(v, `${path}.${k}`, out);
  return out;
}

const PUBLISHED: Record<string, unknown> = { SYSTEMS, REQUIREMENTS, MODELS, CLARIFICATIONS, ASSEMBLIES, CATEGORY, CLASSIFICATIONS, KIND_LABEL, STATUS_LABEL, EOI, ELIGIBILITY, EVALUATION, FORMS, PROCUREMENT_STEPS, QUANTUM, FAULTS, PHASES, SCENES };

describe("public naming rule", () => {
  for (const [name, value] of Object.entries(PUBLISHED)) {
    it(`${name} names no company and no other country`, () => {
      const hits = strings(value, name).filter(([, s]) => FORBIDDEN_PUBLIC_NAMES.test(s));
      expect(hits.map(([p, s]) => `${p}: ${s.match(FORBIDDEN_PUBLIC_NAMES)?.[0]} in “${s.slice(0, 90)}”`)).toEqual([]);
    });
  }

  it("rewrites agency names into neutral, grammatical English", () => {
    expect(neutral("Not a substitute for HSFC's reference drawing.")).toBe("Not a substitute for the agency's reference drawing.");
    expect(neutral("Not affiliated with ISRO or HSFC.")).toBe("Not affiliated with any government agency.");
    expect(neutral("HSFC/EoI/02/2026-27")).toBe("EoI No. 02/2026-27");
    expect(neutral("No HSFC data is used.")).toBe("No agency data is used.");
  });

  it("keeps India, Bharat and the permitted organisation names", () => {
    for (const ok of ["India", "Bharat Arm", "Bharatiya Antariksh Station", "Gamyaa Aero Systems", "EV.ENGINEER"]) expect(FORBIDDEN_PUBLIC_NAMES.test(ok)).toBe(false);
  });
});
