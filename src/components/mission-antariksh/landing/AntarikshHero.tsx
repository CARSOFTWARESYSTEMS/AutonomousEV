"use client";
// The first section of /space: "Human Spaceflight Engineering & Digital Twin Research Lab".
// One large interactive 3D viewport of the terrestrial Mission ANTARIKSH facility (the existing
// ten-scene film, facility first) in the owner's theme: graphite stage, white type, compact floating
// navigation, an anchored hardware label with a restrained orange selection treatment, and dark
// engineering cards whose numbers all come from named models (labelled Simulated).
//
// Interaction (brief §6): the tour advances only while the visitor is not interacting. A camera
// drag, a pinch, a click on hardware or opening the engineering details pauses it; play resumes it.
// Scene selection: previous / next, the timeline, the scene list, and the four EoI categories.
//
// Full screen: the whole section, calls to action included, is the full-screen element; where the
// Fullscreen API is missing (iPhone Safari) the section fills the window instead (CSS fallback with
// an exit control, Escape and browser Back). Both calls to action leave full screen first. Full
// screen carries the GAMYAA mark and wordmark above the title. On phones it is the animation alone:
// landscape (the screen is locked where the browser allows, else the stage turns a quarter while
// the phone is upright), the brand and title, the playback dock with the scene list, and an exit.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronDown, ChevronUp, Crosshair, Expand, Focus, Hand, Info, Layers, ListOrdered, Maximize2, Minimize2, Pause, Play, Share2, SkipBack, SkipForward, Tag, Volume2, VolumeX, X } from "lucide-react";
import { useReducedMotion, useStageQuality } from "@/app/space/components/showcase/useStage";
import { getWebGLSupport } from "@/components/satellite-explorer/lib/capabilities";
import { system as systemEntry } from "@/data/mission-antariksh/systems";
import { locatePart } from "@/data/mission-antariksh/assemblies";
import { inspectPart } from "@/lib/mission-antariksh/hardware/inspect";
import { SOURCE_TONE } from "../lab/badges";
import { EOI } from "@/data/mission-antariksh/source";
import { GAMYAA_SPACE } from "@/data/space-host-brands";
import { SCENES, readoutsAt, type Readout, type SceneGroup } from "./cinematic";
import { CinematicClock } from "./clock";
import type { HeroInspect, HeroPick } from "./AntarikshCanvas";
import tokens from "../design/tokens.module.css";
import styles from "./hero.module.css";

/** Copies text: the Clipboard API, else the selection fallback (embedded or older browsers). */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
    // Inside the section: in native full screen only its subtree is rendered and focusable.
    (document.fullscreenElement ?? document.body).appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}

const SHARE_TITLE = "Human Spaceflight Engineering & Digital Twin Research Lab";
const SHARE_TEXT = "Mission ANTARIKSH: an engineering digital twin of a terrestrial human spaceflight facility, India.";

const AntarikshCanvas = dynamic(() => import("./AntarikshCanvas"), {
  ssr: false,
});

export const LAB_HREF = "/space/human-spaceflight";
/** The section's anchor on /space. */
export const SECTION_ID = "human-spaceflight-lab";
/** Query value that opens the section in its full-screen presentation (the Share link). */
export const FULLSCREEN_VIEW = "fullscreen";

/** The link the Share control hands out: this page, the section, opened full screen. */
export function shareUrl(href: string): string {
  const u = new URL(href);
  u.search = `?view=${FULLSCREEN_VIEW}`;
  u.hash = SECTION_ID;
  return u.toString();
}
export const PROTECT_ID = "home";

/** Capabilities the architecture is built for; the planned ones say so (brief §5). */
const POSITIONING = [
  { label: "Physics-Based", state: "Implemented" },
  { label: "Mathematical Model-Based", state: "Implemented" },
  { label: "Data-Driven", state: "Simulated data" },
  { label: "AI-Powered", state: "Planned" },
  { label: "Cybersecurity-Enabled", state: "Planned" },
] as const;

/** The four authoritative EoI categories, in the order the film visits them. */
const GROUPS: { id: SceneGroup; label: string; name: string }[] = [
  { id: "CRF", label: "CRF", name: "Closed Roof Facility" },
  { id: "AIM", label: "AIM", name: "Analog Infrastructure Modules" },
  { id: "SsET", label: "SsET", name: "Space Specific Engineering Tasks" },
  { id: "SI", label: "SI", name: "Supporting Infrastructure" },
];

type FsElement = HTMLElement & { webkitRequestFullscreen?: () => void };
type FsDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
};
const fullscreenElement = () => (typeof document === "undefined" ? null : (document.fullscreenElement ?? (document as FsDocument).webkitFullscreenElement ?? null));

/** Phones (touch, small screen): full screen is the landscape, animation-only presentation. */
const PHONE_QUERY = "(pointer: coarse) and (max-width: 640px), (pointer: coarse) and (max-height: 500px)";
type LockableOrientation = ScreenOrientation & { lock?: (o: "landscape") => Promise<void>; unlock?: () => void };
const orientation = () => (typeof screen === "undefined" ? undefined : (screen.orientation as LockableOrientation | undefined));
/** In native full screen on a phone, turns the screen to landscape (Android; iPhone refuses, and the CSS turns the stage instead). */
function lockLandscape() {
  if (!window.matchMedia?.(PHONE_QUERY).matches) return;
  orientation()
    ?.lock?.("landscape")
    .catch(() => {});
}
function unlockOrientation() {
  try {
    orientation()?.unlock?.();
  } catch {
    // Not locked, or no Screen Orientation API.
  }
}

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

/** A media query as external state (false on the server, so hydration matches). */
function useMedia(query: string) {
  return useSyncExternalStore(
    (notify) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", notify);
      return () => m.removeEventListener("change", notify);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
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

/** A readout's value without its pass/fail mark, and the state word the mark stands for. */
function splitState(value: string): {
  text: string;
  state: "nominal" | "critical" | null;
} {
  if (value.endsWith(" ✓")) return { text: value.slice(0, -2), state: "nominal" };
  if (value.endsWith(" ✗")) return { text: value.slice(0, -2), state: "critical" };
  return { text: value, state: null };
}

/** The scene's live readouts, polled at 4 Hz in their own component so the stage never re-renders for them. */
function useReadouts(clock: CinematicClock, scene: number) {
  const [readouts, setReadouts] = useState<Readout[]>(() => readoutsAt(SCENES[scene].id, 0, SCENES[scene].duration));
  useEffect(() => {
    const tick = () => {
      const s = SCENES[clock.scene];
      setReadouts(readoutsAt(s.id, clock.t, s.duration));
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [clock, scene]);
  return readouts;
}

function Telemetry({ clock, scene }: { clock: CinematicClock; scene: number }) {
  const readouts = useReadouts(clock, scene);
  return (
    <dl className={styles.readouts} aria-live="off">
      {readouts.map((r) => {
        const v = splitState(r.value);
        return (
          <div key={r.label} className={styles.readout}>
            <dt>{r.label}</dt>
            <dd className={styles.reading}>
              <span className={styles.value}>{v.text}</span>
              {v.state && (
                <span className={styles.state} data-state={v.state}>
                  {v.state === "nominal" ? "Meets" : "Does not meet"}
                </span>
              )}
            </dd>
            <dd className={styles.prov}>
              <span>Simulated</span> {r.model}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/** The anchored label's text for the scene (a live readout where the scene names one). */
function SceneLabel({ clock, scene }: { clock: CinematicClock; scene: number }) {
  const readouts = useReadouts(clock, scene);
  const c = SCENES[scene].callout;
  const raw = c.readout !== undefined ? (readouts[c.readout]?.value ?? "") : (c.value ?? "");
  const v = splitState(raw);
  return (
    <>
      <span className={styles.calloutId}>{c.req}</span>
      <span className={styles.calloutText}>
        <b>{c.name}</b>
        <span>
          {v.text}
          {v.state === "nominal" && <em data-state="nominal"> · Meets</em>}
        </span>
      </span>
    </>
  );
}

export default function AntarikshHero() {
  const router = useRouter();
  const sectionRef = useRef<HTMLElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const [clock] = useState(() => new CinematicClock());
  const reducedMotion = useReducedMotion();
  const quality = useStageQuality();
  const wide = useMedia("(min-width: 1200px) and (min-height: 700px)");
  const coarse = useMedia("(pointer: coarse)");
  const [ready, setReady] = useState(false);
  const [scene, setScene] = useState(0);
  /** The visitor's play/pause choice; until they choose, reduced motion decides. */
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !reducedMotion;
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);
  const [voice, setVoice] = useState(false);
  /** The engineering panel: the visitor's choice, else open on wide frames. */
  const [details, setDetails] = useState<boolean | null>(null);
  const panelOpen = details ?? wide;
  const [labels, setLabels] = useState(true);
  const [menu, setMenu] = useState(false);
  const [present, setPresent] = useState(false);
  // While presenting, the section leaves the page flow (fixed, or the browser's full-screen layer).
  // A spacer of its height holds the page still behind it, so nothing below slides into view (a
  // later section would otherwise mount its own 3D canvas on every full-screen toggle).
  const [spacer, setSpacer] = useState(0);
  const [touchInteract, setTouchInteract] = useState(false);
  /** Feedback after Share copied the link (cleared after a moment). */
  const [shareNote, setShareNote] = useState<string | null>(null);
  useEffect(() => {
    if (!shareNote) return;
    const id = window.setTimeout(() => setShareNote(null), 2200);
    return () => window.clearTimeout(id);
  }, [shareNote]);
  const [userCamera, setUserCamera] = useState(false);
  const [pick, setPick] = useState<HeroPick | null>(null);
  // Inspector toggles for the picked part; keyed by its ID so a new pick starts clean.
  const [tools, setTools] = useState({ id: "", isolate: false, xray: false, explode: false, frame: 0 });
  const noWebGL = useNoWebGL();
  const voiceSupported = useVoiceSupported();
  /** Every gesture reaches the camera (page scroll and wheel stay with the page otherwise). */
  const interactive = present || touchInteract;

  useEffect(() => clock.onScene(setScene), [clock]);
  useEffect(() => clock.onFade(setFading), [clock]);
  // Reduced motion: no auto-play; the visitor starts it. Off screen or hidden tab: no clock.
  useEffect(() => clock.setPlaying(playing && visible), [clock, playing, visible]);
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([e]) => {
        setVisible(e.isIntersecting && !document.hidden);
        // Leaving the section ends touch interaction, so the page scrolls normally again.
        if (!e.isIntersecting) setTouchInteract(false);
      },
      { threshold: 0.05 },
    );
    io.observe(el);
    const onVis = () => setVisible(!document.hidden && el.getBoundingClientRect().bottom > 0);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  // The section sits below the showcase, so its 3D mounts only once the visitor scrolls near it.
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setNear(true);
        io.disconnect();
      },
      { rootMargin: "1200px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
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
  /** Opened from a shared link: leaving returns to the section itself and drops the link's query. */
  const fromLink = useRef(false);
  const enterPresent = useCallback(() => {
    presentScroll.current = window.scrollY;
    const el = sectionRef.current as FsElement | null;
    // The section's height plus its margins, so nothing behind it moves while it is full screen.
    const box = el ? getComputedStyle(el) : null;
    setSpacer(el && box ? el.offsetHeight + parseFloat(box.marginTop) + parseFloat(box.marginBottom) : 0);
    setPresent(true);
    try {
      if (el?.requestFullscreen)
        el.requestFullscreen({ navigationUI: "hide" })
          .then(lockLandscape)
          .catch(() => {});
      else el?.webkitRequestFullscreen?.();
    } catch {
      // No Fullscreen API: the section still fills the window (CSS fallback).
    }
  }, []);
  // A shared link (?view=fullscreen) opens the section in its presentation. Browsers allow the
  // native Fullscreen API only from a click, so the section fills the window (the CSS fallback);
  // the full-screen control still takes it native.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("view") !== FULLSCREEN_VIEW) return;
    const id = requestAnimationFrame(() => {
      fromLink.current = true;
      enterPresent();
    });
    return () => cancelAnimationFrame(id);
  }, [enterPresent]);
  /** Leaves presentation and native full screen; resolves when the page is back at its normal size. */
  const exitPresent = useCallback(async () => {
    setPresent(false);
    unlockOrientation();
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
    const linked = fromLink.current;
    if (linked) {
      fromLink.current = false;
      const u = new URL(window.location.href);
      u.searchParams.delete("view");
      history.replaceState(history.state, "", u.pathname + u.search + u.hash);
    }
    if (skipRestore.current) {
      skipRestore.current = false;
      return;
    }
    void leaveNativeFullscreen().then(() => (linked ? sectionRef.current?.scrollIntoView({ block: "start" }) : window.scrollTo(0, y)));
  }, [present]);

  const def = SCENES[scene];
  const subjectHref = def.callout.subject ? `${LAB_HREF}?select=${encodeURIComponent(def.callout.subject)}#workspace` : null;
  const play = () => {
    setUserCamera(false);
    setPick(null);
    if (clock.t >= def.duration - 0.05 && !clock.autoAdvance) clock.goto(scene);
    setChoice(true);
  };
  const pause = () => setChoice(false);
  const goto = (i: number) => {
    setMenu(false);
    setUserCamera(false);
    setPick(null);
    clock.goto(i);
    if (!reducedMotion) setChoice(true);
  };
  const resetView = () => {
    setUserCamera(false);
    setPick(null);
  };
  const onUserCamera = useCallback(() => {
    setUserCamera(true);
    setChoice(false);
  }, []);
  const onPick = useCallback((p: HeroPick | null) => {
    setPick(p);
    if (p) setChoice(false);
  }, []);
  const onReady = useCallback(() => setReady(true), []);
  const toggleDetails = () => {
    const open = !panelOpen;
    setDetails(open);
    if (open) setChoice(false);
  };

  /** Research Lab: leave full screen first (if any), then navigate. */
  const toLab = (e: React.MouseEvent<HTMLAnchorElement>, href = LAB_HREF) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (!present && !fullscreenElement()) return;
    e.preventDefault();
    skipRestore.current = true;
    void exitPresent().then(() => router.push(href));
  };
  /** Learn to Protect Missions: leave full screen first (if any), then scroll to the original section. */
  const toProtect = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const target = () => document.getElementById(PROTECT_ID);
    if (!target()) return;
    e.preventDefault();
    const go = () => {
      target()?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
      history.replaceState(null, "", `#${PROTECT_ID}`);
    };
    if (present || fullscreenElement()) {
      skipRestore.current = true;
      void exitPresent().then(go);
    } else go();
  };

  const picked = useMemo(() => (pick ? locatePart(pick.id) : null), [pick]);
  const pickedSystem = picked ? systemEntry(picked.system) : undefined;
  const inspection = useMemo(() => (pick ? inspectPart(pick.id) : null), [pick]);
  const t = pick && tools.id === pick.id ? tools : { id: pick?.id ?? "", isolate: false, xray: false, explode: false, frame: 0 };
  const inspect: HeroInspect | null = useMemo(
    () => (inspection ? { isolate: t.isolate, xray: t.xray, explode: t.explode && !!inspection.explode, path: inspection.path, offsets: inspection.explode?.offsets ?? new Map(), frame: t.frame } : null),
    [inspection, t.isolate, t.xray, t.explode, t.frame],
  );
  const toggleTool = (key: "isolate" | "xray" | "explode") => {
    const on = !t[key];
    // Isolating or exploding hands the camera to the visitor and frames the part.
    const frame = on && key !== "xray" ? t.frame + 1 : t.frame;
    if (frame !== t.frame) onUserCamera();
    setTools({ ...t, [key]: on, frame });
  };
  const groupOf = (g: SceneGroup) => SCENES.findIndex((s) => s.group === g);
  /** Share: the system share sheet where there is one, else copy the link. */
  const share = async () => {
    const url = shareUrl(window.location.href);
    const data = { title: SHARE_TITLE, text: SHARE_TEXT, url };
    if (typeof navigator.share === "function" && (!navigator.canShare || navigator.canShare(data))) {
      try {
        await navigator.share(data);
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    if (await copyText(url)) setShareNote("Link copied");
    else window.prompt("Copy this link", url);
  };

  return (
    <>
      <section ref={sectionRef} id={SECTION_ID} className={`${tokens.theme} ${styles.hero}`} aria-labelledby="antariksh-title" data-scene={def.id} data-present={present || undefined} data-panel={panelOpen || undefined}>
        <div className={styles.stage} data-ready={ready || undefined} data-interact={interactive || undefined}>
          <div className={styles.poster} aria-hidden="true" />
          {quality && near && (
            <AntarikshCanvas clock={clock} quality={quality} reducedMotion={reducedMotion} active={visible} userCamera={userCamera} interactive={interactive} panel={panelOpen && wide} labels={labels} pick={pick} inspect={inspect} label={labelRef} onReady={onReady} onUserCamera={onUserCamera} onPick={onPick} />
          )}
          <div className={styles.fade} data-on={fading || undefined} aria-hidden="true" />
          <div className={styles.scrim} aria-hidden="true" />

          <div className={styles.copy}>
            {/* Full screen carries the GAMYAA brand above the title (rendered only then, so the page
                itself never downloads the artwork). */}
            {present && (
              <p className={styles.brand} data-label-avoid="text">
                {/* eslint-disable-next-line @next/next/no-img-element -- small vector brand artwork at its own ratio */}
                <img src={GAMYAA_SPACE.mark} alt="" width={39} height={32} decoding="async" className={styles.brandMark} />
                {/* eslint-disable-next-line @next/next/no-img-element -- small vector brand artwork at its own ratio */}
                <img src={GAMYAA_SPACE.wordmark} alt={GAMYAA_SPACE.name} width={145} height={15} decoding="async" className={styles.brandWord} />
              </p>
            )}
            <p className={styles.eyebrow} data-label-avoid="text">
              <span>{EOI.mission}</span>
              <span className={styles.eyebrowSep} aria-hidden="true" />
              <span>Terrestrial analog research facility · India</span>
            </p>
            <h2 id="antariksh-title" className={styles.title} data-label-avoid="text">
              <span className={styles.titleLine}>Human Spaceflight Engineering &amp;</span> <span className={styles.titleLine}>Digital Twin Research Lab</span>
            </h2>
            <p className={styles.tagline} data-label-avoid="text">Design. Develop. Simulate. Validate.</p>
            <div className={styles.ctas}>
              <Link href={LAB_HREF} className={styles.primary} data-label-avoid onClick={(e) => toLab(e)} aria-label="Explore Research Lab: Human Spaceflight Engineering & Digital Twin Research Lab" data-track-event="antariksh_lab_click" data-track-placement="space_hero">
                <span>Explore Research Lab</span>
                <ArrowRight size={17} aria-hidden />
              </Link>
              <a href={`#${PROTECT_ID}`} className={styles.secondary} data-label-avoid onClick={toProtect} data-track-event="antariksh_protect_click">
                <span>Learn to Protect Missions</span>
                <ChevronUp size={17} aria-hidden />
              </a>
            </div>
          </div>

          <nav className={styles.groups} aria-label="Engineering categories" data-label-avoid>
            {GROUPS.map((g) => (
              <button key={g.id} type="button" className={styles.group} aria-current={def.group === g.id ? "true" : undefined} onClick={() => goto(groupOf(g.id))} title={g.name}>
                <span>{g.label}</span>
                <span className={styles.groupName}>{g.name}</span>
              </button>
            ))}
          </nav>

          <div className={styles.tools} data-label-avoid role="toolbar" aria-label="Viewer tools" aria-orientation="vertical">
            <button type="button" className={styles.tool} onClick={resetView} aria-label="Return the camera to the tour" title="Reset view" data-on={!userCamera || undefined}>
              <Crosshair size={17} aria-hidden />
            </button>
            <button type="button" className={styles.tool} onClick={() => setLabels((l) => !l)} aria-pressed={labels} aria-label="Hardware labels" title="Hardware labels">
              <Tag size={17} aria-hidden />
            </button>
            {coarse && !present && (
              <button type="button" className={styles.tool} onClick={() => setTouchInteract((t) => !t)} aria-pressed={touchInteract} aria-label={touchInteract ? "Stop moving the 3D view (scroll the page)" : "Move the 3D view with one finger"} title="Interact">
                <Hand size={17} aria-hidden />
              </button>
            )}
            <button type="button" className={styles.tool} onClick={toggleDetails} aria-expanded={panelOpen} aria-controls="antariksh-details" aria-label={panelOpen ? "Hide engineering details" : "Show engineering details"} title="Engineering details" data-on={panelOpen || undefined}>
              <Info size={17} aria-hidden />
            </button>
            {voiceSupported && (
              <button type="button" className={styles.tool} onClick={() => setVoice((v) => !v)} aria-pressed={voice} aria-label={voice ? "Turn narration off" : "Turn narration on"} title="Narration">
                {voice ? <Volume2 size={17} aria-hidden /> : <VolumeX size={17} aria-hidden />}
              </button>
            )}
            <button type="button" className={`${styles.tool} ${styles.toolScreen}`} onClick={present ? () => void exitPresent() : enterPresent} aria-label={present ? "Exit full screen" : "Full screen"} title={present ? "Exit full screen (Esc)" : "Full screen"}>
              {present ? <Minimize2 size={17} aria-hidden /> : <Maximize2 size={17} aria-hidden />}
            </button>
            <button type="button" className={styles.tool} onClick={() => void share()} aria-label="Share this section (opens full screen)" title="Share (opens full screen)">
              <Share2 size={17} aria-hidden />
            </button>
            <span className={styles.shareNote} role="status" data-show={shareNote ? true : undefined}>
              {shareNote}
            </span>
          </div>

          {/* The anchored hardware label (positioned by the canvas every frame; the same facts are in the panel for assistive technology). */}
          <div ref={labelRef} className={styles.callout} aria-hidden="true" data-hidden={!labels || undefined}>
            <span className={styles.calloutDot} />
            <span className={styles.calloutCard}>
              {pick && picked ? (
                <>
                  <span className={styles.calloutId}>{pickedSystem?.eoiId ?? "CRF"}</span>
                  <span className={styles.calloutText}>
                    <b>{picked.part.name}</b>
                    <span>{picked.part.dims ?? picked.part.fidelity ?? "Representative"}</span>
                  </span>
                </>
              ) : (
                <SceneLabel clock={clock} scene={scene} />
              )}
            </span>
          </div>

          <aside id="antariksh-details" className={styles.panel} data-open={panelOpen || undefined} aria-label="Engineering details" hidden={!panelOpen}>
            {pick && picked && (
              <section className={`${styles.card} ${styles.inspectCard}`} aria-labelledby="antariksh-selected">
                <div className={styles.cardHead}>
                  <span className={styles.kicker}>Selected hardware{inspection?.kind ? ` · ${inspection.kind}` : ""}</span>
                  <button type="button" className={styles.close} onClick={() => setPick(null)} aria-label="Clear the selection">
                    <X size={15} aria-hidden />
                  </button>
                </div>
                <h3 id="antariksh-selected" className={styles.cardTitle}>
                  {picked.part.name}
                </h3>
                <p className={styles.caption}>{picked.part.fn}</p>
                {inspection && (
                  <div className={styles.inspectTools} role="group" aria-label="Inspect the selected part">
                    <button type="button" className={styles.inspectBtn} aria-pressed={t.isolate} onClick={() => toggleTool("isolate")}>
                      <Focus size={14} aria-hidden /> Isolate
                    </button>
                    <button type="button" className={styles.inspectBtn} aria-pressed={t.xray} onClick={() => toggleTool("xray")}>
                      <Layers size={14} aria-hidden /> X-ray
                    </button>
                    <button type="button" className={styles.inspectBtn} aria-pressed={t.explode && !!inspection.explode} disabled={!inspection.explode} onClick={() => toggleTool("explode")} title={inspection.explode ? undefined : "This part has no sub-assembly to pull apart"}>
                      <Expand size={14} aria-hidden /> Explode
                    </button>
                  </div>
                )}
                <dl className={styles.facts}>
                  <div>
                    <dt>System</dt>
                    <dd>{pickedSystem ? `${pickedSystem.eoiId ?? pickedSystem.category} · ${pickedSystem.name}` : picked.assembly.name}</dd>
                  </div>
                  {picked.part.dims && (
                    <div>
                      <dt>Dimensions</dt>
                      <dd>{picked.part.dims}</dd>
                    </div>
                  )}
                  {inspection && (
                    <div>
                      <dt>Basis</dt>
                      <dd>
                        <span className={styles.srcTag} data-tone={SOURCE_TONE[inspection.source]}>
                          {inspection.sourceLabel}
                        </span>
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt>Geometry</dt>
                    <dd>{picked.part.fidelity ?? "Representative"}</dd>
                  </div>
                  {inspection?.model && (
                    <div>
                      <dt>Model</dt>
                      <dd className={styles.mono}>{inspection.model}</dd>
                    </div>
                  )}
                  {inspection?.material && (
                    <div>
                      <dt>Material</dt>
                      <dd>{inspection.material}</dd>
                    </div>
                  )}
                </dl>
                {inspection && inspection.specs.length > 0 && (
                  <>
                    <h4 className={styles.inspectHead}>Specifications</h4>
                    <dl className={styles.facts}>
                      {inspection.specs.map((x) => (
                        <div key={x.label}>
                          <dt>{x.label}</dt>
                          <dd>
                            {x.value}{" "}
                            <span className={styles.srcTag} data-tone={SOURCE_TONE[x.source]}>
                              {x.sourceLabel}
                            </span>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </>
                )}
                {inspection && inspection.routes.length + inspection.systems.length > 0 && (
                  <>
                    <h4 className={styles.inspectHead}>Connections</h4>
                    <ul className={styles.connList}>
                      {inspection.routes.slice(0, 4).map((r) => (
                        <li key={`${r.via}-${r.other}`}>
                          <span className={styles.connKind}>{r.kind}</span>
                          <span>
                            {r.other} <span className={styles.connVia}>· {r.via}</span>
                          </span>
                        </li>
                      ))}
                      {inspection.systems.slice(0, 3).map((x) => (
                        <li key={`${x.kind}-${x.name}`}>
                          <span className={styles.connKind}>{x.kind}</span>
                          <span>{x.name}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {inspection && inspection.refs.length > 0 && (
                  <>
                    <h4 className={styles.inspectHead}>Reference basis</h4>
                    <ul className={styles.connList}>
                      {inspection.refs.slice(0, 3).map((r) => (
                        <li key={r.id} title={r.informs}>
                          <span>{r.title}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <Link className={styles.cardLink} href={`${LAB_HREF}?select=${encodeURIComponent(pick.id)}#workspace`} onClick={(e) => toLab(e, `${LAB_HREF}?select=${encodeURIComponent(pick.id)}#workspace`)}>
                  Inspect in the Research Lab <ArrowRight size={14} aria-hidden />
                </Link>
              </section>
            )}
            <section className={`${styles.card} ${styles.sceneCard}`} aria-labelledby="antariksh-scene">
              <div className={styles.cardHead}>
                <span className={styles.kicker}>
                  Scene {def.number} · {def.group}
                </span>
                {!wide && (
                  <button type="button" className={styles.close} onClick={() => setDetails(false)} aria-label="Close engineering details">
                    <X size={15} aria-hidden />
                  </button>
                )}
              </div>
              <h3 id="antariksh-scene" className={styles.cardTitle}>
                {def.title}
              </h3>
              <p className={styles.caption}>{def.caption}</p>
              {subjectHref && (
                <Link className={styles.cardLink} href={subjectHref} onClick={(e) => toLab(e, subjectHref)}>
                  Inspect in the Research Lab <ArrowRight size={14} aria-hidden />
                </Link>
              )}
              {/* One card, three layers: the scene, its live values, then the systems in view behind a
                  disclosure (the panel used to stack three cards and hide the last on short screens). */}
              <div className={styles.cardPart} role="group" aria-labelledby="antariksh-telemetry">
                <div className={styles.cardHead}>
                  <span id="antariksh-telemetry" className={styles.kicker}>
                    Engineering values
                  </span>
                  <span className={styles.simTag}>Simulated</span>
                </div>
                <Telemetry clock={clock} scene={scene} />
              </div>
              <details className={styles.inView}>
                <summary>
                  <span id="antariksh-inview" className={styles.kicker}>
                    Systems in view
                  </span>
                  <span className={styles.inViewCount}>{def.systems.filter((slug) => systemEntry(slug)).length}</span>
                  <ChevronDown size={15} aria-hidden className={styles.inViewChevron} />
                </summary>
                <ul className={styles.systems} aria-labelledby="antariksh-inview">
                  {def.systems.map((slug) => {
                    const s = systemEntry(slug);
                    if (!s) return null;
                    return (
                      <li key={slug}>
                        <Link href={`${LAB_HREF}/projects/${slug}`} onClick={(e) => toLab(e, `${LAB_HREF}/projects/${slug}`)}>
                          <span className={styles.sysId}>{s.eoiId ?? s.category}</span>
                          <span>{s.name}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <p className={styles.honesty}>{def.honesty}</p>
              </details>
            </section>
          </aside>

          <div className={styles.dock} role="group" aria-label="Scene playback">
            <div className={styles.transport}>
              <button type="button" className={styles.dockBtn} onClick={() => goto(scene - 1)} aria-label="Previous scene">
                <SkipBack size={16} aria-hidden />
              </button>
              <button type="button" className={styles.playBtn} onClick={playing ? pause : play} aria-label={playing ? "Pause the tour" : userCamera || pick ? "Resume the tour" : "Play the tour"}>
                {playing ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />}
              </button>
              <button type="button" className={styles.dockBtn} onClick={() => goto(scene + 1)} aria-label="Next scene">
                <SkipForward size={16} aria-hidden />
              </button>
            </div>
            <ol className={styles.timeline} aria-label="Scenes">
              {SCENES.map((s, i) => (
                <li key={s.id}>
                  <button type="button" onClick={() => goto(i)} aria-current={i === scene ? "step" : undefined} aria-label={`Scene ${s.number}: ${s.title}`} title={`${s.number} · ${s.title}`} className={styles.seg} data-done={i < scene || undefined}>
                    <span className={styles.segTrack} aria-hidden="true">
                      {i === scene && (
                        <span
                          className={styles.segFill}
                          style={{
                            animationDuration: `${s.duration}s`,
                            animationPlayState: playing && visible && !reducedMotion ? "running" : "paused",
                          }}
                          key={`${scene}-${s.id}`}
                        />
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <div className={styles.now} aria-live="polite">
              <span className={styles.nowNo}>
                {def.number}
                <span aria-hidden="true">/{String(SCENES.length).padStart(2, "0")}</span>
              </span>
              <span className={styles.nowTitle}>{def.title}</span>
            </div>
            <div className={styles.menuWrap}>
              <button type="button" className={styles.dockBtn} onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-controls="antariksh-scenes" aria-label="All scenes">
                <ListOrdered size={16} aria-hidden />
              </button>
              {menu && (
                <ul id="antariksh-scenes" className={styles.menu} aria-label="All scenes">
                  {SCENES.map((s, i) => (
                    <li key={s.id}>
                      <button type="button" onClick={() => goto(i)} aria-current={i === scene ? "step" : undefined}>
                        <span className={styles.menuNo}>{s.number}</span>
                        <span className={styles.menuTitle}>{s.title}</span>
                        <span className={styles.menuGroup}>{s.group}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <p className={styles.micro}>
            Simulated data · Representative configurations, not official geometry ·{" "}
            {userCamera
              ? "Free camera: press play to resume the tour"
              : coarse
                ? interactive
                  ? "Drag to turn · pinch to zoom · tap hardware"
                  : "Swipe sideways to turn · pinch to zoom · tap hardware"
                : interactive
                  ? "Drag to turn · scroll to zoom · right-drag to pan"
                  : "Drag to turn · Ctrl/⌘ + scroll to zoom · click hardware"}
          </p>
          <p className={styles.sr} aria-live="polite">{`Scene ${def.number} of ${SCENES.length}: ${def.title}. ${def.caption}`}</p>
        </div>

        <div className={styles.brief}>
          <p className={styles.lede}>An advanced engineering research and simulation platform for representative spacecraft systems, space station modules, human spaceflight operations, robotics, mission control, hardware-software integration and engineering validation.</p>
          <ul className={styles.positioning} aria-label="Technology positioning">
            {POSITIONING.map((p) => (
              <li key={p.label} data-state={p.state.split(" ")[0].toLowerCase()}>
                <span>{p.label}</span>
                <em>{p.state}</em>
              </li>
            ))}
          </ul>
          <p className={styles.disclaimer}>
            Independent engineering demonstrator by EV.ENGINEER, based on the public Expression of Interest {EOI.reference} ({EOI.date}). Not affiliated with, endorsed by or selected by any government agency. Representative configurations; not official geometry. Nothing shown is physically
            validated.
            {noWebGL ? " This browser has no WebGL, so a still image stands in for the 3D scene." : ""}
          </p>
        </div>
      </section>
      {present && spacer > 0 && <div aria-hidden="true" style={{ height: spacer }} />}
    </>
  );
}
