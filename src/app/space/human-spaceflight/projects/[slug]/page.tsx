import Link from "next/link";
import { notFound } from "next/navigation";
import katex from "katex";
import "katex/dist/katex.min.css";
import { ArrowLeft, ArrowRight, Maximize2 } from "lucide-react";
import LabShell, { Badge } from "@/components/mission-antariksh/lab/LabShell";
import Studio from "@/components/mission-antariksh/studio/Studio";
import styles from "@/components/mission-antariksh/lab/lab.module.css";
import { MATURITY_TONE, SOURCE_TONE, STATUS_TONE } from "@/components/mission-antariksh/lab/badges";
import { SYSTEMS, system as findSystem } from "@/data/mission-antariksh/systems";
import { requirementsFor } from "@/data/mission-antariksh/requirements";
import { model as findModel } from "@/data/mission-antariksh/models";
import { clarification } from "@/data/mission-antariksh/clarifications";
import { assembly as findAssembly, countParts } from "@/data/mission-antariksh/assemblies";
import { CATEGORY, CLASSIFICATIONS, STATUS_LABEL } from "@/data/mission-antariksh/types";
import { EOI } from "@/data/mission-antariksh/source";
import { LAB_PATH, labMetadata } from "../../seo";

export const dynamicParams = false;

/** Systems with a dedicated page of their own are not generated from this template. */
const DEDICATED = new Set(["orbital-projection-screen"]);

export function generateStaticParams() {
  return SYSTEMS.filter((s) => !DEDICATED.has(s.slug)).map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = findSystem(slug);
  if (!s) return {};
  return labMetadata({
    title: `${s.eoiId ? `${s.eoiId} ` : ""}${s.name} — Digital Twin | Mission ANTARIKSH Lab`,
    description: `${s.summary.slice(0, 150)}`.replace(/\s+\S*$/, "") + "…",
    path: `${LAB_PATH}/projects/${slug}`,
  });
}

const tex = (src: string) => ({ __html: katex.renderToString(src, { throwOnError: false, displayMode: true }) });

function Section({ n, id, title, children }: { n: number; id: string; title: string; children: React.ReactNode }) {
  return (
    <section className={styles.section} aria-labelledby={`${id}-t`} id={id} style={{ paddingTop: 36, paddingBottom: 36 }}>
      <div className={styles.wrap}>
        <div className={styles.sectionHead} style={{ marginBottom: 16 }}>
          <span className={styles.index}>{String(n).padStart(2, "0")}</span>
          <h2 id={`${id}-t`} className={styles.h2} style={{ fontSize: "clamp(20px, 2vw, 28px)" }}>
            {title}
          </h2>
        </div>
        {children}
      </div>
    </section>
  );
}

function Bullets({ items, empty = "Not applicable to this system." }: { items: string[]; empty?: string }) {
  if (!items.length) return <p className={styles.small}>{empty}</p>;
  return (
    <ul className={styles.list}>
      {items.map((x) => (
        <li key={x}>{x}</li>
      ))}
    </ul>
  );
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = findSystem(slug);
  if (!s) notFound();
  const reqs = requirementsFor(slug);
  const asm = s.assembly ? findAssembly(s.assembly) : undefined;
  const models = s.models.map(findModel).filter((m): m is NonNullable<typeof m> => !!m);
  const idx = SYSTEMS.findIndex((x) => x.slug === slug);
  const prev = SYSTEMS[(idx - 1 + SYSTEMS.length) % SYSTEMS.length];
  const next = SYSTEMS[(idx + 1) % SYSTEMS.length];
  const hasStudio = !!asm || models.length > 0;
  const top = asm?.root.children ?? [];
  let n = 0;
  const N = () => ++n;
  return (
    <LabShell researcherIndex="26">
      <header className={styles.hero} style={{ paddingBottom: 24 }}>
        <div className={styles.wrap}>
          <ol className={styles.crumbs} aria-label="Breadcrumb">
            <li>
              <Link href="/space">Space</Link>
            </li>
            <li>
              <Link href={LAB_PATH}>Human Spaceflight Lab</Link>
            </li>
            <li>
              <Link href={`${LAB_PATH}#cat-${s.category.toLowerCase()}`}>{CATEGORY[s.category].name}</Link>
            </li>
            <li aria-current="page">{s.eoiId ?? s.name}</li>
          </ol>
          <p className={styles.eyebrow}>
            {s.eoiId ?? `${CATEGORY[s.category].letter} · organisational grouping`} · {EOI.reference} · page{s.pages.length > 1 ? "s" : ""} {s.pages.join(", ")}
          </p>
          <h1 className={styles.h1}>{s.name}</h1>
          <p className={styles.lede}>{s.summary}</p>
          <div className={styles.actions} style={{ alignItems: "center" }}>
            <Badge tone={MATURITY_TONE[s.maturity]}>Maturity: {s.maturity}</Badge>
            <Badge tone="spec">Digital twin</Badge>
            {hasStudio && (
              <Link href={`${LAB_PATH}/projects/${slug}/studio`} className={styles.btn}>
                <Maximize2 size={16} aria-hidden /> Open Engineering Studio
              </Link>
            )}
          </div>
          {s.cautions.length > 0 && (
            <p className={styles.notice}>
              <strong>Scope.</strong> {s.cautions.join(" ")}
            </p>
          )}
        </div>
      </header>

      <Section n={N()} id="eoi" title="Original EoI requirement and source">
        <div className={styles.split}>
          <div className={styles.box}>
            <p className={styles.small} style={{ marginBottom: 8 }}>
              {s.eoiId ? `${s.eoiId}, ` : ""}
              {CATEGORY[s.category].source}
            </p>
            <blockquote style={{ margin: 0, paddingLeft: 14, borderLeft: "3px solid #ffa071", color: "#f5f5f5", fontSize: 15.5, lineHeight: 1.65 }}>{s.eoiText}</blockquote>
          </div>
          <div className={styles.box}>
            <h3 className={styles.h3}>Specification</h3>
            <dl className={styles.kv}>
              {s.specs.map((x) => (
                <div key={x.label} style={{ display: "contents" }}>
                  <dt>{x.label}</dt>
                  <dd>
                    {x.value} <Badge tone={SOURCE_TONE[x.source]}>{CLASSIFICATIONS[x.source].label}</Badge>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Section>

      <Section n={N()} id="objectives" title="Engineering objectives">
        <Bullets items={s.objectives} />
      </Section>

      <Section n={N()} id="model" title="Interactive 3D engineering model and simulation">
        {hasStudio ? (
          <Studio slug={slug} mode="embedded" />
        ) : (
          <p className={styles.p}>This grouping has no physical assembly or model of its own: its requirements are traced in the requirements explorer below.</p>
        )}
      </Section>

      {asm && (
        <Section n={N()} id="hardware" title="Hardware architecture and component hierarchy">
          <p className={styles.p} style={{ marginBottom: 14 }}>
            {asm.name}: {countParts(asm.root)} parts in {top.length} top-level assemblies. Every node has a functional purpose; unknown specifications read &quot;Not specified in EoI&quot;. Open the Studio for every level down to the individual components.
          </p>
          <div className={styles.grid}>
            {top.map((c) => (
              <div key={c.id} className={styles.box}>
                <h3 className={styles.h3} style={{ fontSize: 15 }}>
                  {c.name}
                </h3>
                <p className={styles.small}>{c.fn}</p>
                {c.children && c.children.length > 0 && (
                  <ul className={styles.list} style={{ fontSize: 13, marginTop: 6 }}>
                    {c.children.slice(0, 8).map((k) => (
                      <li key={k.id}>{k.name}</li>
                    ))}
                    {c.children.length > 8 && <li>…and {c.children.length - 8} more</li>}
                  </ul>
                )}
              </div>
            ))}
          </div>
          <ul className={styles.list} style={{ marginTop: 14 }}>
            {asm.notes.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </Section>
      )}

      <Section n={N()} id="interfaces" title="Interfaces and integration dependencies">
        {s.interfaces.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Kind</th>
                  <th scope="col">With</th>
                  <th scope="col">Note</th>
                </tr>
              </thead>
              <tbody>
                {s.interfaces.map((i) => {
                  const o = findSystem(i.to);
                  return (
                    <tr key={`${i.to}${i.kind}`}>
                      <td>{i.kind}</td>
                      <td>
                        <Link href={`${LAB_PATH}/projects/${i.to}`}>{o ? `${o.eoiId ?? ""} ${o.name}` : i.to}</Link>
                      </td>
                      <td>{i.note}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.small}>No direct interfaces recorded beyond the facility services.</p>
        )}
      </Section>

      <Section n={N()} id="models" title="Physics and mathematical models">
        {models.length ? (
          <div className={styles.grid}>
            {models.map((m) => (
              <div key={m.id} className={styles.box}>
                <div className={styles.cardTop}>
                  <span className={styles.id}>
                    {m.id} v{m.version}
                  </span>
                  <Badge tone={STATUS_TONE[m.status]}>{STATUS_LABEL[m.status]}</Badge>
                </div>
                <h3 className={styles.h3} style={{ marginTop: 8 }}>
                  {m.name}
                </h3>
                <p className={styles.small}>{m.purpose}</p>
                {m.equations.map((e) => (
                  <div key={e} className={styles.katex} style={{ marginTop: 8 }} dangerouslySetInnerHTML={tex(e)} />
                ))}
                <dl className={styles.kv} style={{ marginTop: 10 }}>
                  <dt>Variables</dt>
                  <dd>
                    {m.variables.map((v) => (
                      <div key={v.symbol}>
                        <span dangerouslySetInnerHTML={{ __html: katex.renderToString(v.symbol, { throwOnError: false }) }} /> — {v.name} [{v.unit}]
                      </div>
                    ))}
                  </dd>
                  <dt>Inputs → outputs</dt>
                  <dd>
                    {m.inputs.join("; ")} → {m.outputs.join("; ")}
                  </dd>
                  <dt>Initial · boundary</dt>
                  <dd>
                    {m.initial} · {m.boundary}
                  </dd>
                  <dt>Valid range</dt>
                  <dd>{m.range}</dd>
                  <dt>Numerical method</dt>
                  <dd>
                    {m.method} {m.solver}
                  </dd>
                  <dt>Assumptions</dt>
                  <dd>{m.assumptions.join(" ")}</dd>
                  <dt>Limitations</dt>
                  <dd>{m.limitations.join(" ")}</dd>
                  <dt>References</dt>
                  <dd>{m.references.join("; ")}</dd>
                  <dt>Verification</dt>
                  <dd className={styles.mono} style={{ fontSize: 12 }}>
                    {m.tests}
                  </dd>
                </dl>
              </div>
            ))}
          </div>
        ) : (
          <p className={styles.small}>No behavioural model is implemented for this system yet; its 3D assembly is a visualisation. Planned simulations are listed below.</p>
        )}
      </Section>

      <Section n={N()} id="simulations" title="Simulation scenarios">
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Scenario</th>
                <th scope="col">Model</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {s.simulations.map((x) => (
                <tr key={x.name}>
                  <td style={{ fontFamily: "inherit", whiteSpace: "normal", color: "#f5f5f5" }}>{x.name}</td>
                  <td>{x.model ?? "—"}</td>
                  <td>
                    <Badge tone={STATUS_TONE[x.status]}>{STATUS_LABEL[x.status]}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section n={N()} id="data" title="IoT, telemetry, AI and cybersecurity">
        <div className={styles.split}>
          <div className={styles.box}>
            <h3 className={styles.h3}>IoT and telemetry</h3>
            <Bullets items={s.telemetry} empty="No telemetry channels defined for this system yet." />
            <p className={styles.small} style={{ marginTop: 8 }}>
              Every channel carries its provenance: SIMULATED, RECORDED, LIVE HARDWARE, SYNTHETIC or UNAVAILABLE. No hardware is connected, so LIVE HARDWARE never appears.
            </p>
          </div>
          <div className={styles.box}>
            <h3 className={styles.h3}>AI capabilities</h3>
            <p className={styles.small}>{s.ai}</p>
            <h3 className={styles.h3} style={{ marginTop: 14 }}>
              Cybersecurity
            </h3>
            <p className={styles.small}>{s.cyber}</p>
          </div>
        </div>
      </Section>

      <Section n={N()} id="development" title="Hardware and software development">
        <div className={styles.split}>
          <div className={styles.box}>
            <h3 className={styles.h3}>Hardware development</h3>
            <Bullets items={s.hardwareDev} />
          </div>
          <div className={styles.box}>
            <h3 className={styles.h3}>Software development</h3>
            <Bullets items={s.softwareDev} />
          </div>
        </div>
      </Section>

      <Section n={N()} id="testing" title="Testing, validation and safety">
        <div className={styles.split}>
          <div className={styles.box}>
            <h3 className={styles.h3}>Testing and validation</h3>
            <Bullets items={s.testing} />
            <p className={styles.small} style={{ marginTop: 8 }}>
              Automated tests verify the models; no physical test or validation of this system exists yet.
            </p>
          </div>
          <div className={styles.box}>
            <h3 className={styles.h3}>Applicable safety requirements</h3>
            <Bullets items={s.safety} />
          </div>
        </div>
      </Section>

      <Section n={N()} id="skills" title="Skill sets, tools and deliverables">
        <div className={styles.split}>
          <div className={styles.box}>
            <h3 className={styles.h3}>Skill sets</h3>
            <div className={styles.chips}>
              {s.skills.map((k) => (
                <span key={k} className={styles.badge} style={{ textTransform: "none", letterSpacing: 0, fontFamily: "inherit", fontSize: 12.5 }}>
                  {k}
                </span>
              ))}
            </div>
            <h3 className={styles.h3} style={{ marginTop: 14 }}>
              Development tools
            </h3>
            <Bullets items={s.tools} />
          </div>
          <div className={styles.box}>
            <h3 className={styles.h3}>Engineering deliverables</h3>
            <Bullets items={s.deliverables} />
          </div>
        </div>
      </Section>

      <Section n={N()} id="assumptions" title="Assumptions and RFP clarifications">
        <div className={styles.split}>
          <div className={styles.box}>
            <h3 className={styles.h3}>Assumptions</h3>
            <Bullets items={s.assumptions} empty="None beyond the model assumptions above." />
          </div>
          <div className={styles.box}>
            <h3 className={styles.h3}>Clarifications required</h3>
            {s.clarifications.length ? (
              <ul className={styles.list}>
                {s.clarifications.map((id) => {
                  const c = clarification(id)!;
                  return (
                    <li key={id}>
                      <span className={styles.mono}>{id}</span> {c.topic}: {c.issue} <em style={{ color: "#93a1b5" }}>Meanwhile: {c.interim}</em>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className={styles.small}>None recorded for this system.</p>
            )}
          </div>
        </div>
      </Section>

      <Section n={N()} id="traceability" title={`Requirements traceability (${reqs.length})`}>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Page · §</th>
                <th scope="col">Requirement</th>
                <th scope="col">Verification</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {reqs.map((r) => (
                <tr key={r.id}>
                  <td>
                    {r.id}
                    {r.eoiId && <div style={{ color: "#ffa071" }}>{r.eoiId}</div>}
                  </td>
                  <td>
                    p{r.pages.join(", ")} · {r.section}
                  </td>
                  <td style={{ minWidth: 280 }}>{r.text}</td>
                  <td>{r.verification}</td>
                  <td>
                    <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section n={N()} id="maturity" title="Documentation and actual implementation maturity">
        <div className={styles.split}>
          <div className={styles.box}>
            <dl className={styles.kv}>
              <dt>Maturity</dt>
              <dd>
                <Badge tone={MATURITY_TONE[s.maturity]}>{s.maturity}</Badge>
              </dd>
              <dt>3D assembly</dt>
              <dd>{asm ? `${countParts(asm.root)} parts, representative` : "None"}</dd>
              <dt>Models</dt>
              <dd>{models.length ? models.map((m) => m.id).join(", ") : "None"}</dd>
              <dt>Physically validated</dt>
              <dd>No</dd>
              <dt>Documentation</dt>
              <dd className={styles.mono} style={{ fontSize: 12 }}>
                docs/mission-antariksh/ (PROJECT-REGISTRY, HARDWARE-COMPONENT-REGISTRY, SIMULATION-REGISTRY, TRACEABILITY)
              </dd>
            </dl>
          </div>
          <div className={styles.box}>
            <nav aria-label="Other systems" style={{ display: "grid", gap: 10 }}>
              <Link href={`${LAB_PATH}/projects/${prev.slug}`} className={styles.btnGhost}>
                <ArrowLeft size={16} aria-hidden /> {prev.eoiId ?? ""} {prev.name}
              </Link>
              <Link href={`${LAB_PATH}/projects/${next.slug}`} className={styles.btnGhost}>
                {next.eoiId ?? ""} {next.name} <ArrowRight size={16} aria-hidden />
              </Link>
              <Link href={`${LAB_PATH}#catalogue`} className={styles.btnGhost}>
                All systems
              </Link>
            </nav>
          </div>
        </div>
      </Section>
    </LabShell>
  );
}
