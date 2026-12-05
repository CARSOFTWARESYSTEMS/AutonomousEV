// M-ARM-KIN · Representative five-joint arm for SsET 07 (Bharat Arm). The EoI gives no geometry
// (RFP-SSET-04): every length and limit here is an assumption of this demonstrator.
//
// Joints: q1 base yaw about +Y; q2 shoulder pitch; q3 elbow pitch; q4 wrist pitch; q5 wrist roll.
// The pitch joints act in the vertical plane that q1 turns; q5 rolls the tool about its own axis
// and does not move the tool point. Rotation by q about +Y maps the local +X axis to
// (cos q, 0, −sin q), the three.js convention, so the renderer can use the same angles.
import { DEG, clamp, quintic, requireRange } from "./numeric";

export interface ArmGeometry {
  /** Shoulder height above the base mounting face, m. */
  h0: number;
  /** Upper arm, forearm and wrist-to-tool-point lengths, m. */
  l1: number;
  l2: number;
  l3: number;
  /** Joint limits, rad: [min, max] for q1…q5. */
  limits: [number, number][];
}

export const ARM: ArmGeometry = {
  h0: 1.4,
  l1: 2.4,
  l2: 2.2,
  l3: 0.6,
  limits: [
    [-170 * DEG, 170 * DEG],
    [-15 * DEG, 125 * DEG],
    [-155 * DEG, 0],
    [-120 * DEG, 120 * DEG],
    [-270 * DEG, 270 * DEG],
  ],
};

export type Joints = [number, number, number, number, number];
export interface Pose {
  x: number;
  y: number;
  z: number;
  /** Tool pitch in the arm plane, rad (q2 + q3 + q4). */
  pitch: number;
}

/** Positions of the shoulder, elbow, wrist and tool point for a joint vector. */
export function forward(q: Joints, g: ArmGeometry = ARM) {
  const [q1, q2, q3, q4] = q;
  const a2 = q2;
  const a3 = q2 + q3;
  const a4 = q2 + q3 + q4;
  const plane = (r: number, y: number) => ({ x: r * Math.cos(q1), y, z: -r * Math.sin(q1) });
  const shoulder = plane(0, g.h0);
  const re = g.l1 * Math.cos(a2);
  const ye = g.h0 + g.l1 * Math.sin(a2);
  const elbow = plane(re, ye);
  const rw = re + g.l2 * Math.cos(a3);
  const yw = ye + g.l2 * Math.sin(a3);
  const wrist = plane(rw, yw);
  const tool = plane(rw + g.l3 * Math.cos(a4), yw + g.l3 * Math.sin(a4));
  return { shoulder, elbow, wrist, tool, pitch: a4 };
}

export interface IkResult {
  ok: boolean;
  q?: Joints;
  reason?: "unreachable" | "joint-limit";
  /** Index (0–4) of the violated joint, when reason is joint-limit. */
  joint?: number;
}

/** Closed-form inverse kinematics, elbow-up, keeping the current wrist roll. */
export function inverse(p: Pose, roll = 0, g: ArmGeometry = ARM): IkResult {
  for (const [k, v] of Object.entries(p)) requireRange(`pose.${k}`, v);
  const q1 = Math.atan2(-p.z, p.x);
  const r = Math.hypot(p.x, p.z);
  const rw = r - g.l3 * Math.cos(p.pitch);
  const yw = p.y - g.h0 - g.l3 * Math.sin(p.pitch);
  const D = (rw * rw + yw * yw - g.l1 * g.l1 - g.l2 * g.l2) / (2 * g.l1 * g.l2);
  if (D > 1 + 1e-12 || D < -1 - 1e-12) return { ok: false, reason: "unreachable" };
  const q3 = -Math.acos(clamp(D, -1, 1));
  const q2 = Math.atan2(yw, rw) - Math.atan2(g.l2 * Math.sin(q3), g.l1 + g.l2 * Math.cos(q3));
  const q4 = p.pitch - q2 - q3;
  const q: Joints = [q1, q2, q3, q4, roll];
  const bad = withinLimits(q, g);
  if (bad !== -1) return { ok: false, reason: "joint-limit", joint: bad, q };
  return { ok: true, q };
}

/** Index of the first joint outside its limits, or −1. */
export function withinLimits(q: Joints, g: ArmGeometry = ARM) {
  return q.findIndex((v, i) => v < g.limits[i][0] - 1e-9 || v > g.limits[i][1] + 1e-9);
}

/** Joint-space quintic trajectory: zero joint velocity and acceleration at both ends. */
export function trajectory(q0: Joints, q1: Joints, duration: number) {
  requireRange("duration", duration, 1e-3);
  return (t: number): Joints => {
    const s = quintic(t / duration);
    return q0.map((a, i) => a + (q1[i] - a) * s) as Joints;
  };
}

export interface KeepOut {
  id: string;
  centre: { x: number; y: number; z: number };
  radius: number;
}

type P = { x: number; y: number; z: number };
function segmentDistance(a: P, b: P, c: P) {
  const ab = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
  const ac = { x: c.x - a.x, y: c.y - a.y, z: c.z - a.z };
  const len2 = ab.x * ab.x + ab.y * ab.y + ab.z * ab.z;
  const t = len2 > 0 ? clamp((ab.x * ac.x + ab.y * ac.y + ab.z * ac.z) / len2, 0, 1) : 0;
  return Math.hypot(a.x + ab.x * t - c.x, a.y + ab.y * t - c.y, a.z + ab.z * t - c.z);
}

/**
 * The protective interlock: trips when any link comes within `margin` of a keep-out volume.
 * Returns the smallest clearance and the volume it is measured to.
 */
export function interlock(q: Joints, zones: KeepOut[], margin = 0.25, linkRadius = 0.18, g: ArmGeometry = ARM) {
  const f = forward(q, g);
  const links: [P, P][] = [
    [f.shoulder, f.elbow],
    [f.elbow, f.wrist],
    [f.wrist, f.tool],
  ];
  let clearance = Infinity;
  let nearest: string | null = null;
  for (const z of zones) {
    for (const [a, b] of links) {
      const d = segmentDistance(a, b, z.centre) - z.radius - linkRadius;
      if (d < clearance) {
        clearance = d;
        nearest = z.id;
      }
    }
  }
  return { tripped: clearance < margin, clearance, nearest };
}

/** Horizontal reach of the tool point at shoulder height with the arm straight. */
export const maxReach = (g: ArmGeometry = ARM) => g.l1 + g.l2 + g.l3;
