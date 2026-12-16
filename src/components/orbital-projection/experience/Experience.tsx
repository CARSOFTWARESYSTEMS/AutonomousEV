"use client";
// 01 Experience: the 30-scene journey. The rail lists acts, chapters and scenes; the card tells the scene
// and shows its live facts; the timeline scrubs between scenes. Guided mode moves on by itself only when
// nobody is touching the camera or the instruments; free mode never does.
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ListTree, Pause, Play } from "lucide-react";
import { useRuntime, useTicker } from "../hooks";
import type { Director } from "../director";
import { useUi } from "../store";
import { factValue } from "../ui/live";
import { Instrument } from "./Instruments";
import { ACTS, CHAPTERS, SCENES } from "./scenes";
import styles from "../op.module.css";

export default function Experience({ director }: { director: Director }) {
  const rt = useRuntime();
  const ui = useUi();
  const set = ui.set;
  // Closing the scene list from its own button hands keyboard focus to the button that reopens it.
  const showBtn = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  useEffect(() => {
    if (!ui.railOpen && refocus.current) {
      refocus.current = false;
      showBtn.current?.focus();
    }
  }, [ui.railOpen]);
  const index = Math.max(0, Math.min(SCENES.length - 1, ui.scene));
  const scene = SCENES[index];
  useTicker(4);
  const startedAt = useRef(0);
  const touchedAt = useRef(-1e9);
  const [elapsed, setElapsed] = useState(0);
  const [busy, setBusy] = useState(false);

  // Enter a scene: apply its engine setup and camera shot.
  useEffect(() => {
    if (!rt) return;
    for (const c of scene.setup ?? []) rt.engine.apply(c);
    director.go(scene.shot);
    startedAt.current = performance.now();
    touchedAt.current = -1e9;
  }, [rt, director, scene]);

  const go = useCallback((i: number) => set({ scene: Math.max(0, Math.min(SCENES.length - 1, i)) }), [set]);

  // Guided playback: the clock runs only while the visitor is not inspecting or experimenting.
  useEffect(() => {
    let last = performance.now();
    let acc = 0;
    let raf = 0;
    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      const busy = director.rig.inspecting || now - touchedAt.current < 5000;
      if (ui.guided && ui.playing && !busy && document.visibilityState === "visible") acc += dt;
      if (acc >= scene.seconds) {
        acc = 0;
        if (index < SCENES.length - 1) go(index + 1);
        else set({ playing: false });
      }
      setElapsed(Math.floor(acc * 8) / 8);
      setBusy(busy);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [director, ui.guided, ui.playing, scene, index, go, set]);

  // Keyboard: ← → scenes, space play/pause, G guided/free, R rail.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") go(index + 1);
      else if (e.key === "ArrowLeft") go(index - 1);
      else if (e.key === " ") {
        if (t.closest("button")) return;
        e.preventDefault();
        set({ playing: !ui.playing });
      } else if (e.key === "g" || e.key === "G") set({ guided: !ui.guided });
      else if (e.key === "r" || e.key === "R") set({ railOpen: !ui.railOpen });
      else return;
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go, index, set, ui.playing, ui.guided, ui.railOpen]);

  const progress = Math.min(100, (elapsed / scene.seconds) * 100);
  const touch = () => (touchedAt.current = performance.now());

  return (
    <div className={styles.xp}>
      <aside className={`${styles.panel} ${styles.xpRail}`} data-open={ui.railOpen ? "true" : "false"} aria-label="Chapters and scenes" aria-hidden={!ui.railOpen} inert={!ui.railOpen}>
        <div className={styles.panelHead}>
          <span className={styles.panelTitle}>Five acts · 30 scenes</span>
          <button type="button" className={styles.iconBtn} onClick={() => {
              refocus.current = true;
              set({ railOpen: false });
            }} aria-label="Hide the scene list" title="Hide (R)">
            <ChevronLeft size={15} />
          </button>
        </div>
        <nav className={styles.xpRailList}>
          {ACTS.map((act, a) => (
            <div key={act}>
              <div className={styles.act}>
                Act {["I", "II", "III", "IV", "V"][a]} · {act}
              </div>
              {CHAPTERS.map((ch, c) =>
                SCENES.some((s) => s.act === a && s.chapter === c) ? (
                  <div key={ch}>
                    <div className={styles.chapter}>
                      {String(c + 1).padStart(2, "0")} {ch}
                    </div>
                    {SCENES.map((s, i) =>
                      s.chapter === c ? (
                        <button key={s.id} type="button" className={styles.sceneBtn} aria-current={i === index ? "step" : undefined} onClick={() => go(i)} tabIndex={ui.railOpen ? 0 : -1}>
                          <span className={styles.sceneNo}>{String(i + 1).padStart(2, "0")}</span>
                          <span>{s.title}</span>
                        </button>
                      ) : null,
                    )}
                  </div>
                ) : null,
              )}
            </div>
          ))}
        </nav>
      </aside>

      {scene.instrument !== "none" && (
        // Live viewport previews are drawn on the canvas beneath the page, so a panel that holds them is
        // split into glass parts around a clear window (see .xpInstrClear).
        <aside className={scene.instrument === "attitude" ? `${styles.xpInstr} ${styles.xpInstrClear}` : `${styles.panel} ${styles.xpInstr}`} aria-label="Scene instruments" onPointerDown={touch} onInput={touch} onKeyDown={touch}>
          {rt && <Instrument kind={scene.instrument} scene={scene} rt={rt} director={director} />}
        </aside>
      )}

      <section className={`${styles.panel} ${styles.xpCard}`} data-rail={ui.railOpen ? "true" : "false"} data-instr={scene.instrument !== "none" ? "true" : "false"} aria-live="polite" aria-labelledby="xp-title">
        <div className={styles.xpKicker}>
          <span>
            Act {["I", "II", "III", "IV", "V"][scene.act]} · {CHAPTERS[scene.chapter]}
          </span>
          <span className={styles.num}>
            {String(index + 1).padStart(2, "0")} / {SCENES.length}
          </span>
        </div>
        <h2 id="xp-title" className={styles.xpTitle}>
          {scene.title}
        </h2>
        <p className={styles.xpText}>{scene.text}</p>
        {scene.caveat && <p className={styles.note} style={{ marginTop: 8 }}>{scene.caveat}</p>}
        {rt && scene.facts.length > 0 && (
          <dl className={styles.xpFacts}>
            {scene.facts.map((f) => {
              const fv = factValue(rt, f);
              return (
                <div key={f} className={styles.xpFact}>
                  <dd className={styles.xpFactV} style={{ margin: 0 }}>
                    {fv.v}
                  </dd>
                  <dt className={styles.xpFactL}>{fv.l}</dt>
                </div>
              );
            })}
          </dl>
        )}
        <div className={styles.xpBar}>
          {!ui.railOpen && (
            <button ref={showBtn} type="button" className={styles.iconBtn} onClick={() => set({ railOpen: true })} aria-label="Show the scene list" title="Scenes (R)">
              <ListTree size={15} />
            </button>
          )}
          <button type="button" className={styles.iconBtn} onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous scene" title="Previous (←)">
            <ChevronLeft size={16} />
          </button>
          <button type="button" className={styles.iconBtn} onClick={() => set({ playing: !ui.playing })} aria-pressed={!ui.playing} aria-label={ui.playing ? "Pause guided playback" : "Play guided playback"} title="Play / pause (Space)" disabled={!ui.guided}>
            {ui.playing ? <Pause size={15} /> : <Play size={15} />}
          </button>
          <button type="button" className={styles.iconBtn} onClick={() => go(index + 1)} disabled={index === SCENES.length - 1} aria-label="Next scene" title="Next (→)">
            <ChevronRight size={16} />
          </button>
          <div className={styles.timeline} role="group" aria-label="Scene timeline">
            {SCENES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={styles.tick}
                aria-label={`Scene ${i + 1}: ${s.title}`}
                title={`${i + 1}. ${s.title}`}
                aria-current={i === index ? "step" : undefined}
                data-done={i < index ? "true" : "false"}
                data-act-start={i > 0 && s.act !== SCENES[i - 1].act ? "true" : "false"}
                data-progress={i === index && ui.guided ? "true" : undefined}
                style={i === index && ui.guided ? ({ "--p": `${progress}%` } as React.CSSProperties) : undefined}
                onClick={() => go(i)}
              />
            ))}
          </div>
          <div className={styles.seg} role="group" aria-label="Playback mode">
            <button type="button" aria-pressed={ui.guided} onClick={() => set({ guided: true, playing: true })} title="Guided: moves on by itself (G)">
              Guided
            </button>
            <button type="button" aria-pressed={!ui.guided} onClick={() => set({ guided: false })} title="Free: you move on (G)">
              Free
            </button>
          </div>
        </div>
        {ui.guided && ui.playing && busy && (
          <div className={styles.waiting} role="status" style={{ marginTop: 6 }}>
            <Pause size={11} /> Waiting while you explore
          </div>
        )}
      </section>
    </div>
  );
}
