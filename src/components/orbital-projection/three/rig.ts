// Camera rig shared by every interactive view: orbit about a target, or look around from a fixed eye.
// Pointer drag rotates, wheel/pinch zooms, keyboard arrows nudge. Values ease toward goals; a user
// gesture marks the rig as being inspected so guided playback can wait (no scene advances while the
// user inspects). Frame conventions are applied by the consumer (body, ECI or Y-up worlds).
import { clamp } from "@/lib/orbital-projection/engine/math";

export type V3 = [number, number, number];

export interface RigPose {
  az: number;
  el: number;
  dist: number;
  target: V3;
  fov: number;
}

export interface RigLimits {
  dist: [number, number];
  el: [number, number];
  /** Rotation enabled. */
  rotate: boolean;
  zoom: boolean;
}

const DEFAULT_LIMITS: RigLimits = { dist: [2, 400], el: [-85, 85], rotate: true, zoom: true };

export class OrbitRig {
  pose: RigPose = { az: 30, el: 15, dist: 40, target: [0, 0, 0], fov: 40 };
  goal: RigPose = { ...this.pose, target: [0, 0, 0] };
  limits: RigLimits = { ...DEFAULT_LIMITS };
  /** "orbit": eye on a sphere about the target; "look": eye at the target, az/el is the view direction. */
  kind: "orbit" | "look" = "orbit";
  /** Wall time (ms) of the last user input. */
  lastInput = 0;
  /** Slow automatic azimuth drift, deg/s (paused while the user interacts and under reduced motion). */
  drift = 0;
  reducedMotion = false;
  /** Handedness of the consumer's azimuth (body frame azimuth runs clockwise seen from above). */
  azSign = 1;
  private dragging = false;
  private pointers = new Map<number, { x: number; y: number }>();
  private pinch = 0;

  get inspecting() {
    return this.dragging || performance.now() - this.lastInput < 4000;
  }

  set(p: Partial<RigPose>, immediate = false) {
    this.goal = { ...this.goal, ...p, target: p.target ? [...p.target] : this.goal.target };
    if (immediate || this.reducedMotion) this.pose = { ...this.goal, target: [...this.goal.target] };
  }

  /** Ease toward the goal; time constant ~0.45 s (instant under reduced motion). */
  update(dt: number) {
    if (this.drift && !this.inspecting && !this.reducedMotion) this.goal.az += this.drift * dt;
    const k = this.reducedMotion ? 1 : 1 - Math.exp(-dt / 0.45);
    const p = this.pose, g = this.goal;
    let daz = g.az - p.az;
    daz = ((daz + 540) % 360) - 180;
    p.az += daz * k;
    p.el += (g.el - p.el) * k;
    p.dist = Math.exp(Math.log(p.dist) + (Math.log(g.dist) - Math.log(p.dist)) * k);
    p.fov += (g.fov - p.fov) * k;
    for (let i = 0; i < 3; i++) p.target[i] += (g.target[i] - p.target[i]) * k;
    return p;
  }

  private touch() {
    this.lastInput = performance.now();
  }

  attach(el: HTMLElement) {
    const down = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      el.setPointerCapture(e.pointerId);
      this.dragging = true;
      this.touch();
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        this.pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    };
    const move = (e: PointerEvent) => {
      const prev = this.pointers.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.touch();
      if (this.pointers.size === 2 && this.limits.zoom) {
        const [a, b] = [...this.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.pinch > 0) this.zoom(this.pinch / Math.max(d, 1));
        this.pinch = d;
        return;
      }
      if (!this.limits.rotate) return;
      const s = this.kind === "look" ? this.goal.fov / Math.max(200, el.clientHeight) : 0.25;
      this.goal.az -= dx * s * this.azSign;
      this.goal.el = clamp(this.goal.el + dy * s, this.limits.el[0], this.limits.el[1]);
    };
    const up = (e: PointerEvent) => {
      this.pointers.delete(e.pointerId);
      if (!this.pointers.size) this.dragging = false;
      this.pinch = 0;
    };
    const wheel = (e: WheelEvent) => {
      if (!this.limits.zoom) return;
      e.preventDefault();
      this.touch();
      this.zoom(Math.exp(e.deltaY * 0.0012));
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
    };
  }

  zoom(f: number) {
    if (this.kind === "look") {
      this.goal.fov = clamp(this.goal.fov * f, 20, 100);
      return;
    }
    this.goal.dist = clamp(this.goal.dist * f, this.limits.dist[0], this.limits.dist[1]);
  }

  /** Keyboard: arrows rotate, +/- zoom. Returns true if handled. */
  key(k: string) {
    const step = 6;
    if (k === "ArrowLeft") this.goal.az -= step;
    else if (k === "ArrowRight") this.goal.az += step;
    else if (k === "ArrowUp") this.goal.el = clamp(this.goal.el + step, this.limits.el[0], this.limits.el[1]);
    else if (k === "ArrowDown") this.goal.el = clamp(this.goal.el - step, this.limits.el[0], this.limits.el[1]);
    else if (k === "+" || k === "=") this.zoom(0.85);
    else if (k === "-" || k === "_") this.zoom(1 / 0.85);
    else return false;
    this.touch();
    return true;
  }
}

/** Unit direction for az/el in a frame with the given "up" convention. */
export function sph(az: number, el: number, frame: "body" | "eci" | "yup"): V3 {
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
  if (frame === "body") return [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), -Math.sin(e)];
  if (frame === "eci") return [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)];
  return [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)];
}
