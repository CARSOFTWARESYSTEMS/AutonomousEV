// Habitation module interior (body frame, metres): rack bays on four faces, LED light panels, handrails,
// ducting, the nadir and zenith window wells, and the hatches at both ends. The inner wall is cut at the
// windows by a fragment discard, so the environment drawn behind shows through the opening. Sunlight
// entering a window is a narrow, nearly parallel spot beam: it can only reach the interior through the
// opening, so no shadow map is needed. Representative layout, not an approved design.
import * as THREE from "three";
import { STATION_MODULES, WINDOWS } from "@/lib/orbital-projection/engine/station";
import { annulus, box, boltCircle, cyl, handrail, labelTexture, Part, roundedBox, std, tube, type Materials, type V3 } from "../kit";

export interface InteriorModel {
  group: THREE.Group;
  cabinLights: THREE.PointLight[];
  /** Per-window sunbeam, aimed along the Sun each frame by aimBeams(). */
  beams: { id: string; light: THREE.SpotLight; centre: THREE.Vector3; normal: THREE.Vector3 }[];
  /** Emissive LED material (dimmed for the cabin night setting). */
  led: THREE.MeshStandardMaterial;
}

const hab = STATION_MODULES.find((m) => m.id === "HAB")!;
/** Inner wall radius (pressure shell less the outfitting standoff), m. */
export const CABIN_RADIUS = hab.shellDiameter / 2 - 0.12;
const RIN = CABIN_RADIUS;
const HALF = hab.length / 2 - 0.25;
/** Rack front plane distance from the module axis: a 2.44 m square aisle, as in public station labs. */
export const RACK_FRONT = 1.22;

const habWindows = WINDOWS.filter((w) => w.module === "HAB");

/** Wall with circular holes at the nadir and zenith windows (window normals are ±Z in body axes). */
function holedWall(base: THREE.MeshPhysicalMaterial) {
  const holes = habWindows.map((w) => ({ c: new THREE.Vector3(w.centre[0], w.centre[1], Math.sign(w.centre[2]) * RIN), r: w.clearDiameter / 2 + 0.07 }));
  const m = base.clone();
  m.side = THREE.BackSide;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uHoleC = { value: holes.map((h) => h.c) };
    sh.uniforms.uHoleR = { value: holes.map((h) => h.r) };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLocal;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLocal = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vLocal;\nuniform vec3 uHoleC[${holes.length}];\nuniform float uHoleR[${holes.length}];`)
      .replace("void main() {", `void main() {\n  for (int i = 0; i < ${holes.length}; i++) { vec3 d = vLocal - uHoleC[i]; if (length(d.xy) < uHoleR[i] && abs(d.z) < 0.8) discard; }`);
  };
  m.customProgramCacheKey = () => `wall-holes-${holes.length}`;
  const g = new THREE.CylinderGeometry(RIN, RIN, 2 * HALF, 72, 8, true);
  g.rotateZ(-Math.PI / 2);
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  return mesh;
}

function put(g: THREE.BufferGeometry, at: V3, rotX: number, hingeY = 0) {
  if (hingeY) g.rotateY(hingeY);
  if (rotX) g.rotateX(rotX);
  g.translate(at[0], at[1], at[2]);
  return g;
}

export function buildInterior(m: Materials, detail: number): InteriorModel {
  const p = new Part();
  const group = new THREE.Group();
  group.name = "interior";
  group.add(holedWall(std("#d6d9dc", 0.75, 0)));

  // End bulkheads with hatch rings; the forward hatch stands open.
  for (const s of [-1, 1]) {
    p.add(m.white, annulus(RIN + 0.02, 0.5, 0.04, [s * HALF, 0, 0], "x", 72));
    p.add(m.aluminium, annulus(0.58, 0.48, 0.12, [s * (HALF - 0.04), 0, 0], "x", 48));
    p.add(m.aluminiumDark, boltCircle(20, 1.12, 0.02, 0.02, [s * (HALF - 0.1), 0, 0], "x"));
  }
  // Hatch door hinged at the +Y edge of the opening, swung into the cabin.
  const door = cyl(0.5, 0.06, [0, 0, 0], "x", 48);
  door.translate(0, -0.5, 0);
  door.rotateZ(-1.45);
  door.translate(HALF - 0.1, 0.52, 0);
  p.add(m.aluminium, door);
  const handle = box(0.3, 0.05, 0.12, [0, 0, 0]);
  handle.translate(-0.5, -0.02, 0);
  p.add(m.darkMatte, handle.translate(HALF - 0.1, 0.52, 0));

  // Four rack faces. Slots are laid out from the window on the nadir and zenith faces so each window well
  // sits in the middle of a bay.
  const rackW = 1.05, pitch = rackW + 0.04, rackH = 1.9;
  const panelMat = std("#e4e6e8", 0.6, 0.05);
  const accent = std("#4d6f95", 0.5, 0.2);
  const placard = new THREE.MeshStandardMaterial({ map: labelTexture(["SSET-13 POC", "REPRESENTATIVE RACK"]), roughness: 0.6 });
  // The window well is an open tube seen from inside: one-sided, its inner face would be culled and the
  // cabin wall around the opening would show through it instead of the view out.
  const well = m.anodisedBlack.clone();
  well.side = THREE.DoubleSide;
  const faces = [
    { a: Math.PI / 2, win: habWindows.find((w) => w.centre[2] > 0) }, // +Z deck (nadir)
    { a: -Math.PI / 2, win: habWindows.find((w) => w.centre[2] < 0) }, // −Z overhead (zenith)
    { a: 0, win: undefined }, // +Y starboard
    { a: Math.PI, win: undefined }, // −Y port
  ];
  for (const f of faces) {
    const n = new THREE.Vector3(0, Math.cos(f.a), Math.sin(f.a)); // outward normal of the face
    const t = new THREE.Vector3(0, -Math.sin(f.a), Math.cos(f.a)); // across the face
    const rotX = f.a - Math.PI / 2; // box local +Z → n
    const x0 = f.win ? f.win.centre[0] : 0;
    const at = (x: number, dt: number, dn: number): V3 => [x, n.y * dn + t.y * dt, n.z * dn + t.z * dt];
    for (let k = -4; k <= 4; k++) {
      const x = x0 + k * pitch;
      if (Math.abs(x) > HALF - rackW / 2 - 0.08) continue;
      if (f.win && k === 0) {
        const r = f.win.clearDiameter / 2, s = Math.sign(n.z), wx = f.win.centre[0];
        const len = RIN - RACK_FRONT + 0.02;
        p.add(well, cyl(r + 0.07, len, [wx, 0, s * (RACK_FRONT + len / 2)], "z", 48, r + 0.07, true));
        p.add(m.rubber, annulus(r + 0.2, r + 0.07, 0.05, [wx, 0, s * (RACK_FRONT + 0.01)], "z"));
        p.add(m.aluminium, annulus(r + 0.25, r + 0.2, 0.06, [wx, 0, s * (RACK_FRONT + 0.01)], "z"));
        p.add(m.aluminiumDark, boltCircle(12, 2 * r + 0.45, 0.014, 0.012, [wx, 0, s * (RACK_FRONT - 0.025)], "z"));
        for (const e of [-1, 1]) p.add(m.handrail, handrail([wx + e * (r + 0.36), -0.3, s * RACK_FRONT], [0, 1, 0], 0.6, [0, 0, -s]));
        for (const e of [-1, 1]) p.add(panelMat, put(roundedBox(rackW, 0.6, 0.03, 0.02, [0, 0, 0]), at(x, e * 0.66, RACK_FRONT + 0.03), rotX));
        continue;
      }
      p.add(m.aluminiumDark, put(box(rackW + 0.02, rackH + 0.02, 0.02), at(x, 0, RACK_FRONT + 0.05), rotX));
      for (let j = 0; j < 4; j++) {
        const hk = rackH / 4 - 0.02, y = -rackH / 2 + (j + 0.5) * (rackH / 4);
        p.add(j === 1 ? accent : panelMat, put(roundedBox(rackW - 0.04, hk, 0.025, 0.012, [0, 0, 0]), at(x, y, RACK_FRONT + 0.015), rotX));
        if (detail >= 2) {
          for (const sx of [-0.4, 0.4]) p.add(m.aluminium, put(box(0.014, 0.1, 0.03), [x + sx, at(x, y, RACK_FRONT - 0.012)[1], at(x, y, RACK_FRONT - 0.012)[2]], rotX));
          p.add(m.darkMatte, put(box(0.2, 0.045, 0.004), [x - 0.24, at(x, y + hk / 2 - 0.06, RACK_FRONT)[1], at(x, y + hk / 2 - 0.06, RACK_FRONT)[2]], rotX));
        }
      }
      if (k === 0 && f.a === 0) p.add(placard, put(box(0.34, 0.1, 0.004), [x + 0.22, ...at(x, rackH / 2 - 0.12, RACK_FRONT - 0.002).slice(1)] as V3, rotX));
    }
    // Long handrail along the corner channel.
    const c = new THREE.Vector3(0, Math.cos(f.a + Math.PI / 4), Math.sin(f.a + Math.PI / 4)).multiplyScalar(1.38);
    p.add(m.handrail, handrail([-HALF + 0.5, c.y, c.z], [1, 0, 0], 2 * HALF - 1.0, [0, -c.y, -c.z]));
  }

  // Corner light panels (emissive) on all four corners, with ducts and cable bundles.
  const led = new THREE.MeshStandardMaterial({ color: "#000000", emissive: new THREE.Color("#fff6ea"), emissiveIntensity: 2.4, roughness: 0.4 });
  for (const a of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
    const c = new THREE.Vector3(0, Math.cos(a), Math.sin(a)).multiplyScalar(1.62);
    for (let i = -2; i <= 2; i++) {
      const x = i * 1.55;
      p.add(led, put(box(1.0, 0.16, 0.012), [x, c.y, c.z], a - Math.PI / 2));
      p.add(m.aluminiumDark, put(box(1.06, 0.2, 0.02), [x, c.y * 1.012, c.z * 1.012], a - Math.PI / 2));
    }
    const d = new THREE.Vector3(0, Math.cos(a + 0.2), Math.sin(a + 0.2)).multiplyScalar(1.6);
    p.add(m.white, cyl(0.07, 2 * HALF - 0.6, [0, d.y, d.z], "x", 16));
    if (detail >= 2) for (let i = -4; i <= 4; i++) p.add(m.aluminiumDark, cyl(0.078, 0.03, [i * 0.9, d.y, d.z], "x", 16));
    const b = new THREE.Vector3(0, Math.cos(a - 0.2), Math.sin(a - 0.2)).multiplyScalar(1.6);
    const pts: V3[] = [];
    for (let i = 0; i <= 10; i++) pts.push([-HALF + 0.5 + (i * (2 * HALF - 1)) / 10, b.y + Math.sin(i * 1.3) * 0.015, b.z]);
    p.add(m.cable, tube(pts, 0.022, 80, 8));
  }
  group.add(p.build({ castShadow: false }));

  const cabinLights: THREE.PointLight[] = [];
  for (const [x, y, z] of [[-2.2, 0.8, -0.8], [0, -0.8, 0.8], [2.2, 0.8, -0.8]] as V3[]) {
    const l = new THREE.PointLight("#fff3e6", 2.6, 7, 2);
    l.position.set(x, y, z);
    cabinLights.push(l);
    group.add(l);
  }

  const beams = habWindows.map((w) => {
    const light = new THREE.SpotLight("#ffffff", 0, 0, Math.atan(w.clearDiameter / 2 / 60) * 1.05, 0.1, 0);
    light.visible = false;
    group.add(light, light.target);
    return { id: w.id, light, centre: new THREE.Vector3(w.centre[0], w.centre[1], Math.sign(w.centre[2]) * RIN), normal: new THREE.Vector3(...w.normal) };
  });
  return { group, cabinLights, beams, led };
}

/** Aim the window sunbeams along the Sun (body frame); the beam carries the sunlight reaching the spacecraft. */
export function aimBeams(model: InteriorModel, sunBody: readonly [number, number, number], sunlight: readonly [number, number, number]) {
  const s = new THREE.Vector3(...sunBody);
  const lum = (sunlight[0] + sunlight[1] + sunlight[2]) / 3;
  for (const b of model.beams) {
    const on = b.normal.dot(s) > 0.02 && lum > 1e-4;
    b.light.visible = on;
    if (!on) continue;
    b.light.position.copy(b.centre).addScaledVector(s, 60);
    b.light.target.position.copy(b.centre).addScaledVector(s, -1);
    b.light.target.updateMatrixWorld();
    b.light.color.setRGB(sunlight[0] / lum, sunlight[1] / lum, sunlight[2] / lum);
    // decay 0: irradiance = intensity at any range; π matches the scene's solar irradiance convention.
    b.light.intensity = Math.PI * lum;
  }
}
