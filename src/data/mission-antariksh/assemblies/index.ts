// Every assembly, and where each sits in the facility (facility frame, metres).
import { AIM_ASSEMBLIES } from "./aim";
import { SI_ASSEMBLIES } from "./si";
import { SSET_ASSEMBLIES } from "./sset";
import { FACILITY, BAS_AXIS_Y, BAS_AXIS_Z } from "./facility";
import { BENCH } from "./core";
import { findPart, type Assembly, type PartNode, type V3 } from "./types";
import { ASSEMBLY_REFS } from "./references";
import { neutralise } from "../naming";

export * from "./types";
export { REFERENCES, reference, type ReferenceRecord } from "./references";
export { FACILITY };

export const ASSEMBLIES: Assembly[] = [FACILITY, ...AIM_ASSEMBLIES, ...SI_ASSEMBLIES, ...SSET_ASSEMBLIES, BENCH];
for (const a of ASSEMBLIES) a.refs ??= ASSEMBLY_REFS[a.id];
export const assembly = (id: string) => ASSEMBLIES.find((a) => a.id === id);

export interface Placement {
  assembly: string;
  at: V3;
  rotY?: number;
  /** Child node IDs not drawn in the facility (e.g. a reference SM inside the solar-array assembly). */
  hide?: string[];
}

/** Where every assembly sits in the facility layout (see crfLayout.ts for the plan rectangles). */
export const PLACEMENTS: Placement[] = [
  { assembly: "supporting-structural-truss-system", at: [19, 0, BAS_AXIS_Z] },
  { assembly: "bas-airlock-module", at: [9, BAS_AXIS_Y - 2, BAS_AXIS_Z] },
  { assembly: "bas-lab-module", at: [15.3, BAS_AXIS_Y, BAS_AXIS_Z] },
  { assembly: "bas-node-module", at: [21.3, BAS_AXIS_Y, BAS_AXIS_Z] },
  { assembly: "bas-utility-module", at: [27, BAS_AXIS_Y, BAS_AXIS_Z], rotY: Math.PI },
  { assembly: "bas-crew-support-module", at: [21.3, BAS_AXIS_Y - 1.45, 19.35] },
  { assembly: "internal-gravity-offload-system", at: [15.3, BAS_AXIS_Y - 1.27, BAS_AXIS_Z] },
  { assembly: "gaganyaan-service-module", at: [36, 0, 10] },
  { assembly: "gaganyaan-crew-module", at: [36, 1.8, 10] },
  { assembly: "deployable-solar-array", at: [36, 0, 10], hide: ["DSA.SM", "DSA.CTRL"] },
  { assembly: "neutral-buoyancy-simulator", at: [36, 0, 23] },
  { assembly: "iva-eva-simulation-suits", at: [41.8, 0, 16.4], rotY: -Math.PI / 2 },
  { assembly: "camera-system", at: [30.2, 4.4, 17.2] },
  { assembly: "ground-crew-accommodation", at: [9, 0, 41] },
  { assembly: "mechanical-machine-room", at: [19, 0, 41] },
  { assembly: "pump-room", at: [26.5, 0, 41] },
  { assembly: "astronaut-isolation-crew-quarters", at: [32.5, 0, 42.4] },
  { assembly: "medical-room", at: [39.5, 0, 42.4] },
  { assembly: "mission-control-centre", at: [46.5, 0, 42.75] },
  { assembly: "visitor-media-area", at: [56, 0, 43] },
  { assembly: "mechanical-docking-platform", at: [51, 0, 8.75] },
  { assembly: "docking-adaptors-and-hatches", at: [56.9, 0, 8.75], rotY: -Math.PI / 2 },
  { assembly: "docking-simulation-kit", at: [47.5, 0, 11.9], rotY: Math.PI },
  { assembly: "bharat-arm", at: [60.5, 0, 9] },
  { assembly: "planar-air-bearing-floor", at: [48, 0, 15] },
  { assembly: "space-motion-sickness-induction-chair", at: [54, 0, 14.5] },
  { assembly: "vibro-acoustic-simulation-system", at: [57.3, 0, 14.5] },
  { assembly: "upper-torso-compression-system", at: [59.3, 0, 14.6] },
  { assembly: "eva-mobility-simulation-systems", at: [64, 0, 17] },
  { assembly: "health-and-fitness-system", at: [47.5, 0, 20.5] },
  { assembly: "virtual-reality-systems", at: [53, 0, 20.5] },
  { assembly: "engineering-bench", at: [49, 0, 28.5] },
];

/** Systems with an assembly that is not placed in the facility overview (shown on their own pages). */
/** Finds a part anywhere in the facility: its node, its assembly and the system that owns it. */
export function locatePart(id: string): { part: PartNode; assembly: Assembly; system: string } | null {
  const inFacility = findPart(FACILITY.root, id);
  if (inFacility) return { part: inFacility, assembly: FACILITY, system: FACILITY.system };
  for (const a of ASSEMBLIES) {
    if (a.id === "facility") continue;
    const p = findPart(a.root, id);
    if (p) return { part: p, assembly: a, system: a.system };
  }
  return null;
}

export const UNPLACED = ASSEMBLIES.filter((a) => a.id !== "facility" && !PLACEMENTS.some((p) => p.assembly === a.id)).map((a) => a.id);

neutralise(ASSEMBLIES);
