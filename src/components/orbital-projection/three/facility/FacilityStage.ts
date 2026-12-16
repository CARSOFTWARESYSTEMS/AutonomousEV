// The terrestrial analogue facility (world: metres, +Y up, floor at y = 0). Four environments stay
// visually distinct: the simulated spacecraft (only ever on the screens), the physical mockup (white
// structure, cradles, stairs), the projection equipment (black hardware, truss, screen) and the
// simulation and control architecture (rack, network, Mission Control). Every screen in the hall shows a
// real render of the shared mission state for its profile, fed through the same display client that
// Mission Control monitors — a fault in the connectivity graph shows here as NO SIGNAL or a frozen image.
// Representative layout until HSFC provides facility drawings.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { offsetLook, qBodyCam } from "@/lib/orbital-projection/engine/attitude";
import { WINDOWS, EVA_POINTS, STATION_MODULES } from "@/lib/orbital-projection/engine/station";
import { profile, profilePose, type ProfileId } from "@/lib/orbital-projection/engine/viewports";
import { segmentCentre, type CylinderLayout } from "@/lib/orbital-projection/optics/optics";
import { annulus, box, cyl, floorMaps, handrail, labelTexture, Part, perforatedMaps, roundedBox, std, tube, type Materials, type V3 } from "../kit";
import { QUALITY, type Quality } from "../quality";
import type { FrameInfo, Rect, Stage } from "../Renderer";
import type { RigPose } from "../rig";
import { sph } from "../rig";
import { Adapt, targetExposure, type SpaceParams, type SpaceStage } from "../SpaceStage";
import { buildInterior } from "../station/interior";
import type { Runtime } from "../../runtime";

export const EVA_SCREEN: CylinderLayout = { radius: 4, height: 2.4, projectors: 3, segmentDeg: 58, overlapDeg: 9 };

/** Mockup placement: body frame → world (x, −z, y) + offset; module axis 3.3 m above the floor. */
export const MOCKUP_ORIGIN = new THREE.Vector3(-6, 3.3, -1.5);
export const MOCKUP_MATRIX = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0)).setPosition(MOCKUP_ORIGIN);
export const bodyToWorld = (v: V3) => new THREE.Vector3(...v).applyMatrix4(MOCKUP_MATRIX);
/** EVA bay: observer stands at the screen centre, facing −Z. */
export const EVA_CENTRE = new THREE.Vector3(9.5, 0, -2.5);
export const RACK_AT = new THREE.Vector3(12.6, 0, 7.4);
export const MCC_AT = new THREE.Vector3(1.5, 0, 7.6);

export interface FacilityParams {
  pose: RigPose;
  /** Highlight an assembly id (VPA, VPD, PJ, SCR, RN, NET, PWR, CAL, MCW) with a soft rim. */
  highlight?: string | null;
  /** Hall lights 0–1 (simulation runs dimmed). */
  hall?: number;
  /** Show the mockup cut away on the visitor side. */
  cutaway?: boolean;
  /** EVA edge blending: 0 gamma-corrected (seamless), 1 uncorrected (dark seams), 2 off (bright seams). */
  blend?: 0 | 1 | 2;
}

export type Anchor = "mockup" | "vpd-n" | "vpd-z" | "vpd-f" | "vpd-a" | "eva" | "projectors" | "rack" | "mcc" | "ups" | "cal" | "trays" | "db";

const DISPLAY_FEEDS: { profile: ProfileId; node: string; anchor: Anchor }[] = [
  { profile: "nadir", node: "VPD-N", anchor: "vpd-n" },
  { profile: "zenith", node: "VPD-Z", anchor: "vpd-z" },
  { profile: "forward", node: "VPD-F", anchor: "vpd-f" },
  { profile: "aft", node: "VPD-A", anchor: "vpd-a" },
];

const ACES = /* glsl */ `
vec3 rrt(vec3 v) { vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
vec3 aces(vec3 c) {
  const mat3 IN = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
  const mat3 OUT = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
  c = OUT * rrt(IN * (c / 0.6));
  return clamp(c, 0.0, 1.0);
}`;

/** Emissive screen: shows a render target as a display would (tone-mapped to display-referred values). */
function screenMaterial(blend = false) {
  return new THREE.ShaderMaterial({
    toneMapped: false,
    transparent: blend,
    blending: blend ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: !blend,
    uniforms: { uMap: { value: null }, uExposure: { value: 1 }, uGain: { value: 1 }, uState: { value: 0 }, uShift: { value: new THREE.Vector2() }, uBlend: { value: new THREE.Vector2(0, 0) }, uNoSignal: { value: null }, uLost: { value: 0 }, uMode: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D uMap; uniform sampler2D uNoSignal;
      uniform float uExposure; uniform float uGain; uniform float uState; uniform vec2 uShift; uniform vec2 uBlend; uniform float uLost; uniform float uMode;
      ${ACES}
      void main() {
        vec3 c;
        if (uState > 1.5) c = vec3(0.0);                                  // off
        else if (uState > 0.5) c = texture2D(uNoSignal, vUv).rgb;         // no signal (display's own OSD)
        else {
          vec2 uv = vUv + uShift;
          c = aces(texture2D(uMap, clamp(uv, 0.0, 1.0)).rgb * uExposure);
          if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) c = vec3(0.0);
          c *= mix(1.0, 0.45, uLost);
        }
        // Edge blend ramps (left, right widths in u), smoothstep in linear light.
        float w = 1.0;
        if (uBlend.x > 0.0) w *= smoothstep(0.0, 1.0, clamp(vUv.x / uBlend.x, 0.0, 1.0));
        if (uBlend.y > 0.0) w *= smoothstep(0.0, 1.0, clamp((1.0 - vUv.x) / uBlend.y, 0.0, 1.0));
        // Mode 1: the ramp applied to the gamma-encoded signal without compensation (w^2.2 in light);
        // mode 2: no blending, both projectors at full level in the overlap.
        if (uMode > 1.5) w = 1.0; else if (uMode > 0.5) w = pow(w, 2.2);
        gl_FragColor = vec4(c * uGain * w, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

function noSignalTexture(label: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 288;
  const g = c.getContext("2d")!;
  g.fillStyle = "#06122a";
  g.fillRect(0, 0, 512, 288);
  g.fillStyle = "#dbe6f3";
  g.font = "600 30px ui-sans-serif, system-ui, sans-serif";
  g.textAlign = "center";
  g.fillText("NO SIGNAL", 256, 140);
  g.font = "400 16px ui-sans-serif, system-ui, sans-serif";
  g.fillStyle = "#91a3b8";
  g.fillText(label, 256, 172);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface Feed {
  key: string;
  profile: ProfileId;
  node: string;
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  rt: THREE.WebGLRenderTarget;
  /** For EVA segments: projector index and yaw (deg) about the EVA "up" axis. */
  seg?: { k: number; yaw: number };
  adapt: Adapt;
  lastT?: number;
}

export class FacilityStage implements Stage {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(40, 1, 0.05, 200);
  readonly anchors = new Map<Anchor, THREE.Vector3>();
  private feeds: Feed[] = [];
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private hallLights: THREE.Light[] = [];
  private ledMats = new Map<string, THREE.MeshStandardMaterial>();
  private mccCanvas: HTMLCanvasElement;
  private mccTex: THREE.CanvasTexture;
  private mccAt = 0;
  private cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e6);
  private byAssembly = new Map<string, THREE.Object3D[]>();
  private highlightMat = new THREE.MeshBasicMaterial({ color: "#78a9d6", transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  private highlighted: string | null = null;
  private highlightGroup = new THREE.Group();
  /** Drawn last frame (feeds update only while someone is looking at the hall). */
  private seen = 0;
  private roof: THREE.Group | null = null;
  /** Feeds rendered per frame (round-robin), by profile. */
  private budget = 2;
  private cursor = 0;
  private frameNo = 0;

  constructor(private gl: THREE.WebGLRenderer, private quality: Quality, private m: Materials) {
    this.gl.localClippingEnabled = true;
    this.pmrem = new THREE.PMREMGenerator(gl);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.55;
    this.scene.background = new THREE.Color("#0b0f15");
    this.mccCanvas = document.createElement("canvas");
    this.mccCanvas.width = 768;
    this.mccCanvas.height = 432;
    this.mccTex = new THREE.CanvasTexture(this.mccCanvas);
    this.mccTex.colorSpace = THREE.SRGBColorSpace;
    this.build();
    this.scene.add(this.highlightGroup);
    this.budget = quality === "standard" ? 1 : quality === "high" ? 2 : 4;
  }

  private tag(o: THREE.Object3D, asm: string) {
    o.traverse((x) => (x.userData.assembly = asm));
    const l = this.byAssembly.get(asm) ?? [];
    l.push(o);
    this.byAssembly.set(asm, l);
    return o;
  }

  private build() {
    const s = this.scene, q = QUALITY[this.quality];
    // ── Hall: floor, walls, roof trusses, lights, ventilation.
    const floorMat = std("#ffffff", 0.62, 0.0, { ...floorMaps([6, 4]) });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 28), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    s.add(floor);
    const wallMat = std("#c9ced6", 0.85, 0);
    const hall = new Part();
    hall.add(wallMat, box(40, 9, 0.3, [0, 4.5, -14]));
    hall.add(wallMat, box(0.3, 9, 28, [-20, 4.5, 0]));
    hall.add(wallMat, box(0.3, 9, 28, [20, 4.5, 0]));
    hall.add(std("#8e959e", 0.6, 0.4), box(40, 0.6, 0.32, [0, 0.3, -13.98]));
    // Wall cladding seams.
    for (let x = -18; x <= 18; x += 3) hall.add(std("#b4bac3", 0.8, 0), box(0.04, 9, 0.02, [x, 4.5, -13.84]));
    // Roller door and personnel door on the west wall.
    hall.add(std("#7f8792", 0.5, 0.6), box(0.1, 5, 6, [-19.82, 2.5, 4]));
    for (let y = 0.2; y < 5; y += 0.22) hall.add(std("#6c737e", 0.5, 0.6), box(0.04, 0.03, 6, [-19.76, y, 4]));
    // Roof trusses, high-bay lights and the supply duct: hidden when the camera is above them (dollhouse view).
    const roof = new Part();
    const steel = std("#5b6470", 0.5, 0.7);
    for (let x = -16; x <= 16; x += 8) {
      roof.add(steel, box(0.25, 0.25, 28, [x, 8.6, 0]));
      roof.add(steel, box(0.2, 0.2, 28, [x, 7.4, 0]));
      for (let z = -13; z <= 13; z += 2) roof.add(steel, tube([[x, 7.4, z], [x, 8.6, z + 1]], 0.04, 1, 6));
    }
    const lampMat = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff6e6", emissiveIntensity: 3 });
    for (let x = -12; x <= 12; x += 8)
      for (let z = -8; z <= 8; z += 8) {
        roof.add(std("#2b2f35", 0.5, 0.5), cyl(0.32, 0.18, [x, 7.0, z], "y", 24));
        roof.add(lampMat, cyl(0.28, 0.02, [x, 6.9, z], "y", 24));
        roof.add(std("#2b2f35", 0.5, 0.5), cyl(0.008, 0.4, [x, 7.29, z], "y", 6));
      }
    // HVAC: supply duct along the north wall with diffusers.
    const duct = std("#a7adb5", 0.35, 0.9);
    roof.add(duct, cyl(0.45, 36, [0, 6.6, -12.6], "x", 32));
    for (let x = -15; x <= 15; x += 6) roof.add(duct, cyl(0.25, 0.8, [x, 6.0, -12.6], "y", 20));
    // Floor markings: walkway lines and the projector keep-out hatch.
    const yellow = std("#e3b021", 0.7, 0);
    for (const z of [4.6, 5.4]) hall.add(yellow, box(30, 0.004, 0.1, [0, 0.002, z]));
    const hatchZ = EVA_CENTRE.z + 2.6;
    for (let i = 0; i < 14; i++) hall.add(yellow, box(0.08, 0.004, 1.6, [EVA_CENTRE.x - 3.2 + i * 0.5, 0.003, hatchZ], [0, 0.6, 0]));
    const hb = hall.build({ castShadow: false });
    hb.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.receiveShadow = true;
    });
    s.add(hb);
    this.roof = roof.build({ castShadow: false });
    s.add(this.roof);

    const amb = new THREE.HemisphereLight("#dfe8ff", "#2a2d33", 0.9);
    const key = new THREE.DirectionalLight("#fff4e6", 1.6);
    key.position.set(-8, 16, 10);
    key.target.position.set(0, 0, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(q.shadowMap, q.shadowMap);
    const sc = key.shadow.camera;
    sc.left = -22;
    sc.right = 22;
    sc.top = 16;
    sc.bottom = -16;
    sc.near = 1;
    sc.far = 60;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.04;
    s.add(amb, key, key.target);
    this.hallLights.push(amb, key);

    this.buildMockup();
    this.buildEva();
    this.buildRack();
    this.buildMcc();
    this.buildTrays();
  }

  /** The habitat mockup: HAB + node + PPM stub, on cradles, with a stair and platform; displays behind windows. */
  private buildMockup() {
    const m = this.m, g = new THREE.Group();
    g.name = "mockup";
    const shellMat = std("#c9ced4", 0.62, 0.05, { side: THREE.DoubleSide, clippingPlanes: [this.cutPlane] });
    const ringMat = std("#9aa2ac", 0.42, 0.55, { clippingPlanes: [this.cutPlane] });
    const p = new Part();
    const hab = STATION_MODULES.find((x) => x.id === "HAB")!, node = STATION_MODULES.find((x) => x.id === "NODE")!, ppm = STATION_MODULES.find((x) => x.id === "PPM")!;
    const add = (r: number, x0: number, x1: number) => {
      p.add(shellMat, cyl(r, x1 - x0, [(x0 + x1) / 2, 0, 0], "x", 72, r, true));
      for (let x = x0; x <= x1 + 1e-6; x += 1.2) p.add(ringMat, cyl(r + 0.02, 0.08, [x, 0, 0], "x", 72, r + 0.02, true));
    };
    add(hab.shellDiameter / 2, -hab.length / 2, hab.length / 2);
    add(node.shellDiameter / 2, node.centre[0] - node.length / 2, node.centre[0] + node.length / 2);
    add(ppm.shellDiameter / 2, -8.7, ppm.centre[0] + ppm.length / 2);
    p.add(shellMat, annulus(ppm.shellDiameter / 2, 0.01, 0.05, [-8.7, 0, 0], "x"));
    p.add(shellMat, annulus(node.shellDiameter / 2, 0.01, 0.05, [node.centre[0] + node.length / 2, 0, 0], "x"));
    p.add(shellMat, annulus(hab.shellDiameter / 2, node.shellDiameter / 2 - 0.02, 0.05, [hab.length / 2, 0, 0], "x"));
    p.add(shellMat, annulus(hab.shellDiameter / 2, ppm.shellDiameter / 2 - 0.02, 0.05, [-hab.length / 2, 0, 0], "x"));
    // The shell does not cast shadows so the cut-away interior reads in the hall light.
    const shell = p.build({ castShadow: false });
    shell.applyMatrix4(MOCKUP_MATRIX);
    this.tag(shell, "VPA");
    g.add(shell);
    // Interior outfitting (same build as the spacecraft interior), placed in the mockup.
    const interior = buildInterior(m, 1);
    interior.group.applyMatrix4(MOCKUP_MATRIX);
    for (const l of interior.cabinLights) l.intensity = 3;
    interior.group.traverse((o) => (o.castShadow = false));
    g.add(interior.group);

    // Cradles (steel saddles) and floor plates.
    const steel = std("#2f353d", 0.45, 0.7), yellow = std("#d9a21c", 0.6, 0.2);
    const cr = new Part();
    for (const x of [-7.6, -3.0, 2.6, 6.4]) {
      const r = x > 4.2 || x < -4.3 ? 1.4 : 1.95;
      const w = MOCKUP_ORIGIN;
      cr.add(steel, box(0.3, w.y - r + 0.1, 3.0, [w.x + x, (w.y - r + 0.1) / 2, w.z]));
      cr.add(steel, box(0.36, 0.08, 3.4, [w.x + x, 0.04, w.z]));
      cr.add(yellow, box(0.32, 0.18, 0.18, [w.x + x, w.y - r + 0.05, w.z - 1.1]));
      cr.add(yellow, box(0.32, 0.18, 0.18, [w.x + x, w.y - r + 0.05, w.z + 1.1]));
    }
    // Access platform and stair at the forward end.
    const plat = std("#59616b", 0.55, 0.6);
    const px = MOCKUP_ORIGIN.x + 9.3;
    cr.add(plat, box(2.2, 0.08, 2.4, [px, 2.1, MOCKUP_ORIGIN.z]));
    for (const zz of [-1.15, 1.15]) for (const xx of [-1.0, 1.0]) cr.add(steel, box(0.08, 2.1, 0.08, [px + xx, 1.05, MOCKUP_ORIGIN.z + zz]));
    for (let i = 0; i < 12; i++) cr.add(plat, box(0.9, 0.05, 0.28, [px + 1.6 + i * 0.25, 2.0 - i * 0.175, MOCKUP_ORIGIN.z + 1.6]));
    for (const zz of [-1.2, 1.2]) cr.add(yellow, handrail([px - 1.1, 2.12, MOCKUP_ORIGIN.z + zz], [1, 0, 0], 2.2, [0, 1, 0], 1.0));
    cr.add(yellow, tube([[px + 1.4, 3.1, MOCKUP_ORIGIN.z + 2.05], [px + 4.4, 1.0, MOCKUP_ORIGIN.z + 2.05]], 0.025, 2, 8));
    g.add(this.tag(cr.build(), "VPA"));

    // Viewport displays behind each window (VPD), 60 mm outboard of the outer pane, facing the window.
    for (const f of DISPLAY_FEEDS) {
      const w = WINDOWS.find((x) => x.id === profile(f.profile).source)!;
      const c = new THREE.Vector3(...w.centre).addScaledVector(new THREE.Vector3(...w.normal), 0.16);
      const pos = c.clone().applyMatrix4(MOCKUP_MATRIX);
      const nWorld = new THREE.Vector3(...w.normal).transformDirection(MOCKUP_MATRIX);
      const upWorld = new THREE.Vector3(...w.up).transformDirection(MOCKUP_MATRIX);
      const holder = new THREE.Group();
      holder.position.copy(pos);
      // Display faces the window (−normal); its "up" in the image is the window's up.
      const zAxis = nWorld.clone().negate(), yAxis = upWorld.clone(), xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis);
      holder.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
      const W = 1.21, H = 0.68;
      const dp = new Part();
      dp.add(m.anodisedBlack, roundedBox(W + 0.03, H + 0.03, 0.03, 0.006, [0, 0, -0.02]));
      dp.add(std("#1c1f24", 0.55, 0.3), box(0.5, 0.35, 0.05, [0, 0, -0.06]));
      dp.add(std("#2f353d", 0.45, 0.7), box(1.4, 0.05, 0.05, [0, 0.25, -0.1]));
      dp.add(std("#2f353d", 0.45, 0.7), box(1.4, 0.05, 0.05, [0, -0.25, -0.1]));
      const body = dp.build();
      holder.add(body);
      const mat = screenMaterial();
      mat.uniforms.uNoSignal.value = noSignalTexture(`${f.node} · ${profile(f.profile).label}`);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat);
      screen.position.z = 0.0;
      holder.add(screen);
      this.tag(holder, "VPD");
      this.scene.add(holder);
      const size = QUALITY[this.quality].renderTarget;
      const rt = new THREE.WebGLRenderTarget(size, Math.round((size * 9) / 16), { type: THREE.HalfFloatType, depthBuffer: true });
      mat.uniforms.uMap.value = rt.texture;
      this.feeds.push({ key: f.node, profile: f.profile, node: f.node, mesh: screen, mat, rt, adapt: new Adapt(1) });
      this.anchors.set(f.anchor, pos.clone());
    }
    this.anchors.set("mockup", MOCKUP_ORIGIN.clone().add(new THREE.Vector3(0, 2.3, 0)));
    this.scene.add(g);
  }

  /** EVA visual bay: cylindrical screen, three projectors on a truss, hull section with handrails. */
  private buildEva() {
    const m = this.m, c = EVA_SCREEN, C = EVA_CENTRE;
    const base = 0.35;
    const screenGroup = new THREE.Group();
    // Back structure: the screen skin is a thin matte-white cylinder; ribs and frame behind it.
    const total = (c.projectors * c.segmentDeg - (c.projectors - 1) * c.overlapDeg) * (Math.PI / 180);
    const skin = new THREE.CylinderGeometry(c.radius + 0.01, c.radius + 0.01, c.height, 96, 1, true, Math.PI - total / 2, total);
    const skinMesh = new THREE.Mesh(skin, std("#2a2d31", 0.95, 0, { side: THREE.DoubleSide }));
    skinMesh.position.set(C.x, base + c.height / 2, C.z);
    screenGroup.add(skinMesh);
    const frame = new Part();
    const steel = std("#2f353d", 0.5, 0.6);
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI - total / 2 + (i / 12) * total;
      const x = C.x + Math.sin(a) * (c.radius + 0.12), z = C.z + Math.cos(a) * (c.radius + 0.12);
      frame.add(steel, box(0.06, c.height + base + 0.3, 0.12, [x, (c.height + base + 0.3) / 2, z], [0, a, 0]));
    }
    for (const y of [base - 0.05, base + c.height + 0.05]) {
      const pts: V3[] = [];
      for (let i = 0; i <= 24; i++) {
        const a = Math.PI - total / 2 + (i / 24) * total;
        pts.push([C.x + Math.sin(a) * (c.radius + 0.1), y, C.z + Math.cos(a) * (c.radius + 0.1)]);
      }
      frame.add(steel, tube(pts, 0.04, 48, 8));
    }
    screenGroup.add(frame.build());
    this.tag(screenGroup, "SCR");
    this.scene.add(screenGroup);

    // Projection segments: one strip per projector, additive with edge blends (the image comes from the
    // EVA view rendered per projector, as the render node would).
    const size = QUALITY[this.quality].renderTarget;
    for (let k = 0; k < c.projectors; k++) {
      const centre = segmentCentre(c, k), seg = (c.segmentDeg * Math.PI) / 180;
      // θ measured from +Z toward +X; facing −Z, azimuth to the right (+X) is θ = π − az.
      const a0 = Math.PI - (centre * Math.PI) / 180 - seg / 2;
      const g = new THREE.CylinderGeometry(c.radius, c.radius, c.height, 48, 1, true, a0, seg);
      // Cylinder UVs run with the angle; flip u so the image is not mirrored when seen from inside.
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
      const mat = screenMaterial(true);
      mat.side = THREE.BackSide;
      const blend = c.overlapDeg / c.segmentDeg;
      mat.uniforms.uBlend.value.set(k > 0 ? blend : 0, k < c.projectors - 1 ? blend : 0);
      mat.uniforms.uGain.value = 0.9;
      mat.uniforms.uNoSignal.value = noSignalTexture(`PJ-${k + 1}`);
      const mesh = new THREE.Mesh(g, mat);
      mesh.position.set(C.x, base + c.height / 2, C.z);
      mesh.renderOrder = 2;
      this.scene.add(mesh);
      const rt = new THREE.WebGLRenderTarget(size, Math.round(size / 1.85), { type: THREE.HalfFloatType, depthBuffer: true });
      mat.uniforms.uMap.value = rt.texture;
      this.feeds.push({ key: `PJ-${k + 1}`, profile: "eva", node: `PJ-${k + 1}`, mesh, mat, rt, seg: { k, yaw: centre }, adapt: new Adapt(1) });
    }

    // Projector truss above and behind the observer, three projectors aimed at their segments.
    const truss = new Part();
    const tz = C.z + 1.6, ty = 3.4;
    truss.add(steel, box(5.2, 0.3, 0.3, [C.x, ty + 0.4, tz]));
    for (const x of [-2.5, 2.5]) truss.add(steel, box(0.2, ty + 0.4, 0.2, [C.x + x, (ty + 0.4) / 2, tz]));
    for (const x of [-2.5, 2.5]) truss.add(steel, box(0.7, 0.06, 0.7, [C.x + x, 0.03, tz]));
    const pjGroup = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const centre = segmentCentre(c, k);
      const holder = new THREE.Group();
      holder.position.set(C.x + (k - 1) * 1.5, ty, tz);
      holder.rotation.y = (-centre * Math.PI) / 180;
      const pj = new Part();
      pj.add(std("#15171a", 0.55, 0.2), roundedBox(0.62, 0.32, 0.72, 0.03, [0, 0, 0]));
      pj.add(m.aluminiumDark, cyl(0.09, 0.16, [0, 0, -0.42], "z", 32));
      pj.add(m.glass, cyl(0.075, 0.01, [0, 0, -0.5], "z", 32));
      pj.add(perforatedMat(), box(0.5, 0.2, 0.01, [0, 0, 0.365]));
      pj.add(steel, box(0.05, 0.3, 0.05, [-0.2, 0.3, 0]));
      pj.add(steel, box(0.05, 0.3, 0.05, [0.2, 0.3, 0]));
      holder.add(pj.build());
      pjGroup.add(holder);
    }
    this.tag(pjGroup, "PJ");
    this.scene.add(pjGroup);
    this.scene.add(this.tag(truss.build(), "PJ"));

    // EVA hull section with handrails and a foot restraint, at the screen centre.
    const hull = new Part();
    const hullMat = std("#e8eaec", 0.6, 0.05);
    hull.add(hullMat, cyl(2.2, 2.6, [C.x, -1.55, C.z + 0.4], "x", 64, 2.2, false));
    hull.add(m.handrail, handrail([C.x - 1.0, 0.68, C.z - 0.3], [1, 0, 0], 2.0, [0, 1, 0], 0.12));
    hull.add(m.handrail, handrail([C.x - 1.0, 0.62, C.z + 1.0], [1, 0, 0], 2.0, [0, 1, 0], 0.12));
    hull.add(std("#3a3f46", 0.6, 0.4), box(0.5, 0.08, 0.4, [C.x, 0.66, C.z + 0.35]));
    const hb = hull.build();
    this.scene.add(this.tag(hb, "SCR"));
    // Calibration camera on a tripod.
    const cal = new Part();
    const cx = C.x + 1.2, cz = C.z + 2.9;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      cal.add(steel, tube([[cx, 1.5, cz], [cx + Math.cos(a) * 0.55, 0, cz + Math.sin(a) * 0.55]], 0.015, 1, 6));
    }
    cal.add(std("#1d2024", 0.5, 0.4), roundedBox(0.12, 0.12, 0.16, 0.01, [cx, 1.6, cz]));
    cal.add(m.aluminiumDark, cyl(0.04, 0.1, [cx, 1.6, cz - 0.12], "z", 24));
    this.scene.add(this.tag(cal.build(), "CAL"));
    this.anchors.set("eva", new THREE.Vector3(C.x, base + c.height + 0.4, C.z - c.radius * 0.6));
    this.anchors.set("projectors", new THREE.Vector3(C.x, ty + 0.8, tz));
    this.anchors.set("cal", new THREE.Vector3(cx, 1.9, cz));
  }

  /** Render rack (RN-1..4, switch, grandmaster, patch, PDUs) and the UPS beside it; DB-1 on the wall. */
  private buildRack() {
    const R = RACK_AT;
    const p = new Part();
    const frame = std("#1a1d21", 0.45, 0.6);
    const door = std("#22262b", 0.5, 0.6, { ...perforatedMaps([10, 20]), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
    const W = 0.6, D = 1.07, H = 2.0;
    for (const dx of [0, 0.62]) {
      p.add(frame, box(W, 0.06, D, [R.x + dx, H, R.z]));
      p.add(frame, box(W, 0.1, D, [R.x + dx, 0.05, R.z]));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.add(frame, box(0.04, H, 0.04, [R.x + dx + (sx * W) / 2.2, H / 2, R.z + (sz * D) / 2.2]));
      p.add(door, box(W - 0.04, H - 0.1, 0.01, [R.x + dx, H / 2, R.z - D / 2 - 0.01]));
    }
    this.scene.add(this.tag(p.build(), "RN"));
    // Units, front face toward −Z (the door is open-mesh so they read through it).
    const units: { y: number; h: number; asm: string; leds: string; label: string }[] = [
      { y: 0.35, h: 0.18, asm: "RN", leds: "RN-1", label: "RN-1" },
      { y: 0.6, h: 0.18, asm: "RN", leds: "RN-2", label: "RN-2" },
      { y: 0.85, h: 0.18, asm: "RN", leds: "RN-3", label: "RN-3" },
      { y: 1.1, h: 0.18, asm: "RN", leds: "RN-4", label: "RN-4" },
      { y: 1.36, h: 0.045, asm: "NET", leds: "SW-1", label: "SW-1" },
      { y: 1.45, h: 0.045, asm: "NET", leds: "GM-1", label: "GM-1" },
      { y: 1.56, h: 0.09, asm: "NET", leds: "FTX", label: "FTX" },
    ];
    for (const u of units) {
      const g = new Part();
      g.add(std("#2b3038", 0.45, 0.6), roundedBox(0.48, u.h, 0.8, 0.004, [R.x, u.y, R.z + 0.05]));
      g.add(std("#3b424c", 0.4, 0.7), box(0.48, u.h * 0.8, 0.01, [R.x, u.y, R.z - 0.36]));
      const led = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#5cc38a", emissiveIntensity: 2.4 });
      this.ledMats.set(u.leds, led);
      g.add(led, box(0.012, 0.012, 0.006, [R.x - 0.2, u.y, R.z - 0.368]));
      g.add(led, box(0.012, 0.012, 0.006, [R.x - 0.18, u.y, R.z - 0.368]));
      g.add(new THREE.MeshStandardMaterial({ map: labelTexture([u.label], 256, 64, "#d9dde3", "#11151a"), roughness: 0.6 }), box(0.07, 0.018, 0.004, [R.x + 0.16, u.y, R.z - 0.368]));
      this.scene.add(this.tag(g.build(), u.asm));
    }
    // Second rack: PDUs (vertical strips) and patch.
    const pd = new Part();
    for (const sx of [-0.2, 0.2]) pd.add(std("#111316", 0.5, 0.4), box(0.06, 1.7, 0.06, [R.x + 0.62 + sx, 1.0, R.z + 0.48]));
    pd.add(std("#2b3038", 0.45, 0.6), box(0.48, 0.09, 0.4, [R.x + 0.62, 1.7, R.z - 0.25]));
    this.scene.add(this.tag(pd.build(), "PWR"));
    // UPS cabinet.
    const ups = new Part();
    ups.add(std("#1f2328", 0.5, 0.5), roundedBox(0.44, 1.3, 0.8, 0.01, [R.x + 1.4, 0.65, R.z]));
    const upsLed = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#5cc38a", emissiveIntensity: 2.4 });
    this.ledMats.set("UPS-1", upsLed);
    ups.add(upsLed, box(0.08, 0.02, 0.006, [R.x + 1.4, 1.1, R.z - 0.404]));
    ups.add(std("#0c0e10", 0.3, 0.1), box(0.18, 0.1, 0.006, [R.x + 1.4, 1.0, R.z - 0.404]));
    this.scene.add(this.tag(ups.build(), "PWR"));
    // DB-1 on the east wall.
    const db = new Part();
    db.add(std("#9aa1aa", 0.5, 0.5), roundedBox(0.9, 1.2, 0.25, 0.02, [19.7, 1.6, 6.5], [0, -Math.PI / 2, 0]));
    db.add(std("#e3b021", 0.6, 0.1), box(0.01, 0.12, 0.12, [19.56, 2.0, 6.5]));
    this.scene.add(this.tag(db.build(), "PWR"));
    this.anchors.set("rack", new THREE.Vector3(R.x + 0.3, 2.3, R.z));
    this.anchors.set("ups", new THREE.Vector3(R.x + 1.4, 1.5, R.z));
    this.anchors.set("db", new THREE.Vector3(19.5, 2.4, 6.5));
  }

  /** Mission Control: desk, three monitors (one live overview), chair. */
  private buildMcc() {
    const M = MCC_AT, p = new Part();
    const top = std("#d8dbe0", 0.5, 0.1), dark = std("#202429", 0.5, 0.4);
    p.add(top, roundedBox(2.8, 0.04, 0.9, 0.02, [M.x, 0.74, M.z], [-Math.PI / 2, 0, 0]));
    for (const sx of [-1.3, 1.3]) p.add(dark, box(0.06, 0.72, 0.8, [M.x + sx, 0.36, M.z]));
    p.add(dark, roundedBox(0.5, 0.05, 0.5, 0.02, [M.x, 0.5, M.z + 1.1], [-Math.PI / 2, 0, 0]));
    p.add(dark, roundedBox(0.5, 0.6, 0.06, 0.02, [M.x, 0.85, M.z + 1.35]));
    p.add(dark, cyl(0.03, 0.45, [M.x, 0.25, M.z + 1.1], "y", 12));
    p.add(dark, box(0.18, 0.4, 0.3, [M.x + 1.0, 0.95, M.z + 0.1]));
    this.scene.add(this.tag(p.build(), "MCW"));
    const screenMat = new THREE.MeshBasicMaterial({ map: this.mccTex, toneMapped: false });
    for (let i = -1; i <= 1; i++) {
      const holder = new THREE.Group();
      holder.position.set(M.x + i * 0.82, 1.12, M.z - 0.2 + Math.abs(i) * 0.12);
      holder.rotation.y = -i * 0.32;
      const mon = new Part();
      mon.add(dark, roundedBox(0.8, 0.48, 0.04, 0.01, [0, 0, -0.025]));
      mon.add(dark, box(0.05, 0.3, 0.05, [0, -0.32, -0.05]));
      holder.add(mon.build());
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.43), i === 0 ? screenMat : new THREE.MeshBasicMaterial({ color: "#0b1626", toneMapped: false }));
      scr.position.z = -0.004;
      holder.add(scr);
      this.scene.add(this.tag(holder, "MCW"));
    }
    this.anchors.set("mcc", new THREE.Vector3(M.x, 1.7, M.z));
  }

  /** Overhead cable trays from the rack to the mockup and the EVA bay. */
  private buildTrays() {
    const p = new Part(), tray = std("#8e959e", 0.45, 0.7), y = 4.4;
    const run = (a: V3, b: V3) => {
      const dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
      const mid: V3 = [(a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2];
      p.add(tray, box(0.4, 0.02, len, mid, [0, ang, 0]));
      for (const s of [-0.2, 0.2]) p.add(tray, box(0.02, 0.08, len, [mid[0] + Math.cos(ang) * s, y + 0.04, mid[2] - Math.sin(ang) * s], [0, ang, 0]));
      // Bundles: power (black), video fibre (aqua), network (blue).
      const cols = [std("#1b1d20", 0.6, 0), std("#2bb3c0", 0.5, 0), std("#3b6fd1", 0.5, 0)];
      cols.forEach((c, i) => p.add(c, tube([[a[0] + Math.cos(ang) * (i - 1) * 0.1, y + 0.05, a[2] - Math.sin(ang) * (i - 1) * 0.1], [b[0] + Math.cos(ang) * (i - 1) * 0.1, y + 0.05, b[2] - Math.sin(ang) * (i - 1) * 0.1]], 0.03, 2, 6)));
    };
    run([RACK_AT.x, y, RACK_AT.z], [RACK_AT.x, y, -1.5]);
    run([RACK_AT.x, y, -1.5], [MOCKUP_ORIGIN.x + 8, y, -1.5]);
    run([RACK_AT.x, y, 1.2], [EVA_CENTRE.x, y, 1.2]);
    run([RACK_AT.x, y, RACK_AT.z], [MCC_AT.x, y, RACK_AT.z]);
    for (const x of [RACK_AT.x, MOCKUP_ORIGIN.x + 8, MCC_AT.x]) p.add(std("#5b6470", 0.5, 0.7), box(0.04, 8.6 - y, 0.04, [x, (y + 8.6) / 2, -1.5]));
    this.scene.add(this.tag(p.build({ castShadow: false }), "NET"));
    this.anchors.set("trays", new THREE.Vector3(RACK_AT.x - 3, y + 0.3, -1.5));
  }

  // ───────────────────────────── live content

  /** Render every screen's feed from the display clients' state. Called before views are drawn. */
  updateFeeds(rt: Runtime, space: SpaceStage, info: FrameInfo) {
    if (info.frame - this.seen > 2) return; // nobody is looking at the hall
    this.frameNo++;
    const fac = rt.facility;
    const tiles = [...rt.tiles.values()];
    const due = new Set<Feed>();
    for (let i = 0; i < Math.min(this.budget, this.feeds.length); i++) due.add(this.feeds[(this.cursor + i) % this.feeds.length]);
    this.cursor = (this.cursor + this.budget) % this.feeds.length;
    for (const f of this.feeds) {
      const st = fac.video.get(f.node);
      const video = st ?? "ok";
      f.mat.uniforms.uState.value = video === "off" ? 2 : video === "no-signal" ? 1 : 0;
      const mis = f.seg ? fac.misaligned[`PJ-${f.seg.k + 1}`] : undefined;
      f.mat.uniforms.uShift.value.set(mis ? mis[0] / EVA_SCREEN.segmentDeg : 0, mis ? mis[1] / 33 : 0);
      if (video !== "ok" || !due.has(f)) continue;
      // The display shows what its client renders: the client's own (possibly stale or held) state.
      const tile = tiles.find((t) => t.client.profile === f.profile);
      const d = tile?.client.derived() ?? rt.d;
      const link = tile?.client.link() ?? "ok";
      f.mat.uniforms.uLost.value = link === "lost" ? 1 : 0;
      f.adapt.update(targetExposure(d, "exterior"), Math.min(1, f.lastT ? info.time - f.lastT : info.dt));
      f.lastT = info.time;
      f.mat.uniforms.uExposure.value = f.adapt.value;
      let cam: SpaceParams["camera"];
      if (f.seg) {
        const e = EVA_POINTS[0];
        const o = offsetLook(e.look, e.up, f.seg.yaw, 0);
        const vfov = (2 * Math.atan(EVA_SCREEN.height / 2 / EVA_SCREEN.radius) * 180) / Math.PI;
        cam = { frame: "body", position: e.position, q: qBodyCam(o.look, o.up), fovDeg: vfov };
      } else {
        const pose = profilePose(profile(f.profile));
        cam = { frame: "body", position: pose.position, q: pose.q, fovDeg: pose.fovDeg, display: true };
      }
      const params: SpaceParams = { d, config: tile?.client.snapshot?.config ?? rt.engine.config, camera: cam, exposure: 1 };
      rt.renderer!.drawToTarget(f.rt, space, info, params);
    }
    // Rack LEDs from the connectivity state.
    for (const [id, mat] of this.ledMats) {
      const nodeId = id === "FTX" ? "FTX-1" : id;
      const powered = fac.powered.has(nodeId);
      const reach = fac.reachable.has(nodeId) || id === "UPS-1" || id === "GM-1" || id === "FTX";
      const col = !powered ? "#000000" : id === "UPS-1" && fac.onBattery ? "#e3b45a" : reach ? "#5cc38a" : "#e3b45a";
      mat.emissive.set(col);
    }
    this.drawMcc(rt, info);
  }

  private drawMcc(rt: Runtime, info: FrameInfo) {
    if (info.time - this.mccAt < 0.5) return;
    this.mccAt = info.time;
    const g = this.mccCanvas.getContext("2d")!;
    const W = 768, H = 432, d = rt.d;
    g.fillStyle = "#07101d";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#91a3b8";
    g.font = "600 18px ui-sans-serif, system-ui";
    g.fillText("MISSION CONTROL · SsET 13", 28, 42);
    g.font = "600 56px ui-sans-serif, system-ui";
    g.fillStyle = "#f1f5f9";
    const met = Math.floor(d.met), hh = Math.floor(met / 3600), mm = Math.floor((met % 3600) / 60), ss = met % 60;
    g.fillText(`${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`, 28, 110);
    g.font = "400 20px ui-sans-serif, system-ui";
    g.fillStyle = "#c9d4e2";
    g.fillText(`${d.altitudeKm.toFixed(0)} km · ${d.speedKms.toFixed(2)} km/s · β ${d.betaDeg.toFixed(1)}°`, 28, 150);
    g.fillText(`${d.light.state.toUpperCase()} · lat ${d.latDeg.toFixed(1)}° lon ${d.lonDeg.toFixed(1)}°`, 28, 180);
    let y = 230;
    for (const t of rt.tiles.values()) {
      const link = t.client.link();
      g.fillStyle = link === "ok" ? "#5cc38a" : link === "stale" ? "#e3b45a" : "#e5675f";
      g.beginPath();
      g.arc(36, y - 7, 6, 0, 7);
      g.fill();
      g.fillStyle = "#c9d4e2";
      g.fillText(`${t.id}  ${t.client.profile.toUpperCase()}  ${link.toUpperCase()}`, 52, y);
      y += 30;
      if (y > H - 10) break;
    }
    this.mccTex.needsUpdate = true;
  }

  setHighlight(asm: string | null) {
    if (asm === this.highlighted) return;
    this.highlighted = asm;
    this.highlightGroup.clear();
    if (!asm) return;
    for (const o of this.byAssembly.get(asm) ?? []) {
      o.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(o);
      if (b.isEmpty()) continue;
      const s = b.getSize(new THREE.Vector3()).addScalar(0.12), c = b.getCenter(new THREE.Vector3());
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(s.x, s.y, s.z), this.highlightMat);
      mesh.position.copy(c);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: "#78a9d6", transparent: true, opacity: 0.9 }));
      edges.position.copy(c);
      this.highlightGroup.add(mesh, edges);
    }
  }

  /** Assembly under a pointer (NDC), for click-to-inspect. */
  pick(ndc: THREE.Vector2): string | null {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const hits = ray.intersectObjects(this.scene.children, true);
    for (const h of hits) {
      const a = h.object.userData.assembly as string | undefined;
      if (a) return a;
    }
    return null;
  }

  /** Screen position (CSS px within the view) of an anchor, or null when behind the camera. */
  project(a: Anchor, rect: { w: number; h: number }) {
    const p = this.anchors.get(a);
    if (!p) return null;
    const v = p.clone().project(this.camera);
    if (v.z > 1) return null;
    return { x: ((v.x + 1) / 2) * rect.w, y: ((1 - v.y) / 2) * rect.h };
  }

  draw(gl: THREE.WebGLRenderer, rect: Rect, info: FrameInfo, raw: unknown) {
    const p = raw as FacilityParams;
    this.seen = info.frame;
    const c = this.camera, pose = p.pose;
    const dir = sph(pose.az, pose.el, "yup");
    c.position.set(pose.target[0] + dir[0] * pose.dist, pose.target[1] + dir[1] * pose.dist, pose.target[2] + dir[2] * pose.dist);
    c.up.set(0, 1, 0);
    c.lookAt(pose.target[0], pose.target[1], pose.target[2]);
    c.fov = pose.fov;
    c.aspect = rect.w / Math.max(1, rect.h);
    c.updateProjectionMatrix();
    c.updateMatrixWorld(true);
    const hall = p.hall ?? 1;
    (this.hallLights[0] as THREE.HemisphereLight).intensity = 0.25 + 0.65 * hall;
    (this.hallLights[1] as THREE.DirectionalLight).intensity = 0.4 + 1.2 * hall;
    this.scene.environmentIntensity = 0.18 + 0.4 * hall;
    // Clip the visitor-side half of the mockup shell (z > origin + 0.3) in the cutaway.
    this.cutPlane.constant = p.cutaway === false ? 1e6 : MOCKUP_ORIGIN.z + 0.3;
    this.setHighlight(p.highlight ?? null);
    if (this.roof) this.roof.visible = c.position.y < 6.6;
    for (const f of this.feeds) if (f.seg) f.mat.uniforms.uMode.value = p.blend ?? 0;
    gl.toneMappingExposure = 1.0;
    gl.render(this.scene, c);
  }

  dispose() {
    for (const f of this.feeds) {
      f.rt.dispose();
      f.mat.dispose();
    }
    this.envRT.dispose();
    this.pmrem.dispose();
    this.mccTex.dispose();
    this.scene.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  }
}

let perf: THREE.MeshStandardMaterial | null = null;
function perforatedMat() {
  if (!perf) perf = std("#2a2d31", 0.5, 0.5, { ...perforatedMaps([6, 3]), transparent: true, alphaTest: 0.5 });
  return perf;
}
