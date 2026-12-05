import type { SystemEntry } from "../types";

type Required = Pick<SystemEntry, "slug" | "eoiId" | "name" | "category" | "pages" | "eoiText" | "summary">;

/** Fills the lists a system leaves empty, so every entry has every field. */
export function sys(s: Required & Partial<SystemEntry>): SystemEntry {
  return {
    specs: [],
    objectives: [],
    models: [],
    simulations: [],
    interfaces: [],
    telemetry: [],
    ai: "No AI capability is implemented for this system.",
    cyber: "No command path exists in the public demonstrator; every value shown is simulated and labelled.",
    hardwareDev: [],
    softwareDev: [],
    testing: [],
    safety: [],
    skills: [],
    tools: [],
    deliverables: [],
    assumptions: [],
    clarifications: [],
    cautions: [],
    maturity: "Specification",
    ...s,
  };
}

export const eoi = (label: string, value: string) => ({ label, value, source: "eoi" as const });
export const derived = (label: string, value: string) => ({ label, value, source: "derived" as const });
export const rep = (label: string, value: string) => ({ label, value, source: "representative" as const });
export const assume = (label: string, value: string) => ({ label, value, source: "assumption" as const });
export const rfp = (label: string, value: string) => ({ label, value, source: "rfp" as const });
