import type { Classification, ImplStatus, Maturity } from "@/data/mission-antariksh/types";

export const MATURITY_TONE: Record<Maturity, "tested" | "visual" | "spec" | "planned"> = {
  "Simulation (tested)": "tested",
  Visualisation: "visual",
  Specification: "spec",
  Planned: "planned",
};

export const STATUS_TONE: Record<ImplStatus, "tested" | "visual" | "documented" | "planned" | "na" | "private"> = {
  tested: "tested",
  visualised: "visual",
  documented: "documented",
  planned: "planned",
  "not-applicable": "na",
  private: "private",
};

export const SOURCE_TONE: Record<Classification, "eoi" | "spec" | "visual" | "assumption" | "rfp" | "tested" | "planned"> = {
  eoi: "eoi",
  derived: "spec",
  representative: "visual",
  assumption: "assumption",
  estimate: "spec",
  rfp: "rfp",
  implemented: "tested",
  planned: "planned",
  validated: "tested",
};
