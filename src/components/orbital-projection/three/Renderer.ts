// One WebGL context for the whole page. Views are DOM elements: each frame the renderer measures every
// registered element, scissors its rectangle and asks the view's stage to draw it. A Mission Control quad
// layout, the Experience stage and an inspector preview are therefore one canvas, one set of textures
// and one shadow map, all drawn from the same mission state in the same frame.
import * as THREE from "three";
import { QUALITY, type Quality } from "./quality";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FrameInfo {
  /** Wall-clock seconds since the last frame (clamped). */
  dt: number;
  /** Wall-clock seconds since start. */
  time: number;
  dpr: number;
  frame: number;
}

export interface Stage {
  /** Draw into the current viewport/scissor. `rect` is in device pixels, bottom-left origin. */
  draw(gl: THREE.WebGLRenderer, rect: Rect, info: FrameInfo, params: unknown): void;
}

export interface ViewHandle {
  el: HTMLElement;
  stage: Stage;
  /** Called every frame for the view's current parameters; return null to skip the view. */
  params: () => unknown;
  /** Drawn first (lower) or later; the default is 0. */
  order?: number;
}

export interface RenderStats {
  fps: number;
  frameMs: number;
  calls: number;
  triangles: number;
  views: number;
  /** Device-pixel area drawn last frame. */
  pixels: number;
}

export class Renderer {
  readonly gl: THREE.WebGLRenderer;
  private views = new Map<string, ViewHandle>();
  private raf = 0;
  private last = 0;
  private start = performance.now();
  private frames = 0;
  private fpsWindow: number[] = [];
  private before: ((info: FrameInfo) => void)[] = [];
  private quality: Quality;
  private ro: ResizeObserver;
  stats: RenderStats = { fps: 0, frameMs: 0, calls: 0, triangles: 0, views: 0, pixels: 0 };
  lost = false;
  /** Pause drawing (the page is hidden or the canvas is off-screen). */
  paused = false;

  constructor(readonly canvas: HTMLCanvasElement, quality: Quality) {
    this.quality = quality;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: QUALITY[quality].msaa, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: false, stencil: false });
    this.gl.autoClear = false;
    this.gl.outputColorSpace = THREE.SRGBColorSpace;
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFSoftShadowMap;
    this.gl.shadowMap.autoUpdate = false;
    this.gl.setClearColor(0x000000, 1);
    this.applyDpr();
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onRestored);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
  }

  private onLost = (e: Event) => {
    e.preventDefault();
    this.lost = true;
  };
  private onRestored = () => {
    this.lost = false;
  };

  get maxAnisotropy() {
    return this.gl.capabilities.getMaxAnisotropy();
  }

  setQuality(q: Quality) {
    this.quality = q;
    this.applyDpr();
    this.resize();
  }

  private applyDpr() {
    this.gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, QUALITY[this.quality].maxDpr));
  }

  private resize() {
    const r = this.canvas.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    this.gl.setSize(r.width, r.height, false);
  }

  add(id: string, v: ViewHandle) {
    this.views.set(id, v);
    return () => {
      if (this.views.get(id) === v) this.views.delete(id);
    };
  }

  /** Work to run once per frame before any view is drawn (simulation tick, adaptation). */
  onBeforeFrame(fn: (info: FrameInfo) => void) {
    this.before.push(fn);
    return () => {
      this.before = this.before.filter((f) => f !== fn);
    };
  }

  run() {
    if (this.raf) return;
    this.last = performance.now();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      this.frame(now);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private frame(now: number) {
    const dt = Math.min(0.25, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (this.lost || this.paused || document.hidden) return;
    const t0 = performance.now();
    const dpr = this.gl.getPixelRatio();
    const info: FrameInfo = { dt, time: (now - this.start) / 1000, dpr, frame: this.frames++ };
    this.gl.info.autoReset = false;
    this.gl.info.reset();
    this.gl.shadowMap.needsUpdate = true;
    // Simulation ticks and offscreen feeds (facility displays) render before the views.
    for (const f of this.before) f(info);

    const canvasRect = this.canvas.getBoundingClientRect();
    const W = Math.round(canvasRect.width * dpr), H = Math.round(canvasRect.height * dpr);
    const size = this.gl.getDrawingBufferSize(new THREE.Vector2());
    if (Math.abs(size.x - W) > 1 || Math.abs(size.y - H) > 1) this.resize();

    const gl = this.gl;
    gl.setScissorTest(false);
    gl.setRenderTarget(null);
    gl.clear(true, true, false);
    let drawn = 0, pixels = 0;
    const list = [...this.views.values()].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    for (const v of list) {
      if (!v.el.isConnected) continue;
      const r = v.el.getBoundingClientRect();
      const x0 = Math.max(r.left, canvasRect.left), y0 = Math.max(r.top, canvasRect.top);
      const x1 = Math.min(r.right, canvasRect.right), y1 = Math.min(r.bottom, canvasRect.bottom);
      if (x1 - x0 < 2 || y1 - y0 < 2) continue;
      const params = v.params();
      if (params == null) continue;
      // Full element rectangle (for the projection) and its visible part (for the scissor).
      const rect: Rect = { x: Math.round((r.left - canvasRect.left) * dpr), y: Math.round((canvasRect.bottom - r.bottom) * dpr), w: Math.round(r.width * dpr), h: Math.round(r.height * dpr) };
      const sc: Rect = { x: Math.round((x0 - canvasRect.left) * dpr), y: Math.round((canvasRect.bottom - y1) * dpr), w: Math.round((x1 - x0) * dpr), h: Math.round((y1 - y0) * dpr) };
      gl.setViewport(rect.x / dpr, rect.y / dpr, rect.w / dpr, rect.h / dpr);
      gl.setScissor(sc.x / dpr, sc.y / dpr, sc.w / dpr, sc.h / dpr);
      gl.setScissorTest(true);
      gl.clear(true, true, false);
      v.stage.draw(gl, rect, info, params);
      drawn++;
      pixels += sc.w * sc.h;
    }
    gl.setScissorTest(false);
    const ms = performance.now() - t0;
    this.fpsWindow.push(now);
    while (this.fpsWindow.length && now - this.fpsWindow[0] > 1000) this.fpsWindow.shift();
    this.stats = { fps: this.fpsWindow.length, frameMs: this.stats.frameMs * 0.9 + ms * 0.1, calls: gl.info.render.calls, triangles: gl.info.render.triangles, views: drawn, pixels };
  }

  /** Render a stage into an offscreen target (facility displays, projector feeds). */
  drawToTarget(target: THREE.WebGLRenderTarget, stage: Stage, info: FrameInfo, params: unknown) {
    const gl = this.gl;
    const prev = gl.getRenderTarget();
    gl.setRenderTarget(target);
    gl.setScissorTest(false);
    gl.setViewport(0, 0, target.width, target.height);
    gl.clear(true, true, false);
    stage.draw(gl, { x: 0, y: 0, w: target.width, h: target.height }, info, params);
    gl.setRenderTarget(prev);
  }

  dispose() {
    this.stop();
    this.ro.disconnect();
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
    this.gl.dispose();
  }
}
