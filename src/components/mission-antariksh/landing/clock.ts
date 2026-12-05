// The cinematic's clock, shared by the WebGL director (which advances it every frame) and the
// DOM controls (play, pause, restart, scene selection). Methods only, so React state is touched
// only when a scene changes.
import { SCENES } from "./cinematic";

type Listener = (scene: number) => void;

export class CinematicClock {
  scene = 0;
  t = 0;
  playing = true;
  /** Advance to the next scene automatically. */
  autoAdvance = true;
  private listeners = new Set<Listener>();
  private fadeListeners = new Set<(fading: boolean) => void>();
  private fading = false;

  onScene(l: Listener) {
    this.listeners.add(l);
    return () => void this.listeners.delete(l);
  }

  onFade(l: (fading: boolean) => void) {
    this.fadeListeners.add(l);
    return () => void this.fadeListeners.delete(l);
  }

  get def() {
    return SCENES[this.scene];
  }

  advance(dt: number) {
    if (!this.playing) return;
    this.t += Math.min(dt, 0.1);
    const d = this.def.duration;
    if (this.autoAdvance && !this.fading && this.t > d - 0.55) this.setFade(true);
    if (this.t >= d) {
      if (this.autoAdvance) this.goto((this.scene + 1) % SCENES.length);
      else this.t = d;
    }
  }

  goto(i: number) {
    this.scene = ((i % SCENES.length) + SCENES.length) % SCENES.length;
    this.t = 0;
    this.setFade(false);
    for (const l of this.listeners) l(this.scene);
  }

  restart() {
    this.playing = true;
    this.goto(0);
  }

  setPlaying(p: boolean) {
    this.playing = p;
  }

  private setFade(f: boolean) {
    if (this.fading === f) return;
    this.fading = f;
    for (const l of this.fadeListeners) l(f);
  }
}
