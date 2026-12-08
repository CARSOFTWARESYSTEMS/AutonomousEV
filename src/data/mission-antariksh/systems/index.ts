import type { Category, SystemEntry } from "../types";
import { CRF_SYSTEMS } from "./crf";
import { AIM_SYSTEMS } from "./aim";
import { SI_SYSTEMS } from "./si";
import { SSET_SYSTEMS } from "./sset";
import { CORE_SYSTEMS } from "./core";
import { OPS_SYSTEMS } from "./ops";
import { neutralise } from "../naming";

export { SSET_PREAMBLE } from "./sset";

/** Every system, in EoI order: A CRF, B AIM, C SI, D SsET, then the groupings E and F. */
export const SYSTEMS: SystemEntry[] = [...CRF_SYSTEMS, ...AIM_SYSTEMS, ...SI_SYSTEMS, ...SSET_SYSTEMS, ...CORE_SYSTEMS, ...OPS_SYSTEMS];

export const system = (slug: string) => SYSTEMS.find((s) => s.slug === slug);
export const systemsIn = (c: Category) => SYSTEMS.filter((s) => s.category === c);
export const projectHref = (slug: string) => `/space/human-spaceflight/projects/${slug}`;
export const studioHref = (slug: string) => `/space/human-spaceflight/projects/${slug}/studio`;

neutralise(SYSTEMS);
