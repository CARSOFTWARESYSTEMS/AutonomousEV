"use client";
// Shared scene pieces: the per-canvas library, driver banks, hangar lighting with blackout, and
// the composed facility (the CRF structure plus every placed assembly).
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Color, PMREMGenerator, type AmbientLight, type DirectionalLight, type HemisphereLight } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ASSEMBLIES, FACILITY, PLACEMENTS, assembly } from "@/data/mission-antariksh/assemblies";
import { DEFAULT_VIEW, DriversContext, LibraryContext, PartView, ShadowsContext, type Drivers, type Pick, type ViewState } from "./AssemblyView";
import { Library } from "./library";
import { setBackground, setEnvironmentIntensity, setIntensity } from "./mutate";
import { LAYOUT } from "@/lib/mission-antariksh/models/crfLayout";

/** One library per canvas, released when the canvas unmounts. */
export function LibraryProvider({ children, shadows = false }: { children: ReactNode; shadows?: boolean }) {
  const [lib] = useState(() => new Library());
  useEffect(() => () => lib.dispose(), [lib]);
  return (
    <LibraryContext.Provider value={lib}>
      <ShadowsContext.Provider value={shadows}>{children}</ShadowsContext.Provider>
    </LibraryContext.Provider>
  );
}

/** Mutable joint values per assembly, written by simulations and read by the joints every frame. */
export class DriverBank {
  private refs = new Map<string, Drivers>();
  get(id: string): Drivers {
    let r = this.refs.get(id);
    if (!r) {
      r = { current: { ...(assembly(id)?.drivers ?? {}) } };
      this.refs.set(id, r);
    }
    return r;
  }
  set(id: string, values: Record<string, number>) {
    Object.assign(this.get(id).current, values);
  }
}

/** Neutral studio reflections from three's RoomEnvironment, prefiltered once. */
export function StudioEnvironment({ intensity = 0.7 }: { intensity?: number }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const texture = useMemo(() => {
    const pmrem = new PMREMGenerator(gl);
    const env = new RoomEnvironment();
    const rt = pmrem.fromScene(env, 0.04);
    env.dispose();
    pmrem.dispose();
    return rt;
  }, [gl]);
  useEffect(() => () => texture.dispose(), [texture]);
  useEffect(() => setEnvironmentIntensity(scene, intensity), [scene, intensity]);
  return <primitive object={texture.texture} attach="environment" />;
}

/**
 * Hangar lighting. `blackout` (a ref, 0 normal … 1 blackout) dims the high-bay lights and the
 * reflections smoothly, as CRF-06 requires for simulations; module LEDs stay emissive.
 */
export function HangarLighting({ blackout, shadows = false }: { blackout?: { current: number }; shadows?: boolean }) {
  const hemi = useRef<HemisphereLight>(null);
  const key = useRef<DirectionalLight>(null);
  const fill = useRef<DirectionalLight>(null);
  const amb = useRef<AmbientLight>(null);
  const scene = useThree((s) => s.scene);
  const level = useRef(0);
  useFrame((_, dt) => {
    const target = blackout?.current ?? 0;
    level.current += (target - level.current) * Math.min(1, dt * 2.5);
    const k = 1 - 0.88 * level.current;
    if (hemi.current) setIntensity(hemi.current, 1.0 * k);
    if (key.current) setIntensity(key.current, 3.0 * k);
    if (fill.current) setIntensity(fill.current, 1.1 * k);
    if (amb.current) setIntensity(amb.current, 0.12 + 0.1 * (1 - level.current));
    setEnvironmentIntensity(scene, 0.8 * k + 0.08);
  });
  return (
    <>
      <StudioEnvironment intensity={0.55} />
      <ambientLight ref={amb} intensity={0.2} color="#9fb4d8" />
      <hemisphereLight ref={hemi} args={["#dbe7ff", "#20262e", 0.55]} />
      <directionalLight
        ref={key}
        position={[30, 60, 25]}
        intensity={2.1}
        color="#fff4e0"
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={35}
        shadow-camera-bottom={-35}
        shadow-camera-near={10}
        shadow-camera-far={160}
        shadow-bias={-0.0004}
      />
      <directionalLight ref={fill} position={[-40, 30, -30]} intensity={0.7} color="#9db7e0" />
    </>
  );
}

/** The facility frame's origin is a building corner; scenes centre it on the world origin. */
export const FACILITY_OFFSET: [number, number, number] = [-LAYOUT.width / 2, 0, -LAYOUT.depth / 2];

/** System slug for any part ID in the facility (its placed assembly, or the CRF itself). */
export function systemOfPart(partId: string): string {
  for (const p of PLACEMENTS) {
    const a = assembly(p.assembly);
    if (a && (partId === a.root.id || partId.startsWith(`${a.root.id}.`))) return a.system;
  }
  return FACILITY.system;
}

export interface FacilityProps extends Pick {
  bank: DriverBank;
  state?: ViewState;
  /** Systems to emphasise (others dim slightly in the overview). */
  focus?: string[] | null;
  /** Hide whole placed systems (e.g. for a lightweight preview). */
  without?: string[];
}

/** The integrated facility: CRF structure and every placed assembly, centred on the origin. */
export function Facility({ bank, state = DEFAULT_VIEW, onPick, onHover, without = [] }: FacilityProps) {
  const placed = useMemo(() => PLACEMENTS.filter((p) => !without.includes(p.assembly)).map((p) => ({ p, a: ASSEMBLIES.find((x) => x.id === p.assembly)! })), [without]);
  return (
    <group position={FACILITY_OFFSET}>
      <DriversContext.Provider value={bank.get(FACILITY.id)}>
        <PartView node={FACILITY.root} state={state} onPick={onPick} onHover={onHover} />
      </DriversContext.Provider>
      {placed.map(({ p, a }) => (
        <group key={p.assembly} position={p.at} rotation={[0, p.rotY ?? 0, 0]}>
          <DriversContext.Provider value={bank.get(a.id)}>
            <PartView node={a.root} state={p.hide ? { ...state, skip: new Set(p.hide) } : state} onPick={onPick} onHover={onHover} />
          </DriversContext.Provider>
        </group>
      ))}
    </group>
  );
}

/** A dark hangar backdrop with a faint gradient. */
export function HangarBackground() {
  const scene = useThree((s) => s.scene);
  const color = useMemo(() => new Color("#0a0f16"), []);
  useEffect(() => {
    const prev = scene.background;
    setBackground(scene, color);
    return () => setBackground(scene, prev);
  }, [scene, color]);
  return <fog attach="fog" args={["#0a0f16", 110, 260]} />;
}
