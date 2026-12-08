// The authoritative source document and its bid-process facts (pages 1–8, 16–30).
import { neutralise } from "./naming";

export const EOI = {
  title: "Invitation for Expression of Interest [EoI] for End-to-End Realization of Mission ANTARIKSH",
  reference: "HSFC/EoI/02/2026-27",
  date: "26 November 2026",
  dateIso: "2026-11-26",
  issuer: "Human Space Flight Centre (HSFC), Indian Space Research Organisation, Department of Space, Government of India, Bengaluru",
  issuerShort: "Human Space Flight Centre (HSFC), ISRO",
  mission: "Mission ANTARIKSH",
  acronym: "Advanced Native Testbed for Analog Research in Indian Kinetography & Station Hardware",
  pages: 35,
  footerPages: 36,
  sha256: "bf4535a156da75ffe5eb26906d4fa1e7a25c6cc8b309d769935dfb37fa97d4fd",
  downloadFrom: "https://www.isro.gov.in",
  reviewed: "5 December 2026",
} as const;

/**
 * The EoI PDF itself, which the lab page links as its reference document (owner request,
 * 8 December 2026). Kept out of `neutralise`, which would rewrite the host name inside the
 * address; the visible link text names only the document number, so the public naming rule
 * still holds. Checked 8 December 2026: HTTP 200, application/pdf, 1,266,372 bytes.
 */
export const EOI_PDF = {
  url: "https://www.isro.gov.in/media_isro/pdf/Tenders/2026/EOI_26112026.pdf",
  size: "1.3 MB",
} as const;

/** Table 1, page 6. No time of day is given (clarification RFP-ADM-02). */
export const EOI_DATES = [
  { id: "MA-DATE-01", label: "Pre-EoI meeting (hybrid)", date: "2026-12-11" },
  { id: "MA-DATE-02", label: "Last date of submission for clarification", date: "2026-12-15" },
  { id: "MA-DATE-03", label: "Pre-EoI presentation by vendor", date: "2026-12-18" },
  { id: "MA-DATE-04", label: "Last date for submission of EoI", date: "2026-12-30" },
  { id: "MA-DATE-05", label: "Opening date of EoI", date: "2026-12-30" },
] as const;

/** Section 3, page 11: the nine steps from EoI to purchase order. */
export const PROCUREMENT_STEPS = [
  "Call for EoI",
  "Pre-EoI Conference",
  "EoI Response Submission",
  "EoI Evaluation and shortlisting of Vendors/Consortium of Industries",
  "Release of Request for Proposal (RFP)",
  "RFP Response/Bid Submission",
  "Opening of Technical Bid & Evaluation",
  "Opening of Price Bid & Evaluation",
  "Placement of Purchase Order",
] as const;

/** Section 6, page 13, and Section 2, page 10. */
export const QUANTUM = {
  facilities: 1,
  campaigns: 6,
  phases: 2,
  campaignsPerPhase: 3,
  dryRehearsal: true,
  realisationYears: 1,
  operationsYears: 2,
  contractYears: 3,
  extensionYearsMax: 3,
} as const;

export interface EvalLine {
  id: string;
  label: string;
  marks: number;
  scale: string[];
  evidence: string;
  mandatory?: boolean;
}

export interface EvalCriterion {
  id: string;
  number: 1 | 2 | 3;
  title: string;
  marks: number;
  minimum: number;
  forms: string;
  pages: number[];
  lines: EvalLine[];
  remarks: string[];
}

/** Section 9, pages 16–20. Scoring scales are quoted from the EoI. */
export const EVALUATION: EvalCriterion[] = [
  {
    id: "MA-EVAL-1",
    number: 1,
    title: "Operational Track Record & Field Experience in Analog Missions",
    marks: 50,
    minimum: 25,
    forms: "Form A, B, C",
    pages: [16, 17, 18],
    lines: [
      { id: "MA-EVAL-1a", label: "Demonstration of design and fabrication capabilities, expertise for conduct of analog operations", marks: 15, scale: ["More than 08 missions — 15", "06 to 08 missions — 12", "05 missions — 9", "Less than 05 missions — 6"], evidence: "Documented missions or high-fidelity simulations (aerospace, space analog, extreme environment)" },
      { id: "MA-EVAL-1b", label: "Geographic and terrain versatility", marks: 10, scale: ["Extreme low-temperature cold desert terrain — 5", "Hyper-arid, high-saline desert terrain — 5"], evidence: "Proven field deployment experience" },
      { id: "MA-EVAL-1c", label: "International exposure", marks: 10, scale: ["Verified international-scale missions within one year before the EoI issue date — 10"], evidence: "MoUs, joint mission reports or partner letters (Form C)" },
      { id: "MA-EVAL-1d", label: "Cumulative simulation experience", marks: 15, scale: ["More than 60 days — 15", "46 to 60 days — 12", "30 to 45 days — 9", "Less than 30 days — 6"], evidence: "Active, documented analog mission simulation operations (crew changeover allowed)" },
    ],
    remarks: ["Minimum qualifying marks: 25 out of 50.", "Mandatory: minimum five (05) missions, deployment in at least one of the terrains and 30+ days of cumulative simulation."],
  },
  {
    id: "MA-EVAL-2",
    number: 2,
    title: "Infrastructure Capabilities",
    marks: 40,
    minimum: 20,
    forms: "Form D",
    pages: [18, 19],
    lines: [
      { id: "MA-EVAL-2a", label: "Validated infrastructure", marks: 20, scale: ["Deployed, fully operational, independently validated/certified Space/Analog Habitat facility with HITL under the IGSA standard Adherence Matrix — 20"], evidence: "Validation/certification report and IGSA Adherence Matrix", mandatory: true },
      { id: "MA-EVAL-2b", label: "Integrated fabrication facility", marks: 5, scale: ["Owned, or accessible through documented partnership, lease, available-to-use arrangement or collaboration — 5"], evidence: "Machinery list with photographs and proof of ownership or agreement" },
      { id: "MA-EVAL-2c", label: "Self-reliance: proprietary in-house development capability for critical subsystems", marks: 10, scale: ["IoT frameworks — 2.5", "Specialized sensor arrays — 2.5", "Telemetry modules — 2.5", "Mission control software — 2.5"], evidence: "Proof of in-house development / IP ownership and deployment in missions" },
      { id: "MA-EVAL-2d", label: "Documented analog capability", marks: 5, scale: ["Two analog infrastructures completed and deployed with human subjects — 4", "One under development — 1"], evidence: "Sizes, location, development status and photographs" },
    ],
    remarks: ["Minimum qualifying marks: 20 out of 40.", "Criterion 2(a) is mandatory."],
  },
  {
    id: "MA-EVAL-3",
    number: 3,
    title: "Financial Soundness & Leadership Credibility",
    marks: 10,
    minimum: 10,
    forms: "Form H, I and J",
    pages: [20],
    lines: [
      { id: "MA-EVAL-3a", label: "Promoter / Founding Board Member turnover ≥ ₹50 crore from other business(es)", marks: 10, scale: ["Verifiable turnover of ₹50 crore or more — 10 (mandatory, qualifying)"], evidence: "CA certificate FY 2024-25; proof of director role; proof of promoter role in the other entity", mandatory: true },
    ],
    remarks: ["It is mandatory and qualifying marks - 10."],
  },
];

export const EVAL_TOTAL = 100;
export const EVAL_PASS = 50;
/** Sum of the section minima; exceeds EVAL_PASS (clarification RFP-EVAL-01). */
export const EVAL_SECTION_MINIMA_SUM = EVALUATION.reduce((s, c) => s + c.minimum, 0);

/** Section 11 response forms. E, F and G do not exist in the EoI. */
export const FORMS = [
  { id: "A", title: "General details of the industry", pages: [22] },
  { id: "B", title: "Experience in Space Analog / Aerospace / Extreme Environment Missions (with Summary of Missions)", pages: [23, 24] },
  { id: "C", title: "International Exposure", pages: [25] },
  { id: "D", title: "Infrastructure Capabilities (Part 1 infrastructure, Part 2 in-house subsystems)", pages: [26, 27] },
  { id: "H", title: "Financial Details (Part 1 industry financials, Part 2 promoter capitalisation & credibility)", pages: [27, 28] },
  { id: "I", title: "Shareholding pattern", pages: [28] },
  { id: "J", title: "Mandatory supporting documents (I–VII)", pages: [29] },
  { id: "K", title: "Consortium", pages: [29] },
  { id: "L", title: "Acceptance of Compliance Matrix", pages: [30] },
] as const;

/** Section 10, page 21. */
export const ELIGIBILITY = [
  { id: "MA-ELIG-a", text: "The vendor, or the lead vendor of a consortium, is a Private Limited Company incorporated in India under the Companies Act, 1956 or 2013 (copy of the Certificate of Incorporation)." },
  { id: "MA-ELIG-b", text: "Not blacklisted by any Central/State Government institution (self-attested declaration)." },
  { id: "MA-ELIG-c", text: "The vendor/lead possesses a pre-built, fully operational and independently validated/certified Space/Analog Habitat facility with Human-in-the-Loop under the IGSA standard Adherence Matrix." },
  { id: "MA-ELIG-d", text: "A minimum of five (05) documented analog missions or analog simulations, totalling at least thirty (30) days of active simulation operations, with field deployments." },
  { id: "MA-ELIG-e", text: "At least one Promoter / Founding Board Member with verifiable turnover of ₹50 crore or more from other business(es), supported by a CA certificate for FY 2024-25." },
] as const;

neutralise([EOI, QUANTUM, EVALUATION, FORMS, ELIGIBILITY, PROCUREMENT_STEPS]);
