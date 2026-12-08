// RFP clarification register: every point where the EoI is silent, ambiguous or internally
// inconsistent. The demonstrator never resolves one silently; `interim` says what it shows meanwhile.
import type { Clarification } from "./types";
import { neutralise } from "./naming";

export const CLARIFICATIONS: Clarification[] = [
  // ── Bid process ──
  { id: "RFP-ADM-01", pages: [5, 6], topic: "Query deadline", issue: "Item (g) requires pre-EoI queries at least five days before the 11 Dec 2026 meeting (i.e. by 6 Dec 2026); Table 1 gives 15 Dec 2026 as the last date for clarification.", interim: "Both dates are shown; the earlier one is treated as binding for pre-meeting queries.", systems: [] },
  { id: "RFP-ADM-02", pages: [5, 6], topic: "Time of day", issue: "\"Due date & time\" is required but Table 1 states dates only.", interim: "Dates shown without a time.", systems: [] },
  { id: "RFP-ADM-03", pages: [6], topic: "Pre-EoI presentation", issue: "\"Pre-EoI Presentation by vendor\" (18 Dec 2026) has no stated format, duration or content.", interim: "The customer demonstration mode is built so it can serve such a presentation if asked.", systems: [] },
  { id: "RFP-ADM-04", pages: [3, 21], topic: "Company form", issue: "Page 3 lists Public Ltd. as a company status; eligibility (a) requires a Private Limited Company for the vendor or lead.", interim: "Eligibility (a) is shown as written.", systems: [] },
  { id: "RFP-ADM-05", pages: [2], topic: "Annexures", issue: "Page 2 refers to the EoI \"and its Annexures\"; the document has an Appendix but no Annexure and no drawings.", interim: "All layouts are conceptual and say so.", systems: ["closed-roof-facility"] },
  { id: "RFP-ADM-06", pages: [27, 29], topic: "FY 2025-26 financials", issue: "Form H asks for FY 2025-26 figures; Form J allows unaudited 2025-26 statements when audited ones are unavailable.", interim: "Recorded only; bidder financials are private and never shown.", systems: [] },
  // ── Evaluation ──
  { id: "RFP-EVAL-01", pages: [18, 19, 20, 22], topic: "Pass mark", issue: "Section minima 25 + 20 + 10 = 55 exceed the stated overall pass mark of 50.", interim: "Both the stated 50 and the effective 55 are shown, flagged.", systems: [] },
  { id: "RFP-EVAL-02", pages: [16], topic: "Criterion 1(a) basis", issue: "1(a)'s heading describes design and fabrication capability; its scale counts documented missions only.", interim: "Shown as written.", systems: [] },
  { id: "RFP-EVAL-03", pages: [17], topic: "Criterion 1(c)", issue: "No partial scale for international exposure (10 or 0?); \"global space research entities within India\" is ambiguous.", interim: "Shown as written.", systems: [] },
  { id: "RFP-EVAL-04", pages: [16, 20, 22], topic: "Forms E, F, G", issue: "Forms A, B, C, D, H, I, J, K and L exist; E, F and G are not defined.", interim: "No Form E, F or G is invented.", systems: [] },
  // ── CRF ──
  { id: "RFP-CRF-01", pages: [31], topic: "CRF-02 wording", issue: "\"Minimum 3,600 m² internal clear all four sides area\": whether this is clear-span area, net of columns, or gross internal area.", interim: "Checked as net internal floor area inside the walls; columns shown on the wall line.", systems: ["closed-roof-facility"] },
  { id: "RFP-CRF-02", pages: [31], topic: "CRF-04 layout drawing", issue: "CRF-04 says \"refer the drawing for layout\"; no drawing is included.", interim: "A conceptual layout, labelled \"pending the approved reference drawing\".", systems: ["closed-roof-facility"] },
  { id: "RFP-CRF-03", pages: [31], topic: "CRF-05 doors", issue: "\"A total of: 1. 03 Main Heavy Vehicle entry/exits and 2. main exits with motorized rolling shutter, minimum 6 m × 6 m\": the count of item 2 is missing and which item the 6 × 6 m minimum applies to is unclear. HSFC marks it \"to be discussed\".", interim: "Three 6 × 6 m heavy-vehicle doors are drawn; the item-2 exits are drawn as personnel exits with no count claimed.", systems: ["closed-roof-facility"] },
  { id: "RFP-CRF-04", pages: [31, 33], topic: "Area allocation", issue: "Whether SI rooms and the NBS sit inside the 850 m² AIM clearance area or elsewhere within the 3,600 m².", interim: "The NBS is inside the AIM zone; SI rooms are outside it. Both are labelled conceptual.", systems: ["closed-roof-facility", "neutral-buoyancy-simulator"] },
  // ── AIM ──
  { id: "RFP-AIM-01", pages: [32], topic: "AIM-05 description", issue: "AIM-05 (BAS Utility Module) is described as a \"laboratory module\", apparently carried over from AIM-04.", interim: "Modelled as a utility module with the AIM-05 dimensions.", systems: ["bas-utility-module"] },
  { id: "RFP-AIM-02", pages: [32, 33], topic: "Duplicate abbreviation", issue: "AIM-09 uses \"BNM\", the abbreviation of AIM-07.", interim: "Both keep \"BNM\" as written; IDs (AIM-07, AIM-09) disambiguate.", systems: ["bas-node-module", "bas-static-module-nbl"] },
  { id: "RFP-AIM-03", pages: [32], topic: "NBS diagram", issue: "AIM-08 refers to \"the diagram\" and an \"Infrastructure requirement section\" that are not in the document.", interim: "Representative pump, filter and drainage arrangement, labelled representative.", systems: ["neutral-buoyancy-simulator", "pump-room"] },
  { id: "RFP-AIM-04", pages: [33], topic: "AIM-09 reference module", issue: "Which BAS module is reproduced at 3:4 scale, and therefore its dimensions, is not stated.", interim: "Assumed 3:4 of the BAS Lab Module (3.0 m Ø × 6.45 m); marked as an assumption.", systems: ["bas-static-module-nbl"] },
  { id: "RFP-AIM-05", pages: [32, 33], topic: "Module interfaces", issue: "Hatch sizes, adapter geometry and internal architecture of Gaganyaan and BAS modules are not given (\"internal scenarios… internal architecture of Gaganyaan and BAS\").", interim: "Representative interiors and hatches; no official geometry is claimed.", systems: ["gaganyaan-crew-module", "bas-airlock-module", "bas-lab-module", "bas-utility-module", "bas-crew-support-module", "bas-node-module"] },
  { id: "RFP-AIM-06", pages: [33], topic: "SSTS loads", issue: "Module masses and load cases for the mild-steel truss are not given.", interim: "Representative masses and section properties, marked as assumptions; no construction approval is implied.", systems: ["supporting-structural-truss-system"] },
  // ── SI ──
  { id: "RFP-SI-01", pages: [33], topic: "Area rounding", issue: "SI-01 7 × 6.5 m = 45.5 m² (stated 45 m²); SI-02 and SI-04 7 × 7.2 m = 50.4 m² (stated 50 m²).", interim: "Both the stated area and the dimensional product are displayed; neither is changed.", systems: ["mission-control-centre", "astronaut-isolation-crew-quarters", "medical-room"] },
  { id: "RFP-SI-02", pages: [33], topic: "Visitor area size", issue: "SI-05 area is \"As required\".", interim: "A representative gallery area, labelled representative.", systems: ["visitor-media-area"] },
  { id: "RFP-SI-03", pages: [33], topic: "Medical equipment", issue: "Medical equipment and procedures are not specified.", interim: "Equipment shown conceptually; no medical procedure is presented.", systems: ["medical-room"] },
  // ── SsET ──
  { id: "RFP-SSET-01", pages: [34], topic: "Habitation module", issue: "SsET 06 refers to a \"BAS habitation/laboratory module\"; the AIM list has no habitation module.", interim: "Shown inside the BAS Lab Module (AIM-04) and noted for the BAS Crew Support Module (AIM-06).", systems: ["internal-gravity-offload-system"] },
  { id: "RFP-SSET-02", pages: [35], topic: "Solar array size", issue: "SsET 11 gives no array size or panel count for the SM demonstrator and no number of static BAS assemblies.", interim: "Representative three-panel wings sized to the 2.75 m SM.", systems: ["deployable-solar-array"] },
  { id: "RFP-SSET-03", pages: [35], topic: "Viewport locations", issue: "SsET 13 does not locate the module viewports.", interim: "Representative viewport positions.", systems: ["orbital-projection-screen"] },
  { id: "RFP-SSET-04", pages: [34], topic: "Bharat Arm configuration", issue: "No geometry, joint count, reach, payload or actuator specification is given for the Bharat Arm.", interim: "A representative five-joint arm; every dimension is an assumption.", systems: ["bharat-arm"] },
  { id: "RFP-SSET-05", pages: [34], topic: "Docking platform axes", issue: "SsET 05.1 does not specify the platform's degrees of freedom, stroke or payload.", interim: "A representative three-axis approach stage plus yaw; no Stewart platform is assumed.", systems: ["mechanical-docking-platform"] },
  { id: "RFP-SSET-06", pages: [34], topic: "Human exposure limits", issue: "Compression, vibration, acoustic and rotation exposure limits for crew are not given (SsET 02, 03, 09, 10).", interim: "Simulations run on a virtual test mannequin only; no human exposure profile is stated.", systems: ["upper-torso-compression-system", "vibro-acoustic-simulation-system", "space-motion-sickness-induction-chair", "eva-mobility-simulation-systems"] },
  { id: "RFP-SSET-07", pages: [35], topic: "Final selections", issue: "SsET 14 and SsET 15 defer equipment, scope and protocols to the RFP.", interim: "Representative environments with synthetic data; nothing presented as final.", systems: ["health-and-fitness-system", "virtual-reality-systems"] },
  // ── Contract ──
  { id: "RFP-CON-01", pages: [12, 15], topic: "Site", issue: "The site is \"identified/approved by HSFC\" (8a(a)); its location and existing building are not known.", interim: "Facility shown on a generic site.", systems: ["closed-roof-facility"] },
  { id: "RFP-CON-02", pages: [13], topic: "Transfer of technology", issue: "ToT is conditional and limited to systems HSFC identifies; scope deferred to the RFP.", interim: "No HSFC data is assumed; every geometry is representative.", systems: [] },
];

export const clarification = (id: string) => CLARIFICATIONS.find((c) => c.id === id);

neutralise(CLARIFICATIONS);
