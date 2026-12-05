// M-AIRBEARING · SsET 08 planar air-bearing floor: floating disk models with small viscous
// friction, thruster impulses and contact with a coefficient of restitution.
//
//   m v˙ = −cv v,  I ω˙ = −cω ω
//   contact along n: j = −(1 + e)(vrel·n) / (1/m1 + 1/m2),  v1 += j n / m1,  v2 −= j n / m2
import { requireRange } from "./numeric";

export interface Disk {
  id: string;
  m: number;
  r: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  theta: number;
  omega: number;
}

export interface Floor {
  cv: number;
  cw: number;
  e: number;
}

export const FLOOR: Floor = { cv: 0.002, cw: 0.0005, e: 0.6 };

export const momentum = (ds: Disk[]) => ds.reduce((p, d) => [p[0] + d.m * d.vx, p[1] + d.m * d.vy], [0, 0]);
export const kinetic = (ds: Disk[]) => ds.reduce((k, d) => k + 0.5 * d.m * (d.vx * d.vx + d.vy * d.vy) + 0.25 * d.m * d.r * d.r * d.omega * d.omega, 0);

export function impulse(d: Disk, jx: number, jy: number): Disk {
  return { ...d, vx: d.vx + jx / d.m, vy: d.vy + jy / d.m };
}

function collide(a: Disk, b: Disk, e: number): [Disk, Disk] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  if (dist === 0 || dist > a.r + b.r) return [a, b];
  const nx = dx / dist;
  const ny = dy / dist;
  const vrel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vrel >= 0) return [a, b];
  const j = (-(1 + e) * vrel) / (1 / a.m + 1 / b.m);
  return [
    { ...a, vx: a.vx - (j * nx) / a.m, vy: a.vy - (j * ny) / a.m },
    { ...b, vx: b.vx + (j * nx) / b.m, vy: b.vy + (j * ny) / b.m },
  ];
}

/** Advance every disk by h with exact exponential friction decay, then resolve contacts. */
export function step(ds: Disk[], h: number, f: Floor = FLOOR): Disk[] {
  requireRange("e", f.e, 0, 1);
  let out = ds.map((d) => {
    const kv = Math.exp((-f.cv / d.m) * h);
    const kw = Math.exp((-f.cw / (0.5 * d.m * d.r * d.r)) * h);
    return { ...d, x: d.x + d.vx * h, y: d.y + d.vy * h, theta: d.theta + d.omega * h, vx: d.vx * kv, vy: d.vy * kv, omega: d.omega * kw };
  });
  for (let i = 0; i < out.length; i++) {
    for (let j = i + 1; j < out.length; j++) {
      const [a, b] = collide(out[i], out[j], f.e);
      out = out.map((d, k) => (k === i ? a : k === j ? b : d));
    }
  }
  return out;
}
