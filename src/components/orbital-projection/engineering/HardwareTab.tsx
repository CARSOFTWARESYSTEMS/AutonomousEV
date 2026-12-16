"use client";
// Hardware explorer: assembly tree, the live 3D studio and the inspector. Every tool acts on registry
// component ids; the 3D parts, the tree and the inspector are the same objects.
import { useEffect, useMemo, useRef, useState } from "react";
import { Vector2 } from "three";
import { Box, Crosshair, Layers, ListOrdered, Ruler, Scissors, ScanLine, TriangleAlert, Waypoints } from "lucide-react";
import { ASSEMBLIES, assemblyOf, childrenOf, componentById, PROVENANCE, SPEC_CLASS, searchComponents, type Component } from "@/lib/orbital-projection/hardware/registry";
import { EDGES, NODES } from "@/lib/orbital-projection/hardware/connectivity";
import { reference } from "@/lib/orbital-projection/content/references";
import { useRuntime, useTicker, useView } from "../hooks";
import { useUi } from "../store";
import { OrbitRig } from "../three/rig";
import type { HardwareParams, Label } from "../three/hardware/HardwareStage";
import styles from "../op.module.css";

const INS_TABS = ["Overview", "Construction", "Function", "Specifications", "Interfaces", "Physics", "Mathematics", "Behaviour", "Failure Modes", "Verification", "References"] as const;
type InsTab = (typeof INS_TABS)[number];

export function HardwareTab() {
  const ui = useUi();
  const set = ui.set;
  const rt = useRuntime();
  const viewRef = useRef<HTMLDivElement>(null);
  const [rig] = useState(() => {
    const r = new OrbitRig();
    r.kind = "orbit";
    r.limits = { dist: [0.25, 14], el: [-30, 85], rotate: true, zoom: true };
    r.set({ az: 34, el: 20, dist: 3.4, target: [0, 0, 0], fov: 32 }, true);
    return r;
  });
  const [labels, setLabels] = useState<Label[]>([]);
  const [playing, setPlaying] = useState(false);
  const asm = ui.assembly;

  // Frame the assembly when it changes.
  useEffect(() => {
    const hw = rt?.hardwareView();
    hw?.show(asm);
    const radius = hw?.radius ?? 1;
    rig.set({ az: 34, el: 20, dist: radius * 3.1, target: [0, 0, 0], fov: 32 }, false);
  }, [rt, rig, asm, rt?.renderer]);

  useEffect(() => {
    const el = viewRef.current;
    if (!el) return;
    return rig.attach(el);
  }, [rig]);

  useEffect(() => {
    const r = rt?.renderer;
    if (!r) return;
    let n = 0;
    return r.onBeforeFrame((info) => {
      rig.update(info.dt);
      if (++n % 6 === 0) setLabels(rt?.hardwareView()?.labels ?? []);
    });
  }, [rt, rt?.renderer, rig]);

  // Assembly sequence playback: one disassembly step every 0.9 s.
  useEffect(() => {
    if (!playing) return;
    const hw = rt?.hardwareView();
    const total = hw?.steps(asm) ?? 10;
    const t = setInterval(() => {
      const cur = useUi.getState().sequence ?? 0;
      if (cur >= total) {
        setPlaying(false);
        return;
      }
      set({ sequence: Math.min(total, cur + 1) });
    }, 900);
    return () => clearInterval(t);
  }, [playing, rt, asm, set]);

  useView(
    viewRef,
    "hardware",
    (r) => r.hardwareView(),
    (): HardwareParams => {
      const u = useUi.getState();
      return { pose: rig.pose, assembly: u.assembly, selected: u.selected, explode: u.explode, sequence: u.sequence, xray: u.xray, cutaway: u.cutaway, isolate: u.isolate, measure: u.measure, optical: u.flows.optical, failure: !!u.failure };
    },
    0,
  );

  // Click to select a part.
  const down = useRef<{ x: number; y: number } | null>(null);
  const onDown = (e: React.PointerEvent) => (down.current = { x: e.clientX, y: e.clientY });
  const onUp = (e: React.PointerEvent) => {
    const d = down.current;
    down.current = null;
    if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4) return;
    const el = viewRef.current!;
    const r = el.getBoundingClientRect();
    const hw = rt?.hardwareView();
    if (!hw) return;
    const id = hw.pick(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1));
    if (id) set({ selected: id });
  };

  const sel = ui.selected ? componentById(ui.selected) : undefined;
  const steps = rt?.hardwareView()?.steps(asm) ?? 0;
  const seqPart = ui.sequence !== null && ui.sequence > 0 ? rt?.hardwareView()?.sequenceAt(asm, Math.ceil(ui.sequence) - 1) : null;

  return (
    <>
      <aside className={`${styles.panel} ${styles.engSide}`} aria-label="Assemblies and components">
        <Tree />
      </aside>
      <div className={styles.engStage}>
        <div ref={viewRef} className={styles.engView} onPointerDown={onDown} onPointerUp={onUp} role="img" aria-label={`3D model of ${assemblyOf(asm)?.name ?? asm}. Drag to rotate, scroll or pinch to zoom, click a part to inspect it.`} />
        <div className={styles.stageLabel}>
          <span>
            {assemblyOf(asm)?.letter}. {assemblyOf(asm)?.name}
          </span>
          <span>Representative geometry · procedural model</span>
        </div>
        {labels.map((l) => (
          <span key={l.id} className={l.kind === "part" ? styles.partLabel : styles.dimLabel} style={{ transform: `translate(${l.x}px, ${l.y}px)` }}>
            {l.text}
          </span>
        ))}
        {seqPart && (
          <div className={styles.seqCaption} role="status">
            Step {Math.ceil(ui.sequence!)} of {steps}: remove {componentById(seqPart)?.name ?? seqPart}
          </div>
        )}
        <div className={`${styles.panel} ${styles.toolbar}`} role="toolbar" aria-label="Inspection tools">
          <label className={styles.tool} title="Explode along each part's assembly direction">
            <Layers size={14} /> Explode
            <input className={styles.range} style={{ width: 90 }} type="range" min={0} max={1} step={0.01} value={ui.explode} onChange={(e) => set({ explode: Number(e.target.value) })} aria-label="Explode amount" />
          </label>
          <span className={styles.toolSep} />
          <button type="button" className={styles.tool} aria-pressed={ui.sequence !== null} onClick={() => (ui.sequence === null ? (set({ sequence: 0, explode: 0 }), setPlaying(true)) : (set({ sequence: null }), setPlaying(false)))} title="Play the disassembly sequence">
            <ListOrdered size={14} /> Sequence
          </button>
          <button type="button" className={styles.tool} aria-pressed={ui.xray} onClick={() => set({ xray: !ui.xray })}>
            <ScanLine size={14} /> X-ray
          </button>
          <button type="button" className={styles.tool} aria-pressed={ui.cutaway} onClick={() => set({ cutaway: !ui.cutaway })}>
            <Scissors size={14} /> Cutaway
          </button>
          <button type="button" className={styles.tool} aria-pressed={ui.isolate} onClick={() => set({ isolate: !ui.isolate })} disabled={!sel || sel.id === asm}>
            <Crosshair size={14} /> Isolate
          </button>
          <button type="button" className={styles.tool} aria-pressed={ui.measure} onClick={() => set({ measure: !ui.measure })}>
            <Ruler size={14} /> Measure
          </button>
          {(asm === "PJ" || asm === "VPD" || asm === "VPA") && (
            <button type="button" className={styles.tool} aria-pressed={ui.flows.optical} onClick={() => set({ flows: { ...ui.flows, optical: !ui.flows.optical } })}>
              <Waypoints size={14} /> Light path
            </button>
          )}
          <button type="button" className={styles.tool} aria-pressed={!!ui.failure} onClick={() => set({ failure: ui.failure ? null : "all" })}>
            <TriangleAlert size={14} /> Failure modes
          </button>
          <span className={styles.toolSep} />
          <button type="button" className={styles.tool} onClick={() => (set({ explode: 0, sequence: null, xray: false, cutaway: false, isolate: false, measure: false, failure: null, selected: asm }), setPlaying(false), rig.set({ az: 34, el: 20, dist: (rt?.hardwareView()?.radius ?? 1) * 3.1, target: [0, 0, 0] }))}>
            <Box size={14} /> Reset
          </button>
        </div>
      </div>
      <aside className={`${styles.panel} ${styles.engInspector}`} aria-label="Inspector">
        {sel ? <Inspector c={sel} /> : <p className={styles.note} style={{ padding: 16 }}>Select a part in the tree or the model.</p>}
      </aside>
    </>
  );
}

function Tree() {
  const ui = useUi();
  const [q, setQ] = useState("");
  const hits = useMemo(() => (q.trim() ? searchComponents(q) : null), [q]);
  const open = (c: Component) => ui.set({ assembly: c.assembly, selected: c.id, isolate: false });
  const item = (c: Component, depth: number) => (
    <li key={c.id}>
      <button type="button" className={styles.treeItem} style={{ paddingLeft: 8 + depth * 14 }} aria-current={ui.selected === c.id ? "true" : undefined} onClick={() => open(c)}>
        {depth === 0 && <span className={styles.treeLetter}>{assemblyOf(c.id)?.letter}</span>}
        <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</span>
        <span className={styles.treeId}>{c.id}</span>
      </button>
      {(depth > 0 || ui.assembly === c.id) && childrenOf(c.id).length > 0 && <ul className={styles.treeList}>{childrenOf(c.id).map((k) => item(k, depth + 1))}</ul>}
    </li>
  );
  return (
    <>
      <div className={styles.panelHead}>
        <span className={styles.panelTitle}>Assemblies A–I</span>
        <span className={styles.note}>{ASSEMBLIES.length} assemblies</span>
      </div>
      <div className={styles.search}>
        <input className={styles.input} type="search" placeholder="Search parts, ids, materials" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the hardware registry" />
      </div>
      <nav className={styles.tree}>
        <ul className={styles.treeList}>
          {hits
            ? hits.slice(0, 40).map((c) => (
                <li key={c.id}>
                  <button type="button" className={styles.treeItem} aria-current={ui.selected === c.id ? "true" : undefined} onClick={() => open(c)}>
                    <span className={styles.treeLetter}>{assemblyOf(c.id)?.letter}</span>
                    <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</span>
                    <span className={styles.treeId}>{c.id}</span>
                  </button>
                </li>
              ))
            : ASSEMBLIES.map((a) => item(componentById(a.root)!, 0))}
        </ul>
      </nav>
    </>
  );
}

function Inspector({ c }: { c: Component }) {
  const [tab, setTab] = useState<InsTab>("Overview");
  const asm = assemblyOf(c.id);
  const rt = useRuntime();
  useTicker(2);
  const graph = (c.graph ?? []).map((id) => NODES.find((n) => n.id === id)).filter(Boolean);
  const edges = EDGES.filter((e) => c.graph?.includes(e.from) || c.graph?.includes(e.to));
  const live = rt?.facility;
  return (
    <>
      <div className={styles.insHead}>
        <div className={styles.eyebrow}>
          {asm?.letter}. {asm?.name} · <span className={styles.mono}>{c.id}</span>
        </div>
        <h2 className={styles.insTitle}>{c.name}</h2>
        <p className={styles.note} style={{ margin: 0 }}>
          {c.fn}
        </p>
      </div>
      <div className={styles.insTabs} role="tablist" aria-label="Inspector sections">
        {INS_TABS.map((t) => (
          <button key={t} type="button" role="tab" className={styles.insTab} aria-selected={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      <div className={styles.insBody} role="tabpanel" aria-label={tab}>
        {tab === "Overview" && (
          <>
            <h4>What it is</h4>
            <p>{c.fn}</p>
            {c.material && (
              <>
                <h4>Material</h4>
                <p>{c.material}</p>
              </>
            )}
            {c.dims && (
              <>
                <h4>Dimensions</h4>
                <p className={styles.num}>{c.dims}</p>
              </>
            )}
            {childrenOf(c.id).length > 0 && (
              <>
                <h4>Parts</h4>
                <p>{childrenOf(c.id).map((k) => k.name).join(" · ")}</p>
              </>
            )}
            <h4>Model provenance</h4>
            <p className={styles.note}>{PROVENANCE}</p>
          </>
        )}
        {tab === "Construction" && (
          <>
            <p>{c.construction ?? "Construction detail is held at assembly level for this part."}</p>
            {c.explode && (
              <>
                <h4>Assembly</h4>
                <p>
                  Removed at teardown step {c.step ?? "—"} along [{c.explode.join(", ")}] in the assembly frame.
                </p>
              </>
            )}
          </>
        )}
        {tab === "Function" && (
          <>
            <p>{c.fn}</p>
            {c.how && (
              <>
                <h4>How it works</h4>
                <p>{c.how}</p>
              </>
            )}
          </>
        )}
        {tab === "Specifications" && (
          <>
            {(c.specs ?? []).length === 0 && <p className={styles.note}>No specification recorded for this part; see the parent assembly.</p>}
            {(c.specs ?? []).map((s) => (
              <div key={s.label} className={styles.specRow}>
                <span className={styles.specLabel}>{s.label}</span>
                <span className={styles.cls} data-cls={s.cls} title={SPEC_CLASS[s.cls]}>
                  {SPEC_CLASS[s.cls]}
                </span>
                <span className={`${styles.specValue} ${styles.num}`}>
                  {s.value}
                  {s.ref && <span className={styles.note}> · {s.ref}</span>}
                </span>
              </div>
            ))}
          </>
        )}
        {tab === "Interfaces" && (
          <>
            {(["mech", "elec", "opt", "comm"] as const).map((k) =>
              c.interfaces?.[k]?.length ? (
                <div key={k}>
                  <h4>{{ mech: "Mechanical", elec: "Electrical", opt: "Optical", comm: "Data and timing" }[k]}</h4>
                  <ul className={styles.list}>
                    {c.interfaces[k]!.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
              ) : null,
            )}
            {edges.length > 0 && (
              <>
                <h4>Cables in the connectivity model</h4>
                <table className={styles.table}>
                  <tbody>
                    {edges.slice(0, 14).map((e) => (
                      <tr key={e.id}>
                        <td className={styles.mono}>{e.id}</td>
                        <td>
                          {e.from}:{e.fromPort} → {e.to}:{e.toPort}
                          <div className={styles.note}>
                            {e.connector} · {e.medium} · {e.lengthM} m{e.planned ? " · planned, not in the POC" : ""}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
            {!c.interfaces && edges.length === 0 && <p className={styles.note}>Interfaces are recorded at assembly level.</p>}
          </>
        )}
        {tab === "Physics" && (c.physics?.length ? c.physics.map((p) => <p key={p}>{p}</p>) : <p className={styles.note}>No physics note for this part.</p>)}
        {tab === "Mathematics" && <MathFor c={c} />}
        {tab === "Behaviour" && (
          <>
            {graph.length === 0 && <p className={styles.note}>This part has no node in the connectivity model; it behaves with its assembly.</p>}
            {graph.map((n) => {
              const powered = live?.powered.has(n!.id);
              const reach = live?.reachable.has(n!.id);
              const video = live?.video.get(n!.id);
              return (
                <div key={n!.id} className={styles.clientRow}>
                  <span className={styles.link} data-link={!powered && n!.power !== "passive" && n!.power !== "source" ? "lost" : "ok"}>
                    {n!.power === "passive" ? "passive" : powered ? "powered" : "off"}
                  </span>
                  <span>
                    {n!.name}
                    <span className={styles.clientSub}>
                      {reach ? "receives mission state" : n!.power === "load" ? "no mission state" : n!.location}
                      {video ? ` · video ${video}` : ""}
                    </span>
                  </span>
                </div>
              );
            })}
            <p className={styles.note}>Live from the connectivity model; inject faults in Operate or the Experience to see it change.</p>
          </>
        )}
        {tab === "Failure Modes" &&
          ((c.failure ?? []).length ? (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Mode</th>
                  <th>Effect · detection · mitigation</th>
                </tr>
              </thead>
              <tbody>
                {c.failure!.map((f) => (
                  <tr key={f.mode}>
                    <td>{f.mode}</td>
                    <td>
                      {f.effect}
                      <div className={styles.note}>Detect: {f.detect}</div>
                      <div className={styles.note}>Mitigate: {f.mitigate}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className={styles.note}>No failure mode recorded for this part.</p>
          ))}
        {tab === "Verification" && ((c.verify ?? []).length ? <ul className={styles.list}>{c.verify!.map((v) => <li key={v}>{v}</li>)}</ul> : <p className={styles.note}>Verified with its assembly.</p>)}
        {tab === "References" &&
          ((c.refs ?? []).length ? (
            <ul className={styles.list}>
              {c.refs!.map((r) => {
                const ref = reference(r);
                return (
                  <li key={r}>
                    <span className={styles.mono}>{r}</span> {ref?.title ?? ""}
                    {ref && <div className={styles.note}>Status: {ref.status}</div>}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className={styles.note}>No external reference; values are assumptions or targets as classified.</p>
          ))}
      </div>
    </>
  );
}

function MathFor({ c }: { c: Component }) {
  const a = c.assembly;
  const rows: Record<string, [string, string][]> = {
    VPA: [
      ["Field of view through a circular window", "θ = 2·atan(D / 2d); D = 508 mm, d = 400 mm → 64.8°"],
      ["Parallax between window and display", "Δ = h·g / d: a 100 mm head move with a 160 mm gap at 400 mm shifts the image 40 mm"],
      ["Reflectance per uncoated face", "R = ((n − 1)/(n + 1))² ≈ 4 % at n = 1.5"],
    ],
    VPD: [
      ["Pixel pitch (55-inch UHD)", "p = 1.210 m / 3840 = 0.315 mm"],
      ["Angular resolution at 0.5 m", "1 / (2·atan(p/2d)) ≈ 27.7 px/°"],
      ["Panel luminance from backlight", "L = E·τ / π (diffuse); target set in the RFP"],
    ],
    PJ: [
      ["Throw ratio", "TR = D / W"],
      ["Screen luminance", "L = G·Φ / (π·A)  [cd/m²]"],
      ["DMD tilt", "±12° micromirrors; on-state light leaves at 24° to off-state"],
    ],
    SCR: [
      ["Arc covered", "N·s − (N − 1)·o = 3·58° − 2·9° = 156°"],
      ["Segment chord", "c = 2R·sin(s/2) = 2·4·sin 29° = 3.88 m"],
      ["Blend weight (gamma-corrected)", "w(x) = S(x)^(1/γ), S smoothstep; Σ w^γ = 1"],
    ],
    RN: [["Render budget per frame", "t = 1 / f; 16.7 ms at 60 Hz (target, not measured on hardware)"]],
    NET: [
      ["Clock offset (NTP form)", "θ = ((t₁ − t₀) + (t₂ − t₃)) / 2, δ = (t₃ − t₀) − (t₂ − t₁)"],
      ["State age at a client", "age = t_now − t_receive; STALE > 1 s, LOST > 4 s"],
    ],
    PWR: [["UPS runtime", "t ≈ E_batt·η / P_load (vendor curve governs)"]],
    CAL: [["Homography", "x' ~ H·x; four point pairs fix the 8 unknowns (DLT)"]],
    MCW: [["Display alignment", "Δt = MET_shown − MET_host at the same instant"]],
  };
  return (
    <>
      {(rows[a] ?? []).map(([t, f]) => (
        <div key={t} style={{ marginBottom: 10 }}>
          <h4>{t}</h4>
          <div className={styles.formula}>{f}</div>
        </div>
      ))}
    </>
  );
}
