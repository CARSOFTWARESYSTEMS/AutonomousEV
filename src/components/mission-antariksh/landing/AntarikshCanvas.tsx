"use client";
// The WebGL canvas of the flagship cinematic. Loaded lazily, in the browser only. The director
// advances the shared clock, drives joints from the engineering models and flies the camera
// along each scene's shot; when paused, the visitor can orbit freely.
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei/core/OrbitControls";
import { SRGBColorSpace, Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { DriverBank, Facility, HangarBackground, HangarLighting, LibraryProvider } from "../three/scene";
import { OrbitalScene } from "../three/OrbitalScene";
import { Cell } from "../three/mutate";
import { SCENES, driversAt } from "./cinematic";
import type { CinematicClock } from "./clock";

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

function Director({ clock, bank, approach, blackout, reducedMotion, controls }: { clock: CinematicClock; bank: DriverBank; approach: Cell; blackout: Cell; reducedMotion: boolean; controls: React.RefObject<OrbitControlsImpl | null> }) {
  const camera = useThree((s) => s.camera);
  const tmp = useMemo(() => ({ p: new Vector3(), q: new Vector3(), a: new Vector3(), b: new Vector3() }), []);
  useFrame((_, dt) => {
    if (!reducedMotion) clock.advance(dt);
    const s = SCENES[clock.scene];
    const u = reducedMotion ? 0.35 : ease(Math.min(1, clock.t / s.duration));
    const drivers = driversAt(s.id, reducedMotion ? s.duration * 0.6 : clock.t, s.duration);
    for (const [id, values] of Object.entries(drivers)) {
      if (id === "orbit") approach.set(values.approach);
      else bank.set(id, values);
    }
    blackout.set(drivers.facility?.blackout ?? 0);
    if (!clock.playing && !reducedMotion) return;
    tmp.a.set(...s.from.pos);
    tmp.b.set(...s.to.pos);
    tmp.p.lerpVectors(tmp.a, tmp.b, u);
    tmp.a.set(...s.from.target);
    tmp.b.set(...s.to.target);
    tmp.q.lerpVectors(tmp.a, tmp.b, u);
    camera.position.copy(tmp.p);
    camera.lookAt(tmp.q);
    controls.current?.target.copy(tmp.q);
  });
  return null;
}

function Adaptive() {
  const setDpr = useThree((s) => s.setDpr);
  const stats = useRef({ frames: 0, time: 0, done: false });
  useFrame((_, dt) => {
    const s = stats.current;
    if (s.done) return;
    s.frames += 1;
    if (s.frames <= 30) return;
    s.time += dt;
    if (s.frames >= 120) {
      s.done = true;
      if (s.time / 90 > 1 / 40) setDpr(1);
    }
  });
  return null;
}

/** Read-only renderer counters for performance checks (development, or ?twin-debug). */
function DebugInfo() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && !window.location.search.includes("twin-debug")) return;
    const w = window as Window & { __antariksh?: { info: () => Record<string, number> } };
    w.__antariksh = { info: () => ({ calls: gl.info.render.calls, triangles: gl.info.render.triangles, geometries: gl.info.memory.geometries, textures: gl.info.memory.textures, programs: gl.info.programs?.length ?? 0 }) };
    return () => {
      delete w.__antariksh;
    };
  }, [gl]);
  return null;
}

export default function AntarikshCanvas({ clock, quality, reducedMotion, onReady }: { clock: CinematicClock; quality: "high" | "low"; reducedMotion: boolean; onReady: () => void }) {
  const [bank] = useState(() => new DriverBank());
  const [approach] = useState(() => new Cell(40));
  const [blackout] = useState(() => new Cell(0));
  const [scene, setScene] = useState(clock.scene);
  const [playing, setPlaying] = useState(clock.playing);
  const controls = useRef<OrbitControlsImpl>(null);
  useEffect(() => clock.onScene(setScene), [clock]);
  useEffect(() => {
    const id = window.setInterval(() => setPlaying(clock.playing), 300);
    return () => window.clearInterval(id);
  }, [clock]);
  const env = SCENES[scene].env;
  const high = quality === "high";
  return (
    <Canvas
      dpr={high ? [1, 1.75] : 1}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 38, near: 0.1, far: 12000, position: [26, 9, 34] }}
      onCreated={({ gl }) => {
        gl.outputColorSpace = SRGBColorSpace;
        gl.setClearColor("#03060b", 1);
        onReady();
      }}
      aria-hidden="true"
    >
      <LibraryProvider>
        {env === "orbit" ? (
          <OrbitalScene approach={approach} playing={playing && !reducedMotion} />
        ) : (
          <>
            <HangarBackground />
            <HangarLighting blackout={blackout} />
            <Facility bank={bank} />
          </>
        )}
      </LibraryProvider>
      <Director clock={clock} bank={bank} approach={approach} blackout={blackout} reducedMotion={reducedMotion} controls={controls} />
      <OrbitControls ref={controls} enabled={!playing} enablePan={false} enableDamping dampingFactor={0.1} rotateSpeed={0.6} zoomSpeed={0.6} minDistance={2} maxDistance={180} />
      {high && <Adaptive />}
      <DebugInfo />
    </Canvas>
  );
}
