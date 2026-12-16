// Representative modular station, exterior (body frame, metres: +X ram, +Y starboard, +Z nadir).
// Representative geometry, not HSFC- or BAS-approved: module sizes follow engine/station.ts.
import * as THREE from "three";
import { ARRAYS, STATION_MODULES, WINDOWS } from "@/lib/orbital-projection/engine/station";
import { annulus, box, boltCircle, cyl, handrail, Part, place, ring, tube, type Materials, type V3 } from "../kit";

/** Layer for window bosses, glazing and shutters: hidden from display-profile cameras (the mockup has its own frame). */
export const WINDOW_LAYER = 1;

export interface StationModel {
  group: THREE.Group;
  /** Solar-array wings: rotate about body +Y to face the Sun. */
  wings: THREE.Object3D[];
  /** Floodlights at the airlock and worksites (switched on in eclipse during EVA scenes). */
  floods: THREE.SpotLight[];
  /** The illustrative visiting vehicle (hidden unless a scene shows it). */
  visitor: THREE.Group;
  /** Window bosses, glazing and shutters (layer WINDOW_LAYER). */
  windows: THREE.Group;
}

const mod = (id: string) => STATION_MODULES.find((m) => m.id === id)!;

/** Cylinder along X between x0 and x1. */
const barrelX = (r: number, x0: number, x1: number, seg = 64, open = true) => cyl(r, x1 - x0, [(x0 + x1) / 2, 0, 0], "x", seg, r, open);
const coneX = (r0: number, r1: number, x0: number, x1: number, seg = 64) => {
  const g = new THREE.CylinderGeometry(r1, r0, x1 - x0, seg, 1, true);
  g.rotateZ(-Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, 0);
  return g;
};

/** Point on a cylinder about X at radius r, angle a (0 = +Y, 90° = +Z). */
const onX = (x: number, r: number, a: number): V3 => [x, r * Math.cos(a), r * Math.sin(a)];
const nX = (a: number): V3 => [0, Math.cos(a), Math.sin(a)];

export function buildStation(m: Materials, detail: number): StationModel {
  const p = new Part();
  const pw = new Part();
  const hab = mod("HAB"), node = mod("NODE"), air = mod("AIR"), ppm = mod("PPM");
  const R = hab.outerDiameter / 2, hx0 = -hab.length / 2, hx1 = hab.length / 2;

  // ── Habitation module: shielded barrel, MLI end cones, berthing rings.
  p.add(m.mmod, barrelX(R, hx0 + 0.6, hx1 - 0.6, 96));
  p.add(m.beta, coneX(R, 1.5, hx1 - 0.6, hx1));
  p.add(m.beta, coneX(1.5, R, hx0, hx0 + 0.6));
  for (const x of [hx0 + 0.6, hx1 - 0.6]) p.add(m.aluminium, ring(R + 0.01, 0.025, [x, 0, 0], "x", 96));
  for (let i = 1; i < 6; i++) p.add(m.aluminiumDark, ring(R + 0.004, 0.012, [hx0 + 0.6 + i * 1.2, 0, 0], "x", 96));
  // Longitudinal EVA handrails at four clock positions, in 1.1 m segments between the ring seams.
  for (const a of [Math.PI / 6, (5 * Math.PI) / 6, (7 * Math.PI) / 6, (11 * Math.PI) / 6])
    for (let i = 0; i < 6; i++) {
      const x = hx0 + 0.65 + i * 1.2;
      p.add(m.handrail, handrail(onX(x + 0.05, R, a), [1, 0, 0], 1.0, nX(a)));
    }
  // External harness runs with P-clamps.
  for (const a of [Math.PI / 3, (5 * Math.PI) / 3]) {
    const pts: V3[] = [];
    for (let i = 0; i <= 8; i++) pts.push(onX(hx0 + 0.7 + i * 0.85, R + 0.05, a));
    p.add(m.cable, tube(pts, 0.022, 64, 8));
    if (detail >= 2) for (let i = 0; i <= 16; i++) {
      const x = hx0 + 0.7 + i * 0.42, c = onX(x, R + 0.05, a);
      p.add(m.aluminium, ring(0.03, 0.006, c, "x", 12));
    }
  }
  // Windows: raised boss, recessed glazing, opened external shutter.
  for (const w of WINDOWS.filter((x) => x.module === "HAB")) {
    const s = Math.sign(w.normal[2]), r = w.clearDiameter / 2;
    const cz = s * (R + 0.02);
    pw.add(m.aluminium, annulus(r + 0.16, r + 0.01, 0.08, [w.centre[0], 0, cz], "z"));
    pw.add(m.anodisedBlack, annulus(r + 0.01, r - 0.005, 0.1, [w.centre[0], 0, cz - s * 0.02], "z"));
    pw.add(m.glass, cyl(r, 0.004, [w.centre[0], 0, cz - s * 0.04], "z", 48));
    pw.add(m.aluminiumDark, boltCircle(16, 2 * r + 0.22, 0.016, 0.012, [w.centre[0], 0, cz + s * 0.045], "z"));
    // Shutter: a disc on a hinge arm, swung open 110° toward −X.
    const sh = cyl(r + 0.1, 0.02, [0, 0, 0], "z", 48);
    sh.translate(-(r + 0.1), 0, 0);
    sh.rotateY(s * (110 * Math.PI) / 180);
    sh.translate(w.centre[0] - r - 0.18, 0, cz + s * 0.05);
    pw.add(m.mmodNode, sh);
    pw.add(m.aluminiumDark, cyl(0.03, 0.2, [w.centre[0] - r - 0.18, 0, cz + s * 0.05], "y", 12));
  }
  // Grapple fixture on the zenith side and an S-band antenna boom.
  p.add(m.aluminium, box(0.38, 0.38, 0.03, [-0.4, 0, -R - 0.02]));
  p.add(m.aluminiumDark, cyl(0.03, 0.2, [-0.4, 0, -R - 0.12], "z", 12));
  p.add(m.darkMatte, box(0.12, 0.12, 0.01, [-0.4, 0.16, -R - 0.04]));
  p.add(m.aluminium, cyl(0.025, 1.2, [2.6, 0.7, -R - 0.6], "z", 10));
  const dish = new THREE.SphereGeometry(0.34, 32, 12, 0, Math.PI * 2, 0, Math.PI / 4.5);
  dish.rotateX(Math.PI);
  dish.translate(2.6, 0.7, -R - 1.25 + 0.34);
  p.add(m.white, dish);

  // ── Forward node with docking system and berthing ports.
  const n0 = node.centre[0] - node.length / 2, n1 = node.centre[0] + node.length / 2, rn = node.outerDiameter / 2;
  p.add(m.mmodNode, barrelX(rn, n0, n1, 72));
  p.add(m.beta, annulus(rn, 0.62, 0.04, [n1, 0, 0], "x"));
  p.add(m.aluminium, coneX(0.75, 0.62, n1, n1 + 0.35, 48));
  p.add(m.aluminium, annulus(0.72, 0.52, 0.06, [n1 + 0.38, 0, 0], "x"));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    const pg = box(0.24, 0.3, 0.02, [n1 + 0.5, 0.62 * Math.cos(a), 0.62 * Math.sin(a)], [a, 0, 0]);
    p.add(m.aluminium, pg);
  }
  p.add(m.aluminiumDark, boltCircle(12, 1.24, 0.03, 0.04, [n1 + 0.41, 0, 0], "x"));
  // Docking target on a standoff above the port.
  p.add(m.aluminiumDark, cyl(0.015, 0.4, [n1 + 0.2, 0, -0.95], "x", 8));
  p.add(m.white, box(0.02, 0.3, 0.3, [n1 + 0.4, 0, -0.95]));
  p.add(m.darkMatte, box(0.025, 0.04, 0.26, [n1 + 0.41, 0, -0.95]));
  p.add(m.darkMatte, box(0.025, 0.26, 0.04, [n1 + 0.41, 0, -0.95]));
  // Radial berthing port (+Y) with its closure cover; closed ports at ±Z.
  p.add(m.aluminium, cyl(0.95, 0.25, [node.centre[0], rn + 0.1, 0], "y", 48));
  p.add(m.beta, cyl(0.92, 0.05, [node.centre[0], rn + 0.25, 0], "y", 48));
  p.add(m.aluminiumDark, boltCircle(16, 1.75, 0.035, 0.05, [node.centre[0], rn + 0.22, 0], "y"));
  for (const s of [-1, 1]) {
    p.add(m.aluminium, cyl(0.7, 0.12, [node.centre[0], 0, s * (rn + 0.04)], "z", 40));
    p.add(m.beta, cyl(0.68, 0.03, [node.centre[0], 0, s * (rn + 0.11)], "z", 40));
  }
  // Forward window boss.
  const fw = WINDOWS.find((w) => w.id === "forward")!;
  pw.add(m.aluminium, annulus(0.27, 0.15, 0.06, [n1 + 0.03, fw.centre[1], fw.centre[2]], "x"));
  pw.add(m.glass, cyl(0.15, 0.004, [n1 + 0.01, fw.centre[1], fw.centre[2]], "x", 32));
  for (const a of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) p.add(m.handrail, handrail(onX(n0 + 0.3, rn, a), [1, 0, 0], 2.4, nX(a)));

  // ── Crew airlock along −Y with its outboard EVA hatch.
  const ar = air.outerDiameter / 2, y0 = -rn + 0.05, y1 = y0 - air.length;
  const ag = cyl(ar, air.length, [node.centre[0], (y0 + y1) / 2, 0], "y", 56, ar, true);
  p.add(m.mmodNode, ag);
  p.add(m.aluminium, ring(ar + 0.01, 0.025, [node.centre[0], y0 - 0.05, 0], "y", 64));
  p.add(m.beta, cyl(ar, 0.06, [node.centre[0], y1, 0], "y", 56));
  p.add(m.aluminium, annulus(0.58, 0.45, 0.08, [node.centre[0], y1 - 0.05, 0], "y"));
  p.add(m.mmodNode, cyl(0.46, 0.06, [node.centre[0], y1 - 0.08, 0], "y", 48));
  p.add(m.aluminiumDark, box(0.08, 0.06, 0.32, [node.centre[0] + 0.3, y1 - 0.13, 0]));
  p.add(m.aluminiumDark, cyl(0.04, 0.5, [node.centre[0] - 0.56, y1 - 0.08, 0], "z", 12));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const dx = Math.cos(a), dz = Math.sin(a);
    p.add(m.handrail, handrail([node.centre[0] + dx * 0.75, y1 - 0.02, dz * 0.75], [-dz, 0, dx], 0.45, [0, -1, 0]));
  }
  for (const a of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
    const n: V3 = [Math.cos(a), 0, Math.sin(a)];
    p.add(m.handrail, handrail([node.centre[0] + n[0] * ar, y0 - 0.3, n[2] * ar], [0, -1, 0], 2.8, n));
  }
  // Floodlight housings beside the hatch.
  const floodAt: V3[] = [[node.centre[0] + 0.9, y1 + 0.2, -0.8], [node.centre[0] - 0.9, y1 + 0.2, -0.8]];
  for (const f of floodAt) {
    p.add(m.aluminiumDark, box(0.18, 0.12, 0.14, f));
    p.add(m.white, box(0.14, 0.005, 0.1, [f[0], f[1] - 0.063, f[2]]));
  }

  // ── Power and propulsion module.
  const p0 = ppm.centre[0] - ppm.length / 2, p1 = ppm.centre[0] + ppm.length / 2, rp = ppm.outerDiameter / 2;
  p.add(m.mmodNode, barrelX(rp, p0 + 2.0, p1, 72));
  p.add(m.goldMli, barrelX(rp + 0.01, p0, p0 + 2.0, 72));
  p.add(m.goldMli, annulus(rp + 0.01, 0.01, 0.04, [p0, 0, 0], "x"));
  p.add(m.aluminium, ring(rp + 0.02, 0.022, [p0 + 2.0, 0, 0], "x", 72));
  p.add(m.beta, coneX(rp, R, p1, hx0, 72));
  // Main engines and RCS quads.
  for (const s of [-1, 1]) {
    const bell = new THREE.CylinderGeometry(0.11, 0.32, 0.6, 32, 1, true);
    bell.rotateZ(Math.PI / 2);
    bell.translate(p0 - 0.35, s * 0.55, 0);
    p.add(m.nozzle, bell);
    p.add(m.aluminiumDark, cyl(0.13, 0.12, [p0 - 0.04, s * 0.55, 0], "x", 24));
  }
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const c = onX(p0 + 0.45, rp + 0.12, a);
    p.add(m.aluminium, box(0.22, 0.22, 0.22, c, [a, 0, 0]));
    for (const d of [[1, 0, 0], [0, Math.cos(a + Math.PI / 2), Math.sin(a + Math.PI / 2)], [0, -Math.cos(a + Math.PI / 2), -Math.sin(a + Math.PI / 2)]] as V3[]) {
      const nz = new THREE.CylinderGeometry(0.02, 0.045, 0.09, 14, 1, true);
      nz.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(...d)));
      nz.translate(c[0] + d[0] * 0.15, c[1] + d[1] * 0.15, c[2] + d[2] * 0.15);
      p.add(m.nozzle, nz);
    }
  }
  // Deployable radiators on ±Y, canted, with flow-tube ribs.
  for (const s of [-1, 1]) {
    const at: V3 = [p1 - 1.6, s * (rp + 0.95), -0.55], rot: V3 = [s * 0.5, 0, 0];
    p.add(m.radiator, place(box(2.6, 0.035, 1.5), at, rot));
    for (let k = 0; k < 7; k++) p.add(m.aluminium, place(box(2.6, 0.012, 0.02, [0, s * 0.024, -0.6 + k * 0.2]), at, rot));
    p.add(m.aluminiumDark, place(box(0.1, 0.9, 0.1, [0, -s * 0.45, 0]), at, rot));
  }

  // ── Solar-array wings on a rotary joint (+Y and −Y).
  const wings: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    p.add(m.aluminium, cyl(0.32, 0.7, [ARRAYS.jointX, s * (rp + 0.3), 0], "y", 32));
    p.add(m.aluminiumDark, ring(0.33, 0.02, [ARRAYS.jointX, s * (rp + 0.62), 0], "y", 32));
    const w = new Part();
    const yIn = ARRAYS.inboard, yOut = ARRAYS.inboard + ARRAYS.wingLength;
    // Yoke from the joint to the blanket box.
    w.add(m.aluminium, box(0.14, yIn - rp - 0.6, 0.14, [0, s * ((yIn + rp + 0.6) / 2), 0]));
    w.add(m.aluminium, box(2 * ARRAYS.blanketWidth + ARRAYS.mastGap + 0.2, 0.22, 0.26, [0, s * yIn, 0]));
    w.add(m.aluminium, box(2 * ARRAYS.blanketWidth + ARRAYS.mastGap + 0.1, 0.12, 0.08, [0, s * yOut, 0]));
    // Coilable triangular mast: three longerons and battens.
    const L = yOut - yIn, bays = Math.round(L / 0.38);
    const tri = (k: number): V3[] => [0, 1, 2].map((j) => { const a = (j / 3) * Math.PI * 2; return [Math.cos(a) * 0.11, s * (yIn + (k / bays) * L), Math.sin(a) * 0.11] as V3; });
    for (let j = 0; j < 3; j++) w.add(m.aluminiumDark, tube([tri(0)[j], tri(bays)[j]], 0.008, 2, 6));
    if (detail >= 2) for (let k = 0; k <= bays; k += 1) {
      const t = tri(k);
      for (let j = 0; j < 3; j++) w.add(m.aluminiumDark, tube([t[j], t[(j + 1) % 3]], 0.005, 1, 4));
      if (k < bays) { const t2 = tri(k + 1); w.add(m.aluminiumDark, tube([t[0], t2[1]], 0.003, 1, 4)); }
    }
    // Blankets either side of the mast: cells on the Sun face (−Z at zero angle), Kapton behind.
    for (const side of [-1, 1]) {
      const cx = side * (ARRAYS.mastGap / 2 + ARRAYS.blanketWidth / 2);
      const front = new THREE.PlaneGeometry(ARRAYS.blanketWidth, L, 1, 1);
      front.rotateX(Math.PI); // normal −Z (zenith at zero wing angle)
      front.translate(cx, s * (yIn + L / 2), -0.006);
      const uv = front.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (ARRAYS.blanketWidth / 0.32), uv.getY(i) * (L / 0.32));
      w.add(m.cells, front);
      const back = new THREE.PlaneGeometry(ARRAYS.blanketWidth, L);
      back.translate(cx, s * (yIn + L / 2), 0.006);
      w.add(m.arrayBack, back);
      // Tension cables at the blanket edges.
      for (const e of [-1, 1]) w.add(m.aluminiumDark, tube([[cx + e * (ARRAYS.blanketWidth / 2), s * yIn, 0], [cx + e * (ARRAYS.blanketWidth / 2), s * yOut, 0]], 0.003, 2, 4));
    }
    const pivot = new THREE.Group();
    pivot.position.set(ARRAYS.jointX, 0, 0);
    pivot.add(w.build());
    wings.push(pivot);
  }

  const group = p.build();
  group.name = "station";
  for (const wpv of wings) group.add(wpv);
  const windows = pw.build({ castShadow: false });
  windows.traverse((o) => o.layers.set(WINDOW_LAYER));
  group.add(windows);
  // Floodlights: off by default.
  const floods = floodAt.map((f) => {
    const l = new THREE.SpotLight("#fff4e0", 0, 14, 0.7, 0.5, 2);
    l.position.set(f[0], f[1] - 0.1, f[2]);
    l.target.position.set(f[0] * 0.5, f[1] - 6, f[2] + 1.5);
    group.add(l, l.target);
    return l;
  });
  const visitor = buildVisitor(m);
  visitor.visible = false;
  group.add(visitor);
  return { group, wings, floods, visitor, windows };
}

/** Representative crew vehicle (capsule + service module), nose (docking ring) toward −X. Illustrative. */
function buildVisitor(m: Materials) {
  const p = new Part();
  // Capsule: frustum with a docking ring on the nose.
  const cap = new THREE.CylinderGeometry(0.75, 1.9, 2.3, 48, 1, false);
  cap.rotateZ(Math.PI / 2);
  cap.translate(1.15, 0, 0);
  p.add(m.white, cap);
  p.add(m.aluminium, annulus(0.62, 0.42, 0.12, [-0.06, 0, 0], "x"));
  p.add(m.darkMatte, cyl(1.92, 0.12, [2.36, 0, 0], "x", 48));
  for (const a of [0.4, 2.0, 3.6, 5.2]) {
    const c = onX(1.0, 1.3, a);
    p.add(m.glass, cyl(0.12, 0.02, c, "x", 16));
  }
  // Service module with radiators and two small arrays.
  p.add(m.mmodNode, cyl(1.85, 2.8, [3.85, 0, 0], "x", 48));
  p.add(m.goldMli, annulus(1.85, 0.4, 0.05, [5.25, 0, 0], "x"));
  const bell = new THREE.CylinderGeometry(0.2, 0.55, 0.9, 32, 1, true);
  bell.rotateZ(Math.PI / 2);
  bell.translate(5.7, 0, 0);
  p.add(m.nozzle, bell);
  for (const s of [-1, 1]) {
    p.add(m.aluminium, box(0.1, 0.8, 0.1, [3.8, s * 2.2, 0]));
    const pl = new THREE.PlaneGeometry(1.6, 3.6);
    pl.rotateX(Math.PI);
    pl.translate(3.8, s * 4.4, -0.01);
    const uv = pl.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 11);
    p.add(m.cells, pl);
    const bk = new THREE.PlaneGeometry(1.6, 3.6);
    bk.translate(3.8, s * 4.4, 0.01);
    p.add(m.arrayBack, bk);
  }
  const g = p.build();
  g.name = "visitor";
  return g;
}

/** Wing angle (rad about +Y) that turns the cell face toward the Sun given the Sun direction in the body frame. */
export const wingAngle = (sunBody: readonly [number, number, number]) => Math.atan2(-sunBody[0], -sunBody[2]);
