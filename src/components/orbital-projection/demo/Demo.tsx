"use client";
// Executive demonstration (brief §36): ten one-minute steps that drive the working simulator — the same
// modes, scenes, engine commands and fault presets an operator uses. Nothing is prerecorded: every value
// and image on screen during the demo comes from the live engine and renderer.
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Pause, Play, X } from "lucide-react";
import { SCENARIOS } from "@/lib/orbital-projection/engine/scenarios";
import { FAULT_PRESETS } from "@/lib/orbital-projection/hardware/connectivity";
import type { Director } from "../director";
import { useRuntime, useTicker } from "../hooks";
import type { Runtime } from "../runtime";
import { useUi } from "../store";
import { clientSummary, fmtT, lightLabel, nextTransition } from "../ui/live";
import { openDisplay } from "../operate/launch";
import styles from "../op.module.css";

type Set = ReturnType<typeof useUi.getState>["set"];
interface Step {
  title: string;
  say: string;
  /** Live line under the talking point. */
  live?: (rt: Runtime) => string;
  enter: (rt: Runtime, set: Set, d: Director) => void;
  /** Timed beats within the minute (seconds from the step start). */
  beats?: { at: number; run: (rt: Runtime, set: Set, d: Director) => void }[];
}

const STEP_S = 60;
const XP = { mode: "experience" as const, guided: false, playing: false };
const noFaults = (rt: Runtime) => rt.engine.apply({ type: "faults", faults: { cables: [], unpowered: [], misaligned: {} } });

const STEPS: Step[] = [
  {
    title: "Experience orbit",
    say: "Earth, the representative station and the space around it, computed and rendered live for a 400 km circular orbit.",
    live: (rt) => `${rt.d.altitudeKm.toFixed(0)} km · ${rt.d.speedKms.toFixed(2)} km/s · ${lightLabel(rt.d.light.state)}`,
    enter: (rt, set) => {
      noFaults(rt);
      set({ ...XP, scene: 1 });
    },
  },
  {
    title: "Enter the spacecraft",
    say: "Inside the habitation module: Earth through the nadir viewport, from the same orbital state.",
    live: (rt) => `Sub-satellite point ${rt.d.latDeg.toFixed(1)}°, ${rt.d.lonDeg.toFixed(1)}°`,
    enter: (_rt, set) => set({ ...XP, scene: 3 }),
  },
  {
    title: "Explain orbital physics",
    say: "Period, speed and illumination follow from Kepler's laws and the Earth's shadow geometry — the values are computed, not typed in.",
    live: (rt) => `T = ${(rt.d.periodS / 60).toFixed(2)} min · v = ${rt.d.speedKms.toFixed(3)} km/s · β = ${rt.d.betaDeg.toFixed(1)}°`,
    enter: (_rt, set) => set({ ...XP, scene: 6 }),
  },
  {
    title: "Orbital sunset",
    say: "Mission time accelerated to watch a calculated eclipse entry: the light fades through the penumbra in seconds of real time.",
    live: (rt) => {
      const n = nextTransition(rt);
      return `${lightLabel(rt.d.light.state)} · ${n ? `${n.kind === "entry" ? "sunset" : "sunrise"} in ${fmtT(n.inS)} MET` : "no transition"} · ${rt.engine.clock.rate}×`;
    },
    enter: (_rt, set) => set({ ...XP, scene: 4 }),
    beats: [{ at: 4, run: (rt) => rt.engine.apply({ type: "rate", rate: 4 }) }],
  },
  {
    title: "Reveal the terrestrial facility",
    say: "The same orbit recreated on the ground: a cabin mock-up with viewport displays, a three-projector EVA screen, render rack and control room.",
    live: (rt) => `${[...rt.facility.profile.values()].filter((p) => p.video === "ok").length} display paths live`,
    enter: (rt, set) => {
      rt.engine.apply({ type: "rate", rate: 1 });
      set({ ...XP, scene: 13 });
    },
  },
  {
    title: "Explore the hardware",
    say: "A representative laser-phosphor projector with its light path, then the GPU render node and the physical connectivity behind every screen.",
    enter: (_rt, set) => set({ mode: "engineering", engTab: "hardware", assembly: "PJ", selected: "PJ", explode: 0.55, flows: { power: false, video: true, network: false, timing: false, optical: true } }),
    beats: [
      { at: 25, run: (_rt, set) => set({ assembly: "RN", selected: "RN", explode: 0.6, flows: { power: false, video: true, network: false, timing: false, optical: false } }) },
      { at: 42, run: (_rt, set) => set({ engTab: "connectivity", explode: 0 }) },
    ],
  },
  {
    title: "Operate multiple displays",
    say: "Mission Control drives independent display clients — here four wall clients, each holding its own copy of the state. Launch more as separate windows.",
    live: (rt) => {
      const s = clientSummary(rt);
      return `${s.ok} live clients · worst MET difference ${s.worstAlignmentMs !== null ? `${s.worstAlignmentMs.toFixed(1)} ms` : "—"} · clock ±${s.clockUncertaintyMs !== null ? s.clockUncertaintyMs.toFixed(1) : "—"} ms`;
    },
    enter: (rt, set) => {
      // A daylight pass, so every perspective shows a lit Earth.
      rt.engine.apply({ type: "scenario", scenario: SCENARIOS.nominal });
      set({ mode: "operate", layout: "quad" });
    },
  },
  {
    title: "EVA visual environment",
    say: "The external perspective as the station approaches orbital sunset: the EVA screen client and the viewport clients follow the identical mission clock.",
    live: (rt) => {
      const n = nextTransition(rt);
      return `${lightLabel(rt.d.light.state)}${n ? ` · ${n.kind === "entry" ? "sunset" : "sunrise"} in ${fmtT(n.inS)}` : ""}`;
    },
    enter: (rt, set) => {
      // Approach the orbital sunset (110 s of mission time away) at 2×: it arrives about 55 s into this
      // minute, on the clock every client follows.
      rt.engine.apply({ type: "scenario", scenario: SCENARIOS.sunset });
      rt.engine.apply({ type: "rate", rate: 2 });
      set({ mode: "operate", layout: "eva" });
    },
  },
  {
    title: "Fault recovery",
    say: "A network path to the forward and aft renderers is cut: their clients go STALE, then LOST and hold the last state. Restoring the path resynchronises them.",
    live: (rt) => {
      const s = clientSummary(rt);
      return `${s.ok} live · ${s.stale} stale · ${s.lost} lost`;
    },
    enter: (rt, set) => {
      set({ mode: "operate", layout: "quad" });
      const p = FAULT_PRESETS.find((f) => f.id === "net-rn3");
      if (p) rt.engine.apply({ type: "faults", faults: { cables: p.faults.cables ?? [], unpowered: p.faults.unpowered ?? [], misaligned: p.faults.misaligned ?? {} } });
    },
    beats: [
      {
        at: 32,
        run: (rt) => {
          noFaults(rt);
          for (const c of rt.host.clients.values()) if (!c.closed) rt.host.control(c.id, "resync");
        },
      },
    ],
  },
  {
    title: "Engineering evidence",
    say: "Requirements traced to code, demonstrations and tests; physics checks recomputed live; limitations stated. Nothing here is marked validated.",
    enter: (rt, set) => {
      noFaults(rt);
      rt.engine.apply({ type: "rate", rate: 1 });
      set({ mode: "engineering", engTab: "requirements" });
    },
    beats: [{ at: 30, run: (_rt, set) => set({ engTab: "verification" }) }],
  },
];

export function Demo({ director }: { director: Director }) {
  const rt = useRuntime();
  const ui = useUi();
  const set = ui.set;
  useTicker(4);
  const step = ui.demo ?? 0;
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const fired = useRef(new Set<number>());
  const boxRef = useRef<HTMLElement>(null);

  // The workspaces below move down by the strip's measured height, so nothing is covered.
  useEffect(() => {
    const el = boxRef.current, frame = el?.parentElement;
    if (!el || !frame) return;
    const ro = new ResizeObserver(() => frame.style.setProperty("--demo-h", `${Math.ceil(el.getBoundingClientRect().height) + 8}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      frame.style.removeProperty("--demo-h");
    };
  }, []);
  const clock = useRef({ started: 0, pausedAt: 0 });

  // Enter a step: run its actions, restart its minute.
  useEffect(() => {
    if (!rt) return;
    const s = STEPS[step];
    fired.current = new Set();
    clock.current = { started: performance.now(), pausedAt: 0 };
    s.enter(rt, set, director);
  }, [rt, step, set, director]);

  // Step timer, beats and auto-advance.
  useEffect(() => {
    if (!rt) return;
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (paused) return;
      const t = (performance.now() - clock.current.started) / 1000;
      setElapsed(t);
      const s = STEPS[step];
      s.beats?.forEach((b, i) => {
        if (t >= b.at && !fired.current.has(i)) {
          fired.current.add(i);
          b.run(rt, set, director);
        }
      });
      if (t >= STEP_S) {
        if (step < STEPS.length - 1) set({ demo: step + 1 });
        else setPaused(true);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [rt, step, paused, set, director]);

  const togglePause = () => {
    if (paused) clock.current.started += performance.now() - clock.current.pausedAt;
    else clock.current.pausedAt = performance.now();
    setPaused(!paused);
  };
  const go = (i: number) => {
    setPaused(false);
    set({ demo: Math.max(0, Math.min(STEPS.length - 1, i)) });
  };
  const exit = () => {
    if (rt) noFaults(rt);
    set({ demo: null });
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, select")) return;
      if (e.key === "Escape") exit();
      else if (e.key === "PageDown" || (e.key === "ArrowRight" && e.shiftKey)) go(step + 1);
      else if (e.key === "PageUp" || (e.key === "ArrowLeft" && e.shiftKey)) go(step - 1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  if (!rt) return null;
  const s = STEPS[step];
  const total = step * STEP_S + Math.min(elapsed, STEP_S);
  const p = Math.min(1, elapsed / STEP_S);
  return (
    <section ref={boxRef} className={styles.demo} aria-label="Executive demonstration" aria-live="polite">
      <div className={styles.demoMeta}>
        <span className={styles.eyebrow}>Executive demo</span>
        <span className={styles.num}>
          {step + 1} / {STEPS.length} · {fmtT(total)} of 10:00
        </span>
      </div>
      <div className={styles.demoBody}>
        <strong className={styles.demoTitle}>{s.title}</strong>
        <span className={styles.demoSay}>{s.say}</span>
        {s.live && <span className={`${styles.demoLive} ${styles.num}`}>{s.live(rt)}</span>}
      </div>
      <div className={styles.demoCtl}>
        {step === 6 && (
          <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => openDisplay("forward", rt.relay?.url ?? null)}>
            Launch a display <ExternalLink size={12} />
          </button>
        )}
        <button type="button" className={styles.iconBtn} onClick={() => go(step - 1)} disabled={step === 0} aria-label="Previous step">
          <ChevronLeft size={16} />
        </button>
        <button type="button" className={styles.iconBtn} onClick={togglePause} aria-label={paused ? "Resume the demo" : "Pause the demo"}>
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>
        <button type="button" className={styles.iconBtn} onClick={() => go(step + 1)} disabled={step === STEPS.length - 1} aria-label="Next step">
          <ChevronRight size={16} />
        </button>
        <button type="button" className={styles.iconBtn} onClick={exit} aria-label="End the demo">
          <X size={15} />
        </button>
      </div>
      <div className={styles.demoTrack} aria-hidden="true">
        {STEPS.map((_, i) => (
          <span key={i} style={{ ["--p" as string]: i < step ? "100%" : i === step ? `${p * 100}%` : "0%" }} />
        ))}
      </div>
    </section>
  );
}

export const DEMO_STEPS = STEPS.map((s) => s.title);
