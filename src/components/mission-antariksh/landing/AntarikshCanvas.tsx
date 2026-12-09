"use client";
// The WebGL canvas of the flagship cinematic. Loaded lazily, in the browser only, and kept mounted
// for the life of the section (scene changes never remount it).
//
// Stability (R2 flicker review, docs/mission-antariksh/R2-RENDERING-REPORT.md):
// - Both worlds stay mounted once needed: the facility always, the orbital context from scene 5
//   on (one scene ahead, so its Earth imagery is decoded before it is shown). A world change only
//   toggles visibility, environment, fog and the depth range; nothing is rebuilt.
// - Within the facility the tour cuts between shots under a brief dim (DimOverlay, 82 % at most);
//   a change of world moves the camera only once React shows the new world.
// - Depth range per world (facility 0.1–900 m, orbit 0.5–12 000 m) keeps depth precision.
// - The anchored label is positioned from the frame loop by writing its transform; React never
//   re-renders per frame. Pixel ratio adapts with hysteresis and settles (no oscillation).
//
// Interaction: the director flies the camera while the tour plays. The first real camera change by
// the visitor (a drag beyond 5 px, a pinch, a modifier wheel) hands the camera over and pauses the
// tour; play resumes it with a smooth flight back into the shot. Clicking a part selects it.
import { memo, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei/core/OrbitControls";
import { Box3, Color, Euler, Fog, Plane, PlaneGeometry, SRGBColorSpace, ShaderMaterial, Sphere, Vector3, type Mesh, type PerspectiveCamera, type Scene, type Texture, type WebGLRenderTarget } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { DriverBank, FACILITY_OFFSET, Facility, HangarLighting, LibraryProvider, makeStudioEnvironment } from "../three/scene";
import { OrbitalScene, STATION_ROT } from "../three/OrbitalScene";
import type { FinishOverrides } from "../three/library";
import { DEFAULT_VIEW, ExplodeContext, ExplodeOffsetsContext, LibraryContext, type ViewState } from "../three/AssemblyView";
import { Cell, setBackground, setEnvironmentIntensity, setFov, setInfoAutoReset, setLocalClipping, setTouchAction, setUniform, setVisible } from "../three/mutate";
import { Apron, Effects, ToneMapper, makeHangarEnvironment } from "../three/stage";
import { TwinProbe } from "../three/probe";
import { HALL_BOUNDS, SCENES, driversAt, type V3 } from "./cinematic";
import { HangarSet } from "./HangarSet";
import { SET_HIDES } from "./hallSet";
import { EXPLODE_SPREAD } from "@/lib/mission-antariksh/hardware/inspect";
import type { CinematicClock } from "./clock";

/** In-shot camera drift. Smoothstep peaks at 1.5× the average speed (a cubic ease peaked at 3×, and
 *  thin rails, trusses and floor joints strobed during that mid-shot rush). Same paths and timings. */
const ease = (x: number) => x * x * (3 - 2 * x);
const smooth = (x: number) => x * x * (3 - 2 * x);

/** Narrow (portrait) frames pull the camera back so the shot's subject still fits across. */
export const framingScale = (aspect: number) => (aspect >= 1.25 ? 1 : Math.pow(1.25 / aspect, 0.62));

/** The camera's lens (vertical field of view, degrees) where nothing constrains it. */
const BASE_FOV = 36;
const MAX_FOV = 78;
/** The hall's fit-out: partitions and tanks in the same light insulated panels as the walls. */
const HALL_FINISHES: FinishOverrides = {
  cladding: { surfaceOf: "wall-panel", color: "#d9dde2", metalness: 0.06, roughness: 0.64 },
  // The water volume fills the tank exactly: its back faces lay on the tank's inner walls and floor
  // and z-fought with them (blocks flickering under the water). The tour only looks in from above.
  water: { side: "front" },
};
/** Facility parts the hero's closed hall replaces (cutaway walls, exterior apron). */
const HALL_SKIP = new Set(SET_HIDES);

/**
 * How far along the ray from `q` (inside the box) towards `p` the camera may go and stay inside:
 * 1 when `p` is inside, less when the pull-back would leave the room.
 */
export function insideFraction(q: Vector3, p: Vector3, min: readonly number[], max: readonly number[]): number {
  let t = 1;
  const d = [p.x - q.x, p.y - q.y, p.z - q.z];
  const o = [q.x, q.y, q.z];
  for (let i = 0; i < 3; i++) {
    if (d[i] > 1e-9 && o[i] + d[i] > max[i]) t = Math.min(t, (max[i] - o[i]) / d[i]);
    else if (d[i] < -1e-9 && o[i] + d[i] < min[i]) t = Math.min(t, (min[i] - o[i]) / d[i]);
  }
  return Math.max(0.05, t);
}

/** A selected part: its ID, and the world point where it was picked (the label's anchor). */
export interface HeroPick {
  id: string;
  point: V3;
}

/** The inspector's view of the picked part (H5): isolate, x-ray, explode and camera framing. */
export interface HeroInspect {
  isolate: boolean;
  xray: boolean;
  explode: boolean;
  /** Ancestors of the picked part (ghosted while it is isolated). */
  path: readonly string[];
  /** Explode offsets of the nearest multi-part assembly (empty when it has none). */
  offsets: ReadonlyMap<string, V3>;
  /** Bumped to fly the camera to the picked part. */
  frame: number;
}

const NO_OFFSETS: ReadonlyMap<string, V3> = new Map();

/** The hero's explode factor; `step` eases it toward a target and says whether it is still moving. */
class HeroExplode {
  current = { k: 0 };
  step(target: number, dt: number) {
    const k = this.current.k;
    if (Math.abs(k - target) < 1e-3) {
      this.current.k = target;
      return false;
    }
    this.current.k = k + (target - k) * Math.min(1, Math.min(dt, 0.05) * 7);
    return true;
  }
}

/** Eases the explode factor; renders on demand while it moves. */
function ExplodeEaser({ ex, target }: { ex: HeroExplode; target: number }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [target, invalidate]);
  useFrame((_, dt) => {
    if (ex.step(target, dt)) invalidate();
  });
  return null;
}

/** Debug hook (development, or `?twin-debug`): pick a part by ID, as a click would. */
function DebugPick({ onPick }: { onPick: (p: HeroPick | null) => void }) {
  const scene = useThree((s) => s.scene);
  const report = useRef(onPick);
  useEffect(() => {
    report.current = onPick;
  }, [onPick]);
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && !window.location.search.includes("twin-debug")) return;
    const w = window as Window & { __antarikshPick?: (id: string | null) => boolean };
    w.__antarikshPick = (id) => {
      if (!id) {
        report.current(null);
        return true;
      }
      const o = scene.getObjectByName(id);
      if (!o) return false;
      const c = new Box3().setFromObject(o).getCenter(new Vector3());
      report.current({ id, point: [c.x, c.y, c.z] });
      return true;
    };
    return () => {
      delete w.__antarikshPick;
    };
  }, [scene]);
  return null;
}

/** Flies the camera to frame the picked part when `nonce` changes (the visitor has the camera). */
function PartFramer({ id, nonce, spread, controls }: { id: string | null; nonce: number; spread: number; controls: React.RefObject<OrbitControlsImpl | null> }) {
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  const fly = useRef<{ t: number; fromP: Vector3; fromQ: Vector3; toP: Vector3; toQ: Vector3 } | null>(null);
  useEffect(() => {
    if (!id || !nonce) return;
    const obj = scene.getObjectByName(id);
    const c = controls.current;
    if (!obj || !c) return;
    const sphere = new Box3().setFromObject(obj).getBoundingSphere(new Sphere());
    if (!Number.isFinite(sphere.radius) || sphere.radius <= 0) return;
    const dir = camera.position.clone().sub(c.target);
    if (dir.lengthSq() < 1e-6) dir.set(1, 0.6, 1);
    const cam = camera as PerspectiveCamera;
    const v = ((cam.fov ?? 36) * Math.PI) / 360;
    // Fit the narrower of the two fields of view (portrait phones are width-limited).
    const half = Math.min(v, Math.atan(Math.tan(v) * (cam.aspect || 1)));
    // An exploded assembly grows by its spread on every side: frame the grown sphere.
    const dist = Math.max(0.6, (sphere.radius * (1 + 2 * spread) * 1.25) / Math.sin(half));
    fly.current = { t: 0, fromP: camera.position.clone(), fromQ: c.target.clone(), toQ: sphere.center.clone(), toP: sphere.center.clone().add(dir.normalize().multiplyScalar(dist)) };
    invalidate();
  }, [id, nonce, spread, scene, camera, controls, invalidate]);
  useFrame((_, dt) => {
    const f = fly.current;
    const c = controls.current;
    if (!f || !c) return;
    f.t = Math.min(1, f.t + Math.min(dt, 0.05) / 0.9);
    const u = smooth(f.t);
    camera.position.lerpVectors(f.fromP, f.toP, u);
    c.target.lerpVectors(f.fromQ, f.toQ, u);
    c.update();
    if (f.t >= 1) fly.current = null;
    invalidate();
  });
  return null;
}

const stationRot = new Euler(...STATION_ROT);

/** World position of a scene's label anchor (orbit anchors are in the station frame). */
export function calloutWorld(sceneIndex: number, out: Vector3) {
  const s = SCENES[sceneIndex];
  out.set(...s.callout.at);
  if (s.env === "orbit") out.applyEuler(stationRot);
  return out;
}

interface DirectorProps {
  clock: CinematicClock;
  bank: DriverBank;
  approach: Cell;
  blackout: Cell;
  reducedMotion: boolean;
  controls: React.RefObject<OrbitControlsImpl | null>;
  userCamera: boolean;
  /** The world React has mounted and shows (it follows the clock by one render). */
  world: "orbit" | "facility";
  /** Dim level 0–1 for cuts inside the hall, read by DimOverlay. */
  dim: Cell;
}

/** Scene changes inside the hall cut under a brief dim. The interior shots sit in different bays and
 *  rooms: the 1.6 s flight between them crossed walls, modules and the crane bridge and swept up to
 *  half the frame per frame. Playing, the dim rises over the last DIM_OUT s of the shot; a jump
 *  holds the last pose while it rises. Then it falls as the new shot plays. */
const DIM_OUT = 0.35;
const DIM_IN = 0.5;
/** As deep as the stage's world-change fade (82 %), never a black flash. */
const DIM_MAX = 0.82;

function Director({ clock, bank, approach, blackout, reducedMotion, controls, userCamera, world, dim }: DirectorProps) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const tmp = useMemo(() => ({ p: new Vector3(), q: new Vector3(), a: new Vector3(), b: new Vector3(), fromP: new Vector3(), fromQ: new Vector3() }), []);
  const state = useRef({ scene: -1, env: "", blend: 1, user: false, fromFov: BASE_FOV, hold: false, dim: 0 });
  useFrame((_, dt) => {
    if (!reducedMotion) clock.advance(dt);
    const s = SCENES[clock.scene];
    const st = state.current;
    const step = Math.min(dt, 0.05);
    const drivers = driversAt(s.id, reducedMotion ? s.duration * 0.6 : clock.t, s.duration);
    for (const [id, values] of Object.entries(drivers)) {
      if (id === "orbit") approach.set(values.approach);
      else bank.set(id, values);
    }
    blackout.set(drivers.facility?.blackout ?? 0);
    // A change of world moves the camera only once React shows the new world (visibility, fog,
    // depth range); before, one frame drew the hall from the orbit camera (a wall flashed by).
    if (s.env !== world) {
      invalidate();
      return;
    }
    const c = controls.current;
    // A new scene, or the tour taking the camera back: fly from wherever the camera is now.
    const resumed = st.user && !userCamera;
    if (clock.scene !== st.scene || resumed) {
      const cut = st.scene === -1 || st.env !== s.env || reducedMotion;
      const dip = !cut && !resumed && !userCamera && s.env === "facility";
      // A new world fades in frame by frame: the swap can stall the main thread longer than the
      // stage's CSS fade lasts (1 s seen under load), and the hall then popped in at full brightness.
      if (st.scene !== -1 && st.env !== s.env) st.dim = Math.max(st.dim, 0.8);
      st.scene = clock.scene;
      st.env = s.env;
      st.blend = cut || dip ? 1 : 0;
      st.hold = dip && st.dim < 1;
      tmp.fromP.copy(camera.position);
      st.fromFov = (camera as PerspectiveCamera).fov;
      if (c) tmp.fromQ.copy(c.target);
      else camera.getWorldDirection(tmp.fromQ).multiplyScalar(20).add(camera.position);
    }
    st.user = userCamera;
    const next = SCENES[(clock.scene + 1) % SCENES.length];
    const tail = s.duration - clock.t;
    if (st.hold) {
      st.dim = Math.min(1, st.dim + step / DIM_OUT);
      if (st.dim >= 1) st.hold = false;
    } else if (clock.playing && clock.autoAdvance && !userCamera && !reducedMotion && s.env === "facility" && next.env === "facility" && tail < DIM_OUT) {
      st.dim = Math.max(st.dim, 1 - tail / DIM_OUT);
    } else {
      st.dim = Math.max(0, st.dim - step / DIM_IN);
    }
    dim.set(st.dim);
    if (st.dim > 0) invalidate();
    if (userCamera || st.hold) return;
    const u = reducedMotion ? 0.35 : ease(Math.min(1, clock.t / s.duration));
    // The hero tours the closed hall from inside: facility scenes fly their interior shot.
    const shot = s.interior ?? s;
    tmp.a.set(...shot.from.target);
    tmp.b.set(...shot.to.target);
    tmp.q.lerpVectors(tmp.a, tmp.b, u);
    tmp.a.set(...shot.from.pos);
    tmp.b.set(...shot.to.pos);
    tmp.p.lerpVectors(tmp.a, tmp.b, u);
    // Keep the shot's direction, scale its distance for narrow frames.
    const k = framingScale(size.width / Math.max(1, size.height));
    if (k !== 1) tmp.p.sub(tmp.q).multiplyScalar(k).add(tmp.q);
    // Indoors the pull-back stops at the walls (or the room's); a wider lens keeps the framing.
    const lens = s.interior?.fov ?? BASE_FOV;
    let fov = lens;
    if (s.env === "facility") {
      const box = s.interior?.bounds ?? HALL_BOUNDS;
      const f = insideFraction(tmp.q, tmp.p, [box.min[0] + FACILITY_OFFSET[0], box.min[1], box.min[2] + FACILITY_OFFSET[2]], [box.max[0] + FACILITY_OFFSET[0], box.max[1], box.max[2] + FACILITY_OFFSET[2]]);
      if (f < 1) {
        tmp.p.sub(tmp.q).multiplyScalar(f).add(tmp.q);
        fov = Math.min(MAX_FOV, (2 * Math.atan(Math.tan((lens * Math.PI) / 360) / f) * 180) / Math.PI);
      }
    }
    if (st.blend < 1) {
      st.blend = Math.min(1, st.blend + Math.min(dt, 0.05) / 1.6);
      const b = smooth(st.blend);
      tmp.p.lerpVectors(tmp.fromP, tmp.p, b);
      tmp.q.lerpVectors(tmp.fromQ, tmp.q, b);
      fov = st.fromFov + (fov - st.fromFov) * b;
      // While paused the canvas renders on demand: keep frames coming until the flight lands.
      invalidate();
    }
    setFov(camera, fov);
    camera.position.copy(tmp.p);
    camera.lookAt(tmp.q);
    c?.target.copy(tmp.q);
  });
  return null;
}

const noRaycast = () => null;

/** The cut dim: one full-frame quad drawn last, present only while the dim is above zero. */
function DimOverlay({ level }: { level: Cell }) {
  const mesh = useRef<Mesh>(null);
  const [geometry] = useState(() => new PlaneGeometry(2, 2));
  const [material] = useState(
    () =>
      new ShaderMaterial({
        uniforms: { uAlpha: { value: 0 } },
        vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: "uniform float uAlpha; void main() { gl_FragColor = vec4(vec3(0.0015), uAlpha); }",
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  useFrame(() => {
    const a = DIM_MAX * smooth(level.current);
    setUniform(material, "uAlpha", a);
    if (mesh.current) setVisible(mesh.current, a > 0.002);
  });
  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={10000} raycast={noRaycast} visible={false} />;
}

/**
 * Composition around the overlays: in portrait frames the title sits at the top and the dock at
 * the bottom, so the image centre stays mid-frame; in wide frames the copy sits on the left and
 * (when open) the engineering panel on the right, so the subject moves into the free middle.
 */
function Framing({ panel }: { panel: boolean }) {
  const camera = useThree((s) => s.camera);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const aspect = width / Math.max(1, height);
    if (aspect < 0.9) camera.setViewOffset(width, height, 0, height * 0.02, width, height);
    else if (aspect > 1.2) camera.setViewOffset(width, height, -width * (panel ? 0.06 : 0.12), height * 0.02, width, height);
    else camera.setViewOffset(width, height, 0, height * 0.04, width, height);
    invalidate();
    return () => camera.clearViewOffset();
  }, [camera, width, height, invalidate, panel]);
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

/**
 * Environment, background, fog and depth range for the world on show. Both reflection maps are
 * built once (the orbital one on first need) and swapped, never rebuilt.
 */
function WorldEnvironment({ env }: { env: "facility" | "orbit" }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const invalidate = useThree((s) => s.invalidate);
  const maps = useRef<{ hangar?: WebGLRenderTarget<Texture>; studio?: WebGLRenderTarget<Texture> }>({});
  // Indoors: a light haze gives the 72 m hall its depth (HangarSet darkens it for blackout).
  const fog = useMemo(() => new Fog("#5d6672", 30, 230), []);
  const bg = useMemo(() => ({ facility: new Color("#080808"), orbit: new Color("#000000") }), []);
  useEffect(() => {
    const m = maps.current;
    if (env === "facility") m.hangar ??= makeHangarEnvironment(gl);
    else m.studio ??= makeStudioEnvironment(gl);
    const rt = env === "facility" ? m.hangar : m.studio;
    applyWorld(scene, camera, rt!.texture, bg[env], env === "facility" ? fog : null, env === "facility" ? [0.1, 900] : [0.5, 12000]);
    if (env === "orbit") setEnvironmentIntensity(scene, 0.35);
    invalidate();
  }, [env, gl, scene, camera, fog, bg, invalidate]);
  useEffect(
    () => () => {
      maps.current.hangar?.dispose();
      maps.current.studio?.dispose();
    },
    [],
  );
  return null;
}

function applyWorld(scene: Scene, camera: PerspectiveCamera, env: Texture, background: Color, fog: Fog | null, depth: [number, number]) {
  scene.environment = env;
  scene.fog = fog;
  setBackground(scene, background);
  camera.near = depth[0];
  camera.far = depth[1];
  camera.updateProjectionMatrix();
}

/**
 * Page-friendly pointer handling. Outside interactive mode one finger scrolls the page vertically
 * and a plain wheel scrolls the page; a sideways drag, a pinch or Ctrl/⌘ + wheel move the camera.
 * In interactive mode (full screen, or the visitor's "Interact" toggle) every gesture reaches the
 * camera and the page does not scroll behind it. The first real camera change is reported once.
 */
function PageFriendlyControls({ controls, interactive, onUserCamera }: { controls: React.RefObject<OrbitControlsImpl | null>; interactive: boolean; onUserCamera: () => void }) {
  const report = useRef(onUserCamera);
  useEffect(() => {
    report.current = onUserCamera;
  }, [onUserCamera]);
  useEffect(() => {
    const c = controls.current;
    const el = c?.domElement as HTMLElement | undefined;
    if (!el) return;
    setTouchAction(el, interactive ? "none" : "pan-y");
    let down: { x: number; y: number } | null = null;
    const pointers = new Set<number>();
    const onDown = (e: PointerEvent) => {
      pointers.add(e.pointerId);
      down = { x: e.clientX, y: e.clientY };
      if (pointers.size > 1) report.current();
    };
    const onMove = (e: PointerEvent) => {
      if (!down || !pointers.has(e.pointerId)) return;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) {
        down = null;
        report.current();
      }
    };
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size === 0) down = null;
    };
    const wheel = (e: WheelEvent) => {
      if (!interactive && !e.ctrlKey && !e.metaKey) {
        e.stopImmediatePropagation();
        return;
      }
      if (interactive) e.preventDefault();
      report.current();
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("wheel", wheel, { capture: true, passive: false });
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("wheel", wheel, { capture: true });
    };
  }, [controls, interactive]);
  return <OrbitControls ref={controls} enablePan={interactive} screenSpacePanning enableDamping dampingFactor={0.1} rotateSpeed={0.55} zoomSpeed={0.6} minDistance={2} maxDistance={220} />;
}

/**
 * Pixel ratio with hysteresis: after a warm-up, step down 0.25 when two consecutive windows run
 * below 45 fps, step up when four run above 58; after the third change the ratio is fixed, so it
 * never oscillates. At ratio 1, a further slow window switches the post chain to economy (no AO;
 * multisampling stays, so edges do not suddenly start to crawl).
 * The ceiling is the screen's own ratio (capped at `max`): a 1× screen is never rendered above 1×.
 */
function Adaptive({ max, onEconomy }: { max: number; onEconomy: () => void }) {
  const setDpr = useThree((s) => s.setDpr);
  const ceiling = useThree((s) => Math.max(1, Math.min(max, s.viewport.initialDpr)));
  const st = useRef({ frames: 0, time: 0, low: 0, high: 0, dpr: 0, changes: 0, economy: false });
  useFrame((_, dt) => {
    const s = st.current;
    if (s.dpr === 0) s.dpr = ceiling;
    if (s.changes >= 3 && s.economy) return;
    s.frames += 1;
    if (s.frames <= 45) return; // warm-up: shader compilation, first uploads
    s.time += Math.min(dt, 0.25);
    if (s.frames % 60 !== 0) return;
    const fps = 60 / s.time;
    s.time = 0;
    if (fps < 45) {
      s.low += 1;
      s.high = 0;
    } else if (fps > 58) {
      s.high += 1;
      s.low = 0;
    } else {
      s.low = 0;
      s.high = 0;
    }
    if (s.low >= 2) {
      s.low = 0;
      if (s.dpr > 1 && s.changes < 3) {
        s.dpr = Math.max(1, s.dpr - 0.25);
        s.changes += 1;
        setDpr(s.dpr);
      } else if (!s.economy) {
        s.economy = true;
        onEconomy();
      }
    } else if (s.high >= 4 && s.dpr < ceiling && s.changes < 3) {
      s.high = 0;
      s.dpr = Math.min(ceiling, s.dpr + 0.25);
      s.changes += 1;
      setDpr(s.dpr);
    }
  });
  return null;
}

/** Positions the anchored label every frame (no React state); hides it behind the camera or off-frame. */
function LabelProjector({ anchor, label, enabled, reserveRight }: { anchor: React.RefObject<Vector3 | null>; label: React.RefObject<HTMLElement | null>; enabled: boolean; /** Pixels on the right covered by the open panel. */ reserveRight: number }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const v = useMemo(() => new Vector3(), []);
  const dir = useMemo(() => new Vector3(), []);
  const avoid = useRef<{ at: number; rects: Box[] }>({ at: -Infinity, rects: [] });
  useFrame(() => {
    const el = label.current;
    const a = anchor.current;
    if (!el) return;
    if (!enabled || !a) {
      placeLabel(el, 0, 0, false, false, 0);
      return;
    }
    camera.getWorldDirection(dir);
    const ahead = v.copy(a).sub(camera.position).dot(dir) > 0;
    v.copy(a).project(camera);
    const x = ((v.x + 1) / 2) * size.width;
    const y = ((1 - v.y) / 2) * size.height;
    const inside = ahead && x > 8 && x < size.width - 8 - reserveRight && y > 140 && y < size.height - 96;
    const flip = x > size.width - reserveRight - 340;
    // Keep the card on screen (narrow frames), and off the hero copy, buttons and tool rail.
    const card = el.lastElementChild as HTMLElement | null;
    const w = card?.offsetWidth ?? 0;
    const h = card?.offsetHeight ?? 0;
    let left = flip ? x - 22 - w : x + 22;
    const right = size.width - reserveRight - 8;
    const shift = left < 8 ? 8 - left : left + w > right ? Math.max(8 - left, right - left - w) : 0;
    left += shift;
    const now = performance.now();
    if (now - avoid.current.at > 500) avoid.current = { at: now, rects: avoidRects(el.parentElement) };
    const top = y - 20 - h;
    const clear = !avoid.current.rects.some((r) => left < r.r + 10 && left + w > r.l - 10 && top < r.b + 10 && y > r.t - 10);
    placeLabel(el, x, y, inside && clear, flip, shift);
  });
  return null;
}

type Box = { l: number; t: number; r: number; b: number };

/** Stage-relative boxes of the overlays marked data-label-avoid; "text" measures the text itself, not the block. */
function avoidRects(stage: HTMLElement | null): Box[] {
  if (!stage) return [];
  const origin = stage.getBoundingClientRect();
  const range = document.createRange();
  const boxes: Box[] = [];
  stage.querySelectorAll<HTMLElement>("[data-label-avoid]").forEach((node) => {
    let r: DOMRect;
    if (node.dataset.labelAvoid === "text") {
      range.selectNodeContents(node);
      r = range.getBoundingClientRect();
    } else r = node.getBoundingClientRect();
    if (r.width && r.height) boxes.push({ l: r.left - origin.left, t: r.top - origin.top, r: r.right - origin.left, b: r.bottom - origin.top });
  });
  return boxes;
}

function placeLabel(el: HTMLElement, x: number, y: number, show: boolean, flip: boolean, shift: number) {
  el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
  el.style.setProperty("--ma-label-shift", `${Math.round(shift)}px`);
  el.style.opacity = show ? "1" : "0";
  el.style.visibility = show ? "visible" : "hidden";
  if (flip) el.dataset.flip = "";
  else delete el.dataset.flip;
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

export interface AntarikshCanvasProps {
  clock: CinematicClock;
  quality: "high" | "low";
  reducedMotion: boolean;
  active: boolean;
  /** The visitor owns the camera (the director stops flying it). */
  userCamera: boolean;
  /** Every gesture reaches the camera (full screen, or the Interact toggle on touch screens). */
  interactive: boolean;
  /** The engineering panel is open on a wide frame (the subject moves into the free middle). */
  panel: boolean;
  /** Show the anchored label. */
  labels: boolean;
  /** The selected part, if any (it replaces the scene's own highlight and label). */
  pick: HeroPick | null;
  /** How the picked part is shown (isolated, x-rayed, exploded). */
  inspect: HeroInspect | null;
  label: React.RefObject<HTMLElement | null>;
  onReady: () => void;
  onUserCamera: () => void;
  onPick: (pick: HeroPick | null) => void;
}

function AntarikshCanvas({ clock, quality, reducedMotion, active, userCamera, interactive, panel, labels, pick, inspect, label, onReady, onUserCamera, onPick }: AntarikshCanvasProps) {
  const [bank] = useState(() => new DriverBank());
  const [approach] = useState(() => new Cell(40));
  const [blackout] = useState(() => new Cell(0));
  const [dim] = useState(() => new Cell(0));
  const [scene, setScene] = useState(clock.scene);
  const [playing, setPlaying] = useState(clock.playing);
  const [economy, setEconomy] = useState(false);
  const controls = useRef<OrbitControlsImpl>(null);
  const anchor = useRef<Vector3 | null>(null);
  useEffect(() => clock.onScene(setScene), [clock]);
  useEffect(() => clock.onPlaying(setPlaying), [clock]);
  const def = SCENES[scene];
  const env = def.env;
  // The orbital world mounts one scene ahead (Earth imagery decodes before it is shown) and stays.
  const [orbitMounted, setOrbitMounted] = useState(false);
  if (!orbitMounted && (scene >= 4 || env === "orbit")) setOrbitMounted(true);
  // The label's anchor: the picked point, else the scene's own.
  useEffect(() => {
    anchor.current = pick ? new Vector3(...pick.point) : calloutWorld(scene, new Vector3());
  }, [pick, scene]);
  const high = quality === "high";
  // Only a part the visitor picks turns orange. The scene's subject is marked by its callout and
  // anchor dot, never by tinting the whole assembly, so its detail stays readable.
  const selected = pick?.id ?? null;
  const isolate = !!(selected && inspect?.isolate);
  const xray = !!(def.xray || inspect?.xray);
  const path = inspect?.path;
  const view: ViewState = useMemo(
    () => ({
      ...DEFAULT_VIEW,
      selected,
      detail: def.detail ?? 1,
      ...(xray ? { xray: true, showInternal: true } : {}),
      ...(def.section ? { showInternal: true } : {}),
      skip: HALL_SKIP,
      ...(isolate ? { isolate: selected, isolatePath: new Set(path) } : {}),
    }),
    [xray, def.section, def.detail, selected, isolate, path],
  );
  const [ex] = useState(() => new HeroExplode());
  // The scene's subjects in shot draw their construction; everything else at `detail`.
  const subjects = useMemo(() => new Set(def.inShot ?? def.systems), [def.inShot, def.systems]);
  // Touch devices keep shadows and tone mapping but skip ambient occlusion and MSAA (battery, heat).
  const touch = useMemo(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches, []);
  const maxDpr = high ? (touch ? 2 : 1.75) : 1;
  const onFacilityPick = (id: string, e: ThreeEvent<MouseEvent>) => onPick({ id, point: [e.point.x, e.point.y, e.point.z] });
  return (
    <Canvas
      frameloop={active ? (playing ? "always" : "demand") : "never"}
      shadows={high ? "percentage" : false}
      dpr={[1, maxDpr]}
      // Layout size, not the on-screen box: on an upright phone the full-screen stage is turned a
      // quarter (landscape), and the turned box would swap the canvas's width and height.
      resize={{ offsetSize: true }}
      gl={{ antialias: !high, alpha: false, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 36, near: 0.1, far: 900, position: [26, 9, 34] }}
      onCreated={({ gl }) => {
        gl.outputColorSpace = SRGBColorSpace;
        gl.setClearColor("#080808", 1);
        onReady();
      }}
      onPointerMissed={() => pick && onPick(null)}
      aria-hidden="true"
    >
      <ToneMapper post={high} exposure={high ? 1 : 1.05} />
      <WorldEnvironment env={env} />
      <LibraryProvider shadows={high} finishes={HALL_FINISHES}>
        <group visible={env === "facility"}>
          <HangarLighting blackout={blackout} shadows={high} environment={false} active={env === "facility"} />
          <Apron />
          <HangarSet blackout={blackout} active={env === "facility"} />
          <ExplodeContext.Provider value={ex}>
            <ExplodeOffsetsContext.Provider value={inspect?.offsets ?? NO_OFFSETS}>
              <Facility bank={bank} state={view} onPick={onFacilityPick} subjects={subjects} />
            </ExplodeOffsetsContext.Provider>
          </ExplodeContext.Provider>
          {env === "facility" && <SectionBox box={def.section} />}
        </group>
        {orbitMounted && (
          <group visible={env === "orbit"}>
            <OrbitalScene approach={approach} playing={playing && !reducedMotion && env === "orbit"} environment={false} />
          </group>
        )}
      </LibraryProvider>
      <Director clock={clock} bank={bank} approach={approach} blackout={blackout} reducedMotion={reducedMotion} controls={controls} userCamera={userCamera} world={env} dim={dim} />
      <DimOverlay level={dim} />
      <Framing panel={panel} />
      <ExplodeEaser ex={ex} target={inspect?.explode ? 1 : 0} />
      <PartFramer id={selected} nonce={inspect?.frame ?? 0} spread={inspect?.explode ? EXPLODE_SPREAD : 0} controls={controls} />
      <DebugPick onPick={onPick} />
      <PageFriendlyControls controls={controls} interactive={interactive} onUserCamera={onUserCamera} />
      <LabelProjector anchor={anchor} label={label} enabled={labels} reserveRight={panel ? 420 : 0} />
      {high && <Effects ao={!touch && !economy} msaa={touch ? 0 : 4} aoRadius={env === "orbit" ? 3 : 1.6} intensity={env === "orbit" ? 1.2 : 2.2} />}
      {high && <Adaptive max={maxDpr} onEconomy={() => setEconomy(true)} />}
      <DebugInfo />
      <TwinProbe />
    </Canvas>
  );
}

export default memo(AntarikshCanvas);
