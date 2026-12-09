// Physically based finishes and geometry for the engineering assemblies, created once per canvas
// and released with it. Variants (highlight, x-ray) are cloned on first use and cached. Geometry
// carries world-scale UVs (1 UV unit = 1 m), so the procedural surface textures (textures.ts) read
// at the same true scale on every part: seams 1.2 m apart look 1.2 m apart on a rack and a module.
import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Shape as ShapePath,
  Material,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  type Plane,
  Vector2,
  Vector3,
  type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { MaterialId, Shape } from "@/data/mission-antariksh/assemblies/types";
import { surfaceFor, type SurfaceSet } from "./textures";

export type Finish = { /** Draw with another finish's surface textures. */ surfaceOf?: MaterialId; color: string; metalness: number; roughness: number; emissive?: string; emissiveIntensity?: number; opacity?: number; transmission?: number; clearcoat?: number; side?: "double" | "front"; envMapIntensity?: number };

/** Finishes chosen to read as real materials under the hangar and orbital lighting. */
export const FINISHES: Record<MaterialId, Finish> = {
  "white-paint": { color: "#e8ebee", metalness: 0.05, roughness: 0.5, clearcoat: 0.12 },
  "thermal-blanket": { color: "#e6e3da", metalness: 0, roughness: 0.86 },
  mmod: { color: "#e2e5e8", metalness: 0.35, roughness: 0.55 },
  "silver-foil": { color: "#c9ced6", metalness: 0.95, roughness: 0.28 },
  ablative: { color: "#2e2926", metalness: 0.1, roughness: 0.72 },
  radiator: { color: "#eef0f2", metalness: 0.15, roughness: 0.4, clearcoat: 0.3 },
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
  "epoxy-floor": { color: "#5c6470", metalness: 0.05, roughness: 0.45 },
  water: { color: "#2b8fc9", metalness: 0, roughness: 0.08, opacity: 0.42, transmission: 0.35, side: "double" },
  "solar-cell": { color: "#18264f", metalness: 0.55, roughness: 0.28, clearcoat: 0.6 },
  "safety-yellow": { color: "#e8b923", metalness: 0.2, roughness: 0.5 },
  "safety-red": { color: "#c62828", metalness: 0.15, roughness: 0.5 },
  screen: { color: "#0b1622", metalness: 0.2, roughness: 0.18, emissive: "#ffffff", emissiveIntensity: 0.9 },
  "plastic-grey": { color: "#8b929c", metalness: 0, roughness: 0.6 },
  "plastic-dark": { color: "#22262d", metalness: 0, roughness: 0.55 },
  carbon: { color: "#2a2d33", metalness: 0.3, roughness: 0.35, clearcoat: 0.5 },
  granite: { color: "#2f3338", metalness: 0.1, roughness: 0.4 },
  led: { color: "#f1f8ff", metalness: 0, roughness: 0.4, emissive: "#e6f4ff", emissiveIntensity: 1.6 },
  cladding: { color: "#9aa3ad", metalness: 0.45, roughness: 0.55 },
  "wall-panel": { color: "#d9dde2", metalness: 0.06, roughness: 0.64 },
  wood: { color: "#8a6a4a", metalness: 0, roughness: 0.7 },
  cushion: { color: "#334155", metalness: 0, roughness: 0.85 },
  // Engineering finishes (H1): restrained, satin rather than glossy, so small parts read as
  // painted castings, enamel and cable jackets instead of chrome.
  "cast-iron": { color: "#4d5866", metalness: 0.25, roughness: 0.62 },
  "machine-paint": { color: "#bfc5ca", metalness: 0.08, roughness: 0.48 },
  stainless: { color: "#b4bac0", metalness: 0.82, roughness: 0.34 },
  galvanised: { color: "#9aa3aa", metalness: 0.65, roughness: 0.5 },
  cable: { color: "#1c1f24", metalness: 0, roughness: 0.72 },
  "cable-signal": { color: "#4a5a6e", metalness: 0, roughness: 0.7 },
  hose: { color: "#2b3036", metalness: 0, roughness: 0.82 },
  brass: { color: "#a88a4e", metalness: 0.85, roughness: 0.38 },
};

/** Selection treatment: the theme's engineering orange, as a restrained emissive tint over the real finish. */
export const HIGHLIGHT = "#ff7837";

function makeMaterial(f: Finish, surface: SurfaceSet | null): Material {
  const common = {
    // A colour map carries the finish's colour itself.
    color: new Color(surface?.map && !surface.emissiveMap ? "#ffffff" : f.color),
    ...(surface?.map ? { map: surface.map } : {}),
    ...(surface?.roughnessMap ? { roughnessMap: surface.roughnessMap } : {}),
    ...(surface?.normalMap ? { normalMap: surface.normalMap } : {}),
    ...(surface?.emissiveMap ? { emissiveMap: surface.emissiveMap } : {}),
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

/** Per-canvas adjustments to named finishes. */
export type FinishOverrides = Partial<Record<MaterialId, Partial<Finish>>>;

/** One material and geometry cache per canvas. */
export class Library {
  private materials = new Map<string, Material>();
  private geometries = new Map<string, BufferGeometry>();
  private surfaces = new Map<MaterialId, SurfaceSet | null>();
  private clip: Plane[] | null = null;

  /**
   * A section box: geometry inside the intersection of the planes' negative sides is cut away
   * (a cutaway of one region, e.g. the near half of the station modules). Null restores everything.
   */
  setSection(planes: Plane[] | null) {
    this.clip = planes;
    for (const m of this.materials.values()) applyClip(m, planes);
  }

  /**
   * `anisotropy` from the renderer; `detail` false skips surface textures (low quality tier);
   * `finishes` adjusts named finishes for one canvas (the hero's cinematic grade), leaving the
   * shared table alone.
   */
  constructor(private anisotropy = 4, private detail = true, private finishes: FinishOverrides = {}) {}

  private surface(id: MaterialId): SurfaceSet | null {
    if (!this.detail || typeof document === "undefined") return null;
    if (!this.surfaces.has(id)) this.surfaces.set(id, surfaceFor(id, this.anisotropy));
    return this.surfaces.get(id) ?? null;
  }

  /** `doubleSided` for open or revolved surfaces (lathe profiles) that are seen from both sides. */
  material(id: MaterialId, variant: Variant = "base", doubleSided = false): Material {
    const key = `${id}:${variant}${doubleSided ? ":ds" : ""}`;
    const hit = this.materials.get(key);
    if (hit) return hit;
    const f = { ...FINISHES[id], ...this.finishes[id] };
    const m = makeMaterial(f, this.surface(f.surfaceOf ?? id)) as MeshStandardMaterial;
    if (doubleSided) m.side = DoubleSide;
    if (variant === "highlight") {
      // A true orange part (as on an engineering callout), not a pink wash over white paint: the
      // base colour takes the highlight hue at the finish's own brightness, plus a faint glow so it
      // still reads in shadow.
      const lum = m.color.r * 0.3 + m.color.g * 0.55 + m.color.b * 0.15;
      m.color = new Color(HIGHLIGHT).multiplyScalar(Math.min(1, 0.35 + lum * 0.75));
      m.emissive = new Color(HIGHLIGHT);
      m.emissiveIntensity = 0.12;
    } else if (variant === "hover") {
      m.emissive = new Color(HIGHLIGHT);
      m.emissiveIntensity = 0.08;
    }
    if (variant === "xray" || variant === "ghost") {
      m.transparent = true;
      m.opacity = variant === "xray" ? 0.16 : 0.06;
      m.depthWrite = false;
    }
    if (this.clip) applyClip(m, this.clip);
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
    for (const set of this.surfaces.values()) for (const t of Object.values(set ?? {})) if (t && typeof t === "object") (t as Texture).dispose();
    this.materials.clear();
    this.geometries.clear();
    this.surfaces.clear();
  }
}

function applyClip(m: Material, planes: Plane[] | null) {
  m.clippingPlanes = planes;
  m.clipIntersection = true;
  m.clipShadows = true;
  m.needsUpdate = true;
}

/** Geometry with world-scale UVs (metres), so surface textures keep their true size on every part. */
export function buildGeometry(s: Shape): BufferGeometry {
  const g = rawGeometry(s);
  worldUV(g, s);
  return g;
}

function worldUV(g: BufferGeometry, s: Shape) {
  const uv = g.getAttribute("uv");
  const pos = g.getAttribute("position");
  const nrm = g.getAttribute("normal");
  if (!uv || !pos) return;
  const set = (i: number, u: number, v: number) => uv.setXY(i, u, v);
  for (let i = 0; i < uv.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const u0 = uv.getX(i);
    const v0 = uv.getY(i);
    switch (s.kind) {
      case "rbox":
      case "extrude":
      case "box": {
        // Box projection: each face takes the two axes in its plane.
        const ax = Math.abs(nrm.getX(i));
        const ay = Math.abs(nrm.getY(i));
        if (ax > 0.5) set(i, z, y);
        else if (ay > 0.5) set(i, x, z);
        else set(i, x, y);
        break;
      }
      case "plane":
        set(i, x, y);
        break;
      case "cyl": {
        // Caps take plan coordinates; the side unrolls around the circumference.
        if (nrm && Math.abs(nrm.getY(i)) > 0.9) set(i, x, z);
        else set(i, u0 * 2 * Math.PI * Math.max(s.r, s.rTop ?? s.r), y);
        break;
      }
      case "sphere":
        set(i, u0 * 2 * Math.PI * s.r, v0 * Math.PI * s.r);
        break;
      case "torus":
        set(i, u0 * 2 * Math.PI * s.R, v0 * 2 * Math.PI * s.r);
        break;
      case "lathe": {
        const rMax = Math.max(...s.profile.map((p) => p[0]));
        let len = 0;
        for (let k = 1; k < s.profile.length; k++) len += Math.hypot(s.profile[k][0] - s.profile[k - 1][0], s.profile[k][1] - s.profile[k - 1][1]);
        set(i, u0 * 2 * Math.PI * rMax, v0 * len);
        break;
      }
      case "tube": {
        let len = 0;
        for (let k = 1; k < s.path.length; k++) len += Math.hypot(s.path[k][0] - s.path[k - 1][0], s.path[k][1] - s.path[k - 1][1], s.path[k][2] - s.path[k - 1][2]);
        set(i, u0 * len, v0 * 2 * Math.PI * s.r);
        break;
      }
    }
  }
  uv.needsUpdate = true;
}

function rawGeometry(s: Shape): BufferGeometry {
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
    case "rbox":
      return new RoundedBoxGeometry(s.size[0], s.size[1], s.size[2], s.seg ?? 2, s.r);
    case "extrude": {
      const shape = new ShapePath(s.profile.map(([x, y]) => new Vector2(x, y)));
      for (const h of s.holes ?? []) shape.holes.push(new Path(h.map(([x, y]) => new Vector2(x, y))));
      const bevel = s.bevel ?? 0;
      const g = new ExtrudeGeometry(shape, { depth: Math.max(1e-4, s.depth - 2 * bevel), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 16 });
      g.translate(0, 0, -(s.depth - 2 * bevel) / 2);
      g.computeVertexNormals();
      return g;
    }
  }
}
