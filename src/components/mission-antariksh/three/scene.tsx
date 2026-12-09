"use client";
// Shared scene pieces: the per-canvas library, driver banks, hangar lighting with blackout, and
// the composed facility (the CRF structure plus every placed assembly).
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Color, PMREMGenerator, type AmbientLight, type DirectionalLight, type HemisphereLight, type WebGLRenderer } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ASSEMBLIES, FACILITY, PLACEMENTS, assembly } from "@/data/mission-antariksh/assemblies";
import { CastShadowContext, DEFAULT_VIEW, DriversContext, LibraryContext, PartView, ShadowsContext, type Drivers, type Pick, type ViewState } from "./AssemblyView";
import { Library, type FinishOverrides } from "./library";
import { setBackground, setEnvironmentIntensity, setIntensity } from "./mutate";
import { HangarEnvironment } from "./stage";
import { FACILITY_OFFSET } from "./frame";

/** One library per canvas, released when the canvas unmounts. `detail` adds surface textures. */
export function LibraryProvider({ children, shadows = false, detail = true, finishes }: { children: ReactNode; shadows?: boolean; detail?: boolean; finishes?: FinishOverrides }) {
  const gl = useThree((s) => s.gl);
  const [lib] = useState(() => new Library(Math.min(8, gl.capabilities.getMaxAnisotropy()), detail, finishes));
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
  const texture = useMemo(() => makeStudioEnvironment(gl), [gl]);
  useEffect(() => () => texture.dispose(), [texture]);
  useEffect(() => setEnvironmentIntensity(scene, intensity), [scene, intensity]);
  return <primitive object={texture.texture} attach="environment" />;
}

/** Prefiltered RoomEnvironment reflections, for canvases that switch environments themselves. */
export function makeStudioEnvironment(gl: WebGLRenderer) {
  const pmrem = new PMREMGenerator(gl);
  const env = new RoomEnvironment();
  const rt = pmrem.fromScene(env, 0.04);
  env.dispose();
  pmrem.dispose();
  return rt;
}

/**
 * Hangar lighting. `blackout` (a ref, 0 normal … 1 blackout) dims the high-bay lights and the
 * reflections smoothly, as CRF-06 requires for simulations; module LEDs stay emissive.
 */
export function HangarLighting({ blackout, shadows = false, envIntensity = 0.85, environment = true, active = true }: { blackout?: { current: number }; shadows?: boolean; envIntensity?: number; /** Attach the hangar reflections (false where the canvas manages environments). */ environment?: boolean; /** False while another world is shown: the environment intensity is left alone. */ active?: boolean }) {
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
    if (hemi.current) setIntensity(hemi.current, 0.7 * k);
    if (key.current) setIntensity(key.current, 2.6 * k);
    if (fill.current) setIntensity(fill.current, 0.6 * k);
    if (amb.current) setIntensity(amb.current, 0.04 + 0.06 * (1 - level.current));
    if (active) setEnvironmentIntensity(scene, envIntensity * k + 0.06);
  });
  return (
    <>
      {environment && <HangarEnvironment intensity={envIntensity} />}
      <ambientLight ref={amb} intensity={0.1} color="#9fb4d8" />
      <hemisphereLight ref={hemi} args={["#e8eef8", "#2a2f36", 0.7]} />
      {/* The high-bay key: steep and slightly warm, as from rows of roof luminaires; soft shadows on capable devices. */}
      <directionalLight
        ref={key}
        position={[18, 70, 26]}
        intensity={2.6}
        color="#fff6ea"
        castShadow={shadows}
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-42}
        shadow-camera-right={42}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
        shadow-camera-near={20}
        shadow-camera-far={140}
        shadow-bias={-0.00025}
        shadow-normalBias={0.04}
        shadow-radius={4}
      />
      <directionalLight ref={fill} position={[-40, 24, -30]} intensity={0.6} color="#b8c9e6" />
    </>
  );
}

export { FACILITY_OFFSET };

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
  /**
   * The scene's subjects: drawn with their construction (detail 2) whatever lower `state.detail`
   * says. Fine features (fasteners, holes, teeth, fins) are drawn only for the assembly holding
   * the selection or isolation: at tour distance they are a pixel or two and shimmer as the camera
   * moves (H6 flicker capture).
   */
  subjects?: ReadonlySet<string>;
}

/** The view state for one placed assembly: construction for a subject, everything when it holds the selection. */
function placedState(state: ViewState, a: { id: string; root: { id: string } }, hide: string[] | undefined, subjects: ReadonlySet<string> | undefined): ViewState {
  const inside = (id: string | null) => !!id && (id === a.root.id || id.startsWith(`${a.root.id}.`));
  let detail = state.detail;
  if (detail !== undefined) {
    if (inside(state.selected) || inside(state.isolate)) detail = undefined;
    else if (subjects?.has(a.id) && detail < 2) detail = 2;
  }
  if (!hide && detail === state.detail) return state;
  return { ...state, ...(hide ? { skip: new Set(hide) } : {}), detail };
}

/** The integrated facility: CRF structure and every placed assembly, centred on the origin. */
export function Facility({ bank, state = DEFAULT_VIEW, onPick, onHover, without = [], subjects }: FacilityProps) {
  const placed = useMemo(() => PLACEMENTS.filter((p) => !without.includes(p.assembly)).map((p) => ({ p, a: ASSEMBLIES.find((x) => x.id === p.assembly)! })), [without]);
  return (
    <group position={FACILITY_OFFSET}>
      {/* The hangar shell receives shadows but casts none: rows of roof luminaires light it diffusely. */}
      <CastShadowContext.Provider value={false}>
        <DriversContext.Provider value={bank.get(FACILITY.id)}>
          <PartView node={FACILITY.root} state={state} onPick={onPick} onHover={onHover} />
        </DriversContext.Provider>
      </CastShadowContext.Provider>
      {placed.map(({ p, a }) => (
        <group key={p.assembly} position={p.at} rotation={[0, p.rotY ?? 0, 0]}>
          <DriversContext.Provider value={bank.get(a.id)}>
            <PartView node={a.root} state={placedState(state, a, p.hide, subjects)} onPick={onPick} onHover={onHover} />
          </DriversContext.Provider>
        </group>
      ))}
    </group>
  );
}

/** Night outside the hangar: a deep blue-grey sky the apron fades into. */
export function HangarBackground({ near = 120, far = 300 }: { near?: number; far?: number }) {
  const scene = useThree((s) => s.scene);
  const color = useMemo(() => new Color("#080808"), []);
  useEffect(() => {
    const prev = scene.background;
    setBackground(scene, color);
    return () => setBackground(scene, prev);
  }, [scene, color]);
  return <fog attach="fog" args={["#080808", near, far]} />;
}
