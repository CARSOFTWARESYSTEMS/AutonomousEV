"use client";
// The hero's closed hall (landing page only): the set dressing of `hallSet.ts` as a few merged
// meshes, daylight through the clerestories and roof lights (dimmed for blackout, CRF-06), a light
// interior haze, the national flag, the programme banner and two LED walls.
import { useContext, useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Color, Fog, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, type BufferGeometry, type Texture } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { box } from "@/data/mission-antariksh/assemblies/build";
import { LibraryContext, ShadowsContext } from "../three/AssemblyView";
import { FACILITY_OFFSET } from "../three/frame";
import { LAYOUT } from "@/lib/mission-antariksh/models/crfLayout";
import { HANGAR_SET, ROOFLIGHTS, SET_NO_SHADOW, WINDOWS } from "./hallSet";
import { mergeSet } from "./mergeSet";
import { bannerTexture, flagTexture, orbitWallTexture, planWallTexture } from "./setTextures";

const W = LAYOUT.width;
const D = LAYOUT.depth;

/** Daylight through the glazing: a cool sky white, brighter than any lit surface. */
const DAY = new Color(1.55, 1.68, 1.85);
/** Interior haze: light grey-blue by day, near black in blackout. */
const HAZE_DAY = new Color("#5d6672");
const HAZE_NIGHT = new Color("#0b0d10");

type Sign = { key: string; at: [number, number, number]; rotY: number; size: [number, number]; kind: "print" | "led"; frame?: boolean };

/** Signage positions (facility frame): flag and banner on the back wall, LED walls on the front wall and right gable. */
const SIGNS: Sign[] = [
  // Fixed to the inner flanges of the wall columns (which stand inside the wall line).
  { key: "flag", at: [12, 9.25, D - 0.1], rotY: Math.PI, size: [4.5, 3], kind: "print" },
  { key: "banner", at: [36, 9.2, D - 0.1], rotY: Math.PI, size: [24, 3], kind: "print" },
  { key: "orbit", at: [24, 8.4, 0.25], rotY: 0, size: [9.6, 5.4], kind: "led", frame: true },
  { key: "plan", at: [W - 0.25, 8.4, 20], rotY: -Math.PI / 2, size: [9.6, 5.4], kind: "led", frame: true },
];

function daylightGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (const w of WINDOWS) {
    const g = new PlaneGeometry(w.size[0], w.size[1]);
    if (w.facing < 0) g.rotateY(Math.PI);
    g.translate(...w.at);
    parts.push(g);
  }
  for (const r of ROOFLIGHTS) {
    const g = new PlaneGeometry(r.size[0], r.size[1]);
    g.rotateX(Math.PI / 2);
    g.translate(...r.at);
    parts.push(g);
  }
  const merged = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  return merged;
}

export function HangarSet({ blackout, active }: { blackout: { current: number }; active: boolean }) {
  const lib = useContext(LibraryContext)!;
  const shadows = useContext(ShadowsContext);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const batches = useMemo(() => mergeSet(HANGAR_SET, (s) => lib.geometry(s), (id) => !SET_NO_SHADOW.includes(id)), [lib]);
  const daylight = useMemo(() => ({ geometry: daylightGeometry(), material: new MeshBasicMaterial({ color: DAY.clone() }) }), []);
  const signs = useMemo(() => {
    const a = Math.min(8, gl.capabilities.getMaxAnisotropy());
    const maps: Record<string, Texture> = { flag: flagTexture(a), banner: bannerTexture(a), orbit: orbitWallTexture(a), plan: planWallTexture(a) };
    return SIGNS.map((s) => ({
      ...s,
      geometry: new PlaneGeometry(s.size[0], s.size[1]),
      material:
        s.kind === "led"
          ? new MeshStandardMaterial({ color: "#000000", emissive: "#ffffff", emissiveMap: maps[s.key], emissiveIntensity: 1.15, roughness: 0.35, metalness: 0 })
          : new MeshStandardMaterial({ map: maps[s.key], roughness: s.key === "flag" ? 0.9 : 0.7, metalness: 0 }),
      map: maps[s.key],
    }));
  }, [gl]);
  useEffect(
    () => () => {
      for (const b of batches) b.geometry.dispose();
    },
    [batches],
  );
  useEffect(
    () => () => {
      daylight.geometry.dispose();
      daylight.material.dispose();
    },
    [daylight],
  );
  useEffect(
    () => () => {
      for (const s of signs) {
        s.geometry.dispose();
        s.material.dispose();
        s.map.dispose();
      }
    },
    [signs],
  );
  // Blackout (CRF-06): the covers close over the glazing and the haze darkens with the lights.
  const level = useRef(0);
  useFrame((_, dt) => {
    if (!active) return;
    level.current += ((blackout.current ?? 0) - level.current) * Math.min(1, dt * 2.5);
    const k = 1 - 0.96 * level.current;
    daylight.material.color.copy(DAY).multiplyScalar(k);
    const fog = scene.fog;
    if (fog instanceof Fog) fog.color.lerpColors(HAZE_DAY, HAZE_NIGHT, level.current);
  });
  const frame = lib.geometry(box(9.9, 5.7, 0.14));
  return (
    <group position={FACILITY_OFFSET}>
      {batches.map((b) => (
        <mesh key={`${b.mat}:${b.cast}`} geometry={b.geometry} material={lib.material(b.mat)} castShadow={shadows && b.cast} receiveShadow={shadows} />
      ))}
      <mesh geometry={daylight.geometry} material={daylight.material} />
      {signs.map((s) => (
        <group key={s.key} position={s.at} rotation={[0, s.rotY, 0]}>
          <mesh geometry={s.geometry} material={s.material} receiveShadow={shadows && s.kind === "print"} />
          {s.frame && <mesh geometry={frame} material={lib.material("dark-anodised")} position={[0, 0, -0.08]} />}
        </group>
      ))}
    </group>
  );
}
