// Surface detail for the engineering finishes, drawn once on canvases in the browser (after the
// iTelematics® space-twin and "Learn to Protect Missions" textures): nothing to download, seeded so
// every visit looks the same. Geometry carries world-scale UVs (1 UV unit = 1 m, see library.ts),
// so every texture states the width in metres that one tile covers and reads at a true scale on
// any part. Patterns are generic engineering finishes (panel seams, fasteners, quilting, brushing),
// never markings or geometry of any specific flight article.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from "three";
import type { MaterialId } from "@/data/mission-antariksh/assemblies/types";

export interface SurfaceSet {
  map?: Texture;
  roughnessMap?: Texture;
  /** Relief as a tangent-space normal map (see `relief`). */
  normalMap?: Texture;
  emissiveMap?: Texture;
}

function canvas(w: number, h = w) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d")! };
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Smooth value noise (tileable over `period` cells), 0…1. */
function valueNoise(seed: number, period: number) {
  const r = rng(seed);
  const grid = Array.from({ length: period * period }, () => r());
  const v = (i: number, j: number) => grid[((j % period) + period) % period * period + (((i % period) + period) % period)];
  const s = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const fx = s(x - i);
    const fy = s(y - j);
    const a = v(i, j) + (v(i + 1, j) - v(i, j)) * fx;
    const b = v(i, j + 1) + (v(i + 1, j + 1) - v(i, j + 1)) * fx;
    return a + (b - a) * fy;
  };
}

/** Fills a canvas pixel by pixel: f(u, v) returns grey 0…255 (or an RGB triple). */
function paint(size: number, f: (u: number, v: number) => number | [number, number, number]) {
  const { c, g } = canvas(size);
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const p = f(x / size, y / size);
      const k = (y * size + x) * 4;
      if (typeof p === "number") {
        img.data[k] = img.data[k + 1] = img.data[k + 2] = p;
      } else {
        img.data[k] = p[0];
        img.data[k + 1] = p[1];
        img.data[k + 2] = p[2];
      }
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

function tex(c: HTMLCanvasElement, metres: number, anisotropy: number, srgb: boolean): Texture {
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(1 / metres, 1 / metres);
  t.anisotropy = anisotropy;
  if (srgb) t.colorSpace = SRGBColorSpace;
  return t;
}

const clamp255 = (x: number) => Math.max(0, Math.min(255, Math.round(x)));

/**
 * Relief from a height canvas, as a tangent-space normal map. A bump map takes its slopes per screen
 * pixel, so fine relief (cladding ribs, panel seams) sparkles and crawls whenever the camera moves at
 * a distance or a grazing angle; a normal map is mip-filtered, so the same relief averages out
 * smoothly with distance (R2 flicker fix, docs/mission-antariksh/R2-RENDERING-REPORT.md).
 * `strength` is the slope per unit of height change per texel, as the former bump scale.
 */
function relief(height: HTMLCanvasElement, metres: number, a: number, strength: number): Texture {
  const S = height.width;
  const src = height.getContext("2d")!.getImageData(0, 0, S, height.height).data;
  const h = (x: number, y: number) => src[((((y % S) + S) % S) * S + (((x % S) + S) % S)) * 4] / 255;
  const k = strength * 0.5;
  const { c, g } = canvas(S);
  const img = g.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      // Canvas rows run down; the texture's v runs up (flipY), so the v slope changes sign.
      const nx = -(h(x + 1, y) - h(x - 1, y)) * k;
      const ny = (h(x, y + 1) - h(x, y - 1)) * k;
      const l = Math.hypot(nx, ny, 1);
      const i = (y * S + x) * 4;
      img.data[i] = clamp255((nx / l) * 127.5 + 127.5);
      img.data[i + 1] = clamp255((ny / l) * 127.5 + 127.5);
      img.data[i + 2] = clamp255((1 / l) * 127.5 + 127.5);
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return tex(c, metres, a, false);
}

/** Painted panels: 1.2 m seams, fastener rows, faint tonal variation from panel to panel. */
function paintedPanels(a: number, { metres = 2.4, base = [233, 236, 239] as [number, number, number], seed = 3, pitch = 2 } = {}): SurfaceSet {
  const S = 1024;
  const n = valueNoise(seed, 8);
  const r = rng(seed + 1);
  const tone = Array.from({ length: pitch * pitch }, () => (r() - 0.5) * 7);
  const cell = S / pitch;
  const seam = (q: number) => {
    const d = Math.min(q % cell, cell - (q % cell));
    return d < 1.6 ? 1 : d < 3 ? 0.4 : 0;
  };
  const rivet = (x: number, y: number) => {
    const dx = Math.min(x % cell, cell - (x % cell));
    const dy = Math.min(y % cell, cell - (y % cell));
    const along = (q: number) => Math.abs(((q % 24) + 24) % 24 - 12) < 1.3;
    return (dx > 6 && dx < 9 && along(y)) || (dy > 6 && dy < 9 && along(x));
  };
  const colour = paint(S, (u, v) => {
    const x = u * S;
    const y = v * S;
    const p = tone[Math.floor(y / cell) * pitch + Math.floor(x / cell)];
    const m = (n(u * 8, v * 8) - 0.5) * 6 + p;
    const s = Math.max(seam(x), seam(y));
    const rv = rivet(x, y) ? -18 : 0;
    return [clamp255(base[0] + m - s * 70 + rv), clamp255(base[1] + m - s * 70 + rv), clamp255(base[2] + m - s * 66 + rv)];
  });
  const rough = paint(S, (u, v) => {
    const x = u * S;
    const y = v * S;
    return clamp255(130 + (n(u * 16 + 3, v * 16) - 0.5) * 40 + Math.max(seam(x), seam(y)) * 60);
  });
  const bump = paint(S, (u, v) => {
    const x = u * S;
    const y = v * S;
    return clamp255(200 - Math.max(seam(x), seam(y)) * 170 + (rivet(x, y) ? 40 : 0));
  });
  return { map: tex(colour, metres, a, true), roughnessMap: tex(rough, metres, a, false), normalMap: relief(bump, metres, a, 1.5) };
}

/** MMOD shield panels: square bolted panels, each a slightly different white, with corner bolts. */
function shieldPanels(a: number): SurfaceSet {
  const S = 1024;
  const metres = 2;
  const per = 2;
  const cell = S / per;
  const r = rng(29);
  const tone = Array.from({ length: per * per }, () => (r() - 0.5) * 14);
  const n = valueNoise(31, 16);
  const edge = (q: number) => Math.min(q % cell, cell - (q % cell));
  const bolt = (x: number, y: number) => {
    const cx = edge(x);
    const cy = edge(y);
    const near = (d: number) => Math.abs(d - 22) < 5;
    return (near(cx) && (near(cy) || Math.abs(cy - cell / 2) < 5)) || (near(cy) && Math.abs(cx - cell / 2) < 5);
  };
  const colour = paint(S, (u, v) => {
    const x = u * S;
    const y = v * S;
    const p = tone[Math.floor(y / cell) * per + Math.floor(x / cell)];
    const g = Math.min(edge(x), edge(y));
    const s = g < 2.5 ? 85 : g < 6 ? 22 : 0;
    const m = (n(u * 16, v * 16) - 0.5) * 9;
    const b = bolt(x, y) ? 40 : 0;
    return [clamp255(226 + p + m - s - b), clamp255(229 + p + m - s - b), clamp255(232 + p + m - s - b * 0.9)];
  });
  const bump = paint(S, (u, v) => {
    const x = u * S;
    const y = v * S;
    const g = Math.min(edge(x), edge(y));
    return clamp255((g < 3 ? 40 : g < 10 ? 40 + (g - 3) * 22 : 200) + (bolt(x, y) ? 50 : 0));
  });
  const rough = paint(S, (u, v) => clamp255(150 + (n(u * 32, v * 32) - 0.5) * 60));
  return { map: tex(colour, metres, a, true), roughnessMap: tex(rough, metres, a, false), normalMap: relief(bump, metres, a, 2.2) };
}

/** Quilted beta-cloth blanket: woven fabric with stitched quilting and soft pillows between stitches. */
function quilted(a: number): SurfaceSet {
  const S = 512;
  const metres = 0.9;
  const q = S / 3;
  const n = valueNoise(13, 32);
  const stitch = (t: number) => {
    const d = Math.min(t % q, q - (t % q));
    return d < 1.5;
  };
  const dots = (t: number) => Math.floor(t / 5) % 2 === 0;
  const colour = paint(S, (u, v) => {
    const x = u * S;
    const y = v * S;
    const weave = ((Math.floor(x) + Math.floor(y)) % 2) * 3;
    const m = (n(u * 32, v * 32) - 0.5) * 10 + weave;
    const s = (stitch(x) && dots(y)) || (stitch(y) && dots(x)) ? 30 : 0;
    return [clamp255(232 + m - s), clamp255(230 + m - s), clamp255(222 + m - s)];
  });
  const bump = paint(S, (u, v) => {
    const x = u * S;
    const y = v * S;
    const cx = Math.sin(((x % q) / q) * Math.PI);
    const cy = Math.sin(((y % q) / q) * Math.PI);
    return clamp255(60 + 170 * Math.pow(cx * cy, 0.6) + (n(u * 64, v * 64) - 0.5) * 30);
  });
  return { map: tex(colour, metres, a, true), normalMap: relief(bump, metres, a, 3.5) };
}

/** Crinkled multi-layer insulation (silver or gold): soft facets catch the light at different angles. */
function foil(a: number, tint: "gold" | "silver"): SurfaceSet {
  const SW = 256;
  const small = canvas(SW);
  const bumpSmall = canvas(SW);
  const r = rng(tint === "gold" ? 11 : 17);
  const N = 20;
  const pts: [number, number][][] = [];
  for (let i = 0; i <= N; i++) {
    pts.push([]);
    for (let j = 0; j <= N; j++) {
      const edge = i === 0 || j === 0 || i === N || j === N;
      pts[i].push([(i / N) * SW + (edge ? 0 : (r() - 0.5) * (SW / N) * 0.9), (j / N) * SW + (edge ? 0 : (r() - 0.5) * (SW / N) * 0.9)]);
    }
  }
  const tri = (p: [number, number], q: [number, number], s: [number, number]) => {
    const shade = r();
    const fill = tint === "gold" ? `rgb(${184 + shade * 62 | 0},${136 + shade * 70 | 0},${52 + shade * 56 | 0})` : `rgb(${150 + shade * 90 | 0},${156 + shade * 88 | 0},${166 + shade * 82 | 0})`;
    const gv = 70 + shade * 120 | 0;
    for (const [g, f] of [[small.g, fill], [bumpSmall.g, `rgb(${gv},${gv},${gv})`]] as const) {
      g.fillStyle = f;
      g.strokeStyle = f;
      g.lineWidth = 0.6;
      g.beginPath();
      g.moveTo(...p);
      g.lineTo(...q);
      g.lineTo(...s);
      g.closePath();
      g.fill();
      g.stroke();
    }
  };
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const [p, q, s, t] = [pts[i][j], pts[i + 1][j], pts[i + 1][j + 1], pts[i][j + 1]];
      if (r() > 0.5) {
        tri(p, q, s);
        tri(p, s, t);
      } else {
        tri(p, q, t);
        tri(q, s, t);
      }
    }
  }
  const S = 512;
  const colour = canvas(S);
  const bump = canvas(S);
  colour.g.imageSmoothingQuality = bump.g.imageSmoothingQuality = "high";
  colour.g.drawImage(small.c, 0, 0, S, S);
  bump.g.drawImage(bumpSmall.c, 0, 0, S, S);
  return { map: tex(colour.c, 0.7, a, true), normalMap: relief(bump.c, 0.7, a, 4) };
}

/** Brushed metal: fine directional streaks in roughness and a whisper in colour. */
function brushed(a: number, base: [number, number, number], seed: number): SurfaceSet {
  const S = 512;
  const r = rng(seed);
  const streak = Array.from({ length: S }, () => r());
  const n = valueNoise(seed + 5, 8);
  const colour = paint(S, (u, v) => {
    const s = (streak[Math.floor(v * S)] - 0.5) * 10 + (n(u * 8, v * 8) - 0.5) * 6;
    return [clamp255(base[0] + s), clamp255(base[1] + s), clamp255(base[2] + s)];
  });
  const rough = paint(S, (u, v) => clamp255(110 + (streak[Math.floor(v * S)] - 0.5) * 70 + (n(u * 8, v * 8) - 0.5) * 30));
  return { map: tex(colour, 0.5, a, true), roughnessMap: tex(rough, 0.5, a, false) };
}

/** Satin epoxy floor: mottled grey, saw-cut joints every 6 m, smoother and duller patches from wear. */
function epoxyFloor(a: number): SurfaceSet {
  const S = 1024;
  const metres = 6;
  const n = valueNoise(41, 12);
  const f = valueNoise(43, 64);
  const joint = (q: number) => Math.min(q, S - q) < 1.4;
  const colour = paint(S, (u, v) => {
    const m = (n(u * 12, v * 12) - 0.5) * 16 + (f(u * 64, v * 64) - 0.5) * 6;
    const j = joint(u * S) || joint(v * S) ? -38 : 0;
    return [clamp255(122 + m + j), clamp255(128 + m + j), clamp255(136 + m + j)];
  });
  // A satin epoxy, not a mirror: at the old gloss the ceiling light strips slid across the floor's
  // roughness grain and shimmered whenever the camera moved (R2 UI pass, 8 Dec).
  const rough = paint(S, (u, v) => clamp255(140 + (n(u * 6 + 7, v * 6) - 0.5) * 50 + (f(u * 64, v * 64) - 0.5) * 10 + (joint(u * S) || joint(v * S) ? 70 : 0)));
  return { map: tex(colour, metres, a, true), roughnessMap: tex(rough, metres, a, false) };
}

/** Concrete: cool grey with aggregate speckle and form-tie marks every 1.2 m. */
function concrete(a: number): SurfaceSet {
  const S = 1024;
  const n = valueNoise(51, 10);
  const r = rng(53);
  const speck = new Float32Array(S * S).map(() => (r() < 0.04 ? (r() - 0.5) * 50 : 0));
  const colour = paint(S, (u, v) => {
    const x = Math.floor(u * S);
    const y = Math.floor(v * S);
    const m = (n(u * 10, v * 10) - 0.5) * 22 + speck[y * S + x];
    return [clamp255(150 + m), clamp255(153 + m), clamp255(156 + m)];
  });
  const rough = paint(S, (u, v) => clamp255(215 + (n(u * 20, v * 20) - 0.5) * 40));
  return { map: tex(colour, 4, a, true), roughnessMap: tex(rough, 4, a, false) };
}

/** Trapezoidal wall cladding: vertical ribs every 0.3 m, panel laps every 6 m. */
function cladding(a: number): SurfaceSet {
  const S = 512;
  const metres = 1.8;
  const pitch = S / 6;
  const n = valueNoise(61, 8);
  const rib = (x: number) => {
    const t = (x % pitch) / pitch;
    return t < 0.12 ? 1 : t < 0.2 ? 1 - (t - 0.12) / 0.08 : t > 0.92 ? (t - 0.92) / 0.08 : 0;
  };
  const colour = paint(S, (u, v) => {
    const x = u * S;
    const k = rib(x);
    const m = (n(u * 8, v * 8) - 0.5) * 8;
    return [clamp255(150 + k * 10 + m), clamp255(158 + k * 10 + m), clamp255(166 + k * 9 + m)];
  });
  const bump = paint(S, (u) => clamp255(60 + rib(u * S) * 190));
  // Softer ribs: across the hangar they are a sub-pixel stripe pattern, which strobed while the camera moved.
  return { map: tex(colour, metres, a, true), normalMap: relief(bump, metres, a, 3.5) };
}

/**
 * Insulated wall panels: light grey-white sandwich panels, a recessed joint every 1 m and faint
 * micro-profile lines. The lines stay faint: fine regular stripes strobe as the camera moves.
 */
function wallPanels(a: number): SurfaceSet {
  const S = 512;
  const metres = 2;
  const n = valueNoise(91, 8);
  const joint = (v: number) => {
    const t = (v * 2) % 1;
    return t < 0.012 || t > 0.988;
  };
  // Joints only: fine ribs every 0.2 m strobed on close walls (control room) as the camera moved.
  const colour = paint(S, (u, v) => {
    const m = (n(u * 8, v * 8) - 0.5) * 7;
    const j = joint(v) ? -44 : 0;
    return [clamp255(210 + m + j), clamp255(215 + m + j), clamp255(220 + m + j)];
  });
  const bump = paint(S, (_, v) => clamp255(joint(v) ? 30 : 185));
  return { map: tex(colour, metres, a, true), normalMap: relief(bump, metres, a, 1.1) };
}

/** Ablative heat-shield finish: charcoal honeycomb cells with a burnished sheen. */
function ablative(a: number): SurfaceSet {
  const S = 512;
  const metres = 0.6;
  const n = valueNoise(71, 16);
  const R = S / 16;
  const hex = (x: number, y: number) => {
    const h = R * Math.sqrt(3);
    const row = Math.floor(y / (h / 2));
    const off = row % 2 ? R * 1.5 : 0;
    const cx = ((x + off) % (R * 3)) - R * 1.5;
    const cy = (y % (h / 2)) - h / 4;
    return Math.hypot(cx, cy) / R;
  };
  const colour = paint(S, (u, v) => {
    const d = hex(u * S, v * S);
    const m = (n(u * 16, v * 16) - 0.5) * 14;
    const wall = d > 0.86 ? -10 : 0;
    return [clamp255(46 + m + wall), clamp255(41 + m + wall), clamp255(38 + m + wall)];
  });
  const bump = paint(S, (u, v) => clamp255(hex(u * S, v * S) > 0.86 ? 220 : 110 + (n(u * 48, v * 48) - 0.5) * 50));
  return { map: tex(colour, metres, a, true), normalMap: relief(bump, metres, a, 2) };
}

/** Radiator panels: white face sheets with flow tubes every 0.1 m. */
function radiator(a: number): SurfaceSet {
  const S = 512;
  const metres = 1;
  const tube = (x: number) => Math.abs(((x % (S / 10)) - S / 20)) < 3;
  const colour = paint(S, (u, v) => {
    const t = tube(u * S) ? -16 : 0;
    const seam = Math.min(v * S, S - v * S) < 2 ? -40 : 0;
    return [clamp255(238 + t + seam), clamp255(240 + t + seam), clamp255(242 + t + seam)];
  });
  const bump = paint(S, (u) => (tube(u * S) ? 230 : 90));
  return { map: tex(colour, metres, a, true), normalMap: relief(bump, metres, a, 2) };
}

/** Solar cells with cropped corners, gridlines and busbars on a dark substrate (0.4 m tile). */
function solarCells(a: number): SurfaceSet {
  const S = 512;
  const { c, g } = canvas(S);
  const rough = canvas(S);
  const r = rng(7);
  g.fillStyle = "#0a0d14";
  g.fillRect(0, 0, S, S);
  rough.g.fillStyle = "#d0d0d0";
  rough.g.fillRect(0, 0, S, S);
  const cols = 4;
  const cw = S / cols;
  const gap = 4;
  const cut = 14;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < cols; j++) {
      const x = i * cw + gap;
      const y = j * cw + gap;
      const w = cw - 2 * gap;
      const p = new Path2D();
      p.moveTo(x + cut, y);
      p.lineTo(x + w - cut, y);
      p.lineTo(x + w, y + cut);
      p.lineTo(x + w, y + w - cut);
      p.lineTo(x + w - cut, y + w);
      p.lineTo(x + cut, y + w);
      p.lineTo(x, y + w - cut);
      p.lineTo(x, y + cut);
      p.closePath();
      const grad = g.createLinearGradient(x, y, x + w, y + w);
      grad.addColorStop(0, `hsl(${222 + r() * 6}, 62%, ${21 + r() * 4}%)`);
      grad.addColorStop(1, `hsl(${228 + r() * 6}, 70%, ${12 + r() * 3}%)`);
      g.fillStyle = grad;
      g.fill(p);
      g.save();
      g.clip(p);
      g.fillStyle = "rgba(165,185,230,0.16)";
      for (let gy = y + 6; gy < y + w; gy += 6) g.fillRect(x, gy, w, 1);
      g.fillStyle = "rgba(205,214,228,0.7)";
      g.fillRect(x + w * 0.3, y, 2, w);
      g.fillRect(x + w * 0.7, y, 2, w);
      g.restore();
      rough.g.fillStyle = "#3a3a3a";
      rough.g.fill(p);
    }
  }
  return { map: tex(c, 0.4, a, true), roughnessMap: tex(rough.c, 0.4, a, false) };
}

/** A control-room display: dark glass with window frames and header bars, no data. */
function screen(a: number): SurfaceSet {
  const S = 512;
  const { c, g } = canvas(S);
  g.fillStyle = "#06101b";
  g.fillRect(0, 0, S, S);
  g.strokeStyle = "rgba(56,189,248,0.35)";
  g.lineWidth = 2;
  const boxes: [number, number, number, number][] = [[16, 16, 230, 150], [266, 16, 230, 150], [16, 186, 480, 120], [16, 326, 150, 170], [186, 326, 150, 170], [356, 326, 140, 170]];
  for (const [x, y, w, h] of boxes) {
    g.fillStyle = "rgba(14,40,64,0.85)";
    g.fillRect(x, y, w, h);
    g.strokeRect(x, y, w, h);
    g.fillStyle = "rgba(56,189,248,0.45)";
    g.fillRect(x, y, w, 10);
  }
  return { map: tex(c, 1, a, true), emissiveMap: tex(c, 1, a, true) };
}

/** Builds the surface set for a finish on first use; null where a plain finish reads better. */
export function surfaceFor(id: MaterialId, anisotropy: number): SurfaceSet | null {
  switch (id) {
    case "white-paint":
      return paintedPanels(anisotropy);
    case "mmod":
      return shieldPanels(anisotropy);
    case "thermal-blanket":
      return quilted(anisotropy);
    case "gold-foil":
      return foil(anisotropy, "gold");
    case "silver-foil":
      return foil(anisotropy, "silver");
    case "aluminium":
      return brushed(anisotropy, [190, 197, 206], 81);
    case "brushed-steel":
      return brushed(anisotropy, [170, 176, 184], 83);
    case "epoxy-floor":
      return epoxyFloor(anisotropy);
    case "concrete":
      return concrete(anisotropy);
    case "cladding":
      return cladding(anisotropy);
    case "wall-panel":
      return wallPanels(anisotropy);
    case "ablative":
      return ablative(anisotropy);
    case "radiator":
      return radiator(anisotropy);
    case "solar-cell":
      return solarCells(anisotropy);
    case "screen":
      return screen(anisotropy);
    default:
      return null;
  }
}
