// The director: one camera "shot" at a time for the hero and the Experience. Shots of the same kind
// ease into each other; a change of kind (outside → inside, orbit → facility) cuts through a short fade.
// The user can take the camera at any moment; the rig records it and guided playback waits.
import { offsetLook, qBodyCam } from "@/lib/orbital-projection/engine/attitude";
import { add, type Vec3 } from "@/lib/orbital-projection/engine/math";
import { EVA_POINTS, WINDOWS } from "@/lib/orbital-projection/engine/station";
import { profile, profilePose, type ProfileId } from "@/lib/orbital-projection/engine/viewports";
import type { Runtime } from "./runtime";
import type { FacilityParams } from "./three/facility/FacilityStage";
import type { HardwareParams } from "./three/hardware/HardwareStage";
import type { FrameInfo } from "./three/Renderer";
import { OrbitRig, sph, type V3 } from "./three/rig";
import { Adapt, chaseCamera, globeCamera, lookAtQ, targetExposure, type Overlays, type SpaceCamera, type SpaceParams } from "./three/SpaceStage";

interface ShotCommon {
  overlays?: Overlays;
  floods?: number;
  /** Show the illustrative visiting vehicle, approaching along +X from `range` m. */
  visitor?: { range: number; closingMs: number };
}
export type Shot = ShotCommon &
  (
    | { kind: "chase"; az: number; el: number; dist: number; target?: V3; fov?: number; drift?: number; shift?: [number, number] }
    | { kind: "interior"; eye: V3; az: number; el: number; fov?: number }
    | { kind: "window"; profile: ProfileId; az?: number; el?: number }
    | { kind: "eva"; point: string; az?: number; el?: number; fov?: number }
    | { kind: "globe"; az: number; el: number; dist: number; fov?: number; drift?: number }
    | { kind: "facility"; az: number; el: number; dist: number; target: V3; fov?: number; drift?: number; cutaway?: boolean; hall?: number; highlight?: string; blend?: 0 | 1 | 2 }
    | { kind: "hardware"; assembly: string; az?: number; el?: number; dist?: number; explode?: number; optical?: boolean; selected?: string; xray?: boolean }
  );

export type StageKind = "space" | "facility" | "hardware";
export const stageOf = (s: Shot): StageKind => (s.kind === "facility" ? "facility" : s.kind === "hardware" ? "hardware" : "space");

export class Director {
  readonly rig = new OrbitRig();
  shot: Shot = { kind: "chase", az: 215, el: 10, dist: 52, target: [-1, 0, 0], fov: 38, drift: 1.2 };
  readonly adapt = new Adapt(1);
  fadeEl: HTMLElement | null = null;
  /** Element faded for cuts (set once the console mounts). */
  attachFade(el: HTMLElement | null) {
    this.fadeEl = el;
  }
  setReducedMotion(on: boolean) {
    this.rig.reducedMotion = on;
  }
  /** Slow automatic orbit of the opening view, deg/s (0 stops it). */
  setDrift(degPerS: number) {
    this.rig.drift = degPerS;
  }
  private pending: Shot | null = null;
  private fadeAt = 0;
  private visitorStart = 0;

  constructor() {
    this.apply(this.shot, true);
  }

  /** Move to a shot: ease within a kind, fade-cut across kinds. */
  go(s: Shot) {
    const same = s.kind === this.shot.kind && !(s.kind === "window" && this.shot.kind === "window" && s.profile !== this.shot.profile) && !(s.kind === "eva" && this.shot.kind === "eva" && s.point !== this.shot.point) && !(s.kind === "hardware" && this.shot.kind === "hardware" && s.assembly !== this.shot.assembly);
    if (same || this.rig.reducedMotion) {
      this.shot = s;
      this.apply(s, this.rig.reducedMotion);
      return;
    }
    this.pending = s;
    this.fadeAt = performance.now();
    this.fadeEl?.setAttribute("data-on", "true");
  }

  private apply(s: Shot, immediate: boolean) {
    const r = this.rig;
    r.drift = 0;
    r.azSign = 1;
    r.limits = { dist: [2, 400], el: [-85, 85], rotate: true, zoom: true };
    if (s.visitor) this.visitorStart = performance.now();
    switch (s.kind) {
      case "chase":
        r.kind = "orbit";
        r.azSign = -1;
        r.limits.dist = [14, 320];
        r.drift = s.drift ?? 0;
        r.set({ az: s.az, el: s.el, dist: s.dist, target: s.target ?? [-1, 0, 0], fov: s.fov ?? 40 }, immediate);
        break;
      case "interior":
        r.kind = "look";
        r.limits.el = [-80, 80];
        r.set({ az: s.az, el: s.el, dist: 1, target: s.eye, fov: s.fov ?? 70 }, immediate);
        break;
      case "window":
        r.kind = "look";
        r.limits.el = [-30, 30];
        r.set({ az: s.az ?? 0, el: s.el ?? 0, dist: 1, target: [0, 0, 0], fov: profile(s.profile).fovDeg }, immediate);
        break;
      case "eva":
        r.kind = "look";
        r.limits.el = [-70, 70];
        r.set({ az: s.az ?? 0, el: s.el ?? 0, dist: 1, target: [0, 0, 0], fov: s.fov ?? 75 }, immediate);
        break;
      case "globe":
        r.kind = "orbit";
        r.limits = { dist: [9000, 80000], el: [-80, 80], rotate: true, zoom: true };
        r.drift = s.drift ?? 0;
        r.set({ az: s.az, el: s.el, dist: s.dist, target: [0, 0, 0], fov: s.fov ?? 32 }, immediate);
        break;
      case "facility":
        r.kind = "orbit";
        r.limits = { dist: [3, 60], el: [2, 85], rotate: true, zoom: true };
        r.drift = s.drift ?? 0;
        r.set({ az: s.az, el: s.el, dist: s.dist, target: s.target, fov: s.fov ?? 40 }, immediate);
        break;
      case "hardware":
        r.kind = "orbit";
        r.limits = { dist: [0.3, 12], el: [-60, 85], rotate: true, zoom: true };
        r.set({ az: s.az ?? 35, el: s.el ?? 22, dist: s.dist ?? 3, target: [0, 0, 0], fov: 32 }, immediate);
        break;
    }
  }

  /** Per frame: finish fades, ease the rig, adapt exposure. */
  update(info: FrameInfo, rt: Runtime) {
    if (this.pending && performance.now() - this.fadeAt > 240) {
      this.shot = this.pending;
      this.pending = null;
      this.apply(this.shot, true);
      // Snap exposure for the new kind so the cut does not flash.
      this.adapt.value = this.exposureTarget(rt);
      requestAnimationFrame(() => this.fadeEl?.setAttribute("data-on", "false"));
    }
    this.rig.update(info.dt);
    this.adapt.update(this.exposureTarget(rt), info.dt);
  }

  private exposureTarget(rt: Runtime) {
    const k = this.shot.kind;
    return targetExposure(rt.d, k === "interior" ? "interior" : k === "globe" ? "globe" : "exterior");
  }

  /** Eased lens shift, so a composition change glides rather than jumps. */
  private shiftCur: [number, number] = [0, 0];
  private shiftNow(goal: [number, number]): [number, number] {
    const k = this.rig.reducedMotion ? 1 : 0.06;
    this.shiftCur = [this.shiftCur[0] + (goal[0] - this.shiftCur[0]) * k, this.shiftCur[1] + (goal[1] - this.shiftCur[1]) * k];
    return this.shiftCur;
  }

  /** Space-stage camera for the current shot. */
  camera(): SpaceCamera | null {
    const s = this.shot, p = this.rig.pose;
    switch (s.kind) {
      case "chase": {
        const c = chaseCamera(p.az, p.el, p.dist, p.target as Vec3, p.fov);
        if (c.frame === "body" && s.shift) c.shift = this.shiftNow(s.shift);
        return c;
      }
      case "interior": {
        const dir = sph(p.az, p.el, "body");
        return { frame: "body", position: p.target as Vec3, q: lookAtQ(p.target as Vec3, add(p.target as Vec3, dir)), fovDeg: p.fov };
      }
      case "window": {
        const prof = profile(s.profile);
        const w = WINDOWS.find((x) => x.id === prof.source) ?? WINDOWS[0];
        const pose = profilePose(prof);
        const az = prof.azDeg + p.az, el = prof.elDeg + p.el;
        const o = offsetLook(w.normal, w.up, az, el);
        // As for display profiles: the near plane sits beyond the outer pane, so the module's own shell
        // between the eye and the window is not drawn.
        const near = Math.max(0.08, (w.eye + 0.12) * Math.cos((az * Math.PI) / 180) * Math.cos((el * Math.PI) / 180) + 0.08);
        return { frame: "body", position: pose.position, q: qBodyCam(o.look, o.up), fovDeg: p.fov, display: true, near };
      }
      case "eva": {
        const e = EVA_POINTS.find((x) => x.id === s.point) ?? EVA_POINTS[0];
        const o = offsetLook(e.look, e.up, p.az, p.el);
        return { frame: "body", position: e.position, q: qBodyCam(o.look, o.up), fovDeg: p.fov };
      }
      case "globe":
        // Measured from the subsolar direction (azimuth from the Sun's right ascension, elevation from its
        // declination), so az 0, el 0 faces the full day side whatever the date.
        return globeCamera(sph(p.az + this.sunRa, Math.max(-85, Math.min(85, p.el + this.sunDec)), "eci"), p.dist, p.fov);
      default:
        return null;
    }
  }

  /** The Sun's right ascension and declination, deg: the zero of globe-shot azimuth and elevation. */
  private sunRa = 0;
  private sunDec = 0;

  spaceParams(rt: Runtime): SpaceParams | null {
    const [sx, sy, sz] = rt.d.sun;
    this.sunRa = (Math.atan2(sy, sx) * 180) / Math.PI;
    this.sunDec = (Math.asin(Math.max(-1, Math.min(1, sz / Math.hypot(sx, sy, sz)))) * 180) / Math.PI;
    const cam = this.camera();
    if (!cam) return null;
    const s = this.shot;
    let visitor: SpaceParams["visitor"] = null;
    if (s.visitor) {
      // Illustrative straight-line approach along +X to the forward port, slowing as it closes.
      const t = Math.min(1, (performance.now() - this.visitorStart) / s.visitor.closingMs);
      const ease = 1 - Math.pow(1 - t, 2.2);
      const range = s.visitor.range * (1 - ease) + 1.2;
      visitor = { position: [7.6 + range, 0, 0], q: [0, 0, 0, 1] };
    }
    return {
      d: rt.d,
      config: rt.engine.config,
      camera: cam,
      exposure: this.adapt.value,
      interior: s.kind === "interior",
      exterior: true,
      overlays: s.overlays,
      floods: s.floods,
      visitor,
      nightGain: s.kind === "globe" ? 0.05 : 0.006,
    };
  }
}

/** Parameters for whichever stage the current shot uses. */
export function shotParams(dir: Director, rt: Runtime): unknown {
  const s = dir.shot;
  if (s.kind === "facility") return { pose: dir.rig.pose, cutaway: s.cutaway ?? false, hall: s.hall ?? 1, highlight: s.highlight ?? null, blend: s.blend ?? 0 } satisfies FacilityParams;
  if (s.kind === "hardware")
    return { pose: dir.rig.pose, assembly: s.assembly, selected: s.selected ?? null, explode: s.explode ?? 0, sequence: null, xray: s.xray ?? false, cutaway: false, isolate: false, measure: false, optical: s.optical ?? false, failure: false } satisfies HardwareParams;
  return dir.spaceParams(rt);
}

export const CABIN_EYE: V3 = [-0.6, 0.0, 0.1];
export const lookToward = (eye: V3, target: V3) => {
  const d = [target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]];
  const h = Math.hypot(d[0], d[1]);
  return { az: (Math.atan2(d[1], d[0]) * 180) / Math.PI, el: (Math.atan2(-d[2], h) * 180) / Math.PI };
};
