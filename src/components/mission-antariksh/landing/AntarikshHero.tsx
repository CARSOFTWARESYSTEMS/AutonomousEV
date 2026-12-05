"use client";
// The first section of /space: "Human Spaceflight Engineering & Digital Twin Research Lab".
// An edge-to-edge, real-time 3D film of the terrestrial Mission ANTARIKSH facility (ten scenes,
// facility first) with the title, "Design. Develop. Simulate. Validate." and the two requested calls
// to action in its negative space. Scene details sit in a collapsible card; the description and the
// technology positioning follow directly below the stage. The canvas loads in the browser only; a
// still poster stands in until it is ready, without WebGL, and for reduced motion before play.
//
// Full screen (after the iTelematics® Space Digital Twin viewer): the whole section, calls to action
// included, is the full-screen element; where the Fullscreen API is missing (iPhone Safari) the
// section fills the window instead. Both calls to action leave full screen first, then navigate or
// scroll, so they work the same in every mode.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronDown, Info, Maximize2, Minimize2, Pause, Play, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { useReducedMotion, useStageQuality } from "@/app/space/components/showcase/useStage";
import { getWebGLSupport } from "@/components/satellite-explorer/lib/capabilities";
import { system as systemEntry } from "@/data/mission-antariksh/systems";
import { EOI } from "@/data/mission-antariksh/source";
import { SCENES, readoutsAt, type Readout } from "./cinematic";
import { CinematicClock } from "./clock";
import styles from "./hero.module.css";

const AntarikshCanvas = dynamic(() => import("./AntarikshCanvas"), { ssr: false });

export const LAB_HREF = "/space/human-spaceflight";
export const PROTECT_ID = "home";

/** Capabilities the architecture is built for; the planned ones say so (brief §5). */
const POSITIONING = [
  { label: "Physics-Based", state: "Implemented" },
  { label: "Mathematical Model-Based", state: "Implemented" },
  { label: "Data-Driven", state: "Simulated data" },
  { label: "AI-Powered", state: "Planned" },
  { label: "Cybersecurity-Enabled", state: "Planned" },
] as const;

type FsElement = HTMLElement & { webkitRequestFullscreen?: () => void };
type FsDocument = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
const fullscreenElement = () => (typeof document === "undefined" ? null : (document.fullscreenElement ?? (document as FsDocument).webkitFullscreenElement ?? null));

/** Resolves once the browser has left native full screen (immediately when it is not in it). */
function leaveNativeFullscreen(): Promise<void> {
  const doc = document as FsDocument;
  if (!fullscreenElement()) return Promise.resolve();
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
      // One more frame for the page to lay out at its normal size.
      requestAnimationFrame(() => resolve());
    };
    const onChange = () => {
      if (!fullscreenElement()) finish();
    };
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    // Some browsers never fire the event when leaving is refused or already done.
    window.setTimeout(finish, 900);
    try {
      if (doc.exitFullscreen) doc.exitFullscreen().catch(finish);
      else doc.webkitExitFullscreen?.();
    } catch {
      finish();
    }
  });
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
  const router = useRouter();
  const sectionRef = useRef<HTMLElement>(null);
  const [clock] = useState(() => new CinematicClock());
  const reducedMotion = useReducedMotion();
  const quality = useStageQuality();
  const [ready, setReady] = useState(false);
  const [scene, setScene] = useState(0);
  /** The visitor's play/pause choice; until they choose, reduced motion decides. */
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !reducedMotion;
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);
  const [voice, setVoice] = useState(false);
  const [readouts, setReadouts] = useState<Readout[]>(() => readoutsAt(SCENES[0].id, 0, SCENES[0].duration));
  const [details, setDetails] = useState(false);
  const [present, setPresent] = useState(false);
  const noWebGL = useNoWebGL();
  const voiceSupported = useVoiceSupported();

  useEffect(() => clock.onScene(setScene), [clock]);
  useEffect(() => clock.onFade(setFading), [clock]);
  // Reduced motion: no auto-play; the visitor starts it. Off screen or hidden tab: no clock.
  useEffect(() => clock.setPlaying(playing && visible), [clock, playing, visible]);
  useEffect(() => {
    const id = window.setInterval(() => {
      const s = SCENES[clock.scene];
      setReadouts(readoutsAt(s.id, clock.t, s.duration));
    }, 250);
    return () => window.clearInterval(id);
  }, [clock]);
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting && !document.hidden), { threshold: 0.05 });
    io.observe(el);
    const onVis = () => setVisible(!document.hidden && el.getBoundingClientRect().bottom > 0);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  // Narration (Web Speech API), only after the visitor turns it on.
  useEffect(() => {
    if (!voice || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(SCENES[scene].narration);
    u.rate = 1;
    u.lang = "en-IN";
    window.speechSynthesis.speak(u);
    return () => window.speechSynthesis.cancel();
  }, [voice, scene]);

  // ── Full screen ──
  const presentScroll = useRef<number | null>(null);
  const enterPresent = () => {
    presentScroll.current = window.scrollY;
    setPresent(true);
    const el = sectionRef.current as FsElement | null;
    try {
      if (el?.requestFullscreen) el.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
      else el?.webkitRequestFullscreen?.();
    } catch {
      // No Fullscreen API: the section still fills the window (CSS fallback).
    }
  };
  /** Leaves presentation and native full screen; resolves when the page is back at its normal size. */
  const exitPresent = useCallback(async () => {
    setPresent(false);
    await leaveNativeFullscreen();
  }, []);
  // While presenting: Esc, the system gesture and browser Back all leave; the page does not scroll behind.
  useEffect(() => {
    if (!present) return;
    let entered = false;
    const onChange = () => {
      if (fullscreenElement()) entered = true;
      else if (entered) setPresent(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") void exitPresent();
    };
    const onPop = () => void exitPresent();
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    document.addEventListener("keydown", onKey);
    window.addEventListener("popstate", onPop);
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", onPop);
      document.documentElement.style.overflow = overflow;
    };
  }, [present, exitPresent]);
  // Leaving presentation by any route returns the page to where it was (unless a CTA moves it).
  const skipRestore = useRef(false);
  useEffect(() => {
    if (present || presentScroll.current === null) return;
    const y = presentScroll.current;
    presentScroll.current = null;
    if (skipRestore.current) {
      skipRestore.current = false;
      return;
    }
    void leaveNativeFullscreen().then(() => window.scrollTo(0, y));
  }, [present]);

  const def = SCENES[scene];
  const togglePlay = () => setChoice(!playing);
  const goto = (i: number) => {
    clock.goto(i);
    if (!playing && !reducedMotion) setChoice(true);
  };

  /** Research Lab: leave full screen first (if any), then navigate. */
  const toLab = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (!present && !fullscreenElement()) return;
    e.preventDefault();
    skipRestore.current = true;
    void exitPresent().then(() => router.push(LAB_HREF));
  };
  /** Learn to Protect Missions: leave full screen first (if any), then scroll to the original section. */
  const toProtect = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const target = () => document.getElementById(PROTECT_ID);
    if (!target()) return;
    e.preventDefault();
    const go = () => {
      target()?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", `#${PROTECT_ID}`);
    };
    if (present || fullscreenElement()) {
      skipRestore.current = true;
      void exitPresent().then(go);
    } else go();
  };

  return (
    <section ref={sectionRef} id="human-spaceflight-lab" className={styles.hero} aria-labelledby="antariksh-title" data-scene={def.id} data-present={present || undefined}>
      <div className={styles.stage} data-ready={ready || undefined}>
        <div className={styles.poster} aria-hidden="true" />
        {quality && <AntarikshCanvas clock={clock} quality={quality} reducedMotion={reducedMotion} active={visible} onReady={() => setReady(true)} />}
        <div className={styles.fade} data-on={fading || undefined} aria-hidden="true" />
        <div className={styles.scrim} aria-hidden="true" />

        <div className={styles.copy}>
          <p className={styles.eyebrow}>{EOI.mission}</p>
          <h2 id="antariksh-title" className={styles.title}>
            Human Spaceflight Engineering &amp; Digital Twin Research Lab
          </h2>
          <p className={styles.tagline}>Design. Develop. Simulate. Validate.</p>
          <div className={styles.ctas}>
            <Link href={LAB_HREF} className={styles.primary} onClick={toLab} data-track-event="antariksh_lab_click" data-track-placement="space_hero">
              <span>Human Spaceflight Engineering &amp; Digital Twin Research Lab</span>
              <ArrowRight size={18} aria-hidden />
            </Link>
            <a href={`#${PROTECT_ID}`} className={styles.secondary} onClick={toProtect} data-track-event="antariksh_protect_click">
              <span>Learn to Protect Missions</span>
              <ChevronDown size={18} aria-hidden />
            </a>
          </div>
        </div>

        <div className={styles.dock}>
          <div className={styles.chip} aria-live="polite">
            <span className={styles.chipNo}>
              {def.number} / {String(SCENES.length).padStart(2, "0")}
            </span>
            <span className={styles.chipTitle}>{def.title}</span>
            <span className={styles.chipBar} aria-hidden="true">
              {playing && !reducedMotion && <span className={styles.chipFill} style={{ animationDuration: `${def.duration}s`, animationPlayState: visible ? "running" : "paused" }} key={`${scene}-${def.id}`} />}
            </span>
          </div>
          <ol className={styles.rail} aria-label="Scenes">
            {SCENES.map((s, i) => (
              <li key={s.id}>
                <button type="button" onClick={() => goto(i)} aria-current={i === scene ? "step" : undefined} aria-label={`Scene ${s.number}: ${s.title}`} title={s.title} className={styles.railBtn}>
                  <span aria-hidden="true" />
                </button>
              </li>
            ))}
          </ol>
          <div className={styles.tools}>
            <button type="button" onClick={togglePlay} aria-label={playing ? "Pause the animation" : "Play the animation"} className={styles.tool}>
              {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
            </button>
            <button
              type="button"
              onClick={() => {
                clock.restart();
                setChoice(true);
              }}
              aria-label="Restart from scene 1"
              className={styles.tool}
            >
              <RotateCcw size={16} aria-hidden />
            </button>
            {voiceSupported && (
              <button type="button" onClick={() => setVoice((v) => !v)} aria-pressed={voice} aria-label={voice ? "Turn narration off" : "Turn narration on"} className={styles.tool}>
                {voice ? <Volume2 size={16} aria-hidden /> : <VolumeX size={16} aria-hidden />}
              </button>
            )}
            <button type="button" onClick={() => setDetails((d) => !d)} aria-expanded={details} aria-controls="antariksh-details" aria-label={details ? "Hide scene details" : "Show scene details"} className={styles.tool} data-on={details || undefined}>
              <Info size={16} aria-hidden />
            </button>
            <button type="button" onClick={present ? () => void exitPresent() : enterPresent} aria-label={present ? "Exit full screen" : "Full screen"} title={present ? "Exit full screen (Esc)" : "Full screen"} className={styles.tool}>
              {present ? <Minimize2 size={16} aria-hidden /> : <Maximize2 size={16} aria-hidden />}
            </button>
          </div>
        </div>

        <aside id="antariksh-details" className={styles.inspector} data-open={details || undefined} aria-label="Scene details" hidden={!details}>
          <div className={styles.inspectorHead}>
            <span className={styles.chipNo}>Scene {def.number}</span>
            <button type="button" className={styles.close} onClick={() => setDetails(false)} aria-label="Close scene details">
              <X size={16} aria-hidden />
            </button>
          </div>
          <h3 className={styles.sceneTitle}>{def.title}</h3>
          <p className={styles.caption}>{def.caption}</p>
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
          <p className={styles.honesty}>{def.honesty}</p>
        </aside>
        <p className={styles.sr} aria-live="polite">{`Scene ${def.number} of ${SCENES.length}: ${def.title}. ${def.caption}`}</p>
      </div>

      <div className={styles.brief}>
        <p className={styles.lede}>An advanced engineering research and simulation platform for representative spacecraft systems, space station modules, human spaceflight operations, robotics, mission control, hardware-software integration and engineering validation.</p>
        <ul className={styles.positioning} aria-label="Technology positioning">
          {POSITIONING.map((p) => (
            <li key={p.label} data-planned={p.state === "Planned" || undefined}>
              <span>{p.label}</span>
              <em>{p.state}</em>
            </li>
          ))}
        </ul>
        <p className={styles.disclaimer}>
          Independent engineering demonstrator based on the public EoI {EOI.reference}. Not affiliated with, endorsed by or selected by ISRO or HSFC. Representative configurations; not official geometry.{noWebGL ? " This browser has no WebGL, so a still image stands in for the 3D scene." : ""}
        </p>
      </div>
    </section>
  );
}
