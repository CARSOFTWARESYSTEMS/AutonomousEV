// Types shared by the Mission ANTARIKSH registries: the requirements baseline, the system
// registry, the hardware assemblies, the model registry and the clarification register.
// Every page, document and test reads these registries; nothing restates them.
import { neutralise } from "./naming";

/** The classifications the briefs require on every requirement, component and simulation. */
export type Classification =
  | "eoi" // EoI-specified requirement
  | "derived" // derived engineering requirement
  | "representative" // representative engineering design
  | "assumption" // simulation assumption
  | "estimate" // engineering estimate: a standard dimensional series or common practice, to confirm against the procured item
  | "rfp" // RFP clarification required
  | "implemented" // implemented and tested functionality
  | "planned" // planned functionality
  | "validated"; // physically validated functionality (only with real evidence; none exists)

export const CLASSIFICATIONS: Record<Classification, { label: string; text: string }> = {
  eoi: { label: "EoI-specified", text: "Stated in HSFC/EoI/02/2026-27; page and section are cited." },
  derived: { label: "Derived requirement", text: "Follows from an EoI requirement by engineering reasoning; the reasoning is recorded." },
  representative: { label: "Representative design", text: "Our own engineering configuration, consistent with the EoI dimensions. Not official geometry." },
  assumption: { label: "Simulation assumption", text: "A parameter chosen for the simulation; replace it with approved data when available." },
  estimate: { label: "Engineering estimate", text: "A size from a standard dimensional series or common engineering practice (fasteners, flanges, rails, racks). Confirm against the procured item; no part number or rating is implied." },
  rfp: { label: "RFP clarification", text: "The EoI is silent or ambiguous; recorded in the clarification register." },
  implemented: { label: "Implemented & tested", text: "Running in this demonstrator, with automated tests named in the evidence." },
  planned: { label: "Planned", text: "Designed or scheduled, not built. Never shown as working." },
  validated: { label: "Physically validated", text: "Demonstrated on physical hardware with recorded evidence. Nothing is in this state today." },
};

export type RequirementKind =
  | "administrative"
  | "date"
  | "process"
  | "objective"
  | "scope"
  | "contract"
  | "responsibility-vendor"
  | "responsibility-hsfc"
  | "resources"
  | "technology-transfer"
  | "evaluation"
  | "eligibility"
  | "form"
  | "engineering";

export const KIND_LABEL: Record<RequirementKind, string> = {
  administrative: "Administrative",
  date: "Schedule",
  process: "Procurement process",
  objective: "Objective",
  scope: "Scope of work",
  contract: "Contract & quantum",
  "responsibility-vendor": "Vendor responsibility",
  "responsibility-hsfc": "HSFC responsibility",
  resources: "Resources",
  "technology-transfer": "Transfer of technology",
  evaluation: "Technical evaluation",
  eligibility: "Eligibility",
  form: "Response form",
  engineering: "Engineering (Appendix)",
};

/** How a requirement is (or will be) verified. Bidder evidence is never verified by this demonstrator. */
export type Verification = "Inspection" | "Analysis" | "Demonstration" | "Test" | "Review" | "Bidder evidence (private)" | "Process compliance";

/**
 * Where the demonstrator stands on a requirement.
 * - tested: implemented, with automated tests named in `evidence`
 * - visualised: shown in 3D/UI with EoI values, no behavioural model
 * - documented: captured and explained, nothing to run
 * - planned: designed or scheduled, not built
 * - not-applicable: a bid-process or contractual item a software demonstrator cannot satisfy
 * - private: bidder evidence, kept out of the public site
 */
export type ImplStatus = "tested" | "visualised" | "documented" | "planned" | "not-applicable" | "private";

export const STATUS_LABEL: Record<ImplStatus, string> = {
  tested: "Implemented & tested",
  visualised: "Visualised",
  documented: "Documented",
  planned: "Planned",
  "not-applicable": "Bid process (not a demonstrator item)",
  private: "Bidder evidence (private)",
};

export interface Requirement {
  /** Internal traceability ID, e.g. MA-CRF-02. */
  id: string;
  /** The EoI's own ID where it has one (CRF-02, AIM-04, SsET 05.1, 8a(e)). */
  eoiId?: string;
  /** Physical PDF page(s), 1–35. */
  pages: number[];
  /** EoI section, e.g. "8a(e)" or "Appendix A". */
  section: string;
  kind: RequirementKind;
  /** The requirement as the EoI states it (quoted or closely paraphrased; quotes are marked). */
  text: string;
  /** Our reading of it, where reading is needed. */
  interpretation?: string;
  /** Systems (registry slugs) the requirement is realised by. */
  systems: string[];
  verification: Verification;
  status: ImplStatus;
  /** Files or tests that back the status. */
  evidence?: string[];
  /** Clarification register IDs. */
  clarifications?: string[];
  /** Marked mandatory by the EoI. */
  mandatory?: boolean;
}

export type Category = "CRF" | "AIM" | "SI" | "SsET" | "CORE" | "OPS";

export const CATEGORY: Record<Category, { letter: string; name: string; text: string; source: string }> = {
  CRF: { letter: "A", name: "Closed Roof Facility (CRF)", text: "The one integrated hangar that houses every module, system and support facility.", source: "Appendix A, pages 31–32" },
  AIM: { letter: "B", name: "Analog Infrastructure Modules (AIM)", text: "Representative Gaganyaan and Bharatiya Antariksh Station modules, the neutral buoyancy simulator and the truss that carries them.", source: "Appendix B, pages 32–33" },
  SI: { letter: "C", name: "Supporting Infrastructure (SI)", text: "Mission control, crew and ground-crew accommodation, medical, visitor, machine and pump rooms.", source: "Appendix C, page 33" },
  SsET: { letter: "D", name: "Space Specific Engineering Tasks (SsET)", text: "The fifteen principal engineering systems plus the associated Mechanical Docking Platform (SsET 05.1).", source: "Appendix, pages 33–35" },
  CORE: { letter: "E", name: "Critical In-House Subsystems", text: "IoT frameworks, specialised sensor arrays, telemetry modules and mission control software. An organisational grouping of 8a(e) and 9(2c); no EoI IDs are assigned.", source: "Section 8a(e) p14 · 9(2c) p19 · Form D pp26–27" },
  OPS: { letter: "F", name: "Integrated Mission Operations & Engineering Responsibilities", text: "Campaigns, quality, safety, documentation and handover from Sections 4, 6, 7 and 8. An organisational grouping; no EoI IDs are assigned.", source: "Sections 4, 6, 7, 8 · pages 12–16" },
};

/** What the demonstrator has for a system today. */
export type Maturity = "Simulation (tested)" | "Visualisation" | "Specification" | "Planned";

export interface Spec {
  label: string;
  value: string;
  source: Classification;
}

export interface Interface {
  /** Registry slug of the other system. */
  to: string;
  kind: "Mechanical" | "Electrical" | "Data" | "Fluid" | "Procedural" | "Visual";
  note: string;
}

export interface SystemEntry {
  slug: string;
  /** Exact EoI ID, or null for the organisational groupings E and F. */
  eoiId: string | null;
  /** Exact EoI name: the primary title everywhere. */
  name: string;
  category: Category;
  pages: number[];
  /** The EoI's wording for this system. */
  eoiText: string;
  specs: Spec[];
  /** One paragraph: what the system is in the facility. */
  summary: string;
  objectives: string[];
  /** Assembly ID in assemblies/, when a 3D engineering model exists. */
  assembly?: string;
  /** Model registry IDs implemented for this system. */
  models: string[];
  simulations: { name: string; model?: string; status: ImplStatus }[];
  interfaces: Interface[];
  telemetry: string[];
  ai: string;
  cyber: string;
  hardwareDev: string[];
  softwareDev: string[];
  testing: string[];
  safety: string[];
  skills: string[];
  tools: string[];
  deliverables: string[];
  assumptions: string[];
  clarifications: string[];
  /** Things the page must never claim for this system. */
  cautions: string[];
  maturity: Maturity;
}

export interface Clarification {
  id: string;
  pages: number[];
  topic: string;
  issue: string;
  /** What the demonstrator does meanwhile. */
  interim: string;
  systems: string[];
}

export interface ModelVariable {
  symbol: string;
  name: string;
  unit: string;
}

export interface ModelEntry {
  id: string;
  name: string;
  version: string;
  systems: string[];
  purpose: string;
  /** KaTeX strings. */
  equations: string[];
  variables: ModelVariable[];
  inputs: string[];
  outputs: string[];
  initial: string;
  boundary: string;
  range: string;
  method: string;
  solver: string;
  assumptions: string[];
  limitations: string[];
  references: string[];
  /** The implementation and the tests that verify it. */
  implementation: string;
  tests: string;
  status: ImplStatus;
}

neutralise([CLASSIFICATIONS, KIND_LABEL, STATUS_LABEL, CATEGORY]);
