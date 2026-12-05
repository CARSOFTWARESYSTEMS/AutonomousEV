"use client";
// The mission simulator's 3D view: the facility, joints driven by the phase's models, and the
// camera easing to the systems acting in the current phase.
import { useMemo, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { SRGBColorSpace, Vector3 } from "three";
import { DriverBank, Facility, HangarBackground, HangarLighting, LibraryProvider } from "../three/scene";
import { SCENES, driversAt } from "../landing/cinematic";
import type { PhaseId } from "@/lib/mission-antariksh/scenario";
import { PHASES } from "@/lib/mission-antariksh/scenario";

/** Which cinematic scene (camera and joint models) represents each mission phase. */
const SCENE_OF: Record<PhaseId, string> = {
  prelaunch: "modules",
  launch: "systems",
  ascent: "systems",
  orbit: "modules",
  rendezvous: "docking",
  docking: "docking",
  transfer: "modules",
  robotics: "docking",
  eva: "eva",
  reentry: "systems",
  descent: "systems",
  splashdown: "modules",
};

function Director({ t, phase, bank }: { t: number; phase: PhaseId; bank: DriverBank }) {
  const camera = useThree((s) => s.camera);
  const tmp = useMemo(() => ({ p: new Vector3(), q: new Vector3(), look: new Vector3() }), []);
  useFrame((_, dt) => {
    const sc = SCENES.find((s) => s.id === SCENE_OF[phase])!;
    const ph = PHASES.find((p) => p.id === phase)!;
    const u = Math.min(1, Math.max(0, (t - ph.from) / (ph.to - ph.from)));
    for (const [id, v] of Object.entries(driversAt(sc.id, u * sc.duration, sc.duration))) if (id !== "orbit" && id !== "facility") bank.set(id, v);
    // Follow the scene's shot through the phase, as the cinematic does.
    const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    tmp.p.set(...sc.from.pos).lerp(tmp.q.set(...sc.to.pos), e);
    tmp.look.set(...sc.from.target).lerp(tmp.q.set(...sc.to.target), e);
    const k = 1 - Math.exp(-dt * 1.5);
    camera.position.lerp(tmp.p, k);
    camera.lookAt(tmp.look);
  });
  return null;
}

export default function SimCanvas({ t, phase, quality }: { t: number; phase: PhaseId; quality: "high" | "low" }) {
  const [bank] = useState(() => new DriverBank());
  return (
    <Canvas dpr={quality === "high" ? [1, 1.75] : 1} gl={{ antialias: true, alpha: false }} camera={{ fov: 38, near: 0.1, far: 1500, position: [30, 40, 60] }} onCreated={({ gl }) => { gl.outputColorSpace = SRGBColorSpace; }} aria-hidden="true">
      <LibraryProvider>
        <HangarBackground />
        <HangarLighting />
        <Facility bank={bank} />
      </LibraryProvider>
      <Director t={t} phase={phase} bank={bank} />
    </Canvas>
  );
}
