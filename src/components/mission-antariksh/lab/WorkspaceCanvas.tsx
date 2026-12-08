"use client";
// The research workspace's 3D view: the integrated facility with every placed system. Renders on
// demand (a frame only when the camera moves, a flight runs or the selection changes). Selecting a
// node flies the camera to frame it; the visitor's own orbit cancels a flight. The plain mouse
// wheel scrolls the page unless the workspace is full screen; Ctrl/⌘ + wheel or a pinch zooms.
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei/core/OrbitControls";
import { Box3, Color, Fog, SRGBColorSpace, Vector3, type PerspectiveCamera, type Scene } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { DEFAULT_VIEW, type ViewState } from "../three/AssemblyView";
import { DriverBank, Facility, HangarLighting, LibraryProvider } from "../three/scene";
import { Apron, Effects, ToneMapper } from "../three/stage";
import { Cell, setBackground } from "../three/mutate";
import { TwinProbe } from "../three/probe";

export interface WorkspaceHover {
  id: string;
  x: number;
  y: number;
}

export interface WorkspaceCanvasProps {
  quality: "high" | "low";
  /** Part drawn with the orange selection treatment. */
  selected: string | null;
  /** Part tinted faintly (the tree row under the pointer). */
  accent: string | null;
  /** Fly to this part (null: the facility overview) whenever `n` changes. */
  focus: { id: string | null; n: number };
  blackout: boolean;
  xray: boolean;
  /** Full screen: every gesture reaches the camera. */
  immersive: boolean;
  /** Draw internal parts (x-ray, or an internal part is selected). */
  showInternal: boolean;
  onPick: (id: string | null) => void;
  onHover: (hit: WorkspaceHover | null) => void;
}

// From the cut-away corner (front wall and right gable are low), looking across the hangar.
const OVERVIEW = { target: new Vector3(2, 1.5, -1), position: new Vector3(50, 36, -58) };
const smooth = (x: number) => x * x * (3 - 2 * x);

/** The camera pose that frames `id` from the current viewing direction (or the overview). */
function poseFor(scene: Scene, camera: PerspectiveCamera, target: Vector3, id: string | null) {
  const obj = id ? scene.getObjectByName(id) : undefined;
  if (!obj) return { p: OVERVIEW.position.clone(), t: OVERVIEW.target.clone() };
  obj.updateWorldMatrix(true, true);
  const box = new Box3().setFromObject(obj);
  if (box.isEmpty()) return { p: OVERVIEW.position.clone(), t: OVERVIEW.target.clone() };
  const centre = box.getCenter(new Vector3());
  const radius = Math.max(0.15, box.getSize(new Vector3()).length() / 2);
  const fov = (camera.fov * Math.PI) / 180;
  const fit = Math.min(fov, 2 * Math.atan(Math.tan(fov / 2) * camera.aspect));
  const distance = Math.min(150, Math.max(1.2, (radius / Math.sin(fit / 2)) * 1.15));
  // Keep the current bearing, but look down at least ~18° so the part reads in context.
  const dir = camera.position.clone().sub(target).normalize();
  if (dir.y < 0.3) {
    dir.y = 0.3;
    dir.normalize();
  }
  return { p: centre.clone().addScaledVector(dir, distance), t: centre };
}

function Focus({ focus, controls }: { focus: { id: string | null; n: number }; controls: React.RefObject<OrbitControlsImpl | null> }) {
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const invalidate = useThree((s) => s.invalidate);
  const flight = useRef<{ t: number; fromP: Vector3; fromT: Vector3; toP: Vector3; toT: Vector3 } | null>(null);
  // The pose is measured in the frame loop, after the joints have placed their parts this frame
  // (a deep link can ask for a part before its joint has ever been positioned).
  const pending = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const c = controls.current;
    pending.current = focus.id;
    flight.current = null;
    invalidate();
    if (!c) return;
    const cancel = () => {
      flight.current = null;
      pending.current = undefined;
    };
    c.addEventListener("start", cancel);
    return () => c.removeEventListener("start", cancel);
  }, [focus.n, focus.id, controls, invalidate]);
  useFrame((_, dt) => {
    const c = controls.current;
    if (!c) return;
    if (pending.current !== undefined) {
      const to = poseFor(scene, camera, c.target, pending.current);
      pending.current = undefined;
      flight.current = { t: 0, fromP: camera.position.clone(), fromT: c.target.clone(), toP: to.p, toT: to.t };
      invalidate();
      return;
    }
    const f = flight.current;
    if (!f) return;
    f.t = Math.min(1, f.t + dt / 0.9);
    const k = smooth(f.t);
    camera.position.lerpVectors(f.fromP, f.toP, k);
    c.target.lerpVectors(f.fromT, f.toT, k);
    c.update();
    if (f.t >= 1) flight.current = null;
    else invalidate();
  });
  return null;
}

function setFog(scene: Scene, fog: Fog | null) {
  scene.fog = fog;
}

function Backdrop() {
  const scene = useThree((s) => s.scene);
  const color = useMemo(() => new Color("#080808"), []);
  const fog = useMemo(() => new Fog("#080808", 140, 330), []);
  useEffect(() => {
    setBackground(scene, color);
    setFog(scene, fog);
    return () => setFog(scene, null);
  }, [scene, color, fog]);
  return null;
}

/** The plain wheel scrolls the page (the workspace is a page section); Ctrl/⌘ + wheel zooms. */
function WheelPolicy({ immersive }: { immersive: boolean }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const host = gl.domElement.parentElement;
    if (!host || immersive) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) e.stopPropagation();
    };
    host.addEventListener("wheel", onWheel, { capture: true });
    return () => host.removeEventListener("wheel", onWheel, { capture: true });
  }, [gl, immersive]);
  return null;
}

function WorkspaceCanvas({ quality, selected, accent, focus, blackout, xray, immersive, showInternal, onPick, onHover }: WorkspaceCanvasProps) {
  const [bank] = useState(() => new DriverBank());
  const [dark] = useState(() => new Cell(0));
  const controls = useRef<OrbitControlsImpl | null>(null);
  useEffect(() => dark.set(blackout ? 1 : 0), [dark, blackout]);
  const high = quality === "high";
  const touch = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  const view: ViewState = useMemo(() => ({ ...DEFAULT_VIEW, selected, accent, xray, showInternal: xray || showInternal }), [selected, accent, xray, showInternal]);
  const hover = (id: string | null, e?: ThreeEvent<PointerEvent>) => {
    if (!id || !e) return onHover(null);
    const r = (e.nativeEvent.target as HTMLElement | null)?.getBoundingClientRect();
    onHover({ id, x: e.nativeEvent.clientX - (r?.left ?? 0), y: e.nativeEvent.clientY - (r?.top ?? 0) });
  };
  return (
    <Canvas
      frameloop="demand"
      shadows={high ? "percentage" : false}
      dpr={high ? [1, touch ? 2 : 1.75] : 1}
      gl={{ antialias: !high, alpha: false, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 34, near: 0.05, far: 900, position: OVERVIEW.position.toArray() }}
      onCreated={({ gl }) => {
        gl.outputColorSpace = SRGBColorSpace;
        gl.setClearColor("#080808", 1);
      }}
      onPointerMissed={(e) => {
        if (e.type === "click") onPick(null);
      }}
      style={{ touchAction: immersive ? "none" : "pan-y" }}
    >
      <ToneMapper post={high} exposure={high ? 1 : 1.05} />
      <Backdrop />
      <LibraryProvider shadows={high}>
        <HangarLighting blackout={dark} shadows={high} />
        <Apron />
        <Facility bank={bank} state={view} onPick={(id) => onPick(id)} onHover={hover} />
      </LibraryProvider>
      <OrbitControls ref={controls} makeDefault target={OVERVIEW.target.toArray()} enableDamping dampingFactor={0.12} maxPolarAngle={Math.PI / 2.02} minDistance={0.6} maxDistance={180} />
      <Focus focus={focus} controls={controls} />
      <WheelPolicy immersive={immersive} />
      <TwinProbe />
      {high && <Effects ao={!touch} msaa={touch ? 0 : 4} aoRadius={1.2} intensity={2} />}
    </Canvas>
  );
}

export default memo(WorkspaceCanvas);
