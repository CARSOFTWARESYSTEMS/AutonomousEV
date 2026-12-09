import Link from "next/link";
import PremiumContent from "@/components/auth/PremiumContent";
import PremiumPreview from "@/components/auth/PremiumPreview";
import SpaceHeader from "@/app/space/components/SpaceHeader";
import spaceTheme from "@/app/space/spaceTheme.module.css";
import { manrope, inter } from "@/app/space/fonts";
import { hostBrandLinks } from "@/app/space/space-station/data/organisations";
import { renderHostBrand } from "@/lib/host-brand-render";
import { ArrowRight, ArrowUpRight, FileText, FlaskConical, Gauge, PlayCircle } from "lucide-react";
import LabShell, { Badge } from "@/components/mission-antariksh/lab/LabShell";
import Catalogue, { type CatalogueItem } from "@/components/mission-antariksh/lab/Catalogue";
import RequirementsExplorer from "@/components/mission-antariksh/lab/RequirementsExplorer";
import ComplianceExplorer from "@/components/mission-antariksh/lab/ComplianceExplorer";
import Workspace from "@/components/mission-antariksh/lab/Workspace";
import styles from "@/components/mission-antariksh/lab/lab.module.css";
import { JsonLd } from "@/lib/structured-data/JsonLd";
import { SYSTEMS } from "@/data/mission-antariksh/systems";
import { REQUIREMENTS, isEngineering } from "@/data/mission-antariksh/requirements";
import { MODELS } from "@/data/mission-antariksh/models";
import { CLARIFICATIONS } from "@/data/mission-antariksh/clarifications";
import { CATEGORY, STATUS_LABEL, type Category, type ImplStatus } from "@/data/mission-antariksh/types";
import { EOI, EOI_PDF, QUANTUM } from "@/data/mission-antariksh/source";
import { campaignPlan, contractTimeline } from "@/lib/mission-antariksh/scenario";
import { LAB_DESCRIPTION, LAB_PATH, LAB_TITLE, ORIGIN, PUBLISHED, labMetadata } from "./seo";

export const metadata = labMetadata({ title: `${LAB_TITLE} | Mission ANTARIKSH`, description: LAB_DESCRIPTION, path: LAB_PATH });

const ORDER: Category[] = ["CRF", "AIM", "SI", "SsET", "CORE", "OPS"];

const items: CatalogueItem[] = SYSTEMS.map((s) => ({
  slug: s.slug,
  eoiId: s.eoiId,
  name: s.name,
  category: s.category,
  summary: s.summary.length > 220 ? `${s.summary.slice(0, s.summary.lastIndexOf(" ", 210))}…` : s.summary,
  spec: s.specs.filter((x) => x.source === "eoi").slice(0, 2).map((x) => x.value).join(" · "),
  maturity: s.maturity,
  studio: s.models.length > 0 || !!s.assembly,
  terms: [...REQUIREMENTS.filter((r) => r.systems.includes(s.slug)).map((r) => `${r.id} ${r.eoiId ?? ""}`), ...s.models].join(" "),
}));

const graph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${ORIGIN}${LAB_PATH}#webpage`,
      url: `${ORIGIN}${LAB_PATH}`,
      name: LAB_TITLE,
      description: LAB_DESCRIPTION,
      datePublished: PUBLISHED,
      dateModified: PUBLISHED,
      inLanguage: "en-IN",
      about: { "@type": "Thing", name: `Mission ANTARIKSH (${EOI.reference})` },
      author: { "@id": "https://autonomous.ev.engineer/about/sudarshana-karkala#person" },
    },
  ],
};

function FullExperience() {
  const statusCounts = (Object.keys(STATUS_LABEL) as ImplStatus[]).map((s) => ({ s, n: REQUIREMENTS.filter((r) => r.status === s).length }));
  const eng = REQUIREMENTS.filter(isEngineering);
  const engCounts = (Object.keys(STATUS_LABEL) as ImplStatus[]).map((s) => ({ s, n: eng.filter((r) => r.status === s).length }));
  const tone: Record<ImplStatus, string> = { tested: "#a5e86d", visualised: "#9cc7ff", documented: "#c4b5fd", planned: "#ffb454", "not-applicable": "#525252", private: "#6b6b6b" };
  const systemNames = Object.fromEntries(SYSTEMS.map((s) => [s.slug, s.eoiId ? `${s.eoiId} ${s.name}` : s.name]));
  const maturity = ["Simulation (tested)", "Visualisation", "Specification", "Planned"].map((m) => ({ m, n: SYSTEMS.filter((s) => s.maturity === m).length }));
  return (
    <LabShell researcherIndex="09">
      <JsonLd data={graph} />
      <header className={styles.labBar}>
        <div className={styles.labBarInner}>
          <div>
            <ol className={styles.crumbs} aria-label="Breadcrumb">
              <li>
                <Link href="/space">Space</Link>
              </li>
              <li aria-current="page">Human Spaceflight Lab</li>
            </ol>
            <p className={styles.eyebrow}>{EOI.mission} · {EOI.reference}</p>
            <h1 className={styles.labTitle}>{LAB_TITLE}</h1>
          </div>
          <div className={styles.labActions}>
            <Link href={`${LAB_PATH}/mission-simulator`} className={styles.btn}>
              <PlayCircle size={18} aria-hidden /> Integrated Mission Simulator
            </Link>
            <a href="#catalogue" className={styles.btnGhost}>
              <FlaskConical size={18} aria-hidden /> Project catalogue
            </a>
            <a href="#requirements" className={styles.btnGhost}>
              <Gauge size={18} aria-hidden /> Requirements explorer
            </a>
            <a href={EOI_PDF.url} target="_blank" rel="noopener noreferrer" className={styles.btnGhost} data-track-event="antariksh_reference_click">
              <FileText size={18} aria-hidden /> EoI reference (PDF)
              <span className={styles.srOnly}> {EOI.reference}, opens in a new tab</span>
            </a>
          </div>
        </div>
      </header>

      <Workspace />
      <span id="overview" aria-hidden="true" />

      <section className={styles.section} aria-labelledby="about-title" id="about">
        <div className={`${styles.wrap} ${styles.about}`}>
          <div>
            <div className={styles.sectionHead}>
              <span className={styles.index}>01 · About this lab</span>
              <h2 id="about-title" className={styles.h2}>
                One integrated facility, every system in place
              </h2>
            </div>
            <p className={styles.lede}>
              A digital representation of the Earth-based human spaceflight engineering simulation facility described in the public Expression of Interest of {EOI.date}: the Closed Roof Facility, ten analog infrastructure modules, seven support facilities, the space specific engineering systems and
              the in-house subsystems that tie them together — each with its EoI requirement, a representative engineering assembly and, where the physics allows, a tested model you can run.
            </p>
            <p className={styles.notice}>
              <strong>Independent demonstrator.</strong> Prepared by the EV.ENGINEER™ engineering team from the public EoI ({EOI.acronym}). Not affiliated with, endorsed by, or selected by any government agency. Gaganyaan and BAS configurations here are representative, not official geometry. Nothing
              is physically validated; no hardware is connected; every value shown is simulated and labelled.
            </p>
            <aside className={styles.reference} aria-labelledby="reference-title">
              <FileText className={styles.referenceIcon} size={22} aria-hidden />
              <div>
                <p id="reference-title" className={styles.referenceLabel}>
                  Reference document
                </p>
                <p className={styles.referenceTitle}>{EOI.title}</p>
                <p className={styles.referenceMeta}>
                  {[EOI.reference, `dated ${EOI.date}`, `${EOI.pages} pages`, `PDF, ${EOI_PDF.size}`].map((part, i) => (
                    <span key={part}>
                      {i > 0 && " · "}
                      <span className={styles.nowrap}>{part}</span>
                    </span>
                  ))}
                </p>
              </div>
              <a href={EOI_PDF.url} target="_blank" rel="noopener noreferrer" className={styles.btnGhost} data-track-event="antariksh_reference_click">
                Open the EoI <ArrowUpRight size={16} aria-hidden />
                <span className={styles.srOnly}> (PDF, opens in a new tab)</span>
              </a>
            </aside>
          </div>
          <div className={styles.aboutAside}>
            <ul className={styles.stats} aria-label="At a glance">
              <li>
                <b>{SYSTEMS.length}</b>
                <span>systems from the EoI (A–F)</span>
              </li>
              <li>
                <b>{REQUIREMENTS.length}</b>
                <span>requirements from all 35 pages</span>
              </li>
              <li>
                <b>{MODELS.length}</b>
                <span>engineering models, each with automated tests</span>
              </li>
              <li>
                <b>{CLARIFICATIONS.length}</b>
                <span>RFP clarifications recorded</span>
              </li>
              <li>
                <b>0</b>
                <span>systems physically validated</span>
              </li>
            </ul>
            <p className={styles.p}>
              The 72 × 50 m hangar meets CRF-02, 03, 04 and 07 together; the layout model checks it. Select any system or part in the workspace above to see its engineering record; the project pages and engineering studios hold the full detail. The near walls and roof are cut away.
            </p>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="catalogue-title" id="catalogue">
        <div className={styles.wrap}>
          <div className={styles.sectionHead}>
            <span className={styles.index}>02 · Project catalogue</span>
            <h2 id="catalogue-title" className={styles.h2}>
              Every engineering system specified in the EoI
            </h2>
            <p className={styles.p}>Organised by the EoI&apos;s own classification (A–D) and two organisational groupings (E, F) for requirements in Sections 4–9; the groupings have no EoI IDs.</p>
          </div>
          <ul className={styles.catNav} aria-label="Categories">
            {ORDER.map((c) => (
              <li key={c}>
                <a href={`#cat-${c.toLowerCase()}`}>
                  <b>{CATEGORY[c].letter}</b> {CATEGORY[c].name} <span className={styles.count}>{SYSTEMS.filter((s) => s.category === c).length}</span>
                </a>
              </li>
            ))}
          </ul>
          <div style={{ marginTop: 22 }}>
            <Catalogue items={items} />
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="simulator-title" id="simulator">
        <div className={styles.wrap}>
          <div className={styles.split}>
            <div className={styles.box}>
              <span className={styles.index}>03 · Integrated mission simulation</span>
              <h2 id="simulator-title" className={styles.h2} style={{ margin: "8px 0 10px" }}>
                One mission clock across the facility
              </h2>
              <p className={styles.p}>
                A representative rehearsal from crew ingress to splashdown. Each phase names the EoI systems that act in it — docking kit → docking platform → adaptors and hatches → MCC; Bharat Arm → sensors → telemetry → MCC; NBS → static module → cameras → pump room → MCC — with faults you can inject and telemetry that carries its source.
              </p>
              <div className={styles.actions}>
                <Link href={`${LAB_PATH}/mission-simulator`} className={styles.btn}>
                  Open the mission simulator <ArrowRight size={16} aria-hidden />
                </Link>
              </div>
            </div>
            <div className={styles.box}>
              <span className={styles.index}>Mission campaigns · Section 6</span>
              <h3 className={styles.h3} style={{ marginTop: 8 }}>
                {QUANTUM.facilities} facility · dry rehearsal · {QUANTUM.campaigns} campaigns in {QUANTUM.phases} phases
              </h3>
              <ol className={styles.timeline} style={{ gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))" }}>
                {campaignPlan().map((c) => (
                  <li key={c.id} data-phase={c.phase}>
                    <span className={styles.id}>{c.id}</span>
                    <div className={styles.small} style={{ marginTop: 6 }}>
                      {c.phase === 0 ? "Preparatory" : `Phase ${c.phase}`}
                    </div>
                  </li>
                ))}
              </ol>
              <ul className={styles.list} style={{ marginTop: 12 }}>
                {contractTimeline().map((p) => (
                  <li key={p.id}>
                    Months {p.from}–{p.to}: {p.label}
                  </li>
                ))}
              </ul>
              <p className={styles.small} style={{ marginTop: 8 }}>
                No mission dates, crews or approved scenarios are invented; the issuing agency defines them (8b(d)).
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="requirements-title" id="requirements">
        <div className={styles.wrap}>
          <div className={styles.sectionHead}>
            <span className={styles.index}>04 · EoI requirements explorer</span>
            <h2 id="requirements-title" className={styles.h2}>
              {REQUIREMENTS.length} requirements, every page from 1 to 35
            </h2>
            <p className={styles.p}>Filter engineering requirements apart from bid-process and evaluation items. Every status links to the files that back it; a test fails if a claimed file is missing.</p>
          </div>
          <RequirementsExplorer requirements={REQUIREMENTS} systemNames={systemNames} />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="coverage-title" id="coverage">
        <div className={styles.wrap}>
          <div className={styles.sectionHead}>
            <span className={styles.index}>05 · Requirements coverage and implementation maturity</span>
            <h2 id="coverage-title" className={styles.h2}>
              Coverage and maturity, reported separately
            </h2>
            <p className={styles.p}>Capturing a requirement is not implementing it. These bars count what exists today.</p>
          </div>
          <div className={styles.split}>
            <div className={styles.box}>
              <h3 className={styles.h3}>All requirements by status</h3>
              <div className={styles.bars}>
                {statusCounts.map(({ s, n }) => (
                  <div key={s} className={styles.barRow}>
                    <span>{STATUS_LABEL[s]}</span>
                    <span className={styles.barTrack}>
                      <span style={{ width: `${(100 * n) / REQUIREMENTS.length}%`, background: tone[s] }} />
                    </span>
                    <span className={styles.mono}>{n}</span>
                  </div>
                ))}
              </div>
              <h3 className={styles.h3} style={{ marginTop: 20 }}>
                Engineering and work requirements only ({eng.length})
              </h3>
              <div className={styles.bars}>
                {engCounts.filter((x) => x.n > 0).map(({ s, n }) => (
                  <div key={s} className={styles.barRow}>
                    <span>{STATUS_LABEL[s]}</span>
                    <span className={styles.barTrack}>
                      <span style={{ width: `${(100 * n) / eng.length}%`, background: tone[s] }} />
                    </span>
                    <span className={styles.mono}>{n}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className={styles.box}>
              <h3 className={styles.h3}>Systems by maturity</h3>
              <div className={styles.bars}>
                {maturity.map(({ m, n }) => (
                  <div key={m} className={styles.barRow}>
                    <span>{m}</span>
                    <span className={styles.barTrack}>
                      <span style={{ width: `${(100 * n) / SYSTEMS.length}%`, background: m === "Simulation (tested)" ? "#a5e86d" : m === "Visualisation" ? "#9cc7ff" : m === "Specification" ? "#c4b5fd" : "#ffb454" }} />
                    </span>
                    <span className={styles.mono}>{n}</span>
                  </div>
                ))}
              </div>
              <h3 className={styles.h3} style={{ marginTop: 20 }}>
                Engineering models
              </h3>
              <ul className={styles.list}>
                {MODELS.map((m) => (
                  <li key={m.id}>
                    <span className={styles.mono}>{m.id}</span> {m.name} <Badge tone="tested">tested</Badge>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="compliance-title" id="compliance">
        <div className={styles.wrap}>
          <div className={styles.sectionHead}>
            <span className={styles.index}>06 · EoI requirements and compliance</span>
            <h2 id="compliance-title" className={styles.h2}>
              Sections 1–11, evaluation, eligibility and forms
            </h2>
          </div>
          <ComplianceExplorer />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="docs-title" id="documentation">
        <div className={`${styles.wrap}`}>
          <div className={styles.sectionHead}>
            <span className={styles.index}>07 · Engineering documentation</span>
            <h2 id="docs-title" className={styles.h2}>
              Phase 0 baseline
            </h2>
            <p className={styles.p}>
              The requirements baseline, traceability matrix, project, hardware and simulation registries, sources and assumptions, clarification register, architecture, implementation and verification plans are maintained in the repository (<span className={styles.mono}>docs/mission-antariksh/</span>), generated from the same registries this page reads.
            </p>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="engineering-title" id="engineering">
        <div className={styles.wrap}>
          <div className={styles.sectionHead}>
            <span className={styles.index}>08 · How to read this lab</span>
            <h2 id="engineering-title" className={styles.h2}>
              Eight labels, used everywhere
            </h2>
          </div>
          <div className={styles.grid}>
            {[
              ["eoi", "EoI-specified", "Stated in the EoI, with page and section."],
              ["spec", "Derived requirement", "Follows from an EoI requirement; reasoning recorded."],
              ["visual", "Representative design", "Our configuration within the EoI envelope. Not official geometry."],
              ["assumption", "Simulation assumption", "A parameter chosen for a model; replace with approved data."],
              ["rfp", "RFP clarification", "The EoI is silent or ambiguous; recorded, never silently resolved."],
              ["tested", "Implemented & tested", "Runs here, with automated tests as evidence."],
              ["planned", "Planned", "Designed or scheduled; never shown as working."],
              ["na", "Physically validated", "Needs real hardware evidence. Nothing is in this state."],
            ].map(([t, label, text]) => (
              <div key={label} className={styles.box}>
                <Badge tone={t as "eoi"}>{label}</Badge>
                <p className={styles.small} style={{ marginTop: 10 }}>
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </LabShell>
  );
}

/**
 * Signed-in visitors get the Lab. Everyone else, and the server render search
 * engines index, gets the public preview (premiumAuthRoutes), as /space/cubesat does.
 */
export default function HumanSpaceflightLab() {
  return (
    <PremiumContent
      preview={
        <PremiumPreview
          path="/space/human-spaceflight"
          title={LAB_TITLE}
          description={LAB_DESCRIPTION}
          structuredData={graph}
          topics={ORDER.map((c) => CATEGORY[c].name)}
          header={
            <div className={`${spaceTheme.theme} ${manrope.variable} ${inter.variable}`}>
              <SpaceHeader basePath="/space" brandLinks={hostBrandLinks(renderHostBrand() !== null)} />
            </div>
          }
        />
      }
    >
      <FullExperience />
    </PremiumContent>
  );
}
