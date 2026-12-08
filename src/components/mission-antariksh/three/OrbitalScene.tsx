"use client";
// Scene 01 · the simulated mission environment. Representative Gaganyaan (CM + SM with deployed
// SsET 11 wings) approaching a representative BAS stack (BAM, BLM, node, BUM) in low Earth orbit,
// built from the same engineering assemblies as the terrestrial modules. Not official geometry;
// the station's large arrays and truss are generic. The approach follows the CW model.
import { useContext, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import RealEarth from "@/components/space-3d/RealEarth";
import { Starfield } from "@/app/space/components/showcase/SpaceBackdrop";
import { BAM, BLM, BNM, BUM, CM, SM } from "@/data/mission-antariksh/assemblies/aim";
import { SOLAR } from "@/data/mission-antariksh/assemblies/sset";
import { DEFAULT_VIEW, DriversContext, LibraryContext, PartView } from "./AssemblyView";
import { StudioEnvironment } from "./scene";

const SUN: [number, number, number] = [-0.45, 0.55, 0.7];
const hidden = { ...DEFAULT_VIEW, skip: new Set(["CM.LADDER", "DSA.SM", "DSA.CTRL", "BUM.SADDLE", "BLM.SADDLE"]) };
const still = { current: {} as Record<string, number> };
const deployed = { current: { theta: Math.PI / 2, fold: 0 } };

/** Generic station arrays and a lattice truss (not BAS geometry: the EoI defines none). */
function StationArrays() {
  const lib = useContext(LibraryContext)!;
  const cells = lib.material("solar-cell");
  const steel = lib.material("aluminium");
  const dark = lib.material("dark-anodised");
  const blanket = lib.material("silver-foil");
  // Truss bays every 1.5 m along 30 m: four longerons, battens and one diagonal per face.
  const bays = Array.from({ length: 20 }, (_, i) => -14.25 + i * 1.5);
  return (
    <group position={[0, 4.6, 0]}>
      {[[-0.35, -0.35], [-0.35, 0.35], [0.35, -0.35], [0.35, 0.35]].map(([y, z]) => (
        <mesh key={`${y}${z}`} material={steel} position={[0, y, z]}>
          <boxGeometry args={[30, 0.08, 0.08]} />
        </mesh>
      ))}
      {bays.map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh material={steel}>
            <boxGeometry args={[0.06, 0.7, 0.06]} />
          </mesh>
          <mesh material={steel} rotation={[Math.PI / 2, 0, 0]}>
            <boxGeometry args={[0.06, 0.7, 0.06]} />
          </mesh>
          <mesh material={steel} rotation={[0, 0, Math.atan2(0.7, 1.5)]} position={[0.75, 0, 0.35]}>
            <boxGeometry args={[1.65, 0.04, 0.04]} />
          </mesh>
          <mesh material={steel} rotation={[0, 0, -Math.atan2(0.7, 1.5)]} position={[0.75, 0, -0.35]}>
            <boxGeometry args={[1.65, 0.04, 0.04]} />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((s) =>
        [-1, 1].map((d) => (
          <group key={`${s}${d}`} position={[s * 12, 0, d * 5.4]}>
            {/* Two blankets per wing on a central mast, with a tensioning box at the tip. */}
            {[-1.55, 1.55].map((x) => (
              <mesh key={x} material={cells} position={[x, 0, 0]}>
                <boxGeometry args={[2.9, 0.03, 8.4]} />
              </mesh>
            ))}
            <mesh material={blanket} position={[0, 0, 0]}>
              <boxGeometry args={[0.16, 0.12, 8.6]} />
            </mesh>
            <mesh material={dark} position={[0, 0, d * 4.45]}>
              <boxGeometry args={[6.3, 0.18, 0.3]} />
            </mesh>
          </group>
        )),
      )}
      <mesh material={dark} position={[0, -2.2, 0]}>
        <boxGeometry args={[0.6, 4, 0.6]} />
      </mesh>
    </group>
  );
}

/** The station's fixed attitude in the orbital context (callouts transform their anchors by it). */
export const STATION_ROT: [number, number, number] = [0.18, -0.5, 0.06];

export function OrbitalScene({ approach, playing, environment = true }: { approach: { current: number }; playing: boolean; /** Attach studio reflections (false where the canvas manages environments). */ environment?: boolean }) {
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
  useFrame(() => {
    // The station holds its attitude (no decorative spin). The chaser's distance to the node's radial port comes from the CW approach (metres).
    if (chaser.current) chaser.current.position.set(-3, 0, 1.6 + approach.current);
  });
  return (
    <>
      {environment && <StudioEnvironment intensity={0.35} />}
      <hemisphereLight args={["#9fb4d8", "#0b1430", 0.3]} />
      <directionalLight position={[SUN[0] * 100, SUN[1] * 100, SUN[2] * 100]} intensity={3.2} color="#fff2df" />
      <directionalLight position={[40, -60, -30]} intensity={0.5} color="#4f7bd6" />
      <Starfield count={1800} radius={4000} />
      <RealEarth radius={1400} position={[0, -1650, -900]} sun={SUN} playing={playing} detail="4k" exposure={0.9} />
      <group ref={station} rotation={STATION_ROT}>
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
