// Reference frames and spacecraft attitude.
//
//   ECI   Earth-centred inertial, mean equator/equinox of date: +X vernal equinox, +Z north pole.
//   ECEF  Earth-centred Earth-fixed: ECI turned about +Z by GMST.
//   LVLH  Local vertical / local horizontal (ISS convention): +X along the velocity (ram), +Z toward
//         the Earth's centre (nadir), +Y = Z × X (the negative orbit normal).
//   BODY  Spacecraft body: equal to LVLH at zero attitude; turned from LVLH by the 3-2-1 sequence
//         yaw (about Z), pitch (about the new Y), roll (about the new X).
//   CAM   Viewport camera: looks along −Z_cam, +Y_cam is screen up (the three.js convention).
//
// A quaternion q_A_B rotates vectors expressed in frame B into frame A.
import { DEG } from "./constants";
import { cross, qaxis, qFromBasis, qmul, qrot, scale, unit, type Quat, type Vec3 } from "./math";

export interface Attitude {
  yawDeg: number;
  pitchDeg: number;
  rollDeg: number;
}
export const ZERO_ATTITUDE: Attitude = { yawDeg: 0, pitchDeg: 0, rollDeg: 0 };

/** q_ECI_LVLH from the ECI position and velocity. */
export function qEciLvlh(r: Vec3, v: Vec3): Quat {
  const z = unit(scale(r, -1)), y = unit(cross(z, v)), x = cross(y, z);
  return qFromBasis(x, y, z);
}

/** q_LVLH_BODY for a 3-2-1 (yaw, pitch, roll) Euler sequence. */
export function qLvlhBody(a: Attitude): Quat {
  return qmul(qmul(qaxis([0, 0, 1], a.yawDeg * DEG), qaxis([0, 1, 0], a.pitchDeg * DEG)), qaxis([1, 0, 0], a.rollDeg * DEG));
}

/** 3-2-1 Euler angles (deg) of q_LVLH_BODY; the inverse of qLvlhBody away from pitch = ±90°. */
export function eulerOf(q: Quat): Attitude {
  const [x, y, z, w] = q;
  const roll = Math.atan2(2 * (w * x + y * z), 1 - 2 * (x * x + y * y));
  const pitch = Math.asin(Math.max(-1, Math.min(1, 2 * (w * y - z * x))));
  const yaw = Math.atan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z));
  return { yawDeg: yaw / DEG, pitchDeg: pitch / DEG, rollDeg: roll / DEG };
}

/** q_BODY_CAM for a camera looking along `look` with `up` toward the top of the screen (both in the body frame). */
export function qBodyCam(look: Vec3, up: Vec3): Quat {
  const zc = unit(scale(look, -1));
  const xc = unit(cross(up, zc));
  const yc = cross(zc, xc);
  return qFromBasis(xc, yc, zc);
}

/** Direction (body frame) of a camera boresight after an azimuth/elevation offset from a base boresight. */
export function offsetLook(look: Vec3, up: Vec3, azDeg: number, elDeg: number): { look: Vec3; up: Vec3 } {
  const qa = qaxis(up, -azDeg * DEG);
  const l1 = qrot(qa, look);
  const right = unit(cross(l1, up));
  const qe = qaxis(right, elDeg * DEG);
  return { look: unit(qrot(qe, l1)), up: unit(qrot(qe, up)) };
}
