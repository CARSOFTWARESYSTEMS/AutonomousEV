"use client";
// A live view of one display profile, drawn by the shared renderer into this element's rectangle. With a
// tile it renders exactly what that display client holds (its own, possibly stale, state); without one it
// renders the host's state.
import { useRef } from "react";
import type { ProfileId } from "@/lib/orbital-projection/engine/viewports";
import { useView } from "../hooks";
import type { Tile } from "../runtime";
import { Adapt, profileCamera, targetExposure, type SpaceParams } from "../three/SpaceStage";

export function ProfileView({ id, profile, tile, className, hidden, order = 1 }: { id: string; profile: ProfileId; tile?: Tile | null; className?: string; hidden?: boolean; order?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const adapt = useRef<Adapt | null>(null);
  const last = useRef(0);
  useView(
    ref,
    id,
    (rt) => rt.space,
    (rt): SpaceParams | null => {
      if (hidden) return null;
      if (tile) {
        const v = rt.facility.profile.get(tile.client.profile)?.video;
        if (v === "off" || v === "no-signal") return null;
      }
      const d = tile ? tile.client.derived() : rt.d;
      if (!d) return null;
      if (tile) tile.client.frame();
      const now = performance.now();
      const dt = last.current ? Math.min(0.2, (now - last.current) / 1000) : 0;
      last.current = now;
      const a = tile ? tile.adapt : (adapt.current ??= new Adapt(1));
      a.update(targetExposure(d, "exterior"), dt || 1 / 60);
      return {
        d,
        config: tile?.client.snapshot?.config ?? rt.engine.config,
        camera: profileCamera(tile ? tile.client.profile : profile, now / 1000),
        exposure: a.value,
        exterior: true,
        interior: false,
        nightGain: 0.006,
      };
    },
    order,
  );
  return <div ref={ref} className={className} />;
}
