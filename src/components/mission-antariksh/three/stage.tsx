"use client";
// Rendering quality for every Mission ANTARIKSH canvas (Gate 2 of the visual recovery): a hangar
// reflection environment built from ceiling light strips, a soft-shadowed key light, an exterior
// apron so the building stands on ground, and a restrained post chain on capable devices only
// (ambient occlusion, a whisper of bloom on light fittings, AgX tone mapping). Tiers come from the
// measured device (see useStageQuality), never the user agent.
import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { EffectComposer, N8AO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import {
  AgXToneMapping,
  BackSide,
  BoxGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  NoToneMapping,
  PCFShadowMap,
  PMREMGenerator,
  PlaneGeometry,
  Scene,
  type WebGLRenderer,
} from "three";
import { setEnvironmentIntensity } from "./mutate";

export type Tier = "high" | "low";

/** Tone mapping lives in the post chain when there is one, in the renderer otherwise. */
export function ToneMapper({ post, exposure = 1 }: { post: boolean; exposure?: number }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => configure(gl, post, exposure), [gl, post, exposure]);
  return null;
}

function configure(gl: WebGLRenderer, post: boolean, exposure: number) {
  gl.toneMapping = post ? NoToneMapping : AgXToneMapping;
  gl.toneMappingExposure = exposure;
  gl.shadowMap.type = PCFShadowMap;
}

/** Ambient occlusion grounds every part on the floor and in its neighbours; bloom only reaches light fittings and displays. */
export function Effects({ ao = true, aoRadius = 1.6, intensity = 2.2, msaa }: { ao?: boolean; aoRadius?: number; intensity?: number; msaa?: number }) {
  return (
    <EffectComposer multisampling={msaa ?? (ao ? 4 : 0)} enableNormalPass={false}>
      <N8AO enabled={ao} halfRes quality="medium" aoRadius={aoRadius} distanceFalloff={1} intensity={intensity} color="#05070a" />
      {/* No bloom: it turned sub-pixel specular glints on rails, bolts and the floor into blinking glows while the camera moved (R2 UI pass, 8 Dec). */}
      <Vignette eskil={false} offset={0.32} darkness={0.42} />
      <ToneMapping mode={ToneMappingMode.AGX} />
    </EffectComposer>
  );
}

/**
 * Reflections of a lit high-bay hangar: rows of ceiling light strips over a dark structure, a
 * brighter wall wash at one end, prefiltered once per canvas. Metal and painted surfaces pick up
 * believable highlights instead of a generic studio.
 */
export function HangarEnvironment({ intensity = 0.9 }: { intensity?: number }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const target = useMemo(() => makeHangarEnvironment(gl), [gl]);
  useEffect(() => () => target.dispose(), [target]);
  useEffect(() => setEnvironmentIntensity(scene, intensity), [scene, intensity]);
  return <primitive object={target.texture} attach="environment" />;
}

/** The hangar reflection map (see HangarEnvironment), for canvases that switch environments themselves. */
export function makeHangarEnvironment(gl: WebGLRenderer) {
  const pmrem = new PMREMGenerator(gl);
  const env = new Scene();
  env.background = new Color(0.03, 0.035, 0.045);
  const disposables: { dispose: () => void }[] = [];
  const add = (geometry: BoxGeometry | PlaneGeometry, rgb: [number, number, number], at: [number, number, number], rot: [number, number, number] = [0, 0, 0], side = false) => {
    const m = new MeshBasicMaterial({ color: new Color(...rgb), ...(side ? { side: BackSide } : {}) });
    const mesh = new Mesh(geometry, m);
    mesh.position.set(...at);
    mesh.rotation.set(...rot);
    env.add(mesh);
    disposables.push(m, geometry);
  };
  // The hall: dark walls, a slightly lighter floor.
  add(new BoxGeometry(40, 14, 30), [0.06, 0.068, 0.08], [0, 5, 0], [0, 0, 0], true);
  add(new PlaneGeometry(40, 30), [0.11, 0.12, 0.13], [0, -1.9, 0], [-Math.PI / 2, 0, 0]);
  // Ceiling light strips in four rows.
  for (let i = -3; i <= 3; i++) for (const z of [-9, -3, 3, 9]) add(new PlaneGeometry(3.2, 0.5), [6.5, 6.3, 5.9], [i * 5, 11.8, z], [Math.PI / 2, 0, 0]);
  // A cool daylight wash through the far wall's high windows and a warm one at the near end.
  add(new PlaneGeometry(30, 2.2), [1.4, 1.6, 1.9], [0, 8, -14.9]);
  add(new PlaneGeometry(18, 1.6), [1.1, 0.95, 0.8], [0, 6, 14.9], [0, Math.PI, 0]);
  const rt = pmrem.fromScene(env, 0.035);
  for (const d of disposables) d.dispose();
  pmrem.dispose();
  return rt;
}

/** The site around the building: a concrete apron fading into the dark under fog. */
export function Apron({ size = 420 }: { size?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial color="#1b1f25" roughness={0.94} metalness={0} />
    </mesh>
  );
}
