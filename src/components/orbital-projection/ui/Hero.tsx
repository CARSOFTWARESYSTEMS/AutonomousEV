"use client";
// The opening: a live orbital scene, three words, three ways in. No video, no splash. The camera reveals
// the station from range and then drifts around it; the user can take it at any time or stop it.
import { useEffect, useState } from "react";
import { ArrowRight, Pause, Play } from "lucide-react";
import { fmtMet } from "@/lib/orbital-projection/engine/engine";
import { useRuntime, useTicker } from "../hooks";
import type { Director } from "../director";
import { useUi } from "../store";
import styles from "../op.module.css";

export default function Hero({ director }: { director: Director }) {
  const ui = useUi();
  const rt = useRuntime();
  useTicker(2);
  const [moving, setMoving] = useState(true);

  useEffect(() => {
    // Reveal: from range, settling into a slow orbit about the station.
    const wide = window.innerWidth >= 900;
    const shift: [number, number] = wide ? [0.34, 0.06] : [0, 0.12];
    director.go({ kind: "chase", az: 208, el: 8, dist: 150, fov: 36, shift });
    const t = setTimeout(() => director.go({ kind: "chase", az: 232, el: 12, dist: wide ? 46 : 62, fov: 36, drift: ui.reducedMotion ? 0 : 1.1, shift }), 400);
    return () => clearTimeout(t);
  }, [director, ui.reducedMotion]);

  const toggle = () => {
    const m = !moving;
    setMoving(m);
    director.setDrift(m && !ui.reducedMotion ? 1.1 : 0);
  };

  const d = rt?.d;
  const next = d && rt ? rt.engine.schedule.query(rt.engine.config, d.met) : null;
  const upcoming = next?.next;
  const tminus = upcoming ? upcoming.t - (d?.met ?? 0) : null;

  return (
    <section className={styles.hero} aria-labelledby="op-hero-title">
      <div className={styles.heroCopy}>
        <p className={styles.heroEyebrow}>Bringing space inside</p>
        <h1 id="op-hero-title" className={styles.heroTitle}>
          Orbital Projection
          <br />
          Engineering
        </h1>
        <p className={styles.heroSub}>From orbital physics to human spaceflight simulation</p>
        <p className={styles.heroMeta}>Mission ANTARIKSH · SsET 13</p>
        <div className={styles.heroCtas}>
          <button type="button" className={`${styles.cta} ${styles.ctaPrimary}`} onClick={() => ui.set({ mode: "experience", scene: 0 })}>
            Enter Experience <ArrowRight size={16} />
          </button>
          <button type="button" className={styles.cta} onClick={() => ui.set({ mode: "engineering", engTab: "hardware" })}>
            Explore Hardware
          </button>
          <button type="button" className={styles.cta} onClick={() => ui.set({ mode: "operate" })}>
            Launch Simulation
          </button>
        </div>
        <button type="button" className={styles.heroDemo} onClick={() => ui.set({ demo: 0 })}>
          <span className={styles.heroDemoDot} aria-hidden="true" />
          Executive demonstration · 10 minutes, live
        </button>
      </div>
      <div className={styles.heroFoot}>
        <div className={styles.heroStats} aria-label="Live mission state">
          <Stat v={d ? `${d.altitudeKm.toFixed(0)} km` : "—"} l="Circular orbit" />
          <Stat v={d ? `${d.speedKms.toFixed(2)} km/s` : "—"} l="Orbital speed" />
          <Stat v={d ? `${(d.periodS / 60).toFixed(1)} min` : "—"} l="Period" />
          <Stat v={d ? `${d.latDeg.toFixed(1)}°, ${d.lonDeg.toFixed(1)}°` : "—"} l="Sub-satellite point" />
          <Stat v={tminus !== null && upcoming ? `${upcoming.kind === "entry" ? "Sunset" : "Sunrise"} in ${fmtMet(tminus).replace(/^00:/, "")}` : "No eclipse"} l="Next transition" />
        </div>
        <div className={styles.heroHint}>
          <span>Drag to look around</span>
          <button type="button" className={styles.iconBtn} onClick={toggle} aria-pressed={!moving} aria-label={moving ? "Pause camera motion" : "Resume camera motion"} title={moving ? "Pause camera motion" : "Resume camera motion"}>
            {moving ? <Pause size={15} /> : <Play size={15} />}
          </button>
        </div>
      </div>
    </section>
  );
}

function Stat({ v, l }: { v: string; l: string }) {
  return (
    <div className={styles.stat}>
      <span className={styles.statValue}>{v}</span>
      <span className={styles.statLabel}>{l}</span>
    </div>
  );
}
