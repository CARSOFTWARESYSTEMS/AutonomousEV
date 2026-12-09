// Procedural pictures for the hero hall's signage: the national flag, the programme banner and two
// LED walls. Drawn once per canvas on a 2D canvas; no images are fetched. The LED walls carry
// schematic graphics only (no numbers), so nothing on them reads as data.

import { CanvasTexture, SRGBColorSpace } from "three";
import { LAYOUT } from "@/lib/mission-antariksh/models/crfLayout";

const FONT = 'Inter, "Helvetica Neue", Arial, sans-serif';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

function texture(c: HTMLCanvasElement, anisotropy: number): CanvasTexture {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = anisotropy;
  return t;
}

/** Spaced capitals where the browser supports letter spacing on a canvas. */
function spaced(g: CanvasRenderingContext2D, px: number) {
  (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${px}px`;
}

/**
 * The national flag of India, displayed flat on a wall with the saffron band uppermost (Flag
 * Code of India): 3:2, three equal bands, the navy-blue Ashoka Chakra of 24 spokes centred on the
 * white band.
 */
export function flagTexture(anisotropy: number): CanvasTexture {
  const W = 1200;
  const H = 800;
  const [c, g] = canvas(W, H);
  const band = H / 3;
  g.fillStyle = "#FF9933";
  g.fillRect(0, 0, W, band);
  g.fillStyle = "#FFFFFF";
  g.fillRect(0, band, W, band);
  g.fillStyle = "#138808";
  g.fillRect(0, 2 * band, W, H - 2 * band);
  const cx = W / 2;
  const cy = H / 2;
  const R = (band * 0.925) / 2;
  const navy = "#000080";
  g.strokeStyle = navy;
  g.fillStyle = navy;
  // Rim.
  g.lineWidth = R * 0.085;
  g.beginPath();
  g.arc(cx, cy, R - g.lineWidth / 2, 0, Math.PI * 2);
  g.stroke();
  // 24 tapered spokes, and a small semicircular notch on the rim between each pair.
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const tip = R * 0.9;
    const mid = R * 0.45;
    const w = R * 0.045;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    g.beginPath();
    g.moveTo(cx + ca * R * 0.16, cy + sa * R * 0.16);
    g.lineTo(cx + ca * mid - sa * w, cy + sa * mid + ca * w);
    g.lineTo(cx + ca * tip, cy + sa * tip);
    g.lineTo(cx + ca * mid + sa * w, cy + sa * mid - ca * w);
    g.closePath();
    g.fill();
    const b = a + Math.PI / 24;
    g.beginPath();
    g.arc(cx + Math.cos(b) * R * 0.9, cy + Math.sin(b) * R * 0.9, R * 0.035, 0, Math.PI * 2);
    g.fill();
  }
  // Hub.
  g.beginPath();
  g.arc(cx, cy, R * 0.17, 0, Math.PI * 2);
  g.fill();
  return texture(c, anisotropy);
}

/** The programme banner: white type on deep blue, with a thin tricolour rule. */
export function bannerTexture(anisotropy: number): CanvasTexture {
  const W = 2560;
  const H = 320;
  const [c, g] = canvas(W, H);
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#0d2341");
  bg.addColorStop(1, "#081831");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  const rule = H * 0.035;
  ["#FF9933", "#FFFFFF", "#138808"].forEach((col, i) => {
    g.fillStyle = col;
    g.fillRect((W / 3) * i, H - rule, W / 3, rule);
  });
  g.fillStyle = "#ffffff";
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  spaced(g, 26);
  g.font = `800 128px ${FONT}`;
  g.fillText("MISSION ANTARIKSH", W / 2, H * 0.52);
  spaced(g, 9);
  g.font = `500 46px ${FONT}`;
  g.fillStyle = "rgba(255,255,255,0.86)";
  g.fillText("HUMAN SPACEFLIGHT ENGINEERING & DIGITAL TWIN RESEARCH LAB", W / 2, H * 0.78);
  return texture(c, anisotropy);
}

function ledBase(g: CanvasRenderingContext2D, W: number, H: number, title: string) {
  g.fillStyle = "#020812";
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(120,190,255,0.10)";
  g.lineWidth = 1;
  for (let x = 0; x <= W; x += W / 24) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    g.stroke();
  }
  for (let y = 0; y <= H; y += H / 12) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
  g.fillStyle = "rgba(220,236,255,0.9)";
  g.textAlign = "left";
  g.textBaseline = "top";
  spaced(g, 6);
  g.font = `600 34px ${FONT}`;
  g.fillText(title, 44, 36);
  g.fillStyle = "rgba(255,153,51,0.95)";
  g.fillRect(44, 84, 120, 5);
}

/** LED wall: an orbit ground track over a graticule (schematic, no numbers). */
export function orbitWallTexture(anisotropy: number): CanvasTexture {
  const W = 1600;
  const H = 900;
  const [c, g] = canvas(W, H);
  ledBase(g, W, H, "ORBITAL CONTEXT · SIMULATION");
  const top = 140;
  const bottom = H - 150;
  const mid = (top + bottom) / 2;
  const amp = (bottom - top) * 0.36;
  // Three successive passes, each shifted west.
  [0, 1, 2].forEach((k) => {
    g.strokeStyle = k === 2 ? "rgba(56,189,248,0.95)" : `rgba(56,189,248,${0.25 + k * 0.2})`;
    g.lineWidth = k === 2 ? 5 : 3;
    g.beginPath();
    for (let x = 0; x <= W; x += 8) {
      const y = mid - amp * Math.sin(((x + k * 260) / W) * Math.PI * 2);
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  });
  // The vehicle on the current pass, with a halo.
  const vx = W * 0.62;
  const vy = mid - amp * Math.sin(((vx + 520) / W) * Math.PI * 2);
  g.fillStyle = "rgba(255,255,255,0.18)";
  g.beginPath();
  g.arc(vx, vy, 30, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.arc(vx, vy, 11, 0, Math.PI * 2);
  g.fill();
  // A phase strip along the bottom.
  const phases = ["ASCENT", "ORBIT", "RENDEZVOUS", "DOCKING", "EVA", "RE-ENTRY"];
  const y0 = H - 96;
  const w = (W - 88) / phases.length;
  phases.forEach((p, i) => {
    g.fillStyle = i === 3 ? "rgba(255,153,51,0.9)" : "rgba(120,190,255,0.22)";
    g.fillRect(44 + i * w + 4, y0, w - 8, 10);
    g.fillStyle = i === 3 ? "#ffd2a6" : "rgba(220,236,255,0.7)";
    spaced(g, 4);
    g.font = `600 24px ${FONT}`;
    g.fillText(p, 44 + i * w + 4, y0 + 22);
  });
  return texture(c, anisotropy);
}

/** LED wall: the hall's plan as the digital twin draws it (zones, modules, pool, rooms). */
export function planWallTexture(anisotropy: number): CanvasTexture {
  const W = 1600;
  const H = 900;
  const [c, g] = canvas(W, H);
  ledBase(g, W, H, "CLOSED ROOF FACILITY · DIGITAL TWIN");
  const L = LAYOUT;
  const pad = 70;
  const k = Math.min((W - 2 * pad) / L.width, (H - 140 - pad) / L.depth);
  const ox = (W - L.width * k) / 2;
  const oy = 130;
  const rect = (x: number, z: number, w: number, d: number) => [ox + x * k, oy + z * k, w * k, d * k] as const;
  g.strokeStyle = "rgba(220,236,255,0.85)";
  g.lineWidth = 4;
  g.strokeRect(...rect(0, 0, L.width, L.depth));
  g.setLineDash([14, 10]);
  g.strokeStyle = "rgba(250,204,21,0.8)";
  g.lineWidth = 3;
  g.strokeRect(...rect(L.aimZone.x, L.aimZone.z, L.aimZone.w, L.aimZone.d));
  g.setLineDash([]);
  for (const m of L.modules) {
    const pool = m.id === "AIM-08";
    g.fillStyle = pool ? "rgba(56,189,248,0.35)" : "rgba(56,189,248,0.16)";
    g.strokeStyle = pool ? "rgba(56,189,248,0.95)" : "rgba(125,211,252,0.9)";
    g.lineWidth = 3;
    g.fillRect(...rect(m.x, m.z, m.w, m.d));
    g.strokeRect(...rect(m.x, m.z, m.w, m.d));
  }
  for (const r of L.rooms) {
    g.fillStyle = r.id === "SI-01" ? "rgba(255,153,51,0.3)" : "rgba(148,163,184,0.16)";
    g.strokeStyle = r.id === "SI-01" ? "rgba(255,153,51,0.95)" : "rgba(203,213,225,0.7)";
    g.lineWidth = 2.5;
    g.fillRect(...rect(r.x, r.z, r.w, r.d));
    g.strokeRect(...rect(r.x, r.z, r.w, r.d));
  }
  return texture(c, anisotropy);
}
