// The cinematic's clock, shared by the WebGL director (which advances it every frame) and the
// DOM controls (play, pause, previous, next, scene selection). Methods only, so React state is
// touched only when a scene, the play state or the transition changes.
//
// Transitions: within the facility the director cuts between shots under a brief in-canvas dim
// (DimOverlay in AntarikshCanvas; the interior shots sit in different bays and rooms, and flights
// between them crossed walls). A change of world (facility ↔ orbital context) dims the stage here
// for 0.4 s, long enough to hide the swap of lighting and environment, never a black flash.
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
  private playListeners = new Set<(playing: boolean) => void>();
  private fading = false;

  onScene(l: Listener) {
    this.listeners.add(l);
    return () => void this.listeners.delete(l);
  }

  onFade(l: (fading: boolean) => void) {
    this.fadeListeners.add(l);
    return () => void this.fadeListeners.delete(l);
  }

  onPlaying(l: (playing: boolean) => void) {
    this.playListeners.add(l);
    return () => void this.playListeners.delete(l);
  }

  get def() {
    return SCENES[this.scene];
  }

  /** True when the next scene is in the other world (facility ↔ orbit). */
  private worldChangeNext() {
    return SCENES[(this.scene + 1) % SCENES.length].env !== this.def.env;
  }

  advance(dt: number) {
    if (!this.playing) return;
    this.t += Math.min(dt, 0.1);
    const d = this.def.duration;
    if (this.autoAdvance && !this.fading && this.t > d - 0.4 && this.worldChangeNext()) this.setFade(true);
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

  next() {
    this.goto(this.scene + 1);
  }

  previous() {
    this.goto(this.scene - 1);
  }

  restart() {
    this.setPlaying(true);
    this.goto(0);
  }

  setPlaying(p: boolean) {
    if (this.playing === p) return;
    this.playing = p;
    for (const l of this.playListeners) l(p);
  }

  private setFade(f: boolean) {
    if (this.fading === f) return;
    this.fading = f;
    for (const l of this.fadeListeners) l(f);
  }
}
