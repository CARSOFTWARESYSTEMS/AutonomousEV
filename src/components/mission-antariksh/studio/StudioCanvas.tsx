"use client";
// The Studio's 3D viewport: one assembly (or the whole facility) with selection, hover, exploded
// view, x-ray, cutaway section, isolation and joints driven by the running simulation.
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei/core/OrbitControls";
import { Plane, SRGBColorSpace, Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { assembly as findAssembly } from "@/data/mission-antariksh/assemblies";
import { DriversContext, ExplodeContext, PartView, type Drivers, type ViewState } from "../three/AssemblyView";
import { DriverBank, Facility, HangarBackground, HangarLighting, LibraryProvider } from "../three/scene";
import { setClipping } from "../three/mutate";

const DEG = Math.PI / 180;

function ClipPlane({ enabled, offset }: { enabled: boolean; offset: number }) {
  const gl = useThree((s) => s.gl);
  const plane = useMemo(() => new Plane(new Vector3(0, 0, -1), 0), []);
  useEffect(() => {
    plane.set(new Vector3(0, 0, -1), offset);
    setClipping(gl, enabled ? [plane] : []);
    return () => setClipping(gl, []);
  }, [gl, plane, enabled, offset]);
  return null;
}

class ExplodeState {
  current = { k: 0 };
  step(target: number, dt: number) {
    this.current.k += (target - this.current.k) * Math.min(1, dt * 6);
  }
}

/** Eases the exploded-view factor toward its target. */
function ExplodeEaser({ explode, target }: { explode: ExplodeState; target: number }) {
  useFrame((_, dt) => explode.step(target, dt));
  return null;
}

class DriverState {
  current: Record<string, number>;
  constructor(init: Record<string, number>) {
    this.current = { ...init };
  }
  set(values: Record<string, number>) {
    Object.assign(this.current, values);
  }
}

export interface StudioCanvasProps {
  assemblyId: string;
  state: ViewState;
  explode: number;
  section: { enabled: boolean; offset: number };
  drivers: Record<string, number>;
  onPick: (id: string) => void;
  onHover: (id: string | null) => void;
  resetKey: number;
  quality: "high" | "low";
}

function Framing({ target, distance, az, el, resetKey, controls }: { target: [number, number, number]; distance: number; az: number; el: number; resetKey: number; controls: React.RefObject<OrbitControlsImpl | null> }) {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    const p = new Vector3(Math.cos(el * DEG) * Math.sin(az * DEG), Math.sin(el * DEG), Math.cos(el * DEG) * Math.cos(az * DEG)).multiplyScalar(distance).add(new Vector3(...target));
    camera.position.copy(p);
    controls.current?.target.set(...target);
    controls.current?.update();
  }, [camera, target, distance, az, el, resetKey, controls]);
  return null;
}

export default function StudioCanvas({ assemblyId, state, explode, section, drivers, onPick, onHover, resetKey, quality }: StudioCanvasProps) {
  const a = findAssembly(assemblyId);
  const [ex] = useState(() => new ExplodeState());
  const [dr] = useState(() => new DriverState(a?.drivers ?? {}));
  const [bank] = useState(() => new DriverBank());
  const controls = useRef<OrbitControlsImpl>(null);
  useEffect(() => {
    dr.set(drivers);
  }, [dr, drivers]);
  if (!a) return null;
  const facility = a.id === "facility";
  const v = a.view;
  return (
    <Canvas shadows={quality === "high" && !facility ? "percentage" : false} dpr={quality === "high" ? [1, 1.75] : 1} gl={{ antialias: true, alpha: false, localClippingEnabled: false }} camera={{ fov: 36, near: 0.02, far: 2000 }} onCreated={({ gl }) => { gl.outputColorSpace = SRGBColorSpace; }}>
      <LibraryProvider shadows={quality === "high" && !facility}>
        <HangarBackground />
        <HangarLighting shadows={quality === "high" && !facility} />
        <ExplodeContext.Provider value={ex}>
          {facility ? (
            <Facility bank={bank} state={state} onPick={onPick} onHover={(id) => onHover(id)} />
          ) : (
            <DriversContext.Provider value={dr as Drivers}>
              <PartView node={a.root} state={state} onPick={onPick} onHover={(id) => onHover(id)} />
            </DriversContext.Provider>
          )}
        </ExplodeContext.Provider>
        {!facility && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
            <circleGeometry args={[Math.max(6, v.distance), 64]} />
            <meshStandardMaterial color="#1b2430" roughness={0.95} metalness={0} />
          </mesh>
        )}
      </LibraryProvider>
      <ExplodeEaser explode={ex} target={explode} />
      <ClipPlane enabled={section.enabled} offset={section.offset} />
      <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.1} minDistance={0.3} maxDistance={v.distance * 6} />
      <Framing target={v.target} distance={v.distance} az={v.az} el={v.el} resetKey={resetKey} controls={controls} />
    </Canvas>
  );
}
