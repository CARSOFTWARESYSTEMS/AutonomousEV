// Physical hardware digital twins, one object per registry component, in each assembly's own frame
// (metres; see registry.ts for the frame of each assembly). Geometry is representative: dimensions follow
// the registry's public or assumed values; internal layouts follow common practice, not a vendor drawing.
import * as THREE from "three";
import { annulus, box, boltCircle, cyl, handrail, labelTexture, Part, perforatedMaps, ring, roundedBox, std, tube, type Materials, type V3 } from "../kit";

export interface AssemblyModel {
  root: THREE.Group;
  parts: Map<string, THREE.Object3D>;
  /** Explode distance scale for this assembly, m per unit. */
  explodeScale: number;
  /** Camera framing radius, m. */
  radius: number;
  /** Optical path through the assembly (for the light-path overlay), assembly frame. */
  optical?: V3[];
}

const mats = new Map<string, THREE.MeshPhysicalMaterial>();
const M = (key: string, color: string, rough: number, metal: number, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => {
  let m = mats.get(key);
  if (!m) mats.set(key, (m = std(color, rough, metal, extra)));
  return m;
};
const pcb = () => M("pcb", "#1f4d36", 0.55, 0.1);
const chip = () => M("chip", "#141518", 0.4, 0.3);
const blackPlastic = () => M("blackPlastic", "#16181b", 0.6, 0.05);
const steelBlack = () => M("steelBlack", "#22262b", 0.45, 0.6);
const greyPaint = () => M("greyPaint", "#9aa1aa", 0.5, 0.4);

function checker(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 512, 512);
  const n = 8, s = 512 / n;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      if ((i + j) % 2) {
        g.fillStyle = "#111";
        g.fillRect(i * s, j * s, s, s);
      } else if ((i * 7 + j * 3) % 4 === 0) {
        // ArUco-like marker in some white squares.
        g.fillStyle = "#111";
        g.fillRect(i * s + s * 0.2, j * s + s * 0.2, s * 0.6, s * 0.6);
        g.fillStyle = "#fff";
        for (let k = 0; k < 4; k++) if ((i + j + k) % 3) g.fillRect(i * s + s * (0.28 + (k % 2) * 0.22), j * s + s * (0.28 + Math.floor(k / 2) * 0.22), s * 0.18, s * 0.18);
      }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

class Builder {
  root = new THREE.Group();
  parts = new Map<string, THREE.Object3D>();
  /** Build a component from a Part; its pivot is the bounding-box centre so it explodes and lifts cleanly. */
  add(id: string, p: Part, parent?: string) {
    const g = p.build();
    const box3 = new THREE.Box3().setFromObject(g);
    const c = box3.isEmpty() ? new THREE.Vector3() : box3.getCenter(new THREE.Vector3());
    const holder = new THREE.Group();
    holder.name = id;
    holder.position.copy(c);
    g.position.sub(c);
    holder.add(g);
    holder.userData.component = id;
    holder.userData.home = c.clone();
    holder.traverse((o) => (o.userData.component = id));
    (parent ? this.parts.get(parent) ?? this.root : this.root).add(holder);
    this.parts.set(id, holder);
    return holder;
  }
}

/** Curved skin patch (cylinder about Y, centre of curvature at z = +R) with a circular hole, by fragment discard. */
function holedSkin(w: number, h: number, R: number, hole: number, mat: THREE.MeshPhysicalMaterial) {
  const g = new THREE.PlaneGeometry(w, h, 48, 36);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), a = x / R;
    pos.setXYZ(i, R * Math.sin(a), pos.getY(i), R - R * Math.cos(a));
  }
  g.computeVertexNormals();
  const m = mat.clone();
  m.side = THREE.DoubleSide;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vXY;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvXY = position.xy;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vXY;").replace("void main() {", `void main() {\n  if (length(vXY) < ${hole.toFixed(4)}) discard;`);
  };
  m.customProgramCacheKey = () => `skin-hole-${hole}`;
  return { g, m };
}

// ─────────────────────────────────────────── A. Habitat viewport assembly (+Z crew side)
function vpa(m: Materials): AssemblyModel {
  const b = new Builder();
  const al = M("al6061", "#c4c8cd", 0.35, 1);
  const skin = holedSkin(1.4, 1.2, 2.1, 0.33, M("skin", "#d9dde2", 0.5, 0.6));
  const wall = new THREE.Group();
  const wm = new THREE.Mesh(skin.g, skin.m);
  wm.castShadow = wm.receiveShadow = true;
  wall.add(wm);
  const wp = new Part();
  // Close-out panels on the crew side with quarter-turn fasteners.
  for (const sx of [-0.52, 0.52]) {
    wp.add(M("closeout", "#eceef0", 0.7, 0), roundedBox(0.34, 1.0, 0.012, 0.02, [sx, 0, 0.12]));
    for (const sy of [-0.42, 0, 0.42]) wp.add(al, cyl(0.012, 0.01, [sx + 0.13 * Math.sign(sx) * -1, sy, 0.13], "z", 12));
  }
  const holder = b.add("VPA-WALL", wp);
  holder.add(wall);
  wall.position.sub(holder.position);
  const fr = new Part();
  for (const y of [-0.52, 0.52]) {
    const pts: V3[] = [];
    for (let i = 0; i <= 16; i++) {
      const x = -0.7 + (i / 16) * 1.4, a = x / 2.1;
      pts.push([2.1 * Math.sin(a) * 0.97, y, 2.1 - 2.1 * Math.cos(a) * 0.97 + 0.04]);
    }
    fr.add(al, tube(pts, 0.022, 32, 6));
  }
  for (const x of [-0.66, 0.66]) fr.add(al, box(0.04, 1.2, 0.05, [x * 0.97, 0, 2.1 - 2.1 * Math.cos(x / 2.1) + 0.05]));
  b.add("VPA-FRAMES", fr, "VPA-WALL");
  const f = new Part();
  f.add(al, annulus(0.36, 0.254, 0.07, [0, 0, 0], "z", 96));
  f.add(M("anod", "#2b2e33", 0.35, 0.8), annulus(0.27, 0.254, 0.072, [0, 0, 0], "z", 96));
  f.add(m.aluminiumDark, boltCircle(24, 0.68, 0.014, 0.01, [0, 0, -0.04], "z"));
  b.add("VPA-FRAME", f);
  const glass = new THREE.MeshPhysicalMaterial({ color: "#d6ecf2", roughness: 0.02, metalness: 0, transmission: 0.92, thickness: 0.01, ior: 1.5, transparent: true, opacity: 0.32, depthWrite: false });
  const po = new Part();
  po.add(glass, cyl(0.28, 0.008, [0, 0, -0.026], "z", 96));
  b.add("VPA-PANE-O", po);
  const pi = new Part();
  pi.add(glass, cyl(0.28, 0.01, [0, 0, 0.004], "z", 96));
  b.add("VPA-PANE-I", pi);
  const sp = new Part();
  sp.add(M("anod", "#2b2e33", 0.35, 0.8), annulus(0.28, 0.265, 0.02, [0, 0, -0.011], "z", 96));
  b.add("VPA-SPACER", sp);
  const se = new Part();
  se.add(M("silicone", "#8b2f2a", 0.6, 0), ring(0.272, 0.003, [0, 0, -0.031], "z", 96));
  se.add(M("silicone", "#8b2f2a", 0.6, 0), ring(0.272, 0.003, [0, 0, 0.01], "z", 96));
  b.add("VPA-SEALS", se);
  const re = new Part();
  re.add(al, annulus(0.34, 0.27, 0.012, [0, 0, 0.03], "z", 96));
  re.add(M("a4", "#b9bdc2", 0.3, 1), boltCircle(16, 0.64, 0.012, 0.008, [0, 0, 0.04], "z"));
  b.add("VPA-RETAINER", re);
  const tr = new Part();
  tr.add(M("abs", "#d5d8dc", 0.65, 0), annulus(0.45, 0.262, 0.03, [0, 0, 0.07], "z", 96));
  tr.add(M("abs", "#d5d8dc", 0.65, 0), ring(0.262, 0.012, [0, 0, 0.07], "z", 96));
  b.add("VPA-TRIM", tr);
  const sh = new Part();
  const leaf = cyl(0.33, 0.012, [0, 0, 0], "z", 72);
  leaf.translate(0.33, 0, 0);
  leaf.rotateY(-1.75);
  leaf.translate(-0.37, 0, -0.06);
  sh.add(m.mmodNode, leaf);
  sh.add(m.aluminiumDark, cyl(0.016, 0.3, [-0.37, 0, -0.06], "y", 12));
  b.add("VPA-SHUTTER", sh);
  const cr = new Part();
  const st = steelBlack();
  for (const y of [-0.42, 0.42]) cr.add(st, box(1.36, 0.04, 0.04, [0, y, -0.2]));
  for (const x of [-0.66, 0.66]) cr.add(st, box(0.04, 0.88, 0.04, [x, 0, -0.2]));
  for (const [x, y] of [[-0.66, -0.42], [0.66, -0.42], [-0.66, 0.42], [0.66, 0.42]]) cr.add(m.aluminium, cyl(0.008, 0.14, [x, y, -0.13], "z", 10));
  cr.add(st, box(0.24, 0.24, 0.006, [0, 0, -0.18]));
  b.add("VPA-CRADLE", cr);
  const di = new Part();
  di.add(blackPlastic(), roundedBox(1.237, 0.709, 0.029, 0.01, [0, 0, -0.11]));
  di.add(new THREE.MeshStandardMaterial({ color: "#06101e", emissive: "#2a5d8f", emissiveIntensity: 0.35, roughness: 0.2 }), box(1.21, 0.68, 0.002, [0, 0, -0.095]));
  b.add("VPA-DISPLAY", di);
  return { root: b.root, parts: b.parts, explodeScale: 0.32, radius: 1.1, optical: [[0, 0, -0.095], [0, 0, -0.03], [0, 0, 0.0], [0, 0, 0.07], [0, 0.05, 0.55]] };
}

// ─────────────────────────────────────────── B. Digital viewport display (+Z front)
function vpd(m: Materials): AssemblyModel {
  const b = new Builder();
  const W = 1.237, H = 0.709;
  const bz = new Part();
  const frameMat = M("bezelAl", "#1b1d20", 0.4, 0.8);
  bz.add(frameMat, box(W, 0.012, 0.012, [0, H / 2 - 0.006, 0.008]));
  bz.add(frameMat, box(W, 0.012, 0.012, [0, -H / 2 + 0.006, 0.008]));
  bz.add(frameMat, box(0.012, H, 0.012, [W / 2 - 0.006, 0, 0.008]));
  bz.add(frameMat, box(0.012, H, 0.012, [-W / 2 + 0.006, 0, 0.008]));
  b.add("VPD-BEZEL", bz);
  const ce = new Part();
  ce.add(new THREE.MeshPhysicalMaterial({ color: "#0a0f17", roughness: 0.08, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }), box(1.21, 0.68, 0.003, [0, 0, 0.004]));
  for (let i = 0; i < 8; i++) ce.add(M("cof", "#b07a2a", 0.4, 0.6), box(0.04, 0.03, 0.001, [-0.53 + i * 0.152, 0.35, 0.002]));
  b.add("VPD-CELL", ce);
  const fi = new Part();
  const film = new THREE.MeshPhysicalMaterial({ color: "#e9f2f7", roughness: 0.35, transmission: 0.6, transparent: true, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < 3; i++) fi.add(film, box(1.2, 0.67, 0.0008, [0, 0, -0.002 - i * 0.002]));
  b.add("VPD-FILMS", fi);
  const bl = new Part();
  bl.add(M("bluBoard", "#f2f2f2", 0.6, 0), box(1.19, 0.66, 0.002, [0, 0, -0.012]));
  const ledMat = new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#fff8ea", emissiveIntensity: 1.2 });
  for (let i = 0; i < 16; i++) for (let j = 0; j < 9; j++) bl.add(ledMat, box(0.008, 0.008, 0.003, [-0.56 + i * 0.075, -0.3 + j * 0.075, -0.0095]));
  b.add("VPD-BLU", bl);
  const ch = new Part();
  ch.add(M("chassis", "#2a2d31", 0.5, 0.7), box(W - 0.01, H - 0.01, 0.002, [0, 0, -0.02]));
  for (let i = 0; i < 5; i++) ch.add(M("chassis", "#2a2d31", 0.5, 0.7), box(1.1, 0.012, 0.004, [0, -0.28 + i * 0.14, -0.023]));
  b.add("VPD-CHASSIS", ch);
  const mb = new Part();
  mb.add(pcb(), box(0.22, 0.16, 0.0016, [0.18, -0.1, -0.027]));
  mb.add(chip(), box(0.035, 0.035, 0.002, [0.18, -0.1, -0.029]));
  mb.add(M("hs", "#7d858f", 0.4, 0.9), box(0.05, 0.05, 0.012, [0.18, -0.1, -0.036]));
  b.add("VPD-MAIN", mb);
  const tc = new Part();
  tc.add(pcb(), box(0.3, 0.06, 0.0016, [0, 0.29, -0.027]));
  tc.add(chip(), box(0.02, 0.02, 0.002, [0, 0.29, -0.029]));
  b.add("VPD-TCON", tc);
  const ps = new Part();
  ps.add(pcb(), box(0.26, 0.18, 0.0016, [-0.2, -0.1, -0.027]));
  for (let i = 0; i < 3; i++) ps.add(M("cap", "#202430", 0.4, 0.3), cyl(0.009, 0.025, [-0.28 + i * 0.03, -0.06, -0.04], "z", 12));
  ps.add(M("coil", "#a26a2b", 0.4, 0.8), cyl(0.016, 0.014, [-0.14, -0.13, -0.035], "z", 16));
  b.add("VPD-PSU", ps);
  const io = new Part();
  io.add(blackPlastic(), box(0.18, 0.04, 0.01, [0.42, -0.25, -0.03]));
  for (let i = 0; i < 4; i++) io.add(m.aluminium, box(0.018, 0.01, 0.006, [0.36 + i * 0.04, -0.25, -0.036]));
  b.add("VPD-IO", io);
  const ve = new Part();
  ve.add(steelBlack(), box(0.24, 0.24, 0.004, [0, 0.02, -0.04]));
  for (const [x, y] of [[-0.1, -0.08], [0.1, -0.08], [-0.1, 0.12], [0.1, 0.12]]) ve.add(m.aluminium, cyl(0.004, 0.02, [x, y, -0.05], "z", 8));
  b.add("VPD-VESA", ve);
  const rx = new Part();
  rx.add(M("rxCase", "#30353c", 0.45, 0.6), roundedBox(0.1, 0.06, 0.025, 0.004, [-0.42, 0.2, -0.045]));
  rx.add(M("lc", "#2bb3c0", 0.5, 0), box(0.02, 0.012, 0.03, [-0.47, 0.2, -0.045]));
  b.add("VPD-RX", rx);
  const vt = new Part();
  vt.add(M("vent", "#1d2024", 0.5, 0.5, { ...perforatedMaps([8, 1]), transparent: true, alphaTest: 0.5 }), box(0.6, 0.04, 0.003, [0, 0.33, -0.024]));
  b.add("VPD-VENT", vt);
  return { root: b.root, parts: b.parts, explodeScale: 0.16, radius: 0.85, optical: [[-0.3, 0, -0.0095], [-0.3, 0, -0.004], [-0.3, 0, 0.004], [-0.3, 0, 0.4]] };
}

// ─────────────────────────────────────────── C. Projector, 1DLP laser phosphor (+Z lens)
function pj(m: Materials): AssemblyModel {
  const b = new Builder();
  const W = 0.62, H = 0.3, L = 0.74;
  const en = new Part();
  const shell = M("pjShell", "#141619", 0.55, 0.2);
  en.add(shell, box(W, 0.01, L, [0, -H / 2, 0]));
  en.add(shell, box(0.01, H, L, [-W / 2, 0, 0]));
  en.add(shell, box(0.01, H, L, [W / 2, 0, 0]));
  en.add(shell, box(W, H, 0.01, [0, 0, L / 2]));
  en.add(M("pjTop", "#1b1e22", 0.5, 0.2), roundedBox(W + 0.01, 0.012, L + 0.01, 0.006, [0, H / 2 + 0.004, 0], [-Math.PI / 2, 0, 0]));
  en.add(new THREE.MeshStandardMaterial({ map: labelTexture(["1DLP LASER PHOSPHOR", "REPRESENTATIVE"], 512, 120, "#1b1e22", "#c9d0da"), roughness: 0.5 }), box(0.22, 0.002, 0.05, [0.12, H / 2 + 0.011, 0.25]));
  b.add("PJ-ENC", en);
  const rg = new Part();
  const st = steelBlack();
  for (const x of [-0.34, 0.34]) for (const y of [-0.17, 0.17]) rg.add(st, box(0.03, 0.03, L + 0.1, [x, y, 0]));
  for (const z of [-0.4, 0.4]) for (const y of [-0.17, 0.17]) rg.add(st, box(0.71, 0.03, 0.03, [0, y, z]));
  b.add("PJ-RIG", rg);
  const la = new Part();
  for (const x of [-0.17, -0.05]) {
    la.add(M("laserBank", "#3a3f46", 0.4, 0.8), box(0.1, 0.1, 0.12, [x, -0.05, -0.24]));
    for (let i = 0; i < 6; i++) la.add(M("fins", "#8d949d", 0.4, 0.9), box(0.1, 0.004, 0.1, [x, -0.1 - i * 0.012, -0.24]));
  }
  b.add("PJ-LASER", la);
  const dc = new Part();
  dc.add(new THREE.MeshPhysicalMaterial({ color: "#8fd0ff", roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.6, iridescence: 1 }), box(0.06, 0.06, 0.003, [-0.11, -0.05, -0.12], [0, Math.PI / 4, 0]));
  b.add("PJ-DICHROIC", dc);
  const ph = new Part();
  ph.add(M("phosphor", "#d8c23a", 0.4, 0.2), cyl(0.05, 0.004, [-0.22, -0.05, -0.12], "x", 48));
  ph.add(M("motor", "#2e3238", 0.4, 0.7), cyl(0.018, 0.03, [-0.24, -0.05, -0.12], "x", 16));
  b.add("PJ-PHOSPHOR", ph);
  const cw = new Part();
  const cols = ["#d1312b", "#2fa64a", "#2a5bd1", "#e8c02a"];
  cols.forEach((c, i) => {
    const g = new THREE.CylinderGeometry(0.045, 0.045, 0.003, 24, 1, false, (i * Math.PI) / 2, Math.PI / 2);
    g.rotateZ(Math.PI / 2);
    g.translate(-0.11, -0.05, -0.02);
    cw.add(M(`cw${i}`, c, 0.2, 0.1, { transparent: true, opacity: 0.85 }), g);
  });
  cw.add(M("motor", "#2e3238", 0.4, 0.7), cyl(0.014, 0.025, [-0.125, -0.05, -0.02], "x", 16));
  b.add("PJ-CWHEEL", cw);
  const ro = new Part();
  ro.add(new THREE.MeshPhysicalMaterial({ color: "#e6f4ff", roughness: 0.05, transmission: 0.8, transparent: true, opacity: 0.6 }), box(0.012, 0.009, 0.06, [-0.11, -0.05, 0.03]));
  b.add("PJ-ROD", ro);
  const rl = new Part();
  for (let i = 0; i < 3; i++) rl.add(new THREE.MeshPhysicalMaterial({ color: "#dff2ff", roughness: 0.02, transmission: 0.9, transparent: true, opacity: 0.5 }), cyl(0.022, 0.008, [-0.11, -0.05, 0.08 + i * 0.025], "z", 24));
  rl.add(M("barrelSm", "#24272c", 0.5, 0.6), cyl(0.026, 0.08, [-0.11, -0.05, 0.105], "z", 24, 0.026, true));
  b.add("PJ-RELAY", rl);
  const mi = new Part();
  mi.add(M("mirror", "#e8eef2", 0.02, 1), box(0.05, 0.05, 0.003, [-0.11, -0.05, 0.16], [0, -Math.PI / 4, 0]));
  b.add("PJ-MIRROR", mi);
  const ti = new Part();
  const prism = new THREE.MeshPhysicalMaterial({ color: "#e4f3ff", roughness: 0.02, transmission: 0.9, transparent: true, opacity: 0.45 });
  ti.add(prism, box(0.05, 0.05, 0.05, [-0.02, -0.05, 0.16], [0, Math.PI / 4, 0]));
  b.add("PJ-TIR", ti);
  const dm = new Part();
  dm.add(M("dmd", "#4b3e7a", 0.2, 0.6, { iridescence: 1, iridescenceIOR: 1.6 }), box(0.03, 0.022, 0.003, [0.03, -0.05, 0.16], [0, Math.PI / 2, 0]));
  dm.add(M("ceramic", "#e9e2d0", 0.6, 0), box(0.006, 0.045, 0.05, [0.035, -0.05, 0.16]));
  for (let i = 0; i < 10; i++) dm.add(M("fins", "#8d949d", 0.4, 0.9), box(0.06, 0.05, 0.002, [0.075, -0.05, 0.14 + i * 0.005]));
  b.add("PJ-DMD", dm);
  const le = new Part();
  le.add(M("lensBarrel", "#202328", 0.45, 0.5), cyl(0.075, 0.24, [-0.02, -0.05, 0.38], "z", 48));
  for (let i = 0; i < 3; i++) le.add(M("rubberRing", "#0f1012", 0.8, 0), cyl(0.078, 0.025, [-0.02, -0.05, 0.3 + i * 0.07], "z", 48));
  le.add(new THREE.MeshPhysicalMaterial({ color: "#2d4a63", roughness: 0.02, metalness: 0, clearcoat: 1, iridescence: 0.6 }), cyl(0.06, 0.004, [-0.02, -0.05, 0.5], "z", 48));
  b.add("PJ-LENS", le);
  const co = new Part();
  co.add(M("copper", "#b87333", 0.35, 1), tube([[-0.14, -0.05, -0.18], [-0.14, 0.06, -0.12], [0.1, 0.06, -0.12], [0.2, 0.0, -0.25]], 0.006, 48, 8));
  co.add(M("rad", "#5d6670", 0.4, 0.8), box(0.04, 0.18, 0.24, [0.24, 0.0, -0.22]));
  for (let i = 0; i < 12; i++) co.add(M("fins", "#8d949d", 0.4, 0.9), box(0.04, 0.18, 0.002, [0.24, 0, -0.33 + i * 0.02]));
  b.add("PJ-COOL", co);
  const fa = new Part();
  for (const z of [-0.12, 0.08]) {
    fa.add(blackPlastic(), annulus(0.06, 0.055, 0.025, [0.28, 0.04, z], "x", 32));
    for (let i = 0; i < 7; i++) fa.add(blackPlastic(), box(0.004, 0.05, 0.012, [0.28, 0.04, z], [(i / 7) * Math.PI, 0, 0]));
  }
  fa.add(M("filter", "#4a5059", 0.9, 0, { ...perforatedMaps([4, 2]), transparent: true, alphaTest: 0.5 }), box(0.004, 0.16, 0.4, [0.305, 0.03, -0.02]));
  b.add("PJ-FANS", fa);
  const pp = new Part();
  pp.add(M("psuCase", "#7d858f", 0.4, 0.8), box(0.2, 0.06, 0.22, [0.12, -0.11, -0.25]));
  b.add("PJ-PSU", pp);
  const fo = new Part();
  fo.add(pcb(), box(0.22, 0.0016, 0.18, [0.1, 0.11, 0.05]));
  fo.add(chip(), box(0.04, 0.003, 0.04, [0.08, 0.112, 0.05]));
  fo.add(chip(), box(0.025, 0.003, 0.025, [0.15, 0.112, 0.1]));
  b.add("PJ-FORMAT", fo);
  const io = new Part();
  io.add(M("ioPlate", "#2a2e33", 0.4, 0.7), box(0.3, 0.12, 0.004, [0.1, 0.0, -L / 2 - 0.004]));
  for (let i = 0; i < 5; i++) io.add(m.aluminium, box(0.025, 0.014, 0.01, [0.0 + i * 0.045, 0.02, -L / 2 - 0.01]));
  io.add(M("iec", "#111", 0.6, 0), box(0.05, 0.03, 0.012, [0.2, -0.03, -L / 2 - 0.01]));
  b.add("PJ-IO", io);
  // Light path: laser → dichroic → phosphor → back → colour wheel → rod → relay → mirror → TIR → DMD → TIR → lens.
  const optical: V3[] = [[-0.11, -0.05, -0.24], [-0.11, -0.05, -0.12], [-0.22, -0.05, -0.12], [-0.11, -0.05, -0.12], [-0.11, -0.05, -0.02], [-0.11, -0.05, 0.03], [-0.11, -0.05, 0.13], [-0.11, -0.05, 0.16], [-0.02, -0.05, 0.16], [0.03, -0.05, 0.16], [-0.02, -0.05, 0.2], [-0.02, -0.05, 0.5], [-0.02, -0.05, 0.9]];
  return { root: b.root, parts: b.parts, explodeScale: 0.22, radius: 0.75, optical };
}

// ─────────────────────────────────────────── D. EVA cylindrical screen (observer at origin, screen toward −Z)
function scr(m: Materials): AssemblyModel {
  const b = new Builder();
  const R = 4, Hh = 2.4, base = 0.35, total = (156 * Math.PI) / 180;
  const su = new Part();
  for (let i = 0; i < 12; i++) {
    const a0 = Math.PI - total / 2 + (i / 12) * total;
    const g = new THREE.CylinderGeometry(R, R, Hh, 12, 1, true, a0 + 0.002, total / 12 - 0.004);
    g.translate(0, base + Hh / 2, 0);
    su.add(M("screenSkin", "#eceef0", 0.92, 0, { side: THREE.DoubleSide }), g);
  }
  b.add("SCR-SURFACE", su);
  const ri = new Part(), st = steelBlack();
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI - total / 2 + (i / 12) * total;
    ri.add(st, box(0.05, Hh + 0.1, 0.1, [Math.sin(a) * (R + 0.08), base + Hh / 2, Math.cos(a) * (R + 0.08)], [0, a, 0]));
  }
  b.add("SCR-RIBS", ri);
  const be = new Part();
  for (const y of [base - 0.03, base + Hh + 0.03]) {
    const pts: V3[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI - total / 2 + (i / 24) * total;
      pts.push([Math.sin(a) * (R + 0.1), y, Math.cos(a) * (R + 0.1)]);
    }
    be.add(st, tube(pts, 0.035, 64, 8));
  }
  b.add("SCR-BEAMS", be);
  const fe = new Part();
  for (let i = 0; i <= 12; i += 2) {
    const a = Math.PI - total / 2 + (i / 12) * total;
    const x = Math.sin(a) * (R + 0.08), z = Math.cos(a) * (R + 0.08);
    fe.add(m.aluminium, cyl(0.012, base - 0.05, [x, (base - 0.05) / 2, z], "y", 12));
    fe.add(m.rubber, cyl(0.05, 0.02, [x, 0.01, z], "y", 20));
  }
  b.add("SCR-FEET", fe);
  const tb = new Part();
  for (let i = 1; i < 12; i += 3) {
    const a = Math.PI - total / 2 + (i / 12) * total;
    const x0 = Math.sin(a) * (R + 0.15), z0 = Math.cos(a) * (R + 0.15);
    tb.add(m.aluminium, tube([[x0, base + Hh, z0], [x0 * 1.08, base + Hh + 0.4, z0 * 1.08]], 0.008, 1, 6));
    tb.add(M("tbBody", "#c9a227", 0.4, 0.8), cyl(0.014, 0.08, [x0 * 1.04, base + Hh + 0.2, z0 * 1.04], "y", 10));
  }
  b.add("SCR-TURNBUCKLE", tb);
  const tr = new Part();
  tr.add(st, box(4.4, 0.3, 0.3, [0, 3.8, 1.6]));
  for (const x of [-2.2, 2.2]) tr.add(st, box(0.2, 3.8, 0.2, [x, 1.9, 1.6]));
  for (let i = -6; i <= 6; i++) tr.add(st, tube([[i * 0.33, 3.65, 1.47], [(i + 0.5) * 0.33, 3.95, 1.73]], 0.012, 1, 4));
  b.add("SCR-TRUSS", tr);
  ([-49, 0, 49] as const).forEach((az, k) => {
    const p = new Part();
    const yaw = (-az * Math.PI) / 180;
    const g = roundedBox(0.62, 0.3, 0.72, 0.03, [0, 0, 0]);
    g.rotateY(yaw);
    g.translate((k - 1) * 1.4, 3.45, 1.6);
    p.add(M("pjShell", "#141619", 0.55, 0.2), g);
    const lens = cyl(0.08, 0.2, [0, 0, -0.44], "z", 32);
    lens.rotateY(yaw);
    lens.translate((k - 1) * 1.4, 3.45, 1.6);
    p.add(M("lensBarrel", "#202328", 0.45, 0.5), lens);
    b.add(`SCR-PJ${k + 1}`, p);
  });
  const hr = new Part();
  hr.add(M("hullMock", "#e6e8ea", 0.6, 0.05), cyl(2.2, 2.4, [0, -1.55, 0.4], "x", 64));
  hr.add(m.handrail, handrail([-1.0, 0.68, -0.3], [1, 0, 0], 2.0, [0, 1, 0], 0.12));
  hr.add(m.handrail, handrail([-1.0, 0.62, 1.0], [1, 0, 0], 2.0, [0, 1, 0], 0.12));
  b.add("SCR-HANDRAIL", hr);
  return { root: b.root, parts: b.parts, explodeScale: 0.9, radius: 5.4 };
}

// ─────────────────────────────────────────── E. Render node, 4U (+Z front)
function rn(m: Materials): AssemblyModel {
  const b = new Builder();
  const W = 0.44, H = 0.177, D = 0.7;
  const c = new Part();
  const sheet = M("chassisSheet", "#30353c", 0.45, 0.7);
  c.add(sheet, box(W, 0.002, D, [0, -H / 2, 0]));
  c.add(sheet, box(0.002, H, D, [-W / 2, 0, 0]));
  c.add(sheet, box(0.002, H, D, [W / 2, 0, 0]));
  c.add(M("lid", "#3a4048", 0.45, 0.7), box(W, 0.002, D, [0, H / 2, 0]));
  c.add(M("front", "#202429", 0.45, 0.6, { ...perforatedMaps([12, 3]) }), box(W + 0.04, H, 0.012, [0, 0, D / 2]));
  for (const s of [-1, 1]) c.add(m.aluminium, box(0.02, 0.06, 0.03, [s * (W / 2 + 0.012), 0.04, D / 2 + 0.02]));
  b.add("RN-CHASSIS", c);
  const mb = new Part();
  mb.add(pcb(), box(0.33, 0.0016, 0.33, [-0.02, -H / 2 + 0.012, -0.05]));
  b.add("RN-MB", mb);
  const cp = new Part();
  cp.add(M("ihs", "#b9bdc2", 0.3, 1), box(0.06, 0.006, 0.07, [-0.06, -H / 2 + 0.017, 0.0]));
  for (let i = 0; i < 24; i++) cp.add(M("fins", "#8d949d", 0.4, 0.9), box(0.12, 0.11, 0.0015, [-0.06, -H / 2 + 0.08, -0.04 + i * 0.0035]));
  cp.add(M("copper", "#b87333", 0.35, 1), tube([[-0.08, -H / 2 + 0.02, 0.0], [-0.08, -H / 2 + 0.12, 0.0]], 0.003, 2, 6));
  b.add("RN-CPU", cp);
  const dm = new Part();
  for (let i = 0; i < 8; i++) dm.add(M("dimm", "#1f6b4a", 0.5, 0.2), box(0.0015, 0.032, 0.133, [0.03 + i * 0.008 + (i > 3 ? 0.012 : 0), -H / 2 + 0.03, -0.02]));
  b.add("RN-DIMM", dm);
  const gp = new Part();
  gp.add(M("gpuShroud", "#1a1c1f", 0.4, 0.5), roundedBox(0.04, 0.11, 0.27, 0.006, [0.17, -0.02, -0.12]));
  gp.add(M("gpuFin", "#8d949d", 0.4, 0.9), box(0.03, 0.1, 0.22, [0.17, -0.02, -0.1]));
  gp.add(M("gold", "#c9a227", 0.3, 1), box(0.002, 0.012, 0.09, [0.15, -0.07, -0.12]));
  b.add("RN-GPU", gp);
  const sy = new Part();
  sy.add(pcb(), box(0.002, 0.08, 0.14, [0.12, -0.03, -0.2]));
  sy.add(M("rj45", "#d1d4d8", 0.4, 0.8), box(0.018, 0.016, 0.02, [0.12, -0.04, -0.28]));
  b.add("RN-SYNC", sy);
  const nv = new Part();
  for (let i = 0; i < 2; i++) nv.add(M("m2", "#22263a", 0.4, 0.2), box(0.022, 0.003, 0.08, [-0.15 + i * 0.03, -H / 2 + 0.015, 0.06]));
  b.add("RN-NVME", nv);
  const ps = new Part();
  for (const y of [-0.04, 0.035]) ps.add(M("psu", "#4a5059", 0.4, 0.8), box(0.085, 0.04, 0.24, [-0.17, y, -0.22]));
  b.add("RN-PSU", ps);
  const fa = new Part();
  for (const x of [-0.13, 0, 0.13]) {
    fa.add(blackPlastic(), annulus(0.06, 0.055, 0.025, [x, 0, 0.18], "z", 32));
    for (let i = 0; i < 7; i++) fa.add(blackPlastic(), box(0.05, 0.004, 0.012, [x, 0, 0.18], [0, 0, (i / 7) * Math.PI]));
  }
  b.add("RN-FANS", fa);
  const ni = new Part();
  ni.add(pcb(), box(0.002, 0.06, 0.12, [0.09, -0.04, -0.24]));
  ni.add(m.aluminium, box(0.014, 0.014, 0.02, [0.09, -0.05, -0.32]));
  ni.add(m.aluminium, box(0.014, 0.014, 0.02, [0.09, -0.03, -0.32]));
  b.add("RN-NIC", ni);
  const ra = new Part();
  for (const s of [-1, 1]) ra.add(m.aluminium, box(0.012, 0.04, D + 0.05, [s * (W / 2 + 0.01), -0.02, 0]));
  b.add("RN-RAILS", ra);
  return { root: b.root, parts: b.parts, explodeScale: 0.2, radius: 0.55 };
}

// ─────────────────────────────────────────── F. Render rack, network and timing (+Z front)
function net(m: Materials): AssemblyModel {
  const b = new Builder();
  const W = 0.6, D = 1.07, H = 2.0;
  const rk = new Part(), fr = M("rackFrame", "#1a1d21", 0.45, 0.6);
  rk.add(fr, box(W, 0.06, D, [0, H, 0]));
  rk.add(fr, box(W, 0.1, D, [0, 0.05, 0]));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rk.add(fr, box(0.04, H, 0.04, [(sx * W) / 2.2, H / 2, (sz * D) / 2.2]));
  for (const sx of [-1, 1]) rk.add(M("rails19", "#9aa1aa", 0.4, 0.8), box(0.02, H - 0.2, 0.02, [sx * 0.24, H / 2, D / 2.3 - 0.06]));
  b.add("NET-RACK", rk);
  const unit = (id: string, y: number, h: number, label: string, ports: number) => {
    const p = new Part();
    p.add(M("unitBody", "#2b3038", 0.45, 0.6), box(0.48, h, 0.5, [0, y, 0.2]));
    p.add(M("unitFace", "#3b424c", 0.4, 0.7), box(0.48, h * 0.9, 0.01, [0, y, 0.455]));
    for (let i = 0; i < ports; i++) p.add(M("port", "#0f1114", 0.5, 0.2), box(0.012, 0.01, 0.004, [-0.2 + i * 0.016, y, 0.462]));
    p.add(new THREE.MeshStandardMaterial({ map: labelTexture([label], 256, 64, "#d9dde3", "#11151a"), roughness: 0.6 }), box(0.06, 0.016, 0.003, [0.19, y, 0.462]));
    return b.add(id, p);
  };
  unit("NET-SW", 1.64, 0.044, "SW-1", 24);
  unit("NET-GM", 1.59, 0.044, "GM-1", 4);
  unit("NET-FTX", 1.52, 0.088, "FTX 1-7", 14);
  unit("NET-PATCH", 1.7, 0.044, "PATCH", 24);
  const nodes = new Part();
  for (let i = 0; i < 4; i++) {
    const y = 0.32 + i * 0.2;
    nodes.add(M("nodeBody", "#30353c", 0.45, 0.7), box(0.44, 0.177, 0.7, [0, y, 0.1]));
    nodes.add(M("front", "#202429", 0.45, 0.6, { ...perforatedMaps([12, 3]) }), box(0.48, 0.177, 0.012, [0, y, 0.456]));
  }
  b.add("NET-NODES", nodes);
  const an = new Part();
  an.add(M("antDome", "#f2f2f0", 0.5, 0), new THREE.SphereGeometry(0.07, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, H + 0.5, -0.3));
  an.add(m.aluminium, cyl(0.012, 0.44, [0, H + 0.28, -0.3], "y", 12));
  an.add(M("coax", "#111", 0.6, 0), tube([[0, H + 0.06, -0.3], [0.1, H - 0.1, -0.3], [0.12, 1.6, -0.2]], 0.005, 24, 6));
  b.add("NET-ANT", an);
  const cb = new Part();
  for (let i = 0; i < 6; i++) cb.add(M("dring", "#2a2e33", 0.5, 0.6), ring(0.03, 0.005, [0.27, 0.4 + i * 0.25, 0.4], "y", 16));
  cb.add(M("fibre", "#2bb3c0", 0.5, 0), tube([[0.2, 1.52, 0.47], [0.27, 1.45, 0.42], [0.27, 0.2, 0.4], [0.27, 0.02, 0.2]], 0.012, 48, 6));
  cb.add(M("cat6", "#3b6fd1", 0.5, 0), tube([[0.15, 1.64, 0.47], [0.25, 1.6, 0.42], [0.26, 0.3, 0.38]], 0.012, 48, 6));
  b.add("NET-CABLES", cb);
  return { root: b.root, parts: b.parts, explodeScale: 0.35, radius: 1.35 };
}

// ─────────────────────────────────────────── G. Electrical infrastructure
function pwr(m: Materials): AssemblyModel {
  const b = new Builder();
  const db = new Part();
  db.add(greyPaint(), roundedBox(0.8, 1.1, 0.22, 0.02, [-1.2, 1.5, 0]));
  for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) db.add(i % 4 === 0 ? M("rcbo", "#3b6fd1", 0.5, 0.1) : M("mcb", "#f2f2f0", 0.5, 0), box(0.018, 0.08, 0.06, [-1.47 + i * 0.045, 1.8 - r * 0.25, 0.12]));
  b.add("PWR-DB", db);
  const ups = new Part();
  ups.add(M("upsBody", "#1f2328", 0.5, 0.5), roundedBox(0.44, 1.3, 0.8, 0.01, [0, 0.65, 0]));
  ups.add(new THREE.MeshStandardMaterial({ color: "#05080f", emissive: "#5cc38a", emissiveIntensity: 0.6 }), box(0.16, 0.08, 0.004, [0, 1.05, 0.402]));
  b.add("PWR-UPS", ups);
  const pdu = (id: string, x: number) => {
    const p = new Part();
    p.add(M("pduBody", "#111316", 0.5, 0.4), box(0.06, 1.7, 0.06, [x, 0.95, -0.5]));
    for (let i = 0; i < 24; i++) p.add(M("outlet", "#2a2d31", 0.6, 0.2), box(0.03, 0.04, 0.004, [x, 0.2 + i * 0.065, -0.468]));
    p.add(new THREE.MeshStandardMaterial({ color: "#05080f", emissive: "#78a9d6", emissiveIntensity: 0.8 }), box(0.035, 0.02, 0.004, [x, 1.75, -0.468]));
    b.add(id, p);
  };
  pdu("PWR-PDU-A", 0.6);
  pdu("PWR-PDU-B", 0.75);
  const pm = new Part();
  pm.add(greyPaint(), roundedBox(0.5, 0.6, 0.18, 0.02, [1.3, 1.2, 0]));
  b.add("PWR-PDU-M", pm);
  const ea = new Part();
  ea.add(M("copper", "#b87333", 0.35, 1), box(0.4, 0.04, 0.01, [-1.2, 0.6, 0.02]));
  for (let i = 0; i < 6; i++) ea.add(M("earthWire", "#2f9e44", 0.5, 0), tube([[-1.38 + i * 0.07, 0.6, 0.03], [-1.38 + i * 0.07, 0.3, 0.1]], 0.004, 8, 6));
  b.add("PWR-EARTH", ea);
  const tr = new Part();
  for (const s of [-1, 1]) tr.add(m.aluminium, box(2.6, 0.08, 0.02, [0, 2.4, s * 0.2]));
  for (let i = 0; i < 9; i++) tr.add(m.aluminium, box(0.03, 0.02, 0.4, [-1.2 + i * 0.3, 2.37, 0]));
  b.add("PWR-TRAY", tr);
  return { root: b.root, parts: b.parts, explodeScale: 0.3, radius: 1.8 };
}

// ─────────────────────────────────────────── H. Calibration equipment
function cal(m: Materials): AssemblyModel {
  const b = new Builder();
  const ca = new Part();
  ca.add(M("camBody", "#1d2024", 0.5, 0.4), roundedBox(0.06, 0.06, 0.09, 0.006, [0, 1.6, 0]));
  ca.add(M("poe", "#3b6fd1", 0.5, 0), tube([[0, 1.6, 0.05], [0.05, 1.5, 0.1], [0.06, 0.2, 0.15]], 0.004, 24, 6));
  b.add("CAL-CAM", ca);
  const le = new Part();
  le.add(M("lensBarrel", "#202328", 0.45, 0.5), cyl(0.022, 0.05, [0, 1.6, -0.07], "z", 32));
  le.add(new THREE.MeshPhysicalMaterial({ color: "#2d4a63", roughness: 0.02, clearcoat: 1 }), cyl(0.018, 0.003, [0, 1.6, -0.096], "z", 32));
  b.add("CAL-LENS", le);
  const tp = new Part();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    tp.add(m.aluminiumDark, tube([[0, 1.5, 0], [Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5]], 0.012, 1, 6));
  }
  tp.add(m.aluminium, cyl(0.02, 0.1, [0, 1.53, 0], "y", 16));
  b.add("CAL-TRIPOD", tp);
  const ta = new Part();
  ta.add(new THREE.MeshStandardMaterial({ map: checker(), roughness: 0.7 }), box(0.6, 0.6, 0.006, [0.9, 1.4, -1.2]));
  ta.add(steelBlack(), box(0.04, 1.1, 0.04, [0.9, 0.55, -1.22]));
  b.add("CAL-TARGET", ta);
  const ph = new Part();
  ph.add(M("photo", "#e8e9eb", 0.5, 0.1), roundedBox(0.07, 0.15, 0.04, 0.01, [-0.6, 1.3, 0]));
  ph.add(chip(), cyl(0.016, 0.03, [-0.6, 1.36, -0.03], "z", 20));
  ph.add(m.aluminiumDark, cyl(0.01, 1.2, [-0.6, 0.62, 0], "y", 10));
  b.add("CAL-PHOTO", ph);
  const fi = new Part();
  for (const [x, y] of [[-0.3, 2.2], [0.3, 2.2], [-0.3, 0.6], [0.3, 0.6]]) {
    fi.add(M("fidWhite", "#ffffff", 0.6, 0), cyl(0.03, 0.002, [x, y, -1.6], "z", 24));
    fi.add(M("fidBlack", "#111", 0.6, 0), cyl(0.012, 0.003, [x, y, -1.6], "z", 24));
  }
  fi.add(M("screenSkin", "#eceef0", 0.92, 0, { side: THREE.DoubleSide }), box(1.0, 1.9, 0.004, [0, 1.4, -1.605]));
  b.add("CAL-FIDUCIAL", fi);
  return { root: b.root, parts: b.parts, explodeScale: 0.25, radius: 1.6 };
}

// ─────────────────────────────────────────── I. Mission Control workstation
function mcw(m: Materials): AssemblyModel {
  const b = new Builder();
  const de = new Part();
  de.add(M("deskTop", "#d8dbe0", 0.5, 0.1), roundedBox(1.8, 0.9, 0.04, 0.02, [0, 0.74, 0], [-Math.PI / 2, 0, 0]));
  for (const sx of [-0.85, 0.85]) de.add(steelBlack(), box(0.06, 0.72, 0.8, [sx, 0.36, 0]));
  de.add(steelBlack(), box(1.7, 0.2, 0.02, [0, 0.6, -0.4]));
  b.add("MCW-DESK", de);
  const di = new Part();
  for (let i = -1; i <= 1; i++) {
    const g = roundedBox(0.62, 0.37, 0.035, 0.008, [0, 0, 0]);
    g.rotateY(-i * 0.3);
    g.translate(i * 0.62, 1.12, -0.25 + Math.abs(i) * 0.1);
    di.add(blackPlastic(), g);
    const s = new THREE.PlaneGeometry(0.6, 0.34);
    s.rotateY(-i * 0.3);
    s.translate(i * 0.62 + Math.sin(-i * 0.3) * 0.019, 1.12, -0.25 + Math.abs(i) * 0.1 + Math.cos(i * 0.3) * 0.019);
    di.add(new THREE.MeshStandardMaterial({ color: "#05080f", emissive: "#1f3d5c", emissiveIntensity: 0.6, roughness: 0.2 }), s);
  }
  di.add(m.aluminiumDark, box(1.4, 0.04, 0.04, [0, 1.0, -0.33]));
  di.add(m.aluminiumDark, cyl(0.02, 0.3, [0, 0.88, -0.38], "y", 12));
  b.add("MCW-DISPLAYS", di);
  const pc = new Part();
  pc.add(M("tower", "#25292e", 0.45, 0.6), roundedBox(0.22, 0.48, 0.48, 0.01, [0.6, 0.25, 0.1]));
  pc.add(M("front", "#202429", 0.45, 0.6, { ...perforatedMaps([4, 8]) }), box(0.2, 0.46, 0.005, [0.6, 0.25, 0.343]));
  b.add("MCW-PC", pc);
  const ip = new Part();
  ip.add(blackPlastic(), roundedBox(0.44, 0.14, 0.02, 0.006, [-0.05, 0.77, 0.15], [-Math.PI / 2, 0, 0]));
  ip.add(blackPlastic(), roundedBox(0.065, 0.11, 0.03, 0.02, [0.3, 0.77, 0.16], [-Math.PI / 2, 0, 0]));
  b.add("MCW-INPUT", ip);
  const nt = new Part();
  nt.add(greyPaint(), roundedBox(0.2, 0.08, 0.2, 0.01, [-0.6, 0.04, -0.2]));
  nt.add(M("cat6", "#3b6fd1", 0.5, 0), tube([[-0.6, 0.08, -0.2], [-0.2, 0.4, -0.3], [0.55, 0.45, 0.0]], 0.005, 24, 6));
  b.add("MCW-NET", nt);
  return { root: b.root, parts: b.parts, explodeScale: 0.3, radius: 1.4 };
}

export const BUILDERS: Record<string, (m: Materials) => AssemblyModel> = { VPA: vpa, VPD: vpd, PJ: pj, SCR: scr, RN: rn, NET: net, PWR: pwr, CAL: cal, MCW: mcw };
