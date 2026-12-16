"use client";
// Connectivity: every cable in the facility model, by location, with live power, network and video state
// from the evaluator. Faults cut edges here exactly as they do in Mission Control.
import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { EDGES, FAULT_PRESETS, NODES, type Edge, type EdgeKind, type GraphNode } from "@/lib/orbital-projection/hardware/connectivity";
import { componentById } from "@/lib/orbital-projection/hardware/registry";
import { useRuntime, useRuntimeVersion } from "../hooks";
import { useUi } from "../store";
import styles from "../op.module.css";

const COLS: GraphNode["location"][] = ["electrical room", "control room", "render rack", "mockup", "eva bay"];
const KIND_COLOR: Record<EdgeKind, string> = { power: "#c8ced6", network: "#9b8cd6", video: "#78a9d6", timing: "#6cc4c0", optical: "#e8d38a" };
const KIND_LABEL: Record<EdgeKind, string> = { power: "Power", network: "Network", video: "Video", timing: "Timing", optical: "Optical" };

export function ConnectivityTab() {
  const rt = useRuntime();
  useRuntimeVersion(rt);
  const ui = useUi();
  const [kinds, setKinds] = useState<Record<EdgeKind, boolean>>({ power: true, network: true, video: true, timing: true, optical: true });
  const [focus, setFocus] = useState<string | null>(null);
  const layout = useMemo(() => {
    const W = 1100, colW = W / COLS.length;
    const pos = new Map<string, { x: number; y: number }>();
    let H = 0;
    COLS.forEach((col, ci) => {
      const ns = NODES.filter((n) => n.location === col);
      ns.forEach((n, i) => pos.set(n.id, { x: colW * ci + colW / 2, y: 70 + i * 34 }));
      H = Math.max(H, 70 + ns.length * 34 + 20);
    });
    return { W, H, colW, pos };
  }, []);
  const fac = rt?.facility;
  const f = rt?.engine.config.faults;
  const cut = new Set(f?.cables ?? []);
  const off = new Set(f?.unpowered ?? []);
  const nodeState = (n: GraphNode) => {
    if (!fac) return "ok";
    if (n.power === "passive" || n.power === "source") return off.has(n.id) ? "lost" : "ok";
    if (!fac.powered.has(n.id)) return "lost";
    if (n.id.startsWith("RN-") && !fac.reachable.has(n.id)) return "stale";
    const v = fac.video.get(n.id);
    if (v && v !== "ok") return "stale";
    return "ok";
  };
  const edgeLive = (e: Edge) => (fac ? fac.live.has(e.id) : true);
  const path = (e: Edge) => {
    const a = layout.pos.get(e.from)!, b = layout.pos.get(e.to)!;
    const dx = (b.x - a.x) * 0.45;
    const same = Math.abs(a.x - b.x) < 1;
    return same ? `M${a.x + 60},${a.y} C${a.x + 110},${a.y} ${b.x + 110},${b.y} ${b.x + 60},${b.y}` : `M${a.x + (b.x > a.x ? 60 : -60)},${a.y} C${a.x + dx},${a.y} ${b.x - dx},${b.y} ${b.x + (b.x > a.x ? -60 : 60)},${b.y}`;
  };
  const toggleCable = (id: string) => {
    if (!rt || !f) return;
    const cables = cut.has(id) ? f.cables.filter((c) => c !== id) : [...f.cables, id];
    rt.engine.apply({ type: "faults", faults: { ...f, cables } });
  };
  const focusEdges = focus ? EDGES.filter((e) => e.from === focus || e.to === focus) : [];
  return (
    <>
      <aside className={`${styles.panel} ${styles.engSide}`} aria-label="Connectivity controls">
        <div className={styles.panelHead}>
          <span className={styles.panelTitle}>Layers</span>
        </div>
        <div className={styles.tree}>
          {(Object.keys(KIND_COLOR) as EdgeKind[]).map((k) => (
            <label key={k} className={styles.treeItem}>
              <input type="checkbox" checked={kinds[k]} onChange={() => setKinds({ ...kinds, [k]: !kinds[k] })} />
              <span style={{ width: 18, height: 3, borderRadius: 2, background: KIND_COLOR[k] }} />
              {KIND_LABEL[k]}
              <span className={styles.treeId}>{EDGES.filter((e) => e.kind === k).length}</span>
            </label>
          ))}
          <div className={styles.divider} />
          <div className={styles.menuLabel} style={{ padding: "0 8px" }}>
            Fault presets
          </div>
          {FAULT_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={styles.treeItem}
              title={p.detail}
              onClick={() => rt?.engine.apply({ type: "faults", faults: { cables: [...new Set([...(f?.cables ?? []), ...(p.faults.cables ?? [])])], unpowered: [...new Set([...(f?.unpowered ?? []), ...(p.faults.unpowered ?? [])])], misaligned: { ...(f?.misaligned ?? {}), ...(p.faults.misaligned ?? {}) } } })}
            >
              {p.label}
            </button>
          ))}
          <button type="button" className={`${styles.btn} ${styles.btnSm}`} style={{ margin: "6px 8px" }} onClick={() => rt?.engine.apply({ type: "faults", faults: { cables: [], unpowered: [], misaligned: {} } })}>
            <RotateCcw size={13} /> Restore all
          </button>
          <p className={styles.note} style={{ padding: "0 8px" }}>
            Click a cable to unplug or reconnect it. Dashed = planned (frame-lock), not part of the tested POC.
          </p>
        </div>
      </aside>
      <div className={`${styles.panel} ${styles.graphPane}`}>
        <svg viewBox={`0 0 ${layout.W} ${layout.H}`} className={styles.graph} role="img" aria-label="Facility connectivity graph">
          {COLS.map((c, i) => (
            <text key={c} x={layout.colW * i + layout.colW / 2} y={30} textAnchor="middle" className={styles.graphCol}>
              {c.toUpperCase()}
            </text>
          ))}
          {EDGES.filter((e) => kinds[e.kind]).map((e) => {
            const isCut = cut.has(e.id);
            const live = edgeLive(e) && !isCut;
            const dim = focus && e.from !== focus && e.to !== focus;
            return (
              <path
                key={e.id}
                d={path(e)}
                fill="none"
                stroke={isCut ? "var(--bad)" : KIND_COLOR[e.kind]}
                strokeOpacity={dim ? 0.08 : live ? 0.75 : 0.22}
                strokeWidth={live ? 1.6 : 1.2}
                strokeDasharray={e.planned ? "2 4" : isCut ? "6 5" : live ? "5 7" : undefined}
                className={live && !ui.reducedMotion ? styles.flow : undefined}
                onClick={() => !e.planned && toggleCable(e.id)}
                style={{ cursor: e.planned ? "default" : "pointer" }}
              >
                <title>
                  {e.id} · {KIND_LABEL[e.kind]} · {e.from}:{e.fromPort} → {e.to}:{e.toPort} · {e.connector} · {e.lengthM} m{isCut ? " · DISCONNECTED" : ""}
                </title>
              </path>
            );
          })}
          {NODES.map((n) => {
            const p = layout.pos.get(n.id)!;
            const st = nodeState(n);
            return (
              <g key={n.id} transform={`translate(${p.x - 60},${p.y - 12})`} onClick={() => setFocus(focus === n.id ? null : n.id)} style={{ cursor: "pointer" }} className={styles.graphNode} data-state={st} data-focus={focus === n.id ? "true" : "false"}>
                <rect width={120} height={24} rx={6} />
                <circle cx={11} cy={12} r={3.5} />
                <text x={20} y={16}>
                  {n.id}
                </text>
                <title>{n.name}</title>
              </g>
            );
          })}
        </svg>
      </div>
      <aside className={`${styles.panel} ${styles.engInspector}`} aria-label="Node detail">
        <div className={styles.insHead}>
          <div className={styles.eyebrow}>{focus ? NODES.find((n) => n.id === focus)?.location : "Select a node"}</div>
          <h2 className={styles.insTitle}>{focus ? NODES.find((n) => n.id === focus)?.name : "Facility connectivity"}</h2>
        </div>
        <div className={styles.insBody}>
          {!focus && (
            <>
              <p>{EDGES.length} cables between {NODES.length} nodes. Power feeds are evaluated for redundancy; network reachability decides which render nodes receive state; video chains decide what each display shows.</p>
              {(fac?.notes ?? []).map((n) => (
                <p key={n} className={styles.note}>
                  {n}
                </p>
              ))}
            </>
          )}
          {focusEdges.map((e) => (
            <div key={e.id} className={styles.specRow}>
              <span className={styles.specLabel}>
                <span className={styles.mono}>{e.id}</span> · {KIND_LABEL[e.kind]}
              </span>
              <span className={styles.cls} data-cls={cut.has(e.id) ? "rfp" : "public"}>
                {cut.has(e.id) ? "unplugged" : e.planned ? "planned" : edgeLive(e) ? "live" : "dead"}
              </span>
              <span className={styles.specValue}>
                {e.from}:{e.fromPort} → {e.to}:{e.toPort}
                <div className={styles.note}>
                  {e.connector} · {e.medium} · {e.lengthM} m{e.note ? ` · ${e.note}` : ""}
                </div>
              </span>
            </div>
          ))}
          {focus && (
            <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => {
              const n = NODES.find((x) => x.id === focus);
              const c = n ? componentById(n.component) : undefined;
              if (c) ui.set({ engTab: "hardware", assembly: c.assembly, selected: c.id });
            }}>
              Open in the hardware explorer
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
