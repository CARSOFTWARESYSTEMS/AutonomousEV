// Rendering profiles. Every profile runs the same physics and the same geometry hierarchy; they differ in
// sampling, texture resolution and shadow detail only.
export type Quality = "standard" | "high" | "ultra";

export const QUALITY: Record<Quality, { label: string; maxDpr: number; atmosphereSteps: number; stars: number; earth: "2k" | "4k"; region: boolean; shadowMap: number; renderTarget: number; msaa: boolean; detail: number }> = {
  standard: { label: "Standard", maxDpr: 1.25, atmosphereSteps: 12, stars: 3500, earth: "2k", region: false, shadowMap: 1024, renderTarget: 384, msaa: false, detail: 1 },
  high: { label: "High", maxDpr: 2, atmosphereSteps: 20, stars: 6500, earth: "4k", region: true, shadowMap: 2048, renderTarget: 640, msaa: true, detail: 2 },
  ultra: { label: "Ultra", maxDpr: 2.5, atmosphereSteps: 32, stars: 9000, earth: "4k", region: true, shadowMap: 4096, renderTarget: 1024, msaa: true, detail: 3 },
};

export function defaultQuality(): Quality {
  if (typeof window === "undefined") return "high";
  const coarse = window.matchMedia?.("(pointer: coarse)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  return coarse || small ? "standard" : "high";
}
