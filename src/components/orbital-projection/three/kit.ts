// Geometry and material kit: small builders for engineered shapes (extrusions, tubes, fastener rings,
// handrails, cables along routed paths) and PBR materials with procedural surface textures. Builders
// return BufferGeometry in metres; `Part` collects geometries per material and per component so a
// model can be merged for speed or kept apart for selection.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type V3 = [number, number, number];

// ───────────────────────────────────────── procedural textures (canvas, generated once)

const cache = new Map<string, THREE.Texture>();
function canvasTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, srgb: boolean, repeat: [number, number] = [1, 1]) {
  const k = `${key}:${repeat.join("x")}`;
  const hit = cache.get(k);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  cache.set(k, t);
  return t;
}

/** Height field → tangent-space normal map. */
function normalFromHeight(key: string, w: number, h: number, height: (x: number, y: number) => number, strength: number, repeat: [number, number]) {
  return canvasTex(
    key,
    w,
    h,
    (g) => {
      const img = g.createImageData(w, h);
      const H = new Float32Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) H[y * w + x] = height(x / w, y / h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const l = H[y * w + ((x - 1 + w) % w)], r = H[y * w + ((x + 1) % w)], u = H[((y - 1 + h) % h) * w + x], d = H[((y + 1) % h) * w + x];
          let nx = (l - r) * strength, ny = (u - d) * strength;
          const nz = 1, n = Math.hypot(nx, ny, nz);
          nx /= n;
          ny /= n;
          const i = (y * w + x) * 4;
          img.data[i] = (nx * 0.5 + 0.5) * 255;
          img.data[i + 1] = (ny * 0.5 + 0.5) * 255;
          img.data[i + 2] = (nz / n) * 0.5 * 255 + 127.5;
          img.data[i + 3] = 255;
        }
      g.putImageData(img, 0, 0);
    },
    false,
    repeat,
  );
}

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function vnoise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Quilted beta-cloth MLI: pillowed between stitch lines on a 100 mm grid, fine weave. */
export const mliNormal = (repeat: [number, number]) =>
  normalFromHeight(
    "mli",
    256,
    256,
    (u, v) => {
      const q = 4, fu = (u * q) % 1, fv = (v * q) % 1;
      const pillow = Math.sin(fu * Math.PI) * Math.sin(fv * Math.PI);
      const weave = (Math.sin(u * 256 * Math.PI) * Math.sin(v * 256 * Math.PI)) * 0.04;
      const wrinkle = vnoise(u * 24, v * 24) * 0.25;
      return pillow * 0.6 + weave + wrinkle * 0.4;
    },
    2.2,
    repeat,
  );

/** Panel seams and rivet rows for MMOD shields: one 4 × 2 panel tile per texture repeat. */
export const panelMaps = (repeat: [number, number]) => ({
  map: canvasTex(
    "panel-albedo",
    512,
    256,
    (g, w, h) => {
      g.fillStyle = "#d9dbd8";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1600; i++) {
        g.fillStyle = `rgba(${120 + Math.random() * 40},${120 + Math.random() * 40},${118 + Math.random() * 40},${0.04 + Math.random() * 0.05})`;
        g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 18, 1 + Math.random() * 3);
      }
      g.strokeStyle = "rgba(60,62,64,0.85)";
      g.lineWidth = 2;
      for (let i = 0; i <= 4; i++) g.strokeRect((i * w) / 4, 0, 0, h);
      for (let j = 0; j <= 2; j++) g.strokeRect(0, (j * h) / 2, w, 0);
      g.fillStyle = "rgba(70,70,70,0.9)";
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 2; j++) {
          const x0 = (i * w) / 4, y0 = (j * h) / 2;
          for (let k = 1; k < 8; k++) {
            g.beginPath();
            g.arc(x0 + 5, y0 + (k * h) / 16, 1.3, 0, 7);
            g.arc(x0 + w / 4 - 5, y0 + (k * h) / 16, 1.3, 0, 7);
            g.fill();
          }
        }
    },
    true,
    repeat,
  ),
  normalMap: normalFromHeight(
    "panel-normal",
    256,
    128,
    (u, v) => {
      const gu = Math.min((u * 4) % 1, 1 - ((u * 4) % 1)), gv = Math.min((v * 2) % 1, 1 - ((v * 2) % 1));
      const seam = Math.min(gu * 40, gv * 20, 1);
      return seam * 0.6 + vnoise(u * 30, v * 15) * 0.05;
    },
    3,
    repeat,
  ),
});

/** Solar cells: 8 × 8 cm cells with silver bus bars and fingers, small gaps, interconnect tabs. */
export const solarMaps = (repeat: [number, number]) => ({
  map: canvasTex(
    "solar-albedo",
    512,
    512,
    (g, w, h) => {
      g.fillStyle = "#c8c8c8";
      g.fillRect(0, 0, w, h);
      const n = 4, s = w / n;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const x = i * s + 3, y = j * s + 3, c = s - 6;
          const grd = g.createLinearGradient(x, y, x + c, y + c);
          grd.addColorStop(0, "#141b33");
          grd.addColorStop(1, "#0d1226");
          g.fillStyle = grd;
          g.fillRect(x, y, c, c);
          g.fillStyle = "rgba(170,176,190,0.55)";
          for (let k = 1; k < 22; k++) g.fillRect(x, y + (k * c) / 22, c, 0.6);
          g.fillStyle = "rgba(205,210,220,0.9)";
          g.fillRect(x + c * 0.32, y, 2.2, c);
          g.fillRect(x + c * 0.66, y, 2.2, c);
        }
    },
    true,
    repeat,
  ),
  roughnessMap: canvasTex(
    "solar-rough",
    128,
    128,
    (g, w, h) => {
      g.fillStyle = "#5a5a5a";
      g.fillRect(0, 0, w, h);
      const s = w / 4;
      g.fillStyle = "#262626";
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.fillRect(i * s + 1, j * s + 1, s - 2, s - 2);
    },
    false,
    repeat,
  ),
});

/** Brushed metal grain for machined and rolled parts. */
export const brushedNormal = (repeat: [number, number]) => normalFromHeight("brushed", 256, 64, (u, v) => vnoise(u * 2, v * 220) * 0.5 + vnoise(u * 7, v * 600) * 0.25, 1.4, repeat);

/** Perforated sheet (rack doors, projector intake). */
export const perforatedMaps = (repeat: [number, number]) => ({
  alphaMap: canvasTex(
    "perf",
    128,
    128,
    (g, w, h) => {
      g.fillStyle = "#fff";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#000";
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
        g.beginPath();
        g.arc(i * 16 + 8 + (j % 2) * 8, j * 16 + 8, 5, 0, 7);
        g.fill();
      }
    },
    false,
    repeat,
  ),
});

/** Epoxy floor with fine aggregate and soft scuffing. */
export const floorMaps = (repeat: [number, number]) => ({
  map: canvasTex(
    "floor",
    512,
    512,
    (g, w, h) => {
      g.fillStyle = "#4a4f55";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        const c = 60 + Math.random() * 50;
        g.fillStyle = `rgba(${c},${c + 3},${c + 6},0.25)`;
        g.fillRect(Math.random() * w, Math.random() * h, 1.2, 1.2);
      }
      for (let i = 0; i < 40; i++) {
        g.strokeStyle = `rgba(30,32,36,${0.05 + Math.random() * 0.06})`;
        g.lineWidth = 6 + Math.random() * 20;
        g.beginPath();
        const x = Math.random() * w, y = Math.random() * h;
        g.moveTo(x, y);
        g.quadraticCurveTo(x + Math.random() * 200 - 100, y + Math.random() * 200 - 100, x + Math.random() * 300 - 150, y + Math.random() * 300 - 150);
        g.stroke();
      }
    },
    true,
    repeat,
  ),
});

/** Label plate (manufacturer-style placard) as a small sRGB texture. */
export function labelTexture(lines: string[], w = 512, h = 160, bg = "#e9eaea", fg = "#1b1d20") {
  return canvasTex(
    `label:${lines.join("|")}:${bg}`,
    w,
    h,
    (g) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = fg;
      g.lineWidth = 4;
      g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = fg;
      lines.forEach((l, i) => {
        g.font = `${i === 0 ? 600 : 400} ${i === 0 ? 44 : 30}px ui-monospace, Menlo, monospace`;
        g.fillText(l, 24, 56 + i * 42);
      });
    },
    true,
  );
}

// ───────────────────────────────────────── materials

export function std(color: THREE.ColorRepresentation, roughness: number, metalness: number, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...extra });
}

export function makeMaterials() {
  return {
    beta: std("#eeeeea", 0.86, 0, { normalMap: mliNormal([10, 6]), normalScale: new THREE.Vector2(0.55, 0.55) }),
    mmod: std("#ffffff", 0.48, 0.35, { ...panelMaps([16, 4]), normalScale: new THREE.Vector2(0.6, 0.6) }),
    mmodNode: std("#f1f1ee", 0.5, 0.3, { ...panelMaps([10, 2]), normalScale: new THREE.Vector2(0.6, 0.6) }),
    goldMli: std("#c99a45", 0.34, 0.95, { normalMap: mliNormal([6, 4]), normalScale: new THREE.Vector2(0.9, 0.9) }),
    radiator: std("#f4f5f3", 0.3, 0.05, { clearcoat: 0.3, clearcoatRoughness: 0.4 }),
    cells: std("#ffffff", 0.35, 0.25, { ...solarMaps([1, 1]), clearcoat: 0.6, clearcoatRoughness: 0.15 }),
    arrayBack: std("#d8c69c", 0.7, 0.1),
    aluminium: std("#c9ccd0", 0.32, 1, { normalMap: brushedNormal([2, 2]), normalScale: new THREE.Vector2(0.25, 0.25) }),
    aluminiumDark: std("#8d9298", 0.42, 1),
    anodisedBlack: std("#1d1f22", 0.45, 0.6),
    steelPaint: std("#2d3136", 0.55, 0.4),
    handrail: std("#e3b021", 0.5, 0.1),
    darkMatte: std("#16181b", 0.8, 0.05),
    glass: new THREE.MeshPhysicalMaterial({ color: "#0b1016", roughness: 0.03, metalness: 0, transmission: 0, transparent: true, opacity: 0.18, envMapIntensity: 2, specularIntensity: 1, depthWrite: false }),
    rubber: std("#151617", 0.9, 0),
    copper: std("#b87333", 0.35, 1),
    kapton: std("#a8641b", 0.32, 0.6),
    white: std("#f2f2f0", 0.55, 0),
    nozzle: std("#3a3b3d", 0.4, 0.9),
    cable: std("#2b2d30", 0.6, 0.05),
  };
}
export type Materials = ReturnType<typeof makeMaterials>;

// ───────────────────────────────────────── geometry builders

export function box(w: number, h: number, d: number, at: V3 = [0, 0, 0], rot?: V3) {
  const g = new THREE.BoxGeometry(w, h, d);
  return place(g, at, rot);
}
export function cyl(r: number, len: number, at: V3, axis: "x" | "y" | "z" = "y", seg = 32, rTop = r, open = false) {
  const g = new THREE.CylinderGeometry(rTop, r, len, seg, 1, open);
  if (axis === "x") g.rotateZ(-Math.PI / 2);
  if (axis === "z") g.rotateX(Math.PI / 2);
  g.translate(at[0], at[1], at[2]);
  return g;
}
export function place(g: THREE.BufferGeometry, at: V3, rot?: V3) {
  if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])));
  g.translate(at[0], at[1], at[2]);
  return g;
}
/** Torus ring lying in the plane perpendicular to `axis`. */
export function ring(R: number, r: number, at: V3, axis: "x" | "y" | "z", seg = 48) {
  const g = new THREE.TorusGeometry(R, r, 8, seg);
  if (axis === "x") g.rotateY(Math.PI / 2);
  if (axis === "y") g.rotateX(Math.PI / 2);
  g.translate(at[0], at[1], at[2]);
  return g;
}
/** Annular plate (washer) of thickness t, normal along axis. */
export function annulus(rOut: number, rIn: number, t: number, at: V3, axis: "x" | "y" | "z", seg = 64) {
  const s = new THREE.Shape();
  s.absarc(0, 0, rOut, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
  s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: seg });
  g.translate(0, 0, -t / 2);
  if (axis === "x") g.rotateY(Math.PI / 2);
  if (axis === "y") g.rotateX(-Math.PI / 2);
  g.translate(at[0], at[1], at[2]);
  return g;
}
/** Rounded rectangle extruded along z. */
export function roundedBox(w: number, h: number, d: number, r: number, at: V3, rot?: V3, bevel = 0.002) {
  const s = new THREE.Shape(), x = -w / 2 + r, y = -h / 2 + r;
  s.moveTo(x, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, y);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(x, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, y);
  s.quadraticCurveTo(-w / 2, -h / 2, x, -h / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -d / 2 + bevel);
  return place(g, at, rot);
}
/** Tube through points (cables, harnesses, handrail bends). */
export function tube(points: V3[], radius: number, seg = 48, radial = 8, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed, "centripetal");
  return new THREE.TubeGeometry(curve, seg, radius, radial, closed);
}
/** Cable sagging between two ports (catenary-like parabola), with a minimum bend. */
export function cable(a: V3, b: V3, sag: number, radius: number) {
  const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2];
  const q1: V3 = [a[0] + (mid[0] - a[0]) * 0.5, a[1] + (mid[1] - a[1]) * 0.8, a[2] + (mid[2] - a[2]) * 0.5];
  const q2: V3 = [b[0] + (mid[0] - b[0]) * 0.5, b[1] + (mid[1] - b[1]) * 0.8, b[2] + (mid[2] - b[2]) * 0.5];
  return tube([a, q1, mid, q2, b], radius, 40, 6);
}
/** Ring of bolt heads (hex approximated by 6-sided cylinders) on a pitch circle. */
export function boltCircle(n: number, pcd: number, head: number, height: number, at: V3, axis: "x" | "y" | "z") {
  const gs: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, x = (Math.cos(a) * pcd) / 2, y = (Math.sin(a) * pcd) / 2;
    const g = new THREE.CylinderGeometry(head / 2, head / 2, height, 6);
    g.rotateX(Math.PI / 2);
    g.translate(x, y, 0);
    gs.push(g);
  }
  const g = mergeGeometries(gs)!;
  if (axis === "x") g.rotateY(Math.PI / 2);
  if (axis === "y") g.rotateX(-Math.PI / 2);
  g.translate(at[0], at[1], at[2]);
  return g;
}
/** EVA handrail: a bar on two (or more) standoffs, along a direction, standing off a surface normal. */
export function handrail(start: V3, dir: V3, length: number, normal: V3, standoff = 0.09) {
  const d = new THREE.Vector3(...dir).normalize(), n = new THREE.Vector3(...normal).normalize();
  const s = new THREE.Vector3(...start);
  const gs: THREE.BufferGeometry[] = [];
  const a = s.clone().addScaledVector(n, standoff), b = a.clone().addScaledVector(d, length);
  gs.push(tube([a.toArray() as V3, b.toArray() as V3], 0.016, 2, 8));
  const feet = Math.max(2, Math.round(length / 0.6) + 1);
  for (let i = 0; i < feet; i++) {
    const p = s.clone().addScaledVector(d, (i / (feet - 1)) * length);
    const q = p.clone().addScaledVector(n, standoff);
    gs.push(tube([p.toArray() as V3, q.toArray() as V3], 0.013, 1, 6));
    const pad = new THREE.CylinderGeometry(0.028, 0.032, 0.012, 10);
    pad.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n));
    pad.translate(p.x, p.y, p.z);
    gs.push(pad);
  }
  return mergeGeometries(gs.map((g) => g.index ? g.toNonIndexed() : g))!;
}

/** Collects geometry per material (and optionally per component id) and builds meshes. */
export class Part {
  private groups = new Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[] }>();
  add(mat: THREE.Material, g: THREE.BufferGeometry, id = "") {
    const key = `${mat.uuid}|${id}`;
    let e = this.groups.get(key);
    if (!e) this.groups.set(key, (e = { mat, geos: [] }));
    e.geos.push(g.index ? g.toNonIndexed() : g);
    return this;
  }
  build(opts: { castShadow?: boolean; receiveShadow?: boolean } = {}): THREE.Group {
    const out = new THREE.Group();
    for (const [key, { mat, geos }] of this.groups) {
      for (const g of geos) {
        if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((g.attributes.position.count) * 2), 2));
        if (!g.attributes.normal) g.computeVertexNormals();
        for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
      }
      const merged = mergeGeometries(geos, false);
      if (!merged) continue;
      const m = new THREE.Mesh(merged, mat);
      m.castShadow = opts.castShadow ?? true;
      m.receiveShadow = opts.receiveShadow ?? true;
      const id = key.split("|")[1];
      if (id) m.userData.component = id;
      out.add(m);
    }
    return out;
  }
}

export function disposeTree(o: THREE.Object3D) {
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
  });
}
