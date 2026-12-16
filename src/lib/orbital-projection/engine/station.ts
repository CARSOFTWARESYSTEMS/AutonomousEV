// Shared spacecraft geometry: one representative modular station used by the engine (viewport and EVA
// positions), the renderers and the hardware registry. Body frame (see attitude.ts), metres:
// +X ram (forward), +Y starboard, +Z nadir. Representative, not HSFC- or BAS-approved geometry: module
// diameters follow the 4.2 m class of public station modules; window apertures follow the ISS US Lab
// (Destiny) window, 50.8 cm clear diameter (NASA public description).
import type { Vec3 } from "./math";

export interface ModuleDef {
  id: string;
  name: string;
  /** Centre of the cylinder, body frame, m. */
  centre: Vec3;
  /** Outer diameter (MMOD shield) and pressure-shell diameter, m. */
  outerDiameter: number;
  shellDiameter: number;
  length: number;
  role: string;
}

export const STATION_MODULES: ModuleDef[] = [
  { id: "HAB", name: "Habitation and laboratory module", centre: [0, 0, 0], outerDiameter: 4.2, shellDiameter: 3.9, length: 8.4, role: "Crew volume: equipment racks, the nadir and zenith windows." },
  { id: "NODE", name: "Forward node", centre: [5.75, 0, 0], outerDiameter: 3.0, shellDiameter: 2.8, length: 3.1, role: "Berthing and docking ports; the forward window." },
  { id: "AIR", name: "Crew airlock", centre: [5.75, -3.35, 0], outerDiameter: 2.3, shellDiameter: 2.1, length: 3.6, role: "EVA egress through the outboard hatch." },
  { id: "PPM", name: "Power and propulsion module", centre: [-6.45, 0, 0], outerDiameter: 3.0, shellDiameter: 2.8, length: 4.5, role: "Solar array wings, radiators, propellant and the aft window." },
];

export interface WindowDef {
  id: "nadir" | "zenith" | "forward" | "aft";
  module: string;
  /** Centre of the outer pane, m. */
  centre: Vec3;
  /** Outward normal (the boresight seen from inside). */
  normal: Vec3;
  /** Screen-up direction for an observer at the window. */
  up: Vec3;
  clearDiameter: number;
  /** Eye distance behind the inner pane for the nominal observer, m. */
  eye: number;
}

export const WINDOWS: WindowDef[] = [
  { id: "nadir", module: "HAB", centre: [1.2, 0, 2.08], normal: [0, 0, 1], up: [1, 0, 0], clearDiameter: 0.508, eye: 0.4 },
  { id: "zenith", module: "HAB", centre: [-1.6, 0, -2.08], normal: [0, 0, -1], up: [1, 0, 0], clearDiameter: 0.4, eye: 0.4 },
  { id: "forward", module: "NODE", centre: [7.3, 0.85, -0.55], normal: [1, 0, 0], up: [0, 0, -1], clearDiameter: 0.3, eye: 0.35 },
  { id: "aft", module: "PPM", centre: [-8.7, 0.0, -0.95], normal: [-1, 0, 0], up: [0, 0, -1], clearDiameter: 0.3, eye: 0.35 },
];

export interface EvaPointDef {
  id: string;
  name: string;
  /** Helmet position, body frame, m. */
  position: Vec3;
  look: Vec3;
  up: Vec3;
  fovDeg: number;
}

/** External observation positions for the EVA visual environment (helmet eye points beside handrails). */
export const EVA_POINTS: EvaPointDef[] = [
  { id: "eva-hatch", name: "Airlock hatch, looking aft along the hull", position: [6.6, -5.6, -1.1], look: [-1, 0.32, 0.18], up: [0, 0, -1], fovDeg: 75 },
  { id: "eva-zenith", name: "Zenith handrail, Earth below the hull", position: [1.5, 1.4, -2.95], look: [-0.55, 0.15, 0.82], up: [-0.8, 0, -0.6], fovDeg: 80 },
  { id: "eva-array", name: "Array root worksite, looking outboard", position: [-7.4, 2.4, -2.2], look: [0.05, 1, 0.42], up: [0, -0.3, -1], fovDeg: 75 },
];

/** Solar array wings: rotary joint on the PPM; each wing has two blankets either side of a mast. */
export const ARRAYS = {
  jointX: -7.2,
  /** Distance from the body axis to the first blanket cell, m. */
  inboard: 2.4,
  wingLength: 14.0,
  blanketWidth: 2.3,
  mastGap: 0.36,
};

/** Overall extent of the station, m (for camera framing). */
export const STATION_EXTENT = { x: [-9.0, 7.6], y: [-ARRAYS.inboard - ARRAYS.wingLength, ARRAYS.inboard + ARRAYS.wingLength], z: [-2.5, 2.5] } as const;
