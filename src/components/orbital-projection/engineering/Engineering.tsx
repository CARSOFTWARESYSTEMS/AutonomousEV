"use client";
// 02 Engineering: hardware explorer (A–I), the analogue facility, the connectivity model, the optics lab,
// the experiment catalogue, EoI traceability, verification and references. Same runtime as the other modes.
import { useEffect, useRef, useState } from "react";
import { Vector2 } from "three";
import { useRuntime, useRuntimeVersion, useTicker, useView } from "../hooks";
import { useUi, type EngTab } from "../store";
import { OrbitRig } from "../three/rig";
import type { FacilityParams } from "../three/facility/FacilityStage";
import { ASSEMBLIES, assemblyOf } from "@/lib/orbital-projection/hardware/registry";
import { HardwareTab } from "./HardwareTab";
import { ConnectivityTab } from "./ConnectivityTab";
import { OpticsLab } from "./OpticsLab";
import { ExperimentsTab, ReferencesTab, RequirementsTab, VerificationTab } from "./Docs";
import { ZONES } from "../experience/Instruments";
import styles from "../op.module.css";

const TABS: { id: EngTab; label: string }[] = [
  { id: "hardware", label: "Hardware" },
  { id: "facility", label: "Facility" },
  { id: "connectivity", label: "Connectivity" },
  { id: "optics", label: "Optics lab" },
  { id: "experiments", label: "Experiments" },
  { id: "requirements", label: "EoI traceability" },
  { id: "verification", label: "Verification" },
  { id: "references", label: "References" },
];

export default function Engineering() {
  const ui = useUi();
  return (
    <div className={styles.eng} data-tab={ui.engTab}>
      <div className={styles.engTabs} role="tablist" aria-label="Engineering sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" className={styles.engTab} aria-selected={ui.engTab === t.id} onClick={() => ui.set({ engTab: t.id })}>
            {t.label}
          </button>
        ))}
      </div>
      {ui.engTab === "hardware" && <HardwareTab />}
      {ui.engTab === "facility" && <FacilityTab />}
      {ui.engTab === "connectivity" && <ConnectivityTab />}
      {ui.engTab === "optics" && <OpticsLab />}
      {ui.engTab === "experiments" && <ExperimentsTab />}
      {ui.engTab === "requirements" && <RequirementsTab />}
      {ui.engTab === "verification" && <VerificationTab />}
      {ui.engTab === "references" && <ReferencesTab />}
    </div>
  );
}

function FacilityTab() {
  const rt = useRuntime();
  useRuntimeVersion(rt);
  useTicker(2);
  const ui = useUi();
  const viewRef = useRef<HTMLDivElement>(null);
  const [zone, setZone] = useState("overview");
  const [cut, setCut] = useState(true);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [rig] = useState(() => {
    const r = new OrbitRig();
    r.kind = "orbit";
    r.limits = { dist: [3, 60], el: [2, 85], rotate: true, zoom: true };
    const z = ZONES[0].shot;
    r.set({ az: z.az, el: z.el, dist: z.dist, target: z.target, fov: 40 }, true);
    return r;
  });
  useEffect(() => {
    const el = viewRef.current;
    if (!el) return;
    return rig.attach(el);
  }, [rig]);
  useEffect(() => {
    const r = rt?.renderer;
    if (!r) return;
    return r.onBeforeFrame((info) => rig.update(info.dt));
  }, [rt, rt?.renderer, rig]);
  useView(viewRef, "facility", (r) => r.facilityView(), (): FacilityParams => ({ pose: rig.pose, cutaway: cut, hall: 0.75, highlight }), 0);
  const pick = (z: (typeof ZONES)[number]) => {
    setZone(z.id);
    setHighlight(z.shot.highlight ?? null);
    if (z.shot.cutaway !== undefined) setCut(z.shot.cutaway);
    rig.set({ az: z.shot.az, el: z.shot.el, dist: z.shot.dist, target: z.shot.target, fov: z.shot.fov ?? 40 });
  };
  const down = useRef<{ x: number; y: number } | null>(null);
  const onUp = (e: React.PointerEvent) => {
    const d = down.current;
    down.current = null;
    if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4) return;
    const r = viewRef.current!.getBoundingClientRect();
    const a = rt?.facilityView()?.pick(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1));
    if (a) setHighlight(a);
  };
  const fac = rt?.facility;
  const displays: [string, string][] = [
    ["VPD-N", "Nadir display"],
    ["VPD-Z", "Zenith display"],
    ["VPD-F", "Forward display"],
    ["VPD-A", "Aft display"],
    ["PJ-1", "Projector 1"],
    ["PJ-2", "Projector 2"],
    ["PJ-3", "Projector 3"],
  ];
  return (
    <>
      <aside className={`${styles.panel} ${styles.engSide}`} aria-label="Facility zones">
        <div className={styles.panelHead}>
          <span className={styles.panelTitle}>Analogue facility</span>
          <span className={styles.note}>Representative</span>
        </div>
        <div className={styles.tree}>
          {ZONES.map((z) => (
            <button key={z.id} type="button" className={styles.treeItem} aria-current={zone === z.id ? "true" : undefined} onClick={() => pick(z)}>
              {z.label}
            </button>
          ))}
          <div className={styles.divider} />
          <button type="button" className={`${styles.btn} ${styles.btnSm}`} aria-pressed={cut} onClick={() => setCut(!cut)} style={{ margin: "4px 8px" }}>
            {cut ? "Close the mockup" : "Cut away the mockup"}
          </button>
          <div className={styles.divider} />
          <p className={styles.note} style={{ padding: "0 8px" }}>
            Four environments, kept distinct: the simulated spacecraft exists only on the screens; the white mockup is physical structure; black equipment is projection and display; the rack and console are the simulation and control architecture.
          </p>
        </div>
      </aside>
      <div className={styles.engStage}>
        <div ref={viewRef} className={styles.engView} onPointerDown={(e) => (down.current = { x: e.clientX, y: e.clientY })} onPointerUp={onUp} role="img" aria-label="3D model of the terrestrial analogue facility. Drag to orbit, scroll to zoom, click equipment to highlight its assembly." />
        <div className={styles.stageLabel}>
          <span>Terrestrial analogue facility · every screen live</span>
          <span>Layout representative until HSFC facility drawings</span>
        </div>
      </div>
      <aside className={`${styles.panel} ${styles.engInspector}`} aria-label="Facility status">
        <div className={styles.insHead}>
          <div className={styles.eyebrow}>{highlight ? `${assemblyOf(highlight)?.letter}. ${assemblyOf(highlight)?.name}` : "Facility"}</div>
          <h2 className={styles.insTitle}>{highlight ? assemblyOf(highlight)?.name : "Displays and projectors"}</h2>
          {highlight && (
            <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => ui.set({ engTab: "hardware", assembly: highlight, selected: highlight })}>
              Open {assemblyOf(highlight)?.letter} in the hardware explorer
            </button>
          )}
        </div>
        <div className={styles.insBody}>
          <h4>What each output shows now</h4>
          {displays.map(([id, label]) => {
            const v = fac?.video.get(id) ?? "ok";
            return (
              <div key={id} className={styles.clientRow}>
                <span className={styles.link} data-link={v === "ok" ? "ok" : v === "off" ? "lost" : "stale"}>
                  {v === "ok" ? "image" : v === "off" ? "off" : "no signal"}
                </span>
                <span>
                  {label}
                  <span className={styles.clientSub}>{id}</span>
                </span>
              </div>
            );
          })}
          {fac?.onBattery && <p className={styles.note}>UPS on battery: mains is down.</p>}
          {(fac?.notes ?? []).map((n) => (
            <p key={n} className={styles.note}>
              {n}
            </p>
          ))}
          <h4>Assemblies in the hall</h4>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {ASSEMBLIES.map((a) => (
              <button key={a.id} type="button" className={`${styles.btn} ${styles.btnSm}`} aria-pressed={highlight === a.id} onClick={() => setHighlight(highlight === a.id ? null : a.id)}>
                {a.letter} · {a.id}
              </button>
            ))}
          </div>
        </div>
      </aside>
    </>
  );
}
