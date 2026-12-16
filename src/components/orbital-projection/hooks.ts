"use client";
// Small hooks binding React to the runtime: the runtime itself, its version (re-render on mission and
// client changes), shared tickers for live readouts, and DOM views registered with the WebGL renderer.
import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";
import { runtime, type Runtime } from "./runtime";
import type { FrameInfo, Rect, Stage } from "./three/Renderer";

const noop = () => () => {};

/** The page runtime on the client; null during server rendering. */
export function useRuntime(): Runtime | null {
  return useSyncExternalStore(noop, runtime, () => null);
}

/** Re-render whenever the runtime announces a change (commands, clients, recording, textures). */
export function useRuntimeVersion(rt: Runtime | null) {
  return useSyncExternalStore(
    (cb) => (rt ? rt.subscribe(cb) : () => {}),
    () => (rt ? rt.version : 0),
    () => 0,
  );
}

const tickers = new Map<number, { value: number; subs: Set<() => void>; timer: ReturnType<typeof setInterval> | null }>();
function ticker(hz: number) {
  let t = tickers.get(hz);
  if (!t) {
    t = { value: 0, subs: new Set(), timer: null };
    tickers.set(hz, t);
  }
  return t;
}

/** A counter that advances `hz` times per second: use it to refresh live telemetry text. */
export function useTicker(hz: number) {
  return useSyncExternalStore(
    (cb) => {
      const t = ticker(hz);
      t.subs.add(cb);
      if (!t.timer)
        t.timer = setInterval(() => {
          t.value++;
          for (const f of t.subs) f();
        }, 1000 / hz);
      return () => {
        t.subs.delete(cb);
        if (!t.subs.size && t.timer) {
          clearInterval(t.timer);
          t.timer = null;
        }
      };
    },
    () => ticker(hz).value,
    () => 0,
  );
}

/** Register a DOM element as a 3D view drawn by `stage` with per-frame `params`. */
export function useView(ref: RefObject<HTMLElement | null>, id: string, stage: (rt: Runtime) => Stage | null, params: (rt: Runtime, info?: FrameInfo) => unknown, order = 0) {
  const rt = useRuntime();
  const renderer = rt?.renderer ?? null;
  const latest = useRef({ stage, params });
  useEffect(() => {
    latest.current = { stage, params };
  });
  useEffect(() => {
    const el = ref.current;
    if (!rt || !renderer || !el) return;
    const proxy: Stage = {
      draw(gl, rect: Rect, info, p) {
        const s = latest.current.stage(rt);
        if (s) s.draw(gl, rect, info, p);
      },
    };
    return renderer.add(id, { el, stage: proxy, params: () => latest.current.params(rt), order });
  }, [rt, renderer, id, ref, order]);
}
