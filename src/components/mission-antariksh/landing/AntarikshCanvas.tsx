"use client";
// The WebGL canvas of the flagship cinematic. Loaded lazily, in the browser only. The director
// advances the shared clock, drives joints from the engineering models and flies the camera along
// each scene's shot; when paused, the visitor can turn the view (sideways drag; pinch or Ctrl/⌘ +
// wheel to zoom), while a vertical drag still scrolls the page. Rendering stops entirely while the
// section is off screen. Quality tiers follow the measured device (stage.tsx).
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei/core/OrbitControls";
import { Plane, SRGBColorSpace, Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { DriverBank, FACILITY_OFFSET, Facility, HangarBackground, HangarLighting, LibraryProvider } from "../three/scene";
import { OrbitalScene } from "../three/OrbitalScene";
import { DEFAULT_VIEW, LibraryContext, type ViewState } from "../three/AssemblyView";
import { Cell, setInfoAutoReset, setLocalClipping, setTouchAction } from "../three/mutate";
import { Apron, Effects, ToneMapper } from "../three/stage";
import { ROOF_CUTAWAY, SCENES, driversAt } from "./cinematic";
import type { CinematicClock } from "./clock";

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** Narrow (portrait) frames pull the camera back so the shot's subject still fits across. */
export const framingScale = (aspect: number) => (aspect >= 1.25 ? 1 : Math.pow(1.25 / aspect, 0.62));

function Director({ clock, bank, approach, blackout, reducedMotion, controls }: { clock: CinematicClock; bank: DriverBank; approach: Cell; blackout: Cell; reducedMotion: boolean; controls: React.RefObject<OrbitControlsImpl | null> }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const tmp = useMemo(() => ({ p: new Vector3(), q: new Vector3(), a: new Vector3(), b: new Vector3() }), []);
  useFrame((_, dt) => {
    if (!reducedMotion) clock.advance(dt);
    const s = SCENES[clock.scene];
    const u = reducedMotion ? 0.35 : ease(Math.min(1, clock.t / s.duration));
    const drivers = driversAt(s.id, reducedMotion ? s.duration * 0.6 : clock.t, s.duration);
    for (const [id, values] of Object.entries(drivers)) {
      if (id === "orbit") approach.set(values.approach);
      else bank.set(id, values);
    }
    blackout.set(drivers.facility?.blackout ?? 0);
    if (!clock.playing && !reducedMotion) return;
    tmp.a.set(...s.from.target);
    tmp.b.set(...s.to.target);
    tmp.q.lerpVectors(tmp.a, tmp.b, u);
    tmp.a.set(...s.from.pos);
    tmp.b.set(...s.to.pos);
    tmp.p.lerpVectors(tmp.a, tmp.b, u);
    // Keep the shot's direction, scale its distance for narrow frames.
    const k = framingScale(size.width / Math.max(1, size.height));
    if (k !== 1) tmp.p.sub(tmp.q).multiplyScalar(k).add(tmp.q);
    camera.position.copy(tmp.p);
    camera.lookAt(tmp.q);
    controls.current?.target.copy(tmp.q);
  });
  return null;
}

/**
 * Composition around the copy: in portrait frames the title and buttons cover the lower part, so
 * the image centre moves up; in wide frames they sit on the left, so the subject moves right.
 */
function Framing() {
  const camera = useThree((s) => s.camera);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const aspect = width / Math.max(1, height);
    if (aspect < 0.9) camera.setViewOffset(width, height, 0, height * 0.17, width, height);
    else if (aspect > 1.2) camera.setViewOffset(width, height, -width * 0.15, height * 0.03, width, height);
    else camera.setViewOffset(width, height, 0, height * 0.1, width, height);
    invalidate();
    return () => camera.clearViewOffset();
  }, [camera, width, height, invalidate]);
  return null;
}

/** Cuts away a box of the facility (facility frame) so interiors show; removed when the scene ends. */
function SectionBox({ box }: { box?: { min: [number, number, number]; max: [number, number, number] } }) {
  const lib = useContext(LibraryContext);
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!lib || !box) return;
    const [ox, , oz] = FACILITY_OFFSET;
    const [x0, y0, z0] = box.min;
    const [x1, y1, z1] = box.max;
    // Each plane's negative side is one face's inside; the box is their intersection.
    const planes = [
      new Plane(new Vector3(-1, 0, 0), x0 + ox),
      new Plane(new Vector3(1, 0, 0), -(x1 + ox)),
      new Plane(new Vector3(0, -1, 0), y0),
      new Plane(new Vector3(0, 1, 0), -y1),
      new Plane(new Vector3(0, 0, -1), z0 + oz),
      new Plane(new Vector3(0, 0, 1), -(z1 + oz)),
    ];
    setLocalClipping(gl, true);
    lib.setSection(planes);
    invalidate();
    return () => {
      lib.setSection(null);
      setLocalClipping(gl, false);
    };
  }, [lib, gl, box, invalidate]);
  return null;
}

/** A page-friendly pointer: one finger or a plain wheel scrolls the page; sideways drag turns. */
function PageFriendlyControls({ controls, enabled }: { controls: React.RefObject<OrbitControlsImpl | null>; enabled: boolean }) {
  useEffect(() => {
    const c = controls.current;
    const el = c?.domElement as HTMLElement | undefined;
    if (!el) return;
    setTouchAction(el, "pan-y");
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) e.stopImmediatePropagation();
    };
    el.addEventListener("wheel", wheel, { capture: true });
    return () => el.removeEventListener("wheel", wheel, { capture: true });
  }, [controls]);
  return <OrbitControls ref={controls} enabled={enabled} enablePan={false} enableDamping dampingFactor={0.1} rotateSpeed={0.55} zoomSpeed={0.6} minDistance={2} maxDistance={180} />;
}

function Adaptive() {
  const setDpr = useThree((s) => s.setDpr);
  const stats = useRef({ frames: 0, time: 0, done: false });
  useFrame((_, dt) => {
    const s = stats.current;
    if (s.done) return;
    s.frames += 1;
    if (s.frames <= 30) return;
    s.time += dt;
    if (s.frames >= 120) {
      s.done = true;
      if (s.time / 90 > 1 / 40) setDpr(1);
    }
  });
  return null;
}

/** Read-only renderer counters and a frame-time probe for performance checks (development, or ?twin-debug). */
function DebugInfo() {
  const gl = useThree((s) => s.gl);
  const frames = useRef<number[]>([]);
  const last = useRef({ calls: 0, triangles: 0 });
  useEffect(() => {
    setInfoAutoReset(gl.info, false);
    return () => setInfoAutoReset(gl.info, true);
  }, [gl]);
  useFrame((_, dt) => {
    const f = frames.current;
    f.push(dt);
    if (f.length > 240) f.shift();
    // Totals of the previous frame (every pass), then start counting this one.
    last.current = { calls: gl.info.render.calls, triangles: gl.info.render.triangles };
    gl.info.reset();
  });
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && !window.location.search.includes("twin-debug")) return;
    const w = window as Window & { __antariksh?: { info: () => Record<string, number> } };
    w.__antariksh = {
      info: () => {
        const f = [...frames.current].sort((a, b) => a - b);
        const mean = f.reduce((s, x) => s + x, 0) / Math.max(1, f.length);
        return {
          calls: last.current.calls,
          triangles: last.current.triangles,
          geometries: gl.info.memory.geometries,
          textures: gl.info.memory.textures,
          programs: gl.info.programs?.length ?? 0,
          fps: mean > 0 ? Math.round(10 / mean) / 10 : 0,
          p95FrameMs: f.length ? Math.round(f[Math.floor(f.length * 0.95)] * 10000) / 10 : 0,
          dpr: gl.getPixelRatio(),
        };
      },
    };
    return () => {
      delete w.__antariksh;
    };
  }, [gl]);
  return null;
}

export default function AntarikshCanvas({ clock, quality, reducedMotion, active, onReady }: { clock: CinematicClock; quality: "high" | "low"; reducedMotion: boolean; active: boolean; onReady: () => void }) {
  const [bank] = useState(() => new DriverBank());
  const [approach] = useState(() => new Cell(40));
  const [blackout] = useState(() => new Cell(0));
  const [scene, setScene] = useState(clock.scene);
  const [playing, setPlaying] = useState(clock.playing);
  const controls = useRef<OrbitControlsImpl>(null);
  useEffect(() => clock.onScene(setScene), [clock]);
  useEffect(() => {
    const id = window.setInterval(() => setPlaying(clock.playing), 300);
    return () => window.clearInterval(id);
  }, [clock]);
  const def = SCENES[scene];
  const high = quality === "high";
  const view: ViewState = useMemo(() => ({ ...DEFAULT_VIEW, ...(def.xray ? { xray: true, showInternal: true } : {}), ...(def.section ? { showInternal: true } : {}), ...(def.cutaway ? { skip: new Set(ROOF_CUTAWAY) } : {}) }), [def.xray, def.section, def.cutaway]);
  // Touch devices keep shadows and tone mapping but skip ambient occlusion and MSAA (battery, heat).
  const touch = useMemo(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches, []);
  return (
    <Canvas
      frameloop={active ? (playing ? "always" : "demand") : "never"}
      shadows={high}
      dpr={high ? [1, 1.75] : 1}
      gl={{ antialias: !high, alpha: false, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 36, near: 0.1, far: 12000, position: [26, 9, 34] }}
      onCreated={({ gl }) => {
        gl.outputColorSpace = SRGBColorSpace;
        gl.setClearColor("#0b1017", 1);
        onReady();
      }}
      aria-hidden="true"
    >
      <ToneMapper post={high} exposure={high ? 1 : 1.05} />
      <LibraryProvider shadows={high}>
        {def.env === "orbit" ? (
          <OrbitalScene approach={approach} playing={playing && !reducedMotion} />
        ) : (
          <>
            <HangarBackground />
            <HangarLighting blackout={blackout} shadows={high} />
            <Apron />
            <Facility bank={bank} state={view} />
            <SectionBox box={def.section} />
          </>
        )}
      </LibraryProvider>
      <Director clock={clock} bank={bank} approach={approach} blackout={blackout} reducedMotion={reducedMotion} controls={controls} />
      <Framing />
      <PageFriendlyControls controls={controls} enabled={!playing} />
      {high && <Effects ao={!touch} aoRadius={def.env === "orbit" ? 3 : 1.6} intensity={def.env === "orbit" ? 1.2 : 2.2} />}
      {high && <Adaptive />}
      <DebugInfo />
    </Canvas>
  );
}
