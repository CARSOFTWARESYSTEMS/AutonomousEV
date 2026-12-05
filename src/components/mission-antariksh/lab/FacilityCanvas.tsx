"use client";
import { useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei/core/OrbitControls";
import { SRGBColorSpace } from "three";
import { DEFAULT_VIEW } from "../three/AssemblyView";
import { DriverBank, Facility, HangarBackground, HangarLighting, LibraryProvider, systemOfPart } from "../three/scene";
import { Cell } from "../three/mutate";

export default function FacilityCanvas({ quality, blackout, onHover, onPick }: { quality: "high" | "low"; blackout: boolean; onHover: (slug: string | null, x?: number, y?: number) => void; onPick: (slug: string) => void }) {
  const [bank] = useState(() => new DriverBank());
  const [dark] = useState(() => new Cell(0));
  const [hovered, setHovered] = useState<string | null>(null);
  useEffect(() => dark.set(blackout ? 1 : 0), [dark, blackout]);
  const state = useMemo(() => ({ ...DEFAULT_VIEW, hovered }), [hovered]);
  return (
    <Canvas dpr={quality === "high" ? [1, 1.75] : 1} gl={{ antialias: true, alpha: false }} camera={{ fov: 36, near: 0.5, far: 1200, position: [52, 58, 78] }} onCreated={({ gl }) => (gl.outputColorSpace = SRGBColorSpace)} onPointerMissed={() => onHover(null)}>
      <LibraryProvider>
        <HangarBackground />
        <HangarLighting blackout={dark} />
        <Facility
          bank={bank}
          state={state}
          onHover={(id, e) => {
            setHovered(id);
            if (!id) return onHover(null);
            const r = (e?.nativeEvent.target as HTMLElement | undefined)?.getBoundingClientRect();
            onHover(systemOfPart(id), (e?.nativeEvent.clientX ?? 0) - (r?.left ?? 0), (e?.nativeEvent.clientY ?? 0) - (r?.top ?? 0));
          }}
          onPick={(id) => onPick(systemOfPart(id))}
        />
      </LibraryProvider>
      <OrbitControls makeDefault target={[0, 2, 0]} enableDamping dampingFactor={0.1} maxPolarAngle={Math.PI / 2.05} minDistance={8} maxDistance={180} />
    </Canvas>
  );
}
