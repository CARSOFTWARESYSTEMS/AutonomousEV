"use client";
// The Engineering Studio: component tree, 3D engineering model, inspector, editable parameters,
// simulation playback, telemetry charts, readouts and events — for one EoI system. "embedded" is
// the project page's explorer; "full" is the full-screen professional workspace.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import katex from "katex";
import "katex/dist/katex.min.css";
import { Eye, EyeOff, Layers, Maximize2, Pause, Play, RotateCcw, Scissors, Search, SkipForward, Focus, Boxes } from "lucide-react";
import { assembly as findAssembly, countParts, findPart, pathTo, walk, type PartNode } from "@/data/mission-antariksh/assemblies";
import { system as findSystem } from "@/data/mission-antariksh/systems";
import { model as findModel } from "@/data/mission-antariksh/models";
import { CLASSIFICATIONS } from "@/data/mission-antariksh/types";
import { useStageQuality } from "@/app/space/components/showcase/useStage";
import { DEFAULT_VIEW, type ViewState } from "../three/AssemblyView";
import Chart from "./Chart";
import { SIMS, defaults, type Run } from "./sims";
import styles from "./viewer.module.css";

const StudioCanvas = dynamic(() => import("./StudioCanvas"), { ssr: false });

function Tex({ src }: { src: string }) {
  const html = useMemo(() => katex.renderToString(src, { throwOnError: false, displayMode: true }), [src]);
  return <div className={styles.tex} dangerouslySetInnerHTML={{ __html: html }} />;
}

function Tree({ node, selected, onSelect, filter, depth = 0, hidden, onToggleHidden }: { node: PartNode; selected: string | null; onSelect: (id: string) => void; filter: string; depth?: number; hidden: ReadonlySet<string>; onToggleHidden: (id: string) => void }) {
  const matches = (n: PartNode): boolean => !filter || n.name.toLowerCase().includes(filter) || n.id.toLowerCase().includes(filter) || (n.children ?? []).some(matches);
  if (!matches(node)) return null;
  const kids = node.children ?? [];
  const isHidden = hidden.has(node.id);
  return (
    <li>
      <div className={styles.treeRow} data-selected={selected === node.id || undefined} style={{ paddingLeft: 6 + depth * 12 }}>
        <button type="button" className={styles.treeBtn} onClick={() => onSelect(node.id)} aria-current={selected === node.id || undefined} title={node.fn}>
          <span className={styles.treeName}>{node.name}</span>
          {node.instances && node.instances.length > 1 && <span className={styles.treeCount}>×{node.instances.length}</span>}
          {node.internal && <span className={styles.treeCount}>int</span>}
        </button>
        <button type="button" className={styles.treeEye} onClick={() => onToggleHidden(node.id)} aria-label={isHidden ? `Show ${node.name}` : `Hide ${node.name}`} aria-pressed={isHidden}>
          {isHidden ? <EyeOff size={13} aria-hidden /> : <Eye size={13} aria-hidden />}
        </button>
      </div>
      {kids.length > 0 && (
        <ul className={styles.treeList}>
          {kids.map((c) => (
            <Tree key={c.id} node={c} selected={selected} onSelect={onSelect} filter={filter} depth={depth + 1} hidden={hidden} onToggleHidden={onToggleHidden} />
          ))}
        </ul>
      )}
    </li>
  );
}

function useFullscreenEl(ref: React.RefObject<HTMLElement | null>) {
  return useSyncExternalStore(
    (n) => {
      document.addEventListener("fullscreenchange", n);
      return () => document.removeEventListener("fullscreenchange", n);
    },
    () => document.fullscreenElement === ref.current && ref.current !== null,
    () => false,
  );
}

export default function Studio({ slug, mode }: { slug: string; mode: "embedded" | "full" }) {
  const sys = findSystem(slug)!;
  const asm = sys.assembly ? findAssembly(sys.assembly) : undefined;
  const sims = useMemo(() => sys.models.map((m) => SIMS[m]).filter(Boolean), [sys.models]);
  const quality = useStageQuality();
  const rootRef = useRef<HTMLDivElement>(null);
  const isFs = useFullscreenEl(rootRef);
  const [simIndex, setSimIndex] = useState(0);
  const sim = sims[simIndex];
  const [params, setParams] = useState<Record<string, number>>(() => (sim ? defaults(sim) : {}));
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [isolate, setIsolate] = useState<string | null>(null);
  const [xray, setXray] = useState(false);
  const [internal, setInternal] = useState(false);
  const [explode, setExplode] = useState(0);
  const [section, setSection] = useState({ enabled: false, offset: 0 });
  const [filter, setFilter] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [tab, setTab] = useState<"model" | "tree" | "inspect" | "sim">("model");

  const run: Run | null = useMemo(() => (sim ? sim.run(params) : null), [sim, params]);
  const duration = run?.duration ?? 1;

  // Playback at ~30 Hz while running.
  useEffect(() => {
    if (!running || !run) return;
    let raf = 0;
    let last = performance.now();
    const speed = Math.max(1, run.duration / 20);
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      if (dt >= 1 / 30) {
        last = now;
        setT((x) => {
          const nx = x + dt * speed;
          if (nx >= run.duration) {
            setRunning(false);
            return run.duration;
          }
          return nx;
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, run]);

  const drivers = useMemo(() => (run ? run.driversAt(t) : {}), [run, t]);
  const readouts = run ? run.readouts(t) : [];
  const view: ViewState = useMemo(() => {
    const isolatePath = new Set<string>();
    if (isolate && asm) for (const n of pathTo(asm.root, isolate) ?? []) if (n.id !== isolate) isolatePath.add(n.id);
    return { ...DEFAULT_VIEW, selected, hovered, hidden, isolate, isolatePath, xray, showInternal: internal };
  }, [selected, hovered, hidden, isolate, xray, internal, asm]);

  const part = selected && asm ? findPart(asm.root, selected) : null;
  const parent = selected && asm ? (pathTo(asm.root, selected) ?? []).slice(-2, -1)[0] : null;
  const toggleHidden = useCallback((id: string) => setHidden((h) => {
    const n = new Set(h);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  }), []);
  const setParam = (k: string, v: number) => {
    setParams((p) => ({ ...p, [k]: v }));
    setT(0);
  };
  const reset = () => {
    setRunning(false);
    setT(0);
  };
  const changeSim = (i: number) => {
    setSimIndex(i);
    setParams(defaults(sims[i]));
    setT(0);
    setRunning(false);
  };
  const m = sim ? findModel(sim.model) : undefined;
  const partCount = asm ? countParts(asm.root) : 0;
  const nodeCount = useMemo(() => {
    let n = 0;
    if (asm) walk(asm.root, () => (n += 1));
    return n;
  }, [asm]);

  const toolbar = (
    <div className={styles.toolbar} role="toolbar" aria-label="Studio controls">
      <div className={styles.toolTitle}>
        <span className={styles.toolId}>{sys.eoiId ?? sys.category}</span>
        <span className={styles.toolName}>{sys.name}</span>
      </div>
      {run && (
        <div className={styles.toolGroup}>
          <button type="button" className={styles.tool} onClick={() => (t >= duration ? (setT(0), setRunning(true)) : setRunning((r) => !r))} aria-label={running ? "Pause the simulation" : "Run the simulation"}>
            {running ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
            <span>{running ? "Pause" : "Run"}</span>
          </button>
          <button type="button" className={styles.tool} onClick={() => setT((x) => Math.min(duration, x + duration / 100))} aria-label="Step forward">
            <SkipForward size={16} aria-hidden />
          </button>
          <button type="button" className={styles.tool} onClick={reset} aria-label="Reset the simulation">
            <RotateCcw size={16} aria-hidden />
          </button>
          <span className={styles.status} aria-live="off">
            {running ? "Running" : t >= duration ? "Done" : t > 0 ? "Paused" : "Ready"} · {run.xLabel && !run.xLabel.startsWith("Time") ? "static" : `${t.toFixed(1)} / ${duration.toFixed(1)} s`}
          </span>
          {sims.length > 1 && (
            <select className={styles.toolSelect} value={simIndex} onChange={(e) => changeSim(Number(e.target.value))} aria-label="Scenario">
              {sims.map((s, i) => (
                <option key={s.model} value={i}>
                  {s.title}
                </option>
              ))}
            </select>
          )}
        </div>
      )}
      {asm && (
        <div className={styles.toolGroup}>
          <label className={styles.toolRange}>
            <Boxes size={15} aria-hidden />
            <span className={styles.srOnly}>Exploded view</span>
            <input type="range" min={0} max={1} step={0.01} value={explode} onChange={(e) => setExplode(Number(e.target.value))} aria-label="Exploded view" />
          </label>
          <button type="button" className={styles.tool} aria-pressed={xray} onClick={() => setXray((x) => !x)}>
            <Layers size={16} aria-hidden /> <span>X-ray</span>
          </button>
          <button type="button" className={styles.tool} aria-pressed={internal} onClick={() => setInternal((x) => !x)}>
            <span>Internal parts</span>
          </button>
          <button type="button" className={styles.tool} aria-pressed={section.enabled} onClick={() => setSection((s) => ({ ...s, enabled: !s.enabled }))}>
            <Scissors size={16} aria-hidden /> <span>Section</span>
          </button>
          {section.enabled && (
            <input className={styles.toolRangeInput} type="range" min={-asm.view.distance / 3} max={asm.view.distance / 3} step={0.01} value={section.offset} onChange={(e) => setSection((s) => ({ ...s, offset: Number(e.target.value) }))} aria-label="Section plane position" />
          )}
          <button type="button" className={styles.tool} disabled={!selected} aria-pressed={!!isolate} onClick={() => setIsolate((i) => (i ? null : selected))}>
            <Focus size={16} aria-hidden /> <span>{isolate ? "Show all" : "Isolate"}</span>
          </button>
          <button type="button" className={styles.tool} onClick={() => { setResetKey((k) => k + 1); setHidden(new Set()); setIsolate(null); setSelected(null); setExplode(0); }} aria-label="Reset the view">
            Reset view
          </button>
          {mode === "full" && (
            <button type="button" className={styles.tool} onClick={() => (document.fullscreenElement ? void document.exitFullscreen() : void rootRef.current?.requestFullscreen?.())} aria-label={isFs ? "Exit full screen" : "Full screen"}>
              <Maximize2 size={16} aria-hidden />
            </button>
          )}
        </div>
      )}
    </div>
  );

  const tree = asm && (
    <div className={styles.panel}>
      <div className={styles.panelHead}>
        <span>Component tree</span>
        <span className={styles.muted}>
          {nodeCount} nodes · {partCount} parts
        </span>
      </div>
      <label className={styles.treeSearch}>
        <Search size={14} aria-hidden />
        <input type="search" placeholder="Search components" value={filter} onChange={(e) => setFilter(e.target.value.toLowerCase())} aria-label="Search components" />
      </label>
      <ul className={styles.treeList} style={{ paddingLeft: 0 }}>
        <Tree node={asm.root} selected={selected} onSelect={setSelected} filter={filter} hidden={hidden} onToggleHidden={toggleHidden} />
      </ul>
    </div>
  );

  const inspector = (
    <div className={styles.panel}>
      <div className={styles.panelHead}>
        <span>{part ? "Component inspector" : "Assembly"}</span>
        {part && (
          <button type="button" className={styles.linkBtn} onClick={() => setSelected(null)}>
            Clear
          </button>
        )}
      </div>
      {part ? (
        <dl className={styles.kv}>
          <dt>ID</dt>
          <dd className={styles.mono}>{part.id}</dd>
          <dt>Name</dt>
          <dd>{part.name}</dd>
          <dt>Purpose</dt>
          <dd>{part.fn}</dd>
          {parent && (
            <>
              <dt>Parent</dt>
              <dd>
                <button type="button" className={styles.linkBtn} onClick={() => setSelected(parent.id)}>
                  {parent.name}
                </button>
              </dd>
            </>
          )}
          {part.children && part.children.length > 0 && (
            <>
              <dt>Children</dt>
              <dd>
                {part.children.map((c, i) => (
                  <span key={c.id}>
                    {i > 0 && ", "}
                    <button type="button" className={styles.linkBtn} onClick={() => setSelected(c.id)}>
                      {c.name}
                    </button>
                  </span>
                ))}
              </dd>
            </>
          )}
          <dt>Dimensions</dt>
          <dd>{part.dims ?? (part.shape ? shapeDims(part) : "—")}</dd>
          <dt>Material</dt>
          <dd>{part.material ?? "Not specified in EoI"}</dd>
          {part.instances && part.instances.length > 1 && (
            <>
              <dt>Quantity</dt>
              <dd>{part.instances.length}</dd>
            </>
          )}
          {part.interfaces && part.interfaces.length > 0 && (
            <>
              <dt>Interfaces</dt>
              <dd>
                {part.interfaces.map((x, i) => {
                  const other = findSystem(x.to);
                  return (
                    <div key={i}>
                      {x.kind} {x.direction === "in" ? "←" : x.direction === "out" ? "→" : "↔"} {other ? <Link href={`/space/human-spaceflight/projects/${x.to}`}>{other.eoiId ?? ""} {other.name}</Link> : x.to}
                    </div>
                  );
                })}
              </dd>
            </>
          )}
          {part.states && (
            <>
              <dt>Operating states</dt>
              <dd>{part.states.join(" · ")}</dd>
            </>
          )}
          {part.joint && (
            <>
              <dt>Joint</dt>
              <dd>
                {part.joint.kind} about [{part.joint.axis.join(", ")}], driven by <span className={styles.mono}>{part.joint.driver}</span>
              </dd>
            </>
          )}
          {part.model && (
            <>
              <dt>Model</dt>
              <dd className={styles.mono}>{part.model}</dd>
            </>
          )}
          {part.sensors && (
            <>
              <dt>Sensors</dt>
              <dd>{part.sensors.join(", ")}</dd>
            </>
          )}
          {part.failures && (
            <>
              <dt>Failure modes</dt>
              <dd>{part.failures.join("; ")}</dd>
            </>
          )}
          {part.maintenance && (
            <>
              <dt>Maintenance</dt>
              <dd>{part.maintenance}</dd>
            </>
          )}
          <dt>Fidelity</dt>
          <dd>{part.fidelity ?? "Representative"}</dd>
          <dt>Source</dt>
          <dd>{CLASSIFICATIONS[part.source ?? "representative"].label}</dd>
        </dl>
      ) : (
        <div>
          <p className={styles.note}>{asm?.name ?? sys.name}</p>
          <ul className={styles.notes}>
            {(asm?.notes ?? []).map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <p className={styles.muted} style={{ marginTop: 8 }}>
            Select a component in the tree or on the model.
          </p>
        </div>
      )}
    </div>
  );

  const simPanel = sim && run && (
    <div className={styles.panel}>
      <div className={styles.panelHead}>
        <span>Simulation · {sim.model}</span>
        <span className={styles.badge}>SIMULATED</span>
      </div>
      <p className={styles.note}>
        <b>{sim.title}.</b> {sim.what}
      </p>
      {sim.params.length > 0 && (
        <div className={styles.params}>
          {sim.params.map((p) => (
            <label key={p.key} className={styles.param}>
              <span className={styles.paramLabel}>
                {p.label} <em>{p.unit}</em>
              </span>
              <span className={styles.paramRow}>
                <input type="range" min={p.min} max={p.max} step={p.step} value={params[p.key]} onChange={(e) => setParam(p.key, Number(e.target.value))} aria-label={`${p.label} (${p.unit})`} />
                <input type="number" min={p.min} max={p.max} step={p.step} value={params[p.key]} onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v) && v >= p.min && v <= p.max) setParam(p.key, v);
                }} aria-label={`${p.label} value`} className={styles.paramNum} />
              </span>
              {p.note && <span className={styles.muted}>{p.note}</span>}
            </label>
          ))}
        </div>
      )}
      <dl className={styles.readouts}>
        {readouts.map((r) => (
          <div key={r.label} data-tone={r.tone}>
            <dt>{r.label}</dt>
            <dd>
              <span>{r.value}</span>
              <small>{r.model === "Visual" ? "VISUAL NOTE" : `SIMULATED · ${r.model}`}</small>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );

  const dataPanel = run && (
    <div className={styles.dataPanel}>
      <div className={styles.charts}>
        {run.series.slice(0, 3).map((s) => (
          <Chart key={s.name} series={s} xLabel={run.xLabel ?? "Time (s)"} playhead={run.xLabel && !run.xLabel.startsWith("Time") ? undefined : t} height={mode === "full" ? 170 : 180} />
        ))}
        {run.table && (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  {run.table.head.map((h) => (
                    <th key={h} scope="col">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {run.table.rows.map((r) => (
                  <tr key={r[0]}>
                    {r.map((c, i) => (
                      <td key={i} data-pass={i === 4 ? c === "Pass" : undefined}>
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className={styles.events}>
        <div className={styles.panelHead}>
          <span>Events</span>
        </div>
        <ol>
          {run.events.map((e, i) => (
            <li key={i} data-tone={e.tone} data-past={e.t <= t + 1e-9 || undefined}>
              <span className={styles.mono}>{run.xLabel && !run.xLabel.startsWith("Time") ? "" : `t=${e.t.toFixed(1)}s`}</span> {e.text}
            </li>
          ))}
          {run.events.length === 0 && <li>No events in this run.</li>}
        </ol>
        {m && (
          <details className={styles.eq}>
            <summary>Governing equations · {m.id} v{m.version}</summary>
            {m.equations.map((e) => (
              <Tex key={e} src={e} />
            ))}
            <p className={styles.muted}>
              Method: {m.method} Valid range: {m.range}
            </p>
            <ul className={styles.notes}>
              {m.assumptions.map((a) => (
                <li key={a}>Assumption: {a}</li>
              ))}
              {m.limitations.map((a) => (
                <li key={a}>Limitation: {a}</li>
              ))}
            </ul>
            <p className={styles.muted}>Verified by {m.tests}</p>
          </details>
        )}
      </div>
    </div>
  );

  const canvas = asm ? (
    <div className={styles.canvas}>
      {quality ? (
        <StudioCanvas assemblyId={asm.id} state={view} explode={explode} section={section} drivers={drivers} onPick={setSelected} onHover={setHovered} resetKey={resetKey} quality={quality} />
      ) : (
        <div className={styles.poster}>Loading the 3D engineering model…</div>
      )}
      {hovered && asm && <div className={styles.hoverTag}>{findPart(asm.root, hovered)?.name}</div>}
      <p className={styles.hint}>Drag to orbit · right-drag or two fingers to pan · scroll or pinch to zoom · click a part to inspect</p>
    </div>
  ) : (
    <div className={styles.canvas}>
      <div className={styles.poster}>This grouping has no physical assembly: it is software and procedure. The simulation runs below.</div>
    </div>
  );

  if (mode === "embedded") {
    return (
      <div ref={rootRef} className={styles.embedded}>
        {toolbar}
        <div className={styles.tabs} role="tablist" aria-label="Studio panels">
          {(["model", "tree", "inspect", "sim"] as const).map((k) => (
            <button key={k} role="tab" type="button" aria-selected={tab === k} className={styles.tab} onClick={() => setTab(k)}>
              {k === "model" ? "3D model" : k === "tree" ? "Components" : k === "inspect" ? "Inspector" : "Simulation"}
            </button>
          ))}
        </div>
        <div className={styles.embeddedGrid} data-tab={tab}>
          <div className={styles.slotTree}>{tree}</div>
          <div className={styles.slotModel}>{canvas}</div>
          <div className={styles.slotSide}>
            {inspector}
            {simPanel}
          </div>
        </div>
        {dataPanel}
      </div>
    );
  }

  return (
    <div ref={rootRef} className={styles.full}>
      {toolbar}
      <div className={styles.tabs} role="tablist" aria-label="Studio panels">
        {(["model", "tree", "inspect", "sim"] as const).map((k) => (
          <button key={k} role="tab" type="button" aria-selected={tab === k} className={styles.tab} onClick={() => setTab(k)}>
            {k === "model" ? "3D model" : k === "tree" ? "Components" : k === "inspect" ? "Inspector" : "Simulation"}
          </button>
        ))}
      </div>
      <div className={styles.fullGrid} data-tab={tab}>
        <aside className={styles.slotTree}>{tree}</aside>
        <div className={styles.slotModel}>{canvas}</div>
        <aside className={styles.slotSide}>
          {simPanel}
          {inspector}
        </aside>
        <div className={styles.slotData}>{dataPanel}</div>
      </div>
    </div>
  );
}

function shapeDims(p: PartNode) {
  const s = p.shape!;
  const m = (v: number) => (v >= 1 ? `${v.toFixed(2)} m` : `${(v * 1000).toFixed(0)} mm`);
  switch (s.kind) {
    case "box":
      return `${m(s.size[0])} × ${m(s.size[1])} × ${m(s.size[2])} (model)`;
    case "cyl":
      return `Ø ${m(2 * s.r)}${s.rTop !== undefined && s.rTop !== s.r ? ` → Ø ${m(2 * s.rTop)}` : ""} × ${m(s.h)} (model)`;
    case "sphere":
      return `Ø ${m(2 * s.r)} (model)`;
    case "torus":
      return `Ø ${m(2 * s.R)}, section Ø ${m(2 * s.r)} (model)`;
    default:
      return "Modelled shape";
  }
}
