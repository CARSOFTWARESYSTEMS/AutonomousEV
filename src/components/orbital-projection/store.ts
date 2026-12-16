// UI state shared by the three modes (simulation state lives in the runtime, not here).
import { create } from "zustand";
import type { Quality } from "./three/quality";

export type Mode = "home" | "experience" | "engineering" | "operate";
export type EngTab = "hardware" | "facility" | "connectivity" | "optics" | "experiments" | "requirements" | "verification" | "references";
export type Layout = "single" | "dual" | "quad" | "eva" | "overview";

export interface Flows {
  power: boolean;
  video: boolean;
  network: boolean;
  timing: boolean;
  optical: boolean;
}

interface UiState {
  mode: Mode;
  theme: "dark" | "light";
  quality: Quality;
  reducedMotion: boolean;
  fullscreen: boolean;
  // Experience
  scene: number;
  guided: boolean;
  playing: boolean;
  railOpen: boolean;
  // Engineering
  engTab: EngTab;
  assembly: string;
  selected: string | null;
  explode: number;
  xray: boolean;
  cutaway: boolean;
  isolate: boolean;
  measure: boolean;
  flows: Flows;
  sequence: number | null;
  failure: string | null;
  // Operate
  layout: Layout;
  focus: string;
  /** Executive demo step, or null when no demo is running. */
  demo: number | null;
  set: (p: Partial<Omit<UiState, "set">>) => void;
}

export const useUi = create<UiState>((set) => ({
  mode: "home",
  theme: "dark",
  quality: "high",
  reducedMotion: false,
  fullscreen: false,
  scene: 0,
  guided: true,
  playing: true,
  railOpen: true,
  engTab: "hardware",
  assembly: "VPA",
  selected: "VPA",
  explode: 0,
  xray: false,
  cutaway: false,
  isolate: false,
  measure: false,
  flows: { power: false, video: true, network: false, timing: false, optical: false },
  sequence: null,
  failure: null,
  layout: "quad",
  focus: "WALL-1",
  demo: null,
  set: (p) => set(p),
}));
