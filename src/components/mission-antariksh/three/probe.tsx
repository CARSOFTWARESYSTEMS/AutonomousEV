"use client";
// Rendering-stability probe (development, or ?twin-debug): holds the camera where the scene put
// it and renders a run of frames, optionally nudging the camera sideways by ±eps metres on
// alternate frames. With eps = 0 any pixel that changes is temporal instability (noise, a material
// or light that changes on its own); with a nudge far below one pixel, pixels that swap colour are
// z-fighting. Used by the R2 flicker measurements (docs/mission-antariksh/R2-RENDERING-REPORT.md).
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3, type Camera } from "three";

const right = new Vector3();

function nudge(camera: Camera, by: number) {
  right.setFromMatrixColumn(camera.matrixWorld, 0);
  camera.position.addScaledVector(right, by);
  camera.updateMatrixWorld();
}

export function TwinProbe() {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const run = useRef({ frames: 0, eps: 0, n: 0, applied: 0 });
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && !window.location.search.includes("twin-debug")) return;
    const w = window as Window & { __twinProbe?: { run: (frames: number, eps?: number) => void } };
    w.__twinProbe = {
      run: (frames, eps = 0) => {
        run.current = { frames, eps, n: 0, applied: 0 };
        invalidate();
      },
    };
    return () => {
      delete w.__twinProbe;
    };
  }, [invalidate]);
  useFrame(() => {
    const r = run.current;
    if (r.frames <= 0) return;
    // Undo last frame's nudge (the director may already have reset the pose; then this is a no-op
    // difference of at most eps), then apply this frame's.
    if (r.applied) nudge(camera, -r.applied);
    r.applied = r.eps ? (r.n % 2 ? r.eps : -r.eps) : 0;
    if (r.applied) nudge(camera, r.applied);
    r.n += 1;
    r.frames -= 1;
    invalidate();
  });
  return null;
}
