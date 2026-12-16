"use client";
// Orbital Projection — the application frame: one WebGL canvas, the top bar with the three modes, and the
// mode workspaces drawn over the canvas. All modes share the runtime (engine, sync host, recorder) and
// the director, so switching modes never resets the mission.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Maximize2, Minimize2, Settings2, Sun, Moon } from "lucide-react";
import { fmtMet } from "@/lib/orbital-projection/engine/engine";
import { componentById } from "@/lib/orbital-projection/hardware/registry";
import { useRuntime, useRuntimeVersion, useTicker, useView } from "./hooks";
import { Director, shotParams, stageOf } from "./director";
import { useUi, type Mode } from "./store";
import { QUALITY, defaultQuality, type Quality } from "./three/quality";
import Hero from "./ui/Hero";
import Experience from "./experience/Experience";
import Engineering from "./engineering/Engineering";
import Operate from "./operate/Operate";
import DisplayClient from "./operate/DisplayClient";
import { Demo } from "./demo/Demo";
import { readHash, writeHash } from "./ui/deeplink";
import styles from "./op.module.css";

const MODES: { id: Exclude<Mode, "home">; no: string; label: string }[] = [
  { id: "experience", no: "01", label: "Experience" },
  { id: "engineering", no: "02", label: "Engineering" },
  { id: "operate", no: "03", label: "Operate" },
];

const noop = () => () => {};

export default function App() {
  const search = useSyncExternalStore(noop, () => window.location.search, () => "");
  const q = useMemo(() => new URLSearchParams(search), [search]);
  if (q.get("client") === "display") return <DisplayClient />;
  return <Console />;
}

function Mark() {
  return (
    <svg className={styles.brandMark} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="7.2" fill="none" stroke="#78A9D6" strokeWidth="1.6" />
      <ellipse cx="16" cy="16" rx="14" ry="5.2" fill="none" stroke="#F1F5F9" strokeWidth="1.2" transform="rotate(-24 16 16)" opacity="0.85" />
      <circle cx="27.4" cy="11" r="1.9" fill="#F1F5F9" />
    </svg>
  );
}

function Console() {
  const rt = useRuntime();
  useRuntimeVersion(rt);
  const ui = useUi();
  const set = ui.set;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const fadeRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [director] = useState(() => new Director());
  const [menu, setMenu] = useState(false);

  // First client render: quality, reduced motion and the deep link.
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const link = readHash(window.location.hash);
    const part = link.selected ? componentById(link.selected) : undefined;
    // On a phone the scene list starts closed: it would cover the view.
    set({ quality: defaultQuality(), reducedMotion: reduce, railOpen: window.innerWidth >= 900, ...link, ...(part ? { assembly: part.assembly } : {}) });
  }, [set]);

  useEffect(() => {
    director.setReducedMotion(ui.reducedMotion);
  }, [director, ui.reducedMotion]);

  // Renderer lifetime follows the canvas and the quality profile.
  useEffect(() => {
    const c = canvasRef.current;
    if (!rt || !c) return;
    return rt.mount(c, ui.quality);
  }, [rt, ui.quality]);

  useEffect(() => {
    director.attachFade(fadeRef.current);
    (globalThis as { __orbitalDirector?: Director }).__orbitalDirector = director;
    const r = rt?.renderer;
    if (!rt || !r) return;
    return r.onBeforeFrame((info) => director.update(info, rt));
  }, [rt, rt?.renderer, director]);

  // The full-bleed view (opening and Experience) follows the director.
  const fullBleed = ui.mode === "home" || ui.mode === "experience";
  useView(
    viewRef,
    "main",
    (r) => {
      if (!fullBleed) return null;
      const k = stageOf(director.shot);
      return k === "facility" ? r.facilityView() : k === "hardware" ? r.hardwareView() : r.space;
    },
    (r) => (fullBleed ? shotParams(director, r) : null),
    0,
  );
  useEffect(() => {
    const el = viewRef.current;
    if (!el || !fullBleed) return;
    return director.rig.attach(el);
  }, [director, fullBleed]);

  useEffect(() => {
    writeHash(ui.mode, ui.scene, ui.selected, ui.engTab);
  }, [ui.mode, ui.scene, ui.selected, ui.engTab]);

  // Fullscreen: the frame covers the page; the browser's fullscreen where allowed.
  useEffect(() => {
    const on = () => set({ fullscreen: !!document.fullscreenElement });
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, [set]);
  const toggleFull = () => {
    const el = frameRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (el.requestFullscreen) el.requestFullscreen().catch(() => set({ fullscreen: !ui.fullscreen }));
    else set({ fullscreen: !ui.fullscreen });
  };

  // Global shortcuts: 1–3 modes, F fullscreen, Esc back to the opening from the menu.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "1") set({ mode: "experience" });
      else if (e.key === "2") set({ mode: "engineering" });
      else if (e.key === "3") set({ mode: "operate" });
      else if (e.key === "f" || e.key === "F") toggleFull();
      else if (e.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  return (
    <div className={styles.root} data-theme={ui.theme}>
      <div ref={frameRef} className={styles.frame} data-full={ui.fullscreen && !document.fullscreenElement ? "true" : "false"} data-bnav="true" data-demo={ui.demo !== null && ui.mode !== "home" ? "true" : "false"}>
        <canvas ref={canvasRef} className={styles.canvas} aria-label="Live orbital simulation: Earth, the representative station and its environment, rendered in real time" role="img" />
        <div ref={viewRef} className={styles.view} hidden={!fullBleed} />
        <div className={styles.vignette} hidden={!fullBleed} />
        <div ref={fadeRef} className={styles.fade} data-on="false" />
        <TopBar onFull={toggleFull} menu={menu} setMenu={setMenu} />
        {ui.mode === "home" && <Hero director={director} />}
        {ui.mode === "experience" && <Experience director={director} />}
        {ui.mode === "engineering" && <Engineering />}
        {ui.mode === "operate" && <Operate />}
        {ui.demo !== null && <Demo director={director} />}
        <nav className={styles.bnav} aria-label="Modes">
          {MODES.map((m) => (
            <button key={m.id} type="button" aria-current={ui.mode === m.id ? "page" : undefined} onClick={() => set({ mode: m.id })}>
              {m.label}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}

function TopBar({ onFull, menu, setMenu }: { onFull: () => void; menu: boolean; setMenu: (v: boolean) => void }) {
  const rt = useRuntime();
  useTicker(4);
  const ui = useUi();
  const d = rt?.d;
  const state = d?.light.state ?? "sunlit";
  const stateLabel = state === "sunlit" ? "Sunlit" : state === "penumbra" ? "Penumbra" : "Eclipse";
  const replay = !!rt?.replay;
  return (
    <header className={styles.top}>
      <button type="button" className={styles.brand} onClick={() => ui.set({ mode: "home" })} aria-label="Orbital Projection: back to the opening view">
        <Mark />
        <span className={styles.brandText}>
          <span className={styles.brandName}>Orbital Projection</span>
          <span className={styles.brandSub}>Mission ANTARIKSH · SsET 13</span>
        </span>
      </button>
      <nav className={styles.modes} aria-label="Modes">
        {MODES.map((m) => (
          <button key={m.id} type="button" className={styles.mode} aria-current={ui.mode === m.id ? "page" : undefined} onClick={() => ui.set({ mode: m.id })}>
            <span className={styles.modeNo}>{m.no}</span>
            {m.label}
          </button>
        ))}
      </nav>
      <div className={styles.topRight}>
        {replay && (
          <span className={`${styles.chip} ${styles.topChip}`} data-tone="warn">
            Replay
          </span>
        )}
        <span className={`${styles.chip} ${styles.topChip}`} data-state={state} title="Illumination at the spacecraft, from the eclipse model">
          <span className={styles.dot} />
          {stateLabel}
        </span>
        <span className={styles.clock}>
          <span className={`${styles.clockMet} ${styles.num}`}>{d ? fmtMet(d.met) : "00:00:00"}</span>
          <span className={styles.clockLabel}>Mission elapsed</span>
        </span>
        <button type="button" className={styles.iconBtn} onClick={onFull} aria-label={ui.fullscreen ? "Exit fullscreen" : "Fullscreen"} title="Fullscreen (F)">
          {ui.fullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>
        <button type="button" className={styles.iconBtn} aria-expanded={menu} aria-haspopup="dialog" onClick={() => setMenu(!menu)} aria-label="Display settings">
          <Settings2 size={16} />
        </button>
      </div>
      {menu && <SettingsMenu />}
    </header>
  );
}

function SettingsMenu() {
  const ui = useUi();
  const rt = useRuntime();
  useTicker(2);
  const st = rt?.renderer?.stats;
  return (
    <div className={styles.menu} role="dialog" aria-label="Display settings">
      <div>
        <div className={styles.menuLabel}>Interface</div>
        <div className={styles.seg}>
          <button type="button" aria-pressed={ui.theme === "dark"} onClick={() => ui.set({ theme: "dark" })}>
            <Moon size={13} style={{ verticalAlign: -2, marginRight: 6 }} />
            Dark
          </button>
          <button type="button" aria-pressed={ui.theme === "light"} onClick={() => ui.set({ theme: "light" })}>
            <Sun size={13} style={{ verticalAlign: -2, marginRight: 6 }} />
            Light
          </button>
        </div>
      </div>
      <div>
        <div className={styles.menuLabel}>Rendering profile</div>
        <div className={styles.seg}>
          {(Object.keys(QUALITY) as Quality[]).map((k) => (
            <button key={k} type="button" aria-pressed={ui.quality === k} onClick={() => ui.set({ quality: k })}>
              {QUALITY[k].label}
            </button>
          ))}
        </div>
        <p className={styles.note} style={{ marginTop: 6 }}>
          Same physics and geometry in every profile; sampling, imagery resolution and shadow detail differ.
        </p>
      </div>
      <div>
        <div className={styles.menuLabel}>Motion</div>
        <div className={styles.seg}>
          <button type="button" aria-pressed={!ui.reducedMotion} onClick={() => ui.set({ reducedMotion: false })}>
            Full
          </button>
          <button type="button" aria-pressed={ui.reducedMotion} onClick={() => ui.set({ reducedMotion: true })}>
            Reduced
          </button>
        </div>
      </div>
      {st && (
        <dl className={styles.kv}>
          <dt>Measured frame rate</dt>
          <dd>{st.fps} fps</dd>
          <dt>CPU frame time</dt>
          <dd>{st.frameMs.toFixed(1)} ms</dd>
          <dt>Draw calls · views</dt>
          <dd>
            {st.calls} · {st.views}
          </dd>
          <dt>Triangles</dt>
          <dd>{(st.triangles / 1000).toFixed(0)} k</dd>
        </dl>
      )}
    </div>
  );
}
