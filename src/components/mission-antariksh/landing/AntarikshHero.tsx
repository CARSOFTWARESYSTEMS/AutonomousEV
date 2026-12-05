"use client";
// The first section of /space: "Human Spaceflight Engineering & Digital Twin Research Lab".
// A full-viewport, real-time 3D cinematic of the terrestrial Mission ANTARIKSH facility, in eight
// scenes, with the two requested calls to action. The canvas loads in the browser only; a still
// poster stands in until it is ready, without WebGL, and for reduced motion before play.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, ChevronDown, Maximize2, Minimize2, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { useReducedMotion, useStageQuality } from "@/app/space/components/showcase/useStage";
import { getWebGLSupport } from "@/components/satellite-explorer/lib/capabilities";
import { system as systemEntry } from "@/data/mission-antariksh/systems";
import { EOI } from "@/data/mission-antariksh/source";
import { SCENES, readoutsAt, type Readout } from "./cinematic";
import { CinematicClock } from "./clock";
import styles from "./hero.module.css";

const AntarikshCanvas = dynamic(() => import("./AntarikshCanvas"), { ssr: false });

export const LAB_HREF = "/space/human-spaceflight";

/** Capabilities the architecture is built for; the planned ones say so (brief §5). */
const POSITIONING = [
  { label: "Physics-Based", state: "Implemented" },
  { label: "Mathematical Model-Based", state: "Implemented" },
  { label: "Data-Driven", state: "Simulated data" },
  { label: "AI-Powered", state: "Planned" },
  { label: "Cybersecurity-Enabled", state: "Planned" },
] as const;

function useFullscreen(ref: React.RefObject<HTMLElement | null>) {
  const active = useSyncExternalStore(
    (notify) => {
      document.addEventListener("fullscreenchange", notify);
      return () => document.removeEventListener("fullscreenchange", notify);
    },
    () => document.fullscreenElement === ref.current && ref.current !== null,
    () => false,
  );
  const toggle = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void ref.current?.requestFullscreen?.();
  };
  const supported = useSyncExternalStore(
    () => () => {},
    () => !!document.documentElement.requestFullscreen,
    () => false,
  );
  return { active, toggle, supported };
}

/** Whether the browser offers speech synthesis (false on the server, so hydration matches). */
function useVoiceSupported() {
  return useSyncExternalStore(
    () => () => {},
    () => "speechSynthesis" in window,
    () => false,
  );
}

/** True once probed and WebGL is missing (false on the server). */
function useNoWebGL() {
  return useSyncExternalStore(
    () => () => {},
    () => !getWebGLSupport().supported,
    () => false,
  );
}

export default function AntarikshHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const [clock] = useState(() => new CinematicClock());
  const reducedMotion = useReducedMotion();
  const quality = useStageQuality();
  const [ready, setReady] = useState(false);
  const [scene, setScene] = useState(0);
  /** The visitor's play/pause choice; until they choose, reduced motion decides. */
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !reducedMotion;
  const [fading, setFading] = useState(false);
  const [voice, setVoice] = useState(false);
  const [readouts, setReadouts] = useState<Readout[]>(() => readoutsAt(SCENES[0].id, 0, SCENES[0].duration));
  const [details, setDetails] = useState(false);
  const fs = useFullscreen(sectionRef);
  const noWebGL = useNoWebGL();
  const voiceSupported = useVoiceSupported();

  useEffect(() => clock.onScene(setScene), [clock]);
  useEffect(() => clock.onFade(setFading), [clock]);
  // Reduced motion: no auto-play; the visitor starts it.
  useEffect(() => clock.setPlaying(playing), [clock, playing]);
  useEffect(() => {
    const id = window.setInterval(() => {
      const s = SCENES[clock.scene];
      setReadouts(readoutsAt(s.id, clock.t, s.duration));
    }, 250);
    return () => window.clearInterval(id);
  }, [clock]);
  // Pause while the section is off screen or the tab is hidden.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => clock.setPlaying(e.isIntersecting && playing && !document.hidden), { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, [clock, playing]);
  // Narration (Web Speech API), only after the visitor turns it on.
  useEffect(() => {
    if (!voice || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(SCENES[scene].narration);
    u.rate = 1;
    u.lang = "en-IN";
    window.speechSynthesis.speak(u);
    return () => window.speechSynthesis.cancel();
  }, [voice, scene]);

  const def = SCENES[scene];
  const togglePlay = () => setChoice(!playing);
  const goto = (i: number) => {
    clock.goto(i);
    if (!playing && !reducedMotion) setChoice(true);
  };
  const toProtect = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById("home");
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", "#home");
  };

  return (
    <section ref={sectionRef} id="human-spaceflight-lab" className={styles.hero} aria-labelledby="antariksh-title" data-scene={def.id}>
      <div className={styles.stage} data-ready={ready || undefined}>
        <div className={styles.poster} aria-hidden="true" />
        {quality && <AntarikshCanvas clock={clock} quality={quality} reducedMotion={reducedMotion} onReady={() => setReady(true)} />}
        <div className={styles.fade} data-on={fading || undefined} aria-hidden="true" />
        <div className={styles.scrim} aria-hidden="true" />
      </div>

      <div className={styles.content}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>
            <span className={styles.dot} aria-hidden="true" />
            {EOI.mission}
          </p>
          <h2 id="antariksh-title" className={styles.title}>
            Human Spaceflight Engineering &amp; Digital Twin Research Lab
          </h2>
          <p className={styles.lede}>An advanced engineering research and simulation platform for representative spacecraft systems, space station modules, human spaceflight operations, robotics, mission control, hardware-software integration and engineering validation.</p>
          <ul className={styles.positioning} aria-label="Technology positioning">
            {POSITIONING.map((p) => (
              <li key={p.label} data-planned={p.state === "Planned" || undefined}>
                <span>{p.label}</span>
                <em>{p.state}</em>
              </li>
            ))}
          </ul>
          <div className={styles.ctas}>
            <Link href={LAB_HREF} className={styles.primary} data-track-event="antariksh_lab_click" data-track-placement="space_hero">
              Human Spaceflight Engineering &amp; Digital Twin Research Lab
              <ArrowRight size={18} aria-hidden />
            </Link>
            <a href="#home" className={styles.secondary} onClick={toProtect} data-track-event="antariksh_protect_click">
              Learn to Protect Missions
              <ChevronDown size={18} aria-hidden />
            </a>
          </div>
        </div>

        <div className={styles.panel}>
          <div className={styles.sceneHead}>
            <span className={styles.sceneNo}>Scene {def.number} / 0{SCENES.length}</span>
            <h3 className={styles.sceneTitle}>{def.title}</h3>
          </div>
          <p className={styles.caption}>{def.caption}</p>
          <button type="button" className={styles.detailsToggle} aria-expanded={details} onClick={() => setDetails((d) => !d)}>
            {details ? "Hide" : "Show"} engineering readouts
          </button>
          <div className={styles.details} data-open={details || undefined}>
            <dl className={styles.readouts} aria-live="off">
              {readouts.map((r) => (
                <div key={r.label}>
                  <dt>{r.label}</dt>
                  <dd>
                    <span className={styles.value}>{r.value}</span>
                    <span className={styles.prov}>SIMULATED · {r.model}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className={styles.systems}>
              Shown:{" "}
              {def.systems.map((slug, i) => {
                const s = systemEntry(slug);
                if (!s) return null;
                return (
                  <span key={slug}>
                    {i > 0 && " · "}
                    <Link href={`${LAB_HREF}/projects/${slug}`}>{s.eoiId ? `${s.eoiId} ${s.name}` : s.name}</Link>
                  </span>
                );
              })}
            </p>
          </div>
          <p className={styles.honesty}>{def.honesty}</p>
        </div>
      </div>

      <div className={styles.bar}>
        <div className={styles.controls}>
          <button type="button" onClick={togglePlay} aria-label={playing ? "Pause the animation" : "Play the animation"} className={styles.iconBtn}>
            {playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}
          </button>
          <button type="button" onClick={() => {
              clock.restart();
              setChoice(true);
            }} aria-label="Restart from scene 1" className={styles.iconBtn}>
            <RotateCcw size={18} aria-hidden />
          </button>
          {voiceSupported && (
            <button type="button" onClick={() => setVoice((v) => !v)} aria-pressed={voice} aria-label={voice ? "Turn narration off" : "Turn narration on"} className={styles.iconBtn}>
              {voice ? <Volume2 size={18} aria-hidden /> : <VolumeX size={18} aria-hidden />}
            </button>
          )}
          {fs.supported && (
            <button type="button" onClick={fs.toggle} aria-label={fs.active ? "Exit full screen" : "Full screen"} className={styles.iconBtn}>
              {fs.active ? <Minimize2 size={18} aria-hidden /> : <Maximize2 size={18} aria-hidden />}
            </button>
          )}
        </div>
        <ol className={styles.rail} aria-label="Scenes">
          {SCENES.map((s, i) => (
            <li key={s.id}>
              <button type="button" onClick={() => goto(i)} aria-current={i === scene ? "step" : undefined} className={styles.railBtn}>
                <span className={styles.railNo}>{s.number}</span>
                <span className={styles.railTitle}>{s.title}</span>
                {i === scene && playing && <span className={styles.progress} style={{ animationDuration: `${s.duration}s` }} key={`${scene}-${s.id}`} aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <p className={styles.disclaimer}>
        Independent engineering demonstrator based on the public EoI {EOI.reference}. Not affiliated with, endorsed by or selected by ISRO or HSFC. Representative configurations; not official geometry.{noWebGL ? " This browser has no WebGL, so a still image stands in for the 3D scene." : ""}
      </p>
    </section>
  );
}
