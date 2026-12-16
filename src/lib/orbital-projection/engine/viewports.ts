// Display profiles: what each display client renders. A profile fixes a camera in the spacecraft body
// frame (window viewports and EVA points) or a free external camera (operator overview); every
// profile reads the same mission state.
import { DEG } from "./constants";
import { offsetLook, qBodyCam } from "./attitude";
import { add, scale, type Quat, type Vec3 } from "./math";
import { EVA_POINTS, WINDOWS } from "./station";

export type ProfileId = "nadir" | "zenith" | "forward" | "aft" | "custom" | "eva" | "overview";
export type ProfileKind = "window" | "eva" | "overview";

export interface DisplayProfile {
  id: ProfileId;
  label: string;
  short: string;
  kind: ProfileKind;
  /** Window id or EVA point id. */
  source: string;
  /** Vertical field of view of the rendered image, deg. */
  fovDeg: number;
  /** Boresight offsets from the window normal, deg. */
  azDeg: number;
  elDeg: number;
  /** Draw the window's circular aperture mask. */
  aperture: boolean;
}

export const PROFILES: DisplayProfile[] = [
  { id: "nadir", label: "Nadir viewport", short: "NAD", kind: "window", source: "nadir", fovDeg: 62, azDeg: 0, elDeg: 0, aperture: false },
  { id: "zenith", label: "Zenith viewport", short: "ZEN", kind: "window", source: "zenith", fovDeg: 62, azDeg: 0, elDeg: 0, aperture: false },
  { id: "forward", label: "Forward viewport", short: "FWD", kind: "window", source: "forward", fovDeg: 62, azDeg: 0, elDeg: 0, aperture: false },
  { id: "aft", label: "Aft viewport", short: "AFT", kind: "window", source: "aft", fovDeg: 62, azDeg: 0, elDeg: 0, aperture: false },
  { id: "custom", label: "Custom module viewport", short: "CUS", kind: "window", source: "forward", fovDeg: 50, azDeg: 0, elDeg: 24, aperture: false },
  { id: "eva", label: "EVA external view", short: "EVA", kind: "eva", source: "eva-hatch", fovDeg: 75, azDeg: 0, elDeg: 0, aperture: false },
  { id: "overview", label: "Operator overview", short: "OVR", kind: "overview", source: "overview", fovDeg: 40, azDeg: 0, elDeg: 0, aperture: false },
];
export const profile = (id: ProfileId) => PROFILES.find((p) => p.id === id)!;

export interface CameraPose {
  /** Eye position, body frame, m. */
  position: Vec3;
  /** q_BODY_CAM. */
  q: Quat;
  fovDeg: number;
}

/** Camera pose for a profile (overview poses are supplied by the renderer's orbit rig). */
export function profilePose(p: DisplayProfile): CameraPose {
  if (p.kind === "eva") {
    const e = EVA_POINTS.find((x) => x.id === p.source) ?? EVA_POINTS[0];
    const o = offsetLook(e.look, e.up, p.azDeg, p.elDeg);
    return { position: e.position, q: qBodyCam(o.look, o.up), fovDeg: p.fovDeg };
  }
  const w = WINDOWS.find((x) => x.id === p.source) ?? WINDOWS[0];
  const o = offsetLook(w.normal, w.up, p.azDeg, p.elDeg);
  return { position: add(w.centre, scale(w.normal, -(w.eye + 0.12))), q: qBodyCam(o.look, o.up), fovDeg: p.fovDeg };
}

/** Field of view (deg) subtended by a circular window of clear diameter D at eye distance d. */
export const windowFov = (D: number, d: number) => (2 * Math.atan(D / 2 / d)) / DEG;
