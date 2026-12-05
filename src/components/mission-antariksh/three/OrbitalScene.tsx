"use client";
// Scene 01 · the simulated mission environment. Representative Gaganyaan (CM + SM with deployed
// SsET 11 wings) approaching a representative BAS stack (BAM, BLM, node, BUM) in low Earth orbit,
// built from the same engineering assemblies as the terrestrial modules. Not official geometry;
// the station's large arrays and truss are generic. The approach follows the CW model.
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import RealEarth from "@/components/space-3d/RealEarth";
import { Starfield } from "@/app/space/components/showcase/SpaceBackdrop";
import { BAM, BLM, BNM, BUM, CM, SM } from "@/data/mission-antariksh/assemblies/aim";
import { SOLAR } from "@/data/mission-antariksh/assemblies/sset";
import { DEFAULT_VIEW, DriversContext, PartView } from "./AssemblyView";
import { StudioEnvironment } from "./scene";

const SUN: [number, number, number] = [-0.45, 0.55, 0.7];
const hidden = { ...DEFAULT_VIEW, skip: new Set(["CM.LADDER", "DSA.SM", "DSA.CTRL", "BUM.SADDLE", "BLM.SADDLE"]) };
const still = { current: {} as Record<string, number> };
const deployed = { current: { theta: Math.PI / 2, fold: 0 } };

/** Generic station arrays and truss (not BAS geometry: the EoI defines none). */
function StationArrays() {
  return (
    <group position={[0, 4.6, 0]}>
      <mesh>
        <boxGeometry args={[30, 0.5, 0.5]} />
        <meshStandardMaterial color="#9aa1ab" metalness={0.85} roughness={0.35} />
      </mesh>
      {[-1, 1].map((s) =>
        [-1, 1].map((d) => (
          <group key={`${s}${d}`} position={[s * 12, 0, d * 5.2]}>
            <mesh>
              <boxGeometry args={[6, 0.06, 8.6]} />
              <meshPhysicalMaterial color="#16234a" metalness={0.55} roughness={0.28} clearcoat={0.6} />
            </mesh>
            <mesh position={[0, 0.05, 0]}>
              <boxGeometry args={[6.1, 0.02, 0.12]} />
              <meshStandardMaterial color="#c9ced6" metalness={0.9} roughness={0.3} />
            </mesh>
          </group>
        )),
      )}
      <mesh position={[0, -2.2, 0]}>
        <boxGeometry args={[0.6, 4, 0.6]} />
        <meshStandardMaterial color="#2c313b" metalness={0.8} roughness={0.36} />
      </mesh>
    </group>
  );
}

export function OrbitalScene({ approach, playing }: { approach: { current: number }; playing: boolean }) {
  const chaser = useRef<Group>(null);
  const station = useRef<Group>(null);
  const modules = useMemo(
    () => [
      { a: BAM, at: [-15.3, -2, 0] as [number, number, number], rot: 0 },
      { a: BLM, at: [-9, 0, 0] as [number, number, number], rot: 0 },
      { a: BNM, at: [-3, 0, 0] as [number, number, number], rot: 0 },
      { a: BUM, at: [2.7, 0, 0] as [number, number, number], rot: Math.PI },
    ],
    [],
  );
  useFrame((_, dt) => {
    if (playing && station.current) station.current.rotation.y += dt * 0.012;
    // The chaser's distance to the node's radial port comes from the CW approach (metres).
    if (chaser.current) chaser.current.position.set(-3, 0, 1.6 + approach.current);
  });
  return (
    <>
      <StudioEnvironment intensity={0.35} />
      <hemisphereLight args={["#9fb4d8", "#0b1430", 0.3]} />
      <directionalLight position={[SUN[0] * 100, SUN[1] * 100, SUN[2] * 100]} intensity={3.2} color="#fff2df" />
      <directionalLight position={[40, -60, -30]} intensity={0.5} color="#4f7bd6" />
      <Starfield count={1800} radius={4000} />
      <RealEarth radius={1400} position={[0, -1650, -900]} sun={SUN} playing={playing} detail="4k" exposure={0.9} />
      <group ref={station} rotation={[0.18, -0.5, 0.06]}>
        <DriversContext.Provider value={still}>
          {modules.map(({ a, at, rot }) => (
            <group key={a.id} position={at} rotation={[0, rot, 0]}>
              <PartView node={a.root} state={hidden} />
            </group>
          ))}
        </DriversContext.Provider>
        <StationArrays />
        <group ref={chaser} rotation={[-Math.PI / 2, 0, 0]}>
          {/* Rotating −90° about x points the stack's +y (the CM nose, at local y = 0) at the port (−z). */}
          <group>
            <DriversContext.Provider value={still}>
              <group position={[0, -4.8, 0]}>
                <PartView node={SM.root} state={hidden} />
              </group>
              <group position={[0, -3.0, 0]}>
                <PartView node={CM.root} state={hidden} />
              </group>
            </DriversContext.Provider>
            <DriversContext.Provider value={deployed}>
              <group position={[0, -4.8, 0]}>
                <PartView node={SOLAR.root} state={hidden} />
              </group>
            </DriversContext.Provider>
          </group>
        </group>
      </group>
    </>
  );
}
