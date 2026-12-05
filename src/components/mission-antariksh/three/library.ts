// Physically based finishes and geometry for the engineering assemblies, created once per canvas
// and released with it. Variants (highlight, x-ray) are cloned on first use and cached.
import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  LatheGeometry,
  Material,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import type { MaterialId, Shape } from "@/data/mission-antariksh/assemblies/types";

type Finish = { color: string; metalness: number; roughness: number; emissive?: string; emissiveIntensity?: number; opacity?: number; transmission?: number; clearcoat?: number; side?: "double"; envMapIntensity?: number };

/** Finishes chosen to read as real materials under the hangar and orbital lighting. */
export const FINISHES: Record<MaterialId, Finish> = {
  "white-paint": { color: "#e8ebee", metalness: 0.05, roughness: 0.52, clearcoat: 0.15 },
  "thermal-blanket": { color: "#d9dce0", metalness: 0.25, roughness: 0.78 },
  aluminium: { color: "#b9c0c9", metalness: 0.9, roughness: 0.32 },
  "brushed-steel": { color: "#a8afb8", metalness: 0.92, roughness: 0.38 },
  "mild-steel": { color: "#4b5563", metalness: 0.6, roughness: 0.55 },
  "dark-anodised": { color: "#1f242c", metalness: 0.75, roughness: 0.4 },
  "gold-foil": { color: "#d6a945", metalness: 1, roughness: 0.3 },
  glass: { color: "#bcd7f0", metalness: 0, roughness: 0.05, opacity: 0.28, transmission: 0.6, envMapIntensity: 1.2 },
  visor: { color: "#c8952e", metalness: 1, roughness: 0.08, opacity: 0.85 },
  rubber: { color: "#15171b", metalness: 0, roughness: 0.9 },
  pcb: { color: "#1d5a3c", metalness: 0.2, roughness: 0.6 },
  copper: { color: "#b87333", metalness: 0.95, roughness: 0.35 },
  "fabric-white": { color: "#f1efe8", metalness: 0, roughness: 0.92 },
  "fabric-orange": { color: "#e8692a", metalness: 0, roughness: 0.85 },
  concrete: { color: "#a3a8ae", metalness: 0, roughness: 0.92 },
  "epoxy-floor": { color: "#5c6470", metalness: 0.05, roughness: 0.6 },
  water: { color: "#2b8fc9", metalness: 0, roughness: 0.08, opacity: 0.42, transmission: 0.35, side: "double" },
  "solar-cell": { color: "#18264f", metalness: 0.55, roughness: 0.28, clearcoat: 0.6 },
  "safety-yellow": { color: "#e8b923", metalness: 0.2, roughness: 0.5 },
  "safety-red": { color: "#c62828", metalness: 0.15, roughness: 0.5 },
  screen: { color: "#0b1622", metalness: 0.2, roughness: 0.25, emissive: "#1e6ea8", emissiveIntensity: 0.55 },
  "plastic-grey": { color: "#8b929c", metalness: 0, roughness: 0.6 },
  "plastic-dark": { color: "#22262d", metalness: 0, roughness: 0.55 },
  carbon: { color: "#2a2d33", metalness: 0.3, roughness: 0.35, clearcoat: 0.5 },
  granite: { color: "#2f3338", metalness: 0.1, roughness: 0.4 },
  led: { color: "#e0f2fe", metalness: 0, roughness: 0.4, emissive: "#bae6fd", emissiveIntensity: 0.7 },
  cladding: { color: "#9aa3ad", metalness: 0.45, roughness: 0.55 },
  wood: { color: "#8a6a4a", metalness: 0, roughness: 0.7 },
  cushion: { color: "#334155", metalness: 0, roughness: 0.85 },
};

export const HIGHLIGHT = "#22d3ee";

function makeMaterial(f: Finish): Material {
  const common = {
    color: new Color(f.color),
    metalness: f.metalness,
    roughness: f.roughness,
    emissive: new Color(f.emissive ?? "#000000"),
    emissiveIntensity: f.emissiveIntensity ?? 0,
    transparent: f.opacity !== undefined,
    opacity: f.opacity ?? 1,
    ...(f.side === "double" ? { side: DoubleSide } : {}),
    envMapIntensity: f.envMapIntensity ?? 1,
    depthWrite: f.opacity === undefined,
  };
  if (f.transmission || f.clearcoat) return new MeshPhysicalMaterial({ ...common, transmission: 0, clearcoat: f.clearcoat ?? 0, clearcoatRoughness: 0.35 });
  return new MeshStandardMaterial(common);
}

export type Variant = "base" | "highlight" | "hover" | "xray" | "ghost";

/** One material and geometry cache per canvas. */
export class Library {
  private materials = new Map<string, Material>();
  private geometries = new Map<string, BufferGeometry>();

  /** `doubleSided` for open or revolved surfaces (lathe profiles) that are seen from both sides. */
  material(id: MaterialId, variant: Variant = "base", doubleSided = false): Material {
    const key = `${id}:${variant}${doubleSided ? ":ds" : ""}`;
    const hit = this.materials.get(key);
    if (hit) return hit;
    const m = makeMaterial(FINISHES[id]) as MeshStandardMaterial;
    if (doubleSided) m.side = DoubleSide;
    if (variant === "highlight" || variant === "hover") {
      m.emissive = new Color(HIGHLIGHT);
      m.emissiveIntensity = variant === "highlight" ? 0.45 : 0.22;
    }
    if (variant === "xray" || variant === "ghost") {
      m.transparent = true;
      m.opacity = variant === "xray" ? 0.16 : 0.06;
      m.depthWrite = false;
    }
    this.materials.set(key, m);
    return m;
  }

  geometry(shape: Shape): BufferGeometry {
    const key = JSON.stringify(shape);
    const hit = this.geometries.get(key);
    if (hit) return hit;
    const g = buildGeometry(shape);
    this.geometries.set(key, g);
    return g;
  }

  dispose() {
    for (const m of this.materials.values()) m.dispose();
    for (const g of this.geometries.values()) g.dispose();
    this.materials.clear();
    this.geometries.clear();
  }
}

export function buildGeometry(s: Shape): BufferGeometry {
  switch (s.kind) {
    case "box":
      return new BoxGeometry(...s.size);
    case "cyl":
      return new CylinderGeometry(s.rTop ?? s.r, s.r, s.h, s.seg ?? 32, 1, s.open ?? false);
    case "sphere": {
      const cap = s.cap ?? 1;
      return new SphereGeometry(s.r, s.seg ?? 32, Math.max(6, Math.round((s.seg ?? 32) * 0.6)), 0, Math.PI * 2, 0, Math.PI * cap);
    }
    case "torus":
      return new TorusGeometry(s.R, s.r, 12, 64, s.arc ?? Math.PI * 2);
    case "lathe":
      return new LatheGeometry(s.profile.map(([r, y]) => new Vector2(r, y)), s.seg ?? 64);
    case "tube":
      return new TubeGeometry(new CatmullRomCurve3(s.path.map((p) => new Vector3(...p))), Math.max(8, s.path.length * 12), s.r, 10, false);
    case "plane":
      return new PlaneGeometry(...s.size);
  }
}
