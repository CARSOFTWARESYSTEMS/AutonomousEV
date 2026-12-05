// Regenerates the registry-driven Phase 0 documents in docs/mission-antariksh/ from the same data
// the Research Lab reads: MASTER-REQUIREMENTS, REQUIREMENTS-TRACEABILITY-MATRIX, PROJECT-REGISTRY,
// HARDWARE-COMPONENT-REGISTRY, SIMULATION-REGISTRY and RFP-CLARIFICATIONS.
// Run: node --experimental-strip-types scripts/mission-antariksh-docs.mts
// (imports use the "@/" alias through the small loader below).
import { writeFileSync } from "node:fs";
import { register } from "node:module";

register(
  "data:text/javascript," +
    encodeURIComponent(`
import { pathToFileURL } from "node:url";
import { existsSync } from "node:fs";
const root = ${JSON.stringify(new URL("../src/", import.meta.url).pathname)};
export async function resolve(spec, ctx, next) {
  if (spec.startsWith("@/")) {
    const base = root + spec.slice(2);
    for (const ext of [".ts", ".tsx", "/index.ts"]) if (existsSync(base + ext)) return next(pathToFileURL(base + ext).href, ctx);
  }
  if ((spec.startsWith("./") || spec.startsWith("../")) && !/\\.[a-z]+$/.test(spec)) {
    const u = new URL(spec, ctx.parentURL);
    for (const ext of [".ts", ".tsx", "/index.ts"]) if (existsSync(u.pathname + ext)) return next(pathToFileURL(u.pathname + ext).href, ctx);
  }
  return next(spec, ctx);
}`),
  import.meta.url,
);

const { REQUIREMENTS } = await import("../src/data/mission-antariksh/requirements.ts");
const { SYSTEMS } = await import("../src/data/mission-antariksh/systems/index.ts");
const { MODELS } = await import("../src/data/mission-antariksh/models.ts");
const { CLARIFICATIONS } = await import("../src/data/mission-antariksh/clarifications.ts");
const { ASSEMBLIES, walk, countParts } = await import("../src/data/mission-antariksh/assemblies/index.ts");
const { KIND_LABEL, STATUS_LABEL, CATEGORY, CLASSIFICATIONS } = await import("../src/data/mission-antariksh/types.ts");
const { EOI } = await import("../src/data/mission-antariksh/source.ts");
const { checkLayout } = await import("../src/lib/mission-antariksh/models/crfLayout.ts");

type R = (typeof REQUIREMENTS)[number];
const dir = new URL("../docs/mission-antariksh/", import.meta.url).pathname;
const esc = (s: string) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
const today = "2026-12-05";
const head = (title: string, src: string) => [`# ${title}`, "", `Generated ${today} from \`${src}\` by \`scripts/mission-antariksh-docs.mts\`. Source: ${EOI.title}, Ref. ${EOI.reference}, ${EOI.date} (${EOI.pages} pages).`, ""];
const sysName = (slug: string) => {
  const s = SYSTEMS.find((x) => x.slug === slug);
  return s ? `${s.eoiId ? `${s.eoiId} ` : ""}${s.name}` : slug;
};

// ── MASTER-REQUIREMENTS ──
{
  const byStatus = Object.keys(STATUS_LABEL).map((s) => [s, REQUIREMENTS.filter((r: R) => r.status === s).length] as const);
  const pages = new Map<number, string[]>();
  for (const r of REQUIREMENTS) for (const p of r.pages) pages.set(p, [...(pages.get(p) ?? []), r.id]);
  const out = [
    ...head("Master requirements baseline — Mission ANTARIKSH", "src/data/mission-antariksh/requirements.ts"),
    `${REQUIREMENTS.length} requirements. Engineering and work requirements are kept separate from bid-process and bidder-evaluation items by \`kind\`. Bidder eligibility and evaluation items are never marked satisfied: their status is \"Bidder evidence (private)\".`,
    "",
    "## Requirement coverage report (before and alongside implementation)",
    "",
    "| Status | Count |",
    "|---|---|",
    ...byStatus.map(([s, n]) => `| ${STATUS_LABEL[s as keyof typeof STATUS_LABEL]} | ${n} |`),
    "",
    "### Page coverage",
    "",
    "| Page | Requirements |",
    "|---|---|",
    ...Array.from({ length: EOI.pages }, (_, i) => i + 1).map((p) => `| ${p} | ${(pages.get(p) ?? ["— (none)"]).join(", ")} |`),
    "",
    ...Object.keys(KIND_LABEL).flatMap((k) => {
      const rows = REQUIREMENTS.filter((r: R) => r.kind === k);
      if (!rows.length) return [];
      return [`## ${KIND_LABEL[k as keyof typeof KIND_LABEL]} (${rows.length})`, "", "| ID | EoI ID | Page | § | Requirement | Mandatory |", "|---|---|---|---|---|---|", ...rows.map((r: R) => `| ${r.id} | ${r.eoiId ?? ""} | ${r.pages.join(", ")} | ${esc(r.section)} | ${esc(r.text)} | ${r.mandatory ? "Yes" : ""} |`), ""];
    }),
  ];
  writeFileSync(`${dir}MASTER-REQUIREMENTS.md`, out.join("\n"));
}

// ── TRACEABILITY ──
{
  const out = [
    ...head("Requirements traceability matrix — Mission ANTARIKSH", "src/data/mission-antariksh/requirements.ts"),
    "Each row: internal ID, original EoI ID, page, section, requirement, interpretation, associated systems, verification method, implementation status, evidence and open questions. Hardware and software components per system are in PROJECT-REGISTRY.md and HARDWARE-COMPONENT-REGISTRY.md; simulations in SIMULATION-REGISTRY.md.",
    "",
    "| ID | EoI ID | Page | § | Requirement | Interpretation | Systems | Simulation models | Verification | Status | Evidence | Open questions |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|",
    ...REQUIREMENTS.map((r: R) => {
      const models = [...new Set(r.systems.flatMap((s) => SYSTEMS.find((x) => x.slug === s)?.models ?? []))];
      return `| ${r.id} | ${r.eoiId ?? ""} | ${r.pages.join(", ")} | ${esc(r.section)} | ${esc(r.text)} | ${esc(r.interpretation ?? "")} | ${esc(r.systems.map(sysName).join("; "))} | ${models.join(", ")} | ${r.verification} | ${STATUS_LABEL[r.status]} | ${esc((r.evidence ?? []).join("; "))} | ${(r.clarifications ?? []).join(", ")} |`;
    }),
    "",
  ];
  writeFileSync(`${dir}REQUIREMENTS-TRACEABILITY-MATRIX.md`, out.join("\n"));
}

// ── PROJECT REGISTRY ──
{
  const out = [...head("Project registry — Mission ANTARIKSH", "src/data/mission-antariksh/systems/")];
  out.push(`${SYSTEMS.length} systems: categories A–D carry the EoI's own IDs; E and F are organisational groupings with no EoI IDs.`, "");
  out.push("| Category | ID | Name | Pages | Maturity | Assembly | Models | Requirements |", "|---|---|---|---|---|---|---|---|");
  for (const s of SYSTEMS) out.push(`| ${CATEGORY[s.category].letter} | ${s.eoiId ?? "—"} | ${esc(s.name)} | ${s.pages.join(", ")} | ${s.maturity} | ${s.assembly ?? "—"} | ${s.models.join(", ") || "—"} | ${REQUIREMENTS.filter((r: R) => r.systems.includes(s.slug)).length} |`);
  out.push("");
  for (const s of SYSTEMS) {
    out.push(`## ${s.eoiId ? `${s.eoiId} · ` : ""}${s.name}`, "", `**EoI text (p${s.pages.join(", ")}):** ${s.eoiText}`, "", s.summary, "");
    out.push("| Specification | Value | Classification |", "|---|---|---|", ...s.specs.map((x) => `| ${esc(x.label)} | ${esc(x.value)} | ${CLASSIFICATIONS[x.source].label} |`), "");
    const list = (t: string, xs: string[]) => (xs.length ? [`**${t}:** ${xs.join("; ")}`, ""] : []);
    out.push(...list("Objectives", s.objectives), ...list("Simulations", s.simulations.map((x) => `${x.name} (${x.model ?? "no model"}, ${STATUS_LABEL[x.status]})`)), ...list("Interfaces", s.interfaces.map((i) => `${i.kind} ↔ ${sysName(i.to)}: ${i.note}`)), ...list("Telemetry", s.telemetry), ...list("Hardware development", s.hardwareDev), ...list("Software development", s.softwareDev), ...list("Testing", s.testing), ...list("Safety", s.safety), ...list("Skill sets", s.skills), ...list("Tools", s.tools), ...list("Deliverables", s.deliverables), ...list("Assumptions", s.assumptions), ...list("Clarifications", s.clarifications), ...list("Cautions", s.cautions));
    out.push(`**AI:** ${s.ai}`, "", `**Cybersecurity:** ${s.cyber}`, "");
  }
  writeFileSync(`${dir}PROJECT-REGISTRY.md`, out.join("\n"));
}

// ── HARDWARE COMPONENT REGISTRY ──
{
  const out = [...head("Hardware component registry — Mission ANTARIKSH", "src/data/mission-antariksh/assemblies/")];
  out.push("Every node of every engineering assembly: the hierarchy the 3D model draws and the inspector describes. Asset source: dimensionally consistent representative geometry created for this demonstrator (source hierarchy level 4); no official, manufacturer or third-party CAD is used. Envelopes marked \"EoI envelope\" use the EoI dimensions. Units: metres. Licence: part of this repository.", "");
  out.push("## Asset manifest", "", "| Assembly | System | Nodes | Parts (with instances) | Revision | Scale | Fidelity |", "|---|---|---|---|---|---|---|");
  for (const a of ASSEMBLIES) {
    let n = 0;
    walk(a.root, () => (n += 1));
    out.push(`| ${a.id} | ${sysName(a.system)} | ${n} | ${countParts(a.root)} | 1.0 (${today}) | 1:1 metres | ${a.root.fidelity ?? "Representative"} |`);
  }
  out.push("");
  for (const a of ASSEMBLIES) {
    out.push(`## ${a.name}`, "", ...a.notes.map((x) => `- ${x}`), "", "| Level | ID | Name | Purpose | Dimensions | Qty | Material | Interfaces | Sensors | Failure modes | Fidelity | Source |", "|---|---|---|---|---|---|---|---|---|---|---|---|");
    walk(a.root, (p, d) => out.push(`| ${d + 1} | ${p.id} | ${esc(p.name)} | ${esc(p.fn)} | ${esc(p.dims ?? "")} | ${p.instances?.length ?? 1} | ${esc(p.material ?? "Not specified in EoI")} | ${esc((p.interfaces ?? []).map((i) => `${i.kind} ${i.direction} ${i.to}`).join("; "))} | ${esc((p.sensors ?? []).join("; "))} | ${esc((p.failures ?? []).join("; "))} | ${p.fidelity ?? ""} | ${CLASSIFICATIONS[p.source ?? "representative"].label} |`));
    out.push("");
  }
  writeFileSync(`${dir}HARDWARE-COMPONENT-REGISTRY.md`, out.join("\n"));
}

// ── SIMULATION REGISTRY ──
{
  const out = [...head("Simulation and model registry — Mission ANTARIKSH", "src/data/mission-antariksh/models.ts")];
  out.push(`${MODELS.length} models, each implemented in \`src/lib/mission-antariksh\` and verified by its test file. Fidelity: engineering-illustration models with stated assumptions; none is a certified analysis.`, "");
  for (const m of MODELS) {
    out.push(`## ${m.id} · ${m.name} (v${m.version})`, "", m.purpose, "", `- **Systems:** ${m.systems.map(sysName).join("; ")}`, `- **Status:** ${STATUS_LABEL[m.status]}`, `- **Implementation:** \`${m.implementation}\` · **Tests:** \`${m.tests}\``, "- **Equations:**", ...m.equations.map((e) => `  - $${e}$`), "- **Variables:**", ...m.variables.map((v) => `  - $${v.symbol}$ — ${v.name} [${v.unit}]`), `- **Inputs:** ${m.inputs.join("; ")}`, `- **Outputs:** ${m.outputs.join("; ")}`, `- **Initial conditions:** ${m.initial}`, `- **Boundary conditions:** ${m.boundary}`, `- **Valid range:** ${m.range}`, `- **Method / solver:** ${m.method} ${m.solver}`, `- **Assumptions:** ${m.assumptions.join(" ")}`, `- **Limitations:** ${m.limitations.join(" ")}`, `- **References:** ${m.references.join("; ")}`, "");
  }
  out.push("## Planned simulations (not implemented)", "", "| System | Simulation |", "|---|---|", ...SYSTEMS.flatMap((s) => s.simulations.filter((x) => x.status === "planned").map((x) => `| ${esc(sysName(s.slug))} | ${esc(x.name)} |`)), "");
  writeFileSync(`${dir}SIMULATION-REGISTRY.md`, out.join("\n"));
}

// ── RFP CLARIFICATIONS ──
{
  const out = [...head("RFP clarification register — Mission ANTARIKSH", "src/data/mission-antariksh/clarifications.ts")];
  out.push("Every point where the EoI is silent, ambiguous or inconsistent. The demonstrator never resolves one silently; the last column says what it shows meanwhile.", "", "| ID | Pages | Topic | Issue | Interim in the demonstrator | Systems |", "|---|---|---|---|---|---|");
  for (const c of CLARIFICATIONS) out.push(`| ${c.id} | ${c.pages.join(", ")} | ${esc(c.topic)} | ${esc(c.issue)} | ${esc(c.interim)} | ${esc(c.systems.map(sysName).join("; "))} |`);
  out.push("", "## Facility layout checks (M-CRF-LAYOUT)", "", "| Check | Requirement | Value | Limit | Result |", "|---|---|---|---|---|", ...checkLayout().map((c: { id: string; requirement: string; value: string; limit: string; pass: boolean }) => `| ${c.id} | ${esc(c.requirement)} | ${esc(c.value)} | ${esc(c.limit)} | ${c.pass ? "Pass" : "Fail"} |`), "");
  writeFileSync(`${dir}RFP-CLARIFICATIONS.md`, out.join("\n"));
}

console.log("Wrote MASTER-REQUIREMENTS, REQUIREMENTS-TRACEABILITY-MATRIX, PROJECT-REGISTRY, HARDWARE-COMPONENT-REGISTRY, SIMULATION-REGISTRY, RFP-CLARIFICATIONS");
