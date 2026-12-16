// Deep links: #experience/scene-07, #engineering/hardware/VPA-FRAME, #operate, #demo (or #demo/4 for a
// step of the executive demonstration). The opening has no hash.
import type { EngTab, Mode } from "../store";

const TABS: EngTab[] = ["hardware", "facility", "connectivity", "optics", "experiments", "requirements", "verification", "references"];

export function readHash(hash: string): { mode?: Mode; scene?: number; engTab?: EngTab; selected?: string; demo?: number } {
  const parts = hash.replace(/^#/, "").split("/").filter(Boolean);
  if (!parts.length) return {};
  const [m, a, b] = parts;
  if (m === "demo") {
    const n = Number(a);
    return { demo: Number.isInteger(n) && n >= 1 && n <= 10 ? n - 1 : 0 };
  }
  if (m === "experience") {
    const n = a?.match(/^scene-(\d{1,2})$/);
    const scene = n ? Math.min(30, Math.max(1, Number(n[1]))) - 1 : 0;
    return { mode: "experience", scene };
  }
  if (m === "engineering") {
    const engTab = TABS.includes(a as EngTab) ? (a as EngTab) : "hardware";
    return { mode: "engineering", engTab, ...(b ? { selected: decodeURIComponent(b) } : {}) };
  }
  if (m === "operate") return { mode: "operate" };
  return {};
}

export function hashFor(mode: Mode, scene: number, selected: string | null, tab: EngTab) {
  if (mode === "home") return "";
  if (mode === "experience") return `#experience/scene-${String(scene + 1).padStart(2, "0")}`;
  if (mode === "engineering") return `#engineering/${tab}${tab === "hardware" && selected ? `/${encodeURIComponent(selected)}` : ""}`;
  return "#operate";
}

export function writeHash(mode: Mode, scene: number, selected: string | null, tab: EngTab) {
  const h = hashFor(mode, scene, selected, tab);
  const url = `${window.location.pathname}${window.location.search}${h}`;
  if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`) window.history.replaceState(null, "", url);
}
