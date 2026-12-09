"use client";
// The Research Lab's engineering workspace (R2, brief §13–§16): a component hierarchy from the
// facility down to individual parts, one large 3D view of the integrated facility, and an
// engineering inspector that shows only the sections a selection actually has, each with its
// provenance. Desktop: hierarchy | 3D | inspector. Tablet: 3D beside a tabbed side panel. Phone: 3D
// with a three-state bottom sheet. `?select=<part ID | system slug | category>` opens a selection.
import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import katex from "katex";
import "katex/dist/katex.min.css";
import { ChevronRight, Crosshair, Layers, Maximize2, Minimize2, Moon, PanelLeftClose, PanelLeftOpen, RotateCcw, Search, X } from "lucide-react";
import { countParts, locatePart, type PartNode } from "@/data/mission-antariksh/assemblies";
import { shapeDims } from "@/data/mission-antariksh/assemblies/dims";
import { inspectPart } from "@/lib/mission-antariksh/hardware/inspect";
import { SYSTEMS, projectHref, studioHref, system as findSystem } from "@/data/mission-antariksh/systems";
import { REQUIREMENTS } from "@/data/mission-antariksh/requirements";
import { MODELS } from "@/data/mission-antariksh/models";
import { CATEGORY, CLASSIFICATIONS, STATUS_LABEL, type Classification, type ImplStatus, type ModelEntry } from "@/data/mission-antariksh/types";
import { useStageQuality } from "@/app/space/components/showcase/useStage";
import { CATEGORY_ORDER, ancestry, buildTree, partPath, resolveSelect, searchTree, selectParam, type TreeNode } from "./workspaceTree";
import type { WorkspaceHover } from "./WorkspaceCanvas";
import tokens from "../design/tokens.module.css";
import styles from "./workspace.module.css";

const WorkspaceCanvas = dynamic(() => import("./WorkspaceCanvas"), { ssr: false });

const TREE = buildTree();

type Tone = "tested" | "visual" | "spec" | "planned" | "assumption" | "rfp" | "private" | "na" | "eoi" | "documented";
const SOURCE_TONE: Record<Classification, Tone> = { eoi: "eoi", derived: "spec", representative: "visual", assumption: "assumption", estimate: "spec", rfp: "rfp", implemented: "tested", planned: "planned", validated: "na" };
const STATUS_TONE: Record<ImplStatus, Tone> = { tested: "tested", visualised: "visual", documented: "documented", planned: "planned", "not-applicable": "na", private: "private" };

function Badge({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span className={styles.badge} data-tone={tone}>
      {children}
    </span>
  );
}

function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

function useSearchParam(name: string) {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("popstate", cb);
      return () => window.removeEventListener("popstate", cb);
    },
    () => new URLSearchParams(window.location.search).get(name),
    () => null,
  );
}

function Tex({ src }: { src: string }) {
  const html = useMemo(() => katex.renderToString(src, { throwOnError: false, displayMode: true }), [src]);
  return <div className={styles.tex} dangerouslySetInnerHTML={{ __html: html }} />;
}

// ── Hierarchy ──────────────────────────────────────────────────────────────────────────────

interface Row {
  node: TreeNode;
  level: number;
}

function visibleRows(root: TreeNode, expanded: ReadonlySet<string>): Row[] {
  const out: Row[] = [];
  const visit = (n: TreeNode, level: number) => {
    out.push({ node: n, level });
    if (expanded.has(n.key)) for (const c of n.children) visit(c, level + 1);
  };
  visit(root, 1);
  return out;
}

interface TreeProps {
  selected: string;
  expanded: ReadonlySet<string>;
  query: string;
  onQuery: (q: string) => void;
  onSelect: (key: string, from: "tree") => void;
  onToggle: (key: string) => void;
  onHoverRow: (key: string | null) => void;
}

const Hierarchy = memo(function Hierarchy({ selected, expanded, query, onQuery, onSelect, onToggle, onHoverRow }: TreeProps) {
  const rows = useMemo(() => visibleRows(TREE.root, expanded), [expanded]);
  const results = useMemo(() => searchTree(TREE, query), [query]);
  const [focusKey, setFocusKey] = useState<string>(selected);
  const listRef = useRef<HTMLUListElement>(null);
  const current = rows.some((r) => r.node.key === focusKey) ? focusKey : selected;
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(selected)}"]`)?.scrollIntoView({ block: "nearest" });
  }, [selected]);
  const move = (to: string | undefined) => {
    if (!to) return;
    setFocusKey(to);
    listRef.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(to)}"]`)?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const i = rows.findIndex((r) => r.node.key === current);
    if (i < 0) return;
    const row = rows[i];
    const has = row.node.children.length > 0;
    const open = expanded.has(row.node.key);
    switch (e.key) {
      case "ArrowDown":
        move(rows[i + 1]?.node.key);
        break;
      case "ArrowUp":
        move(rows[i - 1]?.node.key);
        break;
      case "ArrowRight":
        if (has && !open) onToggle(row.node.key);
        else if (has) move(row.node.children[0].key);
        break;
      case "ArrowLeft":
        if (has && open) onToggle(row.node.key);
        else move(row.node.parent ?? undefined);
        break;
      case "Home":
        move(rows[0]?.node.key);
        break;
      case "End":
        move(rows[rows.length - 1]?.node.key);
        break;
      case "Enter":
      case " ":
        onSelect(row.node.key, "tree");
        break;
      default:
        return;
    }
    e.preventDefault();
  };
  return (
    <div className={styles.hierarchy}>
      <label className={styles.search}>
        <Search size={15} aria-hidden />
        <span className={styles.srOnly}>Search components</span>
        <input type="search" value={query} onChange={(e) => onQuery(e.target.value)} placeholder={`Search ${TREE.nodes.toLocaleString("en-IN")} components`} autoComplete="off" spellCheck={false} />
        {query && (
          <button type="button" onClick={() => onQuery("")} aria-label="Clear search">
            <X size={14} aria-hidden />
          </button>
        )}
      </label>
      {query ? (
        <ul className={styles.results} aria-label={`Search results for ${query}`}>
          {results.length === 0 && <li className={styles.empty}>No component matches “{query}”.</li>}
          {results.map((n) => (
            <li key={n.key}>
              <button type="button" className={styles.result} aria-current={n.key === selected || undefined} onClick={() => onSelect(n.key, "tree")} onPointerEnter={() => onHoverRow(n.key)} onPointerLeave={() => onHoverRow(null)}>
                <span className={styles.rowLabel}>{n.label}</span>
                <span className={styles.rowPath}>{ancestry(TREE, n.key).slice(1, -1).map((k) => TREE.byKey.get(k)?.tag ?? TREE.byKey.get(k)?.label).filter(Boolean).slice(-2).join(" › ")}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <ul ref={listRef} className={styles.tree} role="tree" aria-label="Component hierarchy" onKeyDown={onKeyDown}>
          {rows.map(({ node, level }) => {
            const has = node.children.length > 0;
            const open = expanded.has(node.key);
            return (
              <li
                key={node.key}
                role="treeitem"
                aria-level={level}
                aria-expanded={has ? open : undefined}
                aria-selected={node.key === selected}
                tabIndex={node.key === current ? 0 : -1}
                data-key={node.key}
                data-kind={node.kind}
                data-internal={node.internal || undefined}
                className={styles.row}
                style={{ paddingLeft: 8 + (level - 1) * 14 }}
                onFocus={() => setFocusKey(node.key)}
                onClick={() => onSelect(node.key, "tree")}
                onPointerEnter={() => onHoverRow(node.key)}
                onPointerLeave={() => onHoverRow(null)}
              >
                <span
                  className={styles.twisty}
                  data-open={open || undefined}
                  aria-hidden
                  onClick={(e) => {
                    if (!has) return;
                    e.stopPropagation();
                    onToggle(node.key);
                  }}
                >
                  {has && <ChevronRight size={14} />}
                </span>
                <span className={styles.rowLabel} title={node.label}>
                  {node.label}
                </span>
                {node.tag && <span className={styles.rowTag}>{node.tag}</span>}
                {node.internal && <span className={styles.rowTag}>int</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
});

// ── Inspector ──────────────────────────────────────────────────────────────────────────────

function Section({ title, children, note }: { title: string; children: React.ReactNode; note?: React.ReactNode }) {
  return (
    <section className={styles.section}>
      <h4 className={styles.sectionTitle}>
        {title}
        {note}
      </h4>
      {children}
    </section>
  );
}

function ModelBlock({ m }: { m: ModelEntry }) {
  return (
    <div className={styles.model}>
      <p className={styles.modelHead}>
        <span className={styles.mono}>{m.id}</span> {m.name} <Badge tone={STATUS_TONE[m.status]}>{STATUS_LABEL[m.status]}</Badge>
      </p>
      <p className={styles.text}>{m.purpose}</p>
      {m.equations.slice(0, 3).map((e) => (
        <Tex key={e} src={e} />
      ))}
      <details className={styles.more}>
        <summary>
          Method, range, assumptions{m.equations.length > 3 ? ` and ${m.equations.length - 3} more equations` : ""}
        </summary>
        {m.equations.slice(3).map((e) => (
          <Tex key={e} src={e} />
        ))}
        <dl className={styles.facts}>
          <div>
            <dt>Method</dt>
            <dd>{m.method}</dd>
          </div>
          <div>
            <dt>Valid range</dt>
            <dd>{m.range}</dd>
          </div>
        </dl>
        <ul className={styles.list}>
          {m.assumptions.map((a) => (
            <li key={a}>Assumption: {a}</li>
          ))}
          {m.limitations.map((a) => (
            <li key={a}>Limitation: {a}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}

const sysName = (slug: string) => {
  const s = findSystem(slug);
  return s ? (s.eoiId ? `${s.eoiId} ${s.name}` : s.name) : slug.replace(/-/g, " ");
};

function InterfaceList({ items, onSelect }: { items: { kind: string; to: string; note?: string; direction?: string }[]; onSelect: (key: string) => void }) {
  return (
    <ul className={styles.ifaces}>
      {items.map((i, n) => (
        <li key={`${i.to}-${n}`}>
          <span className={styles.ifaceKind}>{i.kind}</span>
          {i.direction && <span className={styles.ifaceDir}>{i.direction === "in" ? "in from" : i.direction === "out" ? "out to" : "with"}</span>}
          {TREE.byKey.has(`sys:${i.to}`) ? (
            <button type="button" className={styles.linkish} onClick={() => onSelect(`sys:${i.to}`)}>
              {sysName(i.to)}
            </button>
          ) : (
            <span>{sysName(i.to)}</span>
          )}
          {i.note && <span className={styles.ifaceNote}>{i.note}</span>}
        </li>
      ))}
    </ul>
  );
}

function nearestModel(path: PartNode[] | null): ModelEntry | undefined {
  for (const p of [...(path ?? [])].reverse()) if (p.model) return MODELS.find((m) => m.id === p.model);
  return undefined;
}

// The inspector's sections fall into three tabs, so a selection opens on a short overview and the
// engineering detail and the evidence are one tap away (no section is dropped). The tab chosen is
// kept as the selection changes; a tab a selection has nothing for is skipped.
type InspView = "overview" | "engineering" | "verification";
type InspGroups = Record<InspView, { n: number; body: React.ReactNode }>;
const INSP_TABS: { id: InspView; label: string; hint: string }[] = [
  { id: "overview", label: "Overview", hint: "What it is, its hardware and its specifications" },
  { id: "engineering", label: "Engineering", hint: "Interfaces, physics, behaviour, software and telemetry" },
  { id: "verification", label: "Verification", hint: "Safety, tests, the EoI source and what is not claimed" },
];

function InspTabs({ groups, view, onView }: { groups: InspGroups; view: InspView; onView: (v: InspView) => void }) {
  const tabs = INSP_TABS.filter((t) => groups[t.id].n > 0);
  const active = tabs.find((t) => t.id === view) ?? tabs[0];
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const to = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const j = (to + tabs.length) % tabs.length;
    onView(tabs[j].id);
    refs.current[j]?.focus();
  };
  return (
    <>
      <div className={styles.inspTabs} role="tablist" aria-label="Inspector sections">
        {tabs.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`ws-insp-tab-${t.id}`}
            aria-selected={t.id === active.id}
            aria-controls="ws-insp-panel"
            tabIndex={t.id === active.id ? 0 : -1}
            title={t.hint}
            onClick={() => onView(t.id)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {t.label}
            <span aria-label={`${groups[t.id].n} sections`}>{groups[t.id].n}</span>
          </button>
        ))}
      </div>
      <div id="ws-insp-panel" className={styles.inspPanel} role="tabpanel" aria-labelledby={`ws-insp-tab-${active.id}`}>
        {groups[active.id].body}
      </div>
    </>
  );
}

const finish = (mat?: string) => (mat ? mat.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()) : null);

function Inspector({ node, onSelect, onClose }: { node: TreeNode; onSelect: (key: string, from: "inspector") => void; onClose?: () => void }) {
  const select = (k: string) => onSelect(k, "inspector");
  const [view, setView] = useState<InspView>("overview");
  const crumbs = ancestry(TREE, node.key)
    .slice(1, -1)
    .map((k) => TREE.byKey.get(k)!)
    .filter(Boolean);
  // Deep parts keep the category, the system and the immediate parent; the levels between fold
  // into an ellipsis (the hierarchy panel shows the full path).
  const folded = crumbs.length > 4 ? crumbs.slice(2, -1) : [];
  const shown = folded.length ? [...crumbs.slice(0, 2), null, crumbs[crumbs.length - 1]] : crumbs;
  const crumbLabel = (c: TreeNode) => (c.kind === "category" ? (c.category ?? c.tag ?? c.label) : c.kind === "system" ? (c.tag ?? c.label) : c.label);
  const head = (kicker: React.ReactNode, title: string, badges?: React.ReactNode) => (
    <header className={styles.inspHead}>
      {crumbs.length > 0 && (
        <ol className={styles.crumbs} aria-label="Location">
          {shown.map((c) =>
            c ? (
              <li key={c.key}>
                <button type="button" onClick={() => select(c.key)} title={c.label}>
                  {crumbLabel(c)}
                </button>
              </li>
            ) : (
              <li key="folded">
                <span className={styles.crumbFold} title={folded.map((f) => f.label).join(" › ")}>
                  <span aria-hidden>…</span>
                  <span className={styles.srOnly}>{folded.map((f) => f.label).join(", ")}</span>
                </span>
              </li>
            ),
          )}
        </ol>
      )}
      <p className={styles.kicker}>{kicker}</p>
      <h3 className={styles.inspTitle} id="ws-inspector-title">
        {title}
      </h3>
      {badges && <div className={styles.badges}>{badges}</div>}
      {onClose && (
        <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close the inspector">
          <X size={16} aria-hidden />
        </button>
      )}
    </header>
  );

  if (node.kind === "root") {
    return (
      <>
        {head("Facility", "Mission ANTARIKSH facility", <Badge tone="visual">Representative layout</Badge>)}
        <Section title="Overview">
          <p className={styles.text}>One Closed Roof Facility that houses every analog module, the neutral buoyancy simulator, the space specific engineering systems and the seven support facilities. The Appendix&apos;s 43 numbered entries are all mapped here: 10 CRF, 10 AIM, 7 SI and 16 SsET, plus the in-house subsystems and mission operations groupings.</p>
        </Section>
        <Section title="Categories">
          <ul className={styles.navList}>
            {CATEGORY_ORDER.map((c) => (
              <li key={c}>
                <button type="button" onClick={() => select(`cat:${c}`)}>
                  <b>{CATEGORY[c].letter}</b> {CATEGORY[c].name}
                  <span>{SYSTEMS.filter((s) => s.category === c).length}</span>
                </button>
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Source">
          <p className={styles.text}>Conceptual engineering layout pending the agency&apos;s reference drawing (RFP-CRF-02). Representative configurations; not official geometry. Nothing shown is physically validated.</p>
        </Section>
      </>
    );
  }

  if (node.kind === "category") {
    const c = CATEGORY[node.category!];
    const list = SYSTEMS.filter((s) => s.category === node.category);
    return (
      <>
        {head(`${c.letter} · ${c.source}`, c.name)}
        <Section title="Overview">
          <p className={styles.text}>{c.text}</p>
        </Section>
        <Section title={`Systems (${list.length})`}>
          <ul className={styles.navList}>
            {list.map((s) => (
              <li key={s.slug}>
                <button type="button" onClick={() => select(`sys:${s.slug}`)}>
                  {s.eoiId && <b>{s.eoiId}</b>} {s.name}
                </button>
              </li>
            ))}
          </ul>
        </Section>
      </>
    );
  }

  if (node.kind === "system") {
    const s = findSystem(node.system!)!;
    const a = s.assembly ? locatePart(node.partId ?? "")?.assembly : undefined;
    const models = MODELS.filter((m) => s.models.includes(m.id));
    const reqs = REQUIREMENTS.filter((r) => r.systems.includes(s.slug));
    return (
      <>
        {head(`${s.eoiId ?? CATEGORY[s.category].letter} · ${CATEGORY[s.category].name}`, s.name, <Badge tone={s.maturity === "Simulation (tested)" ? "tested" : s.maturity === "Visualisation" ? "visual" : s.maturity === "Specification" ? "spec" : "planned"}>{s.maturity}</Badge>)}
        <InspTabs
          view={view}
          onView={setView}
          groups={{
            overview: {
              n: 1 + Number(!!(a || node.shared)) + Number(s.specs.length > 0),
              body: (
                <>
                  <Section title="Overview">
                    <p className={styles.text}>{s.summary}</p>
                  </Section>
                  {(a || node.shared) && (
                    <Section title="Hardware" note={<Badge tone="visual">Representative design</Badge>}>
                      {a && (
                        <>
                          <p className={styles.text}>
                            {a.name}. {countParts(a.root).toLocaleString("en-IN")} parts counting repeated fasteners, {node.placed ? "placed in the facility view" : "shown on its project page (not placed in the facility view)"}.
                          </p>
                          <ul className={styles.list}>
                            {a.notes.map((n) => (
                              <li key={n}>{n}</li>
                            ))}
                          </ul>
                        </>
                      )}
                      {node.shared && <p className={styles.text}>Shares the {node.shared} assembly with another system.</p>}
                    </Section>
                  )}
                  {s.specs.length > 0 && (
                    <Section title="Specifications">
                      <dl className={styles.specs}>
                        {s.specs.map((x) => (
                          <div key={x.label}>
                            <dt>{x.label}</dt>
                            <dd>
                              {x.value} <Badge tone={SOURCE_TONE[x.source]}>{CLASSIFICATIONS[x.source].label}</Badge>
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </Section>
                  )}
                </>
              ),
            },
            engineering: {
              n: [s.interfaces, models, s.simulations, s.softwareDev, s.telemetry].filter((x) => x.length > 0).length,
              body: (
                <>
                  {s.interfaces.length > 0 && (
                    <Section title="Interfaces">
                      <InterfaceList items={s.interfaces} onSelect={select} />
                    </Section>
                  )}
                  {models.length > 0 && (
                    <Section title="Physics and mathematics">
                      {models.map((m) => (
                        <ModelBlock key={m.id} m={m} />
                      ))}
                    </Section>
                  )}
                  {s.simulations.length > 0 && (
                    <Section title="Behaviour and simulation">
                      <ul className={styles.statusList}>
                        {s.simulations.map((x) => (
                          <li key={x.name}>
                            <span>{x.name}</span> <Badge tone={STATUS_TONE[x.status]}>{STATUS_LABEL[x.status]}</Badge>
                          </li>
                        ))}
                      </ul>
                    </Section>
                  )}
                  {s.softwareDev.length > 0 && (
                    <Section title="Software and firmware">
                      <ul className={styles.list}>
                        {s.softwareDev.map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                      </ul>
                    </Section>
                  )}
                  {s.telemetry.length > 0 && (
                    <Section title="Telemetry" note={<Badge tone="assumption">Simulated or planned · no live data</Badge>}>
                      <ul className={styles.list}>
                        {s.telemetry.map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                      </ul>
                    </Section>
                  )}
                </>
              ),
            },
            verification: {
              n: 1 + Number(s.safety.length > 0) + Number(s.testing.length > 0 || models.length > 0) + Number(s.cautions.length > 0),
              body: (
                <>
                  {s.safety.length > 0 && (
                    <Section title="Safety">
                      <ul className={styles.list}>
                        {s.safety.map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                      </ul>
                    </Section>
                  )}
                  {(s.testing.length > 0 || models.length > 0) && (
                    <Section title="Verification">
                      <ul className={styles.list}>
                        {s.testing.map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                        {models.map((m) => (
                          <li key={m.id}>
                            {m.id}: <span className={styles.mono}>{m.tests}</span>
                          </li>
                        ))}
                      </ul>
                      <p className={styles.note}>No hardware-in-the-loop or physical validation has been performed.</p>
                    </Section>
                  )}
                  <Section title="Source" note={<Badge tone="eoi">EoI pages {s.pages.join(", ")}</Badge>}>
                    <blockquote className={styles.quote}>{s.eoiText}</blockquote>
                    {reqs.length > 0 && (
                      <p className={styles.reqs}>
                        {reqs.map((r) => (
                          <span key={r.id} className={styles.mono} title={r.text}>
                            {r.eoiId ?? r.id}
                          </span>
                        ))}
                      </p>
                    )}
                  </Section>
                  {s.cautions.length > 0 && (
                    <Section title="Not claimed">
                      <ul className={styles.list}>
                        {s.cautions.map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                      </ul>
                    </Section>
                  )}
                </>
              ),
            },
          }}
        />
        <div className={styles.inspLinks}>
          <Link href={projectHref(s.slug)}>Project page</Link>
          {(s.models.length > 0 || s.assembly) && <Link href={studioHref(s.slug)}>Engineering studio</Link>}
        </div>
      </>
    );
  }

  // A part.
  const hit = locatePart(node.partId!);
  if (!hit) return head("Part", node.label);
  const p = hit.part;
  const path = partPath(hit.assembly, p.id);
  const model = nearestModel(path);
  const s = findSystem(node.system ?? hit.system);
  const dims = p.dims ?? shapeDims(p);
  const source = p.source ?? "representative";
  const ins = inspectPart(p.id);
  return (
    <>
      {head(
        `${s?.eoiId ?? "Part"} · ${hit.assembly.name.split(" — ")[0]}`,
        p.name,
        <>
          <Badge tone={SOURCE_TONE[source]}>{CLASSIFICATIONS[source].label}</Badge>
          {p.fidelity && p.fidelity !== "Representative" && <Badge tone={p.fidelity === "EoI envelope" ? "eoi" : "spec"}>{p.fidelity}</Badge>}
          {node.internal && <Badge tone="documented">Internal</Badge>}
        </>,
      )}
      <InspTabs
        view={view}
        onView={setView}
        groups={{
          overview: {
            n: 1 + Number(!!(dims || p.material || p.mat || (p.instances?.length ?? 0) > 1)) + Number((p.children?.length ?? 0) > 0),
            body: (
              <>
                <Section title="Overview">
                  <p className={styles.text}>{p.fn}</p>
                  {node.placed === false && <p className={styles.note}>Not drawn in the facility view: open the engineering studio to see it in 3D.</p>}
                </Section>
                {(dims || p.material || p.mat || (p.instances?.length ?? 0) > 1) && (
                  <Section title="Hardware">
                    <dl className={styles.facts}>
                      {ins?.kind && (
                        <div>
                          <dt>Kind</dt>
                          <dd>{ins.kind}</dd>
                        </div>
                      )}
                      {dims && (
                        <div>
                          <dt>Size</dt>
                          <dd>{dims}</dd>
                        </div>
                      )}
                      {(p.instances?.length ?? 0) > 1 && (
                        <div>
                          <dt>Quantity</dt>
                          <dd>{p.instances!.length}</dd>
                        </div>
                      )}
                      {p.material && (
                        <div>
                          <dt>Material</dt>
                          <dd>{p.material}</dd>
                        </div>
                      )}
                      {p.mat && (
                        <div>
                          <dt>Finish (model)</dt>
                          <dd>{finish(p.mat)}</dd>
                        </div>
                      )}
                    </dl>
                  </Section>
                )}
                {(p.children?.length ?? 0) > 0 && (
                  <Section title="Internal construction">
                    <ul className={styles.navList}>
                      {p.children!.map((c) => (
                        <li key={c.id}>
                          <button type="button" onClick={() => select(`part:${c.id}`)}>
                            {c.name}
                            {c.internal && <span>int</span>}
                            {(c.instances?.length ?? 0) > 1 && <span>×{c.instances!.length}</span>}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </Section>
                )}
              </>
            ),
          },
          engineering: {
            n: [(ins?.specs.length ?? 0) > 0, (ins?.routes.length ?? 0) > 0, (p.interfaces?.length ?? 0) > 0, !!(p.joint || (p.states?.length ?? 0) > 0), !!model, (p.sensors?.length ?? 0) > 0, (p.failures?.length ?? 0) > 0, !!p.maintenance].filter(Boolean).length,
            body: (
              <>
                {ins && ins.specs.length > 0 && (
                  <Section title="Specifications">
                    <dl className={styles.facts}>
                      {ins.specs.map((x) => (
                        <div key={x.label}>
                          <dt>{x.label}</dt>
                          <dd>
                            {x.value} <Badge tone={SOURCE_TONE[x.source]}>{x.sourceLabel}</Badge>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </Section>
                )}
                {ins && ins.routes.length > 0 && (
                  <Section title="Drawn connections">
                    <ul className={styles.list}>
                      {ins.routes.map((r) => (
                        <li key={`${r.via}-${r.other}`}>
                          <span className={styles.mono}>{r.kind}</span> to {r.other} ({r.via})
                        </li>
                      ))}
                    </ul>
                  </Section>
                )}
                {(p.interfaces?.length ?? 0) > 0 && (
                  <Section title="Interfaces">
                    <InterfaceList items={p.interfaces!} onSelect={select} />
                  </Section>
                )}
                {(p.joint || (p.states?.length ?? 0) > 0) && (
                  <Section title="Behaviour">
                    {p.joint && (
                      <p className={styles.text}>
                        {p.joint.kind === "revolute" ? "Revolute" : "Prismatic"} joint about local ({p.joint.axis.join(", ")}), driven by <span className={styles.mono}>{p.joint.driver}</span>
                        {model ? ` from ${model.id}` : ""}.
                      </p>
                    )}
                    {(p.states?.length ?? 0) > 0 && (
                      <p className={styles.chips}>
                        {p.states!.map((x) => (
                          <span key={x}>{x}</span>
                        ))}
                      </p>
                    )}
                  </Section>
                )}
                {model && (
                  <Section title="Physics and mathematics">
                    <ModelBlock m={model} />
                  </Section>
                )}
                {(p.sensors?.length ?? 0) > 0 && (
                  <Section title="Sensors and telemetry" note={<Badge tone="assumption">Representative · no live data</Badge>}>
                    <ul className={styles.list}>
                      {p.sensors!.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </Section>
                )}
                {(p.failures?.length ?? 0) > 0 && (
                  <Section title="Fault modes" note={<Badge tone="assumption">Simulated</Badge>}>
                    <ul className={styles.list}>
                      {p.failures!.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </Section>
                )}
                {p.maintenance && (
                  <Section title="Maintenance">
                    <p className={styles.text}>{p.maintenance}</p>
                  </Section>
                )}
              </>
            ),
          },
          verification: {
            n: 1 + Number(!!model) + Number((ins?.refs.length ?? 0) > 0),
            body: (
              <>
                {model && (
                  <Section title="Verification">
                    <p className={styles.text}>
                      {model.id} is verified by <span className={styles.mono}>{model.tests}</span>. No hardware-in-the-loop or physical validation has been performed.
                    </p>
                  </Section>
                )}
                <Section title="Source">
                  <p className={styles.text}>{CLASSIFICATIONS[source].text}</p>
                  {s && (
                    <p className={styles.text}>
                      Belongs to{" "}
                      <button type="button" className={styles.linkish} onClick={() => select(`sys:${s.slug}`)}>
                        {sysName(s.slug)}
                      </button>{" "}
                      (EoI pages {s.pages.join(", ")}).
                    </p>
                  )}
                </Section>
                {ins && ins.refs.length > 0 && (
                  <Section title="Reference basis" note={<Badge tone="visual">Procedural geometry</Badge>}>
                    <ul className={styles.list}>
                      {ins.refs.map((r) => (
                        <li key={r.id}>
                          {r.title}: <span className={styles.muted}>{r.informs}</span>
                        </li>
                      ))}
                    </ul>
                  </Section>
                )}
              </>
            ),
          },
        }}
      />
      {s && (
        <div className={styles.inspLinks}>
          <Link href={studioHref(s.slug)}>Open in engineering studio</Link>
          <Link href={projectHref(s.slug)}>Project page</Link>
        </div>
      )}
    </>
  );
}

// ── Workspace ──────────────────────────────────────────────────────────────────────────────

type Sheet = "collapsed" | "half" | "full";

export default function Workspace() {
  const quality = useStageQuality();
  const phone = useMedia("(max-width: 767px)");
  const desktop = useMedia("(min-width: 1100px)");
  const coarse = useMedia("(pointer: coarse)");
  const urlSelect = useSearchParam("select");
  const [selected, setSelected] = useState("root");
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set(["root"]));
  const [appliedUrl, setAppliedUrl] = useState<string | null | undefined>(undefined);
  const [query, setQuery] = useState("");
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const [hit, setHit] = useState<WorkspaceHover | null>(null);
  const [focus, setFocus] = useState<{ id: string | null; n: number }>({ id: null, n: 0 });
  const [treeOpen, setTreeOpen] = useState(true);
  const [tab, setTab] = useState<"tree" | "inspector">("inspector");
  const [sheet, setSheet] = useState<Sheet>("collapsed");
  const [blackout, setBlackout] = useState(false);
  const [xray, setXray] = useState(false);
  const [fsNative, setFsNative] = useState(false);
  const [fsFallback, setFsFallback] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const fullscreen = fsNative || fsFallback;

  const node = TREE.byKey.get(selected) ?? TREE.root;

  const choose = useCallback((key: string, opts: { fly: boolean; from: "tree" | "inspector" | "view" | "url" }) => {
    const n = TREE.byKey.get(key);
    if (!n) return;
    setSelected(key);
    setExpanded((prev) => {
      const next = new Set(prev);
      for (const k of ancestry(TREE, key).slice(0, -1)) next.add(k);
      if (opts.from !== "view" && n.children.length > 0) next.add(key);
      return next;
    });
    if (opts.fly) setFocus((f) => ({ id: n.partId && n.placed !== false ? n.partId : null, n: f.n + 1 }));
    if (opts.from === "view" || (opts.from === "tree" && n.children.length === 0)) {
      setTab("inspector");
      setSheet((s) => (s === "collapsed" ? "half" : s));
    }
    if (opts.from !== "url" && typeof window !== "undefined") {
      const v = selectParam(n);
      const url = new URL(window.location.href);
      if (v) url.searchParams.set("select", v);
      else url.searchParams.delete("select");
      window.history.replaceState(window.history.state, "", url);
    }
  }, []);

  // `?select=` on arrival (and on back/forward): resolved once per distinct value.
  if (appliedUrl !== urlSelect) {
    setAppliedUrl(urlSelect);
    const key = resolveSelect(TREE, urlSelect);
    if (key && key !== selected) {
      const n = TREE.byKey.get(key)!;
      setSelected(key);
      setExpanded((prev) => new Set([...prev, ...ancestry(TREE, key)]));
      setFocus((f) => ({ id: n.partId && n.placed !== false ? n.partId : null, n: f.n + 1 }));
    }
  }

  const onTreeSelect = useCallback((key: string) => choose(key, { fly: true, from: "tree" }), [choose]);
  const onInspectorSelect = useCallback((key: string) => choose(key, { fly: true, from: "inspector" }), [choose]);
  const onToggle = useCallback((key: string) => setExpanded((prev) => {
    const next = new Set(prev);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return next;
  }), []);
  const onHoverRow = useCallback((key: string | null) => setHoverKey(key), []);
  const onPick = useCallback(
    (id: string | null) => {
      if (!id) return;
      const key = TREE.keyOfPart.get(id);
      if (key) choose(key, { fly: false, from: "view" });
    },
    [choose],
  );
  const onHover = useCallback((h: WorkspaceHover | null) => setHit(h), []);

  // Native full screen where the browser allows it for an element; a fixed-position fallback
  // elsewhere (iPhone Safari). Escape leaves either.
  useEffect(() => {
    const onChange = () => setFsNative(document.fullscreenElement === rootRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  useEffect(() => {
    if (!fsFallback) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setFsFallback(false);
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [fsFallback]);
  const toggleFullscreen = async () => {
    if (fullscreen) {
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => undefined);
      setFsFallback(false);
      return;
    }
    const el = rootRef.current;
    if (el?.requestFullscreen && document.fullscreenEnabled) {
      try {
        await el.requestFullscreen({ navigationUI: "hide" });
        return;
      } catch {
        /* fall through to the CSS fallback */
      }
    }
    setFsFallback(true);
  };

  // Bottom-sheet drag (phones): snap to the nearest state in the drag direction.
  const drag = useRef<{ y: number; at: Sheet } | null>(null);
  const onHandleDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    drag.current = { y: e.clientY, at: sheet };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onHandleUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dy = e.clientY - d.y;
    const order: Sheet[] = ["collapsed", "half", "full"];
    const i = order.indexOf(d.at);
    if (Math.abs(dy) < 8) setSheet(order[(i + 1) % 3]);
    else setSheet(order[Math.max(0, Math.min(2, i + (dy < 0 ? 1 : -1) * (Math.abs(dy) > 220 ? 2 : 1)))]);
  };

  const hovered3d = hoverKey ? (TREE.byKey.get(hoverKey)?.partId ?? null) : null;
  const selected3d = node.partId && node.key !== "root" ? node.partId : null;
  const hitNode = hit ? TREE.byKey.get(TREE.keyOfPart.get(hit.id) ?? "") : undefined;
  const hitSystem = hitNode?.system ? findSystem(hitNode.system) : undefined;
  const treeVisible = desktop ? treeOpen : tab === "tree";

  return (
    <section
      ref={rootRef}
      id="workspace"
      className={`${tokens.theme} ${styles.ws}`}
      data-fullscreen={fullscreen || undefined}
      data-fallback={fsFallback || undefined}
      data-tree={desktop && treeOpen ? "open" : "closed"}
      data-sheet={phone ? sheet : undefined}
      data-tab={tab}
      aria-labelledby="ws-title"
    >
      <h2 id="ws-title" className={styles.srOnly}>
        Research workspace
      </h2>
      <p className={styles.srOnly} role="status">
        {node.key === "root" ? "" : `Selected: ${node.label}`}
      </p>
      <div className={styles.grid}>
        <div className={styles.view}>
          {quality ? (
            <WorkspaceCanvas quality={quality} selected={selected3d} accent={hovered3d !== selected3d ? hovered3d : null} focus={focus} blackout={blackout} xray={xray} immersive={fullscreen} showInternal={!!node.internal} onPick={onPick} onHover={onHover} />
          ) : (
            <div className={styles.poster}>Loading the 3D facility…</div>
          )}
          <div className={styles.toolbar} role="toolbar" aria-label="3D view">
            {desktop && (
              <button type="button" onClick={() => setTreeOpen((o) => !o)} aria-pressed={treeOpen} aria-label={treeOpen ? "Hide the component hierarchy" : "Show the component hierarchy"} title="Component hierarchy">
                {treeOpen ? <PanelLeftClose size={17} aria-hidden /> : <PanelLeftOpen size={17} aria-hidden />}
              </button>
            )}
            <button type="button" onClick={() => setFocus((f) => ({ id: node.partId && node.placed !== false ? node.partId : null, n: f.n + 1 }))} aria-label="Frame the selection" title="Frame the selection">
              <Crosshair size={17} aria-hidden />
            </button>
            <button type="button" onClick={() => setFocus((f) => ({ id: null, n: f.n + 1 }))} aria-label="Reset to the facility overview" title="Facility overview">
              <RotateCcw size={17} aria-hidden />
            </button>
            <button type="button" onClick={() => setXray((x) => !x)} aria-pressed={xray} aria-label="X-ray: show internal parts" title="X-ray">
              <Layers size={17} aria-hidden />
            </button>
            <button type="button" onClick={() => setBlackout((b) => !b)} aria-pressed={blackout} aria-label="Blackout lighting (CRF-06)" title="Blackout (CRF-06)">
              <Moon size={17} aria-hidden />
            </button>
            <button type="button" onClick={toggleFullscreen} aria-pressed={fullscreen} aria-label={fullscreen ? "Exit full screen" : "Full screen"} title={fullscreen ? "Exit full screen" : "Full screen"}>
              {fullscreen ? <Minimize2 size={17} aria-hidden /> : <Maximize2 size={17} aria-hidden />}
            </button>
          </div>
          <p className={styles.tag}>Conceptual layout · pending the agency&apos;s reference drawing</p>
          {hit && hitNode && (
            <div className={styles.tooltip} style={{ left: hit.x + 14, top: hit.y + 14 }} role="status">
              <b>{hitNode.label}</b>
              {hitSystem && <span>{hitSystem.eoiId ? `${hitSystem.eoiId} · ` : ""}{hitSystem.name}</span>}
            </div>
          )}
          <p className={styles.hint}>{!desktop || coarse ? `Conceptual layout · ${fullscreen ? "drag to turn" : "drag sideways to turn"} · pinch to zoom · tap a part` : fullscreen ? "Drag to orbit · right-drag to pan · scroll to zoom · click a part" : "Drag to orbit · right-drag to pan · Ctrl/⌘ + scroll to zoom · click a part to inspect"}</p>
        </div>
        <div className={styles.side}>
          {phone && (
            <button type="button" className={styles.handle} onPointerDown={onHandleDown} onPointerUp={onHandleUp} aria-label={sheet === "full" ? "Collapse the panel" : "Expand the panel"} aria-expanded={sheet !== "collapsed"} aria-controls="ws-panel">
              <span aria-hidden />
            </button>
          )}
          {!desktop && (
            <div className={styles.tabs} role="tablist" aria-label="Workspace panels">
              <button type="button" role="tab" aria-selected={tab === "tree"} aria-controls="ws-panel" onClick={() => { setTab("tree"); if (phone && sheet === "collapsed") setSheet("half"); }}>
                Components
              </button>
              <button type="button" role="tab" aria-selected={tab === "inspector"} aria-controls="ws-panel" onClick={() => { setTab("inspector"); if (phone && sheet === "collapsed") setSheet("half"); }}>
                {node.key === "root" ? "Inspector" : node.label}
              </button>
            </div>
          )}
          <div id="ws-panel" className={styles.panels}>
            {treeVisible && (
              <nav className={styles.treePane} aria-label="Components">
                <Hierarchy selected={selected} expanded={expanded} query={query} onQuery={setQuery} onSelect={onTreeSelect} onToggle={onToggle} onHoverRow={onHoverRow} />
              </nav>
            )}
            {(desktop || tab === "inspector") && (
              <aside className={styles.inspector} aria-labelledby="ws-inspector-title">
                <Inspector node={node} onSelect={onInspectorSelect} onClose={phone ? () => setSheet("collapsed") : undefined} />
              </aside>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
