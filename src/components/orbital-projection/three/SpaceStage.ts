// The orbital scene for one camera: environment pass (stars, Earth, atmosphere, Sun; ECI km), then the
// station exterior and, when the camera is inside, the habitation-module interior (body frame, metres),
// then km-scale overlays (orbit, ground track, shadow cylinder, vectors). Every view of every mode,
// every display client and every facility screen is drawn by this one stage from the shared state.
import * as THREE from "three";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { DEG, R_EARTH, OMEGA_EARTH } from "@/lib/orbital-projection/engine/constants";
import { WINDOWS } from "@/lib/orbital-projection/engine/station";
import { add, qmul, qrot, scale, unit, type Quat, type Vec3 } from "@/lib/orbital-projection/engine/math";
import type { Derived, MissionConfig } from "@/lib/orbital-projection/engine/mission";
import { stateAt, period as orbitPeriod, orbitNormal } from "@/lib/orbital-projection/engine/orbit";
import { profile, profilePose, type ProfileId } from "@/lib/orbital-projection/engine/viewports";
import { EnvRenderer } from "./env/Env";
import { makeMaterials, type Materials } from "./kit";
import { QUALITY, type Quality } from "./quality";
import type { FrameInfo, Rect, Stage } from "./Renderer";
import { buildStation, wingAngle, WINDOW_LAYER, type StationModel } from "./station/exterior";
import { aimBeams, buildInterior, type InteriorModel } from "./station/interior";
import type { EarthTextures } from "./textures";

export type SpaceCamera =
  /** Body frame: position in metres, q = q_BODY_CAM. `display` hides window hardware (the mockup frames it). */
  | { frame: "body"; position: Vec3; q: Quat; fovDeg: number; display?: boolean; shift?: [number, number]; near?: number }
  /** ECI: position in km, q = q_ECI_CAM. */
  | { frame: "eci"; position: Vec3; q: Quat; fovDeg: number; shift?: [number, number] };

export interface Overlays {
  orbit?: boolean;
  track?: boolean;
  shadow?: boolean;
  sun?: boolean;
  normal?: boolean;
  marker?: boolean;
}

export interface SpaceParams {
  d: Derived;
  config: MissionConfig;
  camera: SpaceCamera;
  /** Tone-mapping exposure for this view (see Adapt). */
  exposure: number;
  interior?: boolean;
  exterior?: boolean;
  overlays?: Overlays;
  /** Illustrative visiting vehicle pose (body frame), or null to hide it. */
  visitor?: { position: Vec3; q: Quat } | null;
  /** EVA floodlights, 0–1. */
  floods?: number;
  /** City-light gain (the globe overview uses a longer "exposure" for the night side). */
  nightGain?: number;
  glare?: number;
}

// ───────────────────────────────── exposure

/** Target exposure for a view. Space views adapt between sunlight and eclipse like a camera would. */
export function targetExposure(d: Derived, kind: "exterior" | "interior" | "globe"): number {
  if (kind === "globe") return 1.25;
  if (kind === "interior") return 1.0;
  const L = (d.sunlight[0] + d.sunlight[1] + d.sunlight[2]) / 3;
  const k = THREE.MathUtils.smoothstep(L, 0.0, 0.35);
  return Math.exp(THREE.MathUtils.lerp(Math.log(24), Math.log(1.6), k));
}

/** Exponential adaptation in log space, wall-clock time constant. */
export class Adapt {
  constructor(public value = 1) {}
  update(target: number, dt: number, tau = 0.7) {
    if (!(this.value > 0)) this.value = target;
    const a = 1 - Math.exp(-dt / tau);
    this.value = Math.exp(Math.log(this.value) + (Math.log(target) - Math.log(this.value)) * a);
    return this.value;
  }
}

// ───────────────────────────────── camera helpers

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
/** q_BODY_CAM for a camera at `eye` looking at `target` with `up` (body frame). */
export function lookAtQ(eye: Vec3, target: Vec3, up: Vec3 = [0, 0, -1]): Quat {
  _m.lookAt(new THREE.Vector3(...eye), new THREE.Vector3(...target), new THREE.Vector3(...up));
  _q.setFromRotationMatrix(_m);
  return [_q.x, _q.y, _q.z, _q.w];
}

/** A chase camera around the station: azimuth about the zenith axis, elevation above the orbital plane. */
export function chaseCamera(azDeg: number, elDeg: number, dist: number, target: Vec3 = [-1, 0, 0], fovDeg = 40): SpaceCamera {
  const a = (azDeg * Math.PI) / 180, e = (elDeg * Math.PI) / 180;
  const eye: Vec3 = [target[0] + dist * Math.cos(e) * Math.cos(a), target[1] + dist * Math.cos(e) * Math.sin(a), target[2] - dist * Math.sin(e)];
  return { frame: "body", position: eye, q: lookAtQ(eye, target), fovDeg };
}

/** Camera for a display profile (window, EVA or the operator overview). */
export function profileCamera(id: ProfileId, t = 0): SpaceCamera {
  const p = profile(id);
  if (p.kind === "overview") return chaseCamera(150 + t * 2, 18, 62, [-1, 0, 0], p.fovDeg);
  const pose = profilePose(p);
  if (p.kind !== "window") return { frame: "body", position: pose.position, q: pose.q, fovDeg: pose.fovDeg, display: true };
  // A window view sees what lies beyond the pane: the near plane sits just outside the outer pane, so the
  // module's own shell and end structure between the eye and the window are never drawn.
  const w = WINDOWS.find((x) => x.id === p.source) ?? WINDOWS[0];
  const cosOff = Math.cos(p.azDeg * DEG) * Math.cos(p.elDeg * DEG);
  return { frame: "body", position: pose.position, q: pose.q, fovDeg: pose.fovDeg, display: true, near: (w.eye + 0.12) * cosOff + 0.08 };
}

// ───────────────────────────────── stage

export class SpaceStage implements Stage {
  readonly env: EnvRenderer;
  readonly materials: Materials;
  readonly station: StationModel;
  readonly interior: InteriorModel;
  private ext = new THREE.Scene();
  private int = new THREE.Scene();
  private sun = new THREE.DirectionalLight("#ffffff", Math.PI);
  private fill = new THREE.AmbientLight("#9fb4d8", 0.0006);
  private cam = new THREE.PerspectiveCamera(50, 1, 0.05, 4000);
  private proj = new THREE.PerspectiveCamera(50, 1, 0.05, 4000);
  private pmrem: THREE.PMREMGenerator;
  private envScene: THREE.Scene;
  private envMat: THREE.ShaderMaterial;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private envKey = "";
  private envAt = -1;
  private roomRT: THREE.WebGLRenderTarget;
  // overlays
  private occluder: THREE.Mesh;
  private orbitLine: Line2;
  private trackLine: Line2;
  private sunLine: Line2;
  private normalLine: Line2;
  private shadow: THREE.Mesh;
  private marker: THREE.Sprite;
  private lineMats: LineMaterial[] = [];
  private orbitKey = "";

  constructor(private gl: THREE.WebGLRenderer, textures: EarthTextures, quality: Quality) {
    const q = QUALITY[quality];
    this.env = new EnvRenderer(textures, quality);
    this.materials = makeMaterials();
    this.station = buildStation(this.materials, q.detail);
    this.interior = buildInterior(this.materials, q.detail);
    this.ext.add(this.station.group, this.sun, this.sun.target, this.fill);
    this.int.add(this.interior.group);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(q.shadowMap, q.shadowMap);
    const sc = this.sun.shadow.camera;
    sc.left = -19;
    sc.right = 19;
    sc.top = 19;
    sc.bottom = -19;
    sc.near = 1;
    sc.far = 140;
    this.sun.shadow.bias = -0.0003;
    this.sun.shadow.normalBias = 0.03;

    this.pmrem = new THREE.PMREMGenerator(gl);
    this.roomRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.int.environment = this.roomRT.texture;
    this.int.environmentIntensity = 0.32;

    // Earth-and-space environment for reflections and earthshine, in the body frame.
    this.envMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uNadir: { value: new THREE.Vector3(0, 0, 1) }, uSun: { value: new THREE.Vector3(1, 0, 0) }, uA: { value: 1.063 }, uSunlit: { value: 1 } },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        varying vec3 vDir; uniform vec3 uNadir; uniform vec3 uSun; uniform float uA; uniform float uSunlit;
        void main(){
          vec3 d = normalize(vDir);
          // Spacecraft at distance uA (Earth radii) from the centre along −nadir.
          vec3 o = -uNadir * uA;
          float b = dot(o, d), c = dot(o, o) - 1.0, h = b*b - c;
          vec3 col = vec3(0.0);
          if (h > 0.0 && -b - sqrt(h) > 0.0) {
            vec3 p = o + d * (-b - sqrt(h));
            float mu = dot(normalize(p), uSun);
            float day = smoothstep(-0.08, 0.25, mu);
            col = vec3(0.16, 0.22, 0.32) * max(mu, 0.0) + vec3(0.05, 0.08, 0.14) * day;
          } else {
            // Limb: the lit airglow/atmosphere band just above the horizon.
            float t = -b; vec3 cpt = o + d * t; float alt = length(cpt) - 1.0;
            float mu = dot(normalize(cpt), uSun);
            col = vec3(0.25, 0.45, 0.9) * exp(-max(alt, 0.0) / 0.006) * smoothstep(-0.1, 0.2, mu) * step(0.0, t);
            // The Sun itself, for specular glints on metal.
            col += vec3(30.0) * smoothstep(0.9990, 0.9996, dot(d, uSun)) * uSunlit;
          }
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    this.envScene = new THREE.Scene();
    this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), this.envMat));

    // Overlays (km, ECI).
    const o = this.env.overlay;
    this.occluder = new THREE.Mesh(new THREE.SphereGeometry(R_EARTH * 0.999, 96, 48), new THREE.MeshBasicMaterial({ colorWrite: false }));
    this.occluder.renderOrder = -1;
    o.add(this.occluder);
    const line = (color: string, width: number, opacity = 1, dashed = false) => {
      const m = new LineMaterial({ color, linewidth: width, transparent: true, opacity, dashed, dashSize: 300, gapSize: 220, depthWrite: false });
      this.lineMats.push(m);
      const l = new Line2(new LineGeometry(), m);
      l.frustumCulled = false;
      l.renderOrder = 2;
      o.add(l);
      return l;
    };
    this.orbitLine = line("#8fbbe6", 1.6, 0.9);
    this.trackLine = line("#f1d08a", 1.4, 0.85);
    this.sunLine = line("#ffd27a", 1.6, 0.9, true);
    this.normalLine = line("#b8c7d9", 1.2, 0.7, true);
    this.shadow = new THREE.Mesh(new THREE.CylinderGeometry(R_EARTH, R_EARTH, 6 * R_EARTH, 96, 1, true), new THREE.MeshBasicMaterial({ color: "#0a1730", transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }));
    this.shadow.renderOrder = 1;
    o.add(this.shadow);
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.25, "rgba(255,236,190,0.95)");
    grd.addColorStop(0.5, "rgba(255,210,140,0.35)");
    grd.addColorStop(1, "rgba(255,210,140,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, sizeAttenuation: false, depthWrite: false, transparent: true }));
    this.marker.scale.set(0.035, 0.035, 1);
    this.marker.renderOrder = 3;
    o.add(this.marker);
  }

  setTextures(t: EarthTextures) {
    this.env.setTextures(t);
  }

  /**
   * Once per frame, before any view is drawn (it renders offscreen): the earthshine/reflection environment,
   * regenerated when the geometry changes enough (at most 4 Hz).
   */
  frame(d: Derived, time: number) {
    const key = `${d.nadirBody.map((x) => x.toFixed(2)).join()}|${d.sunBody.map((x) => x.toFixed(2)).join()}|${(d.light.fraction > 0.5 ? 1 : 0)}`;
    if (key === this.envKey || (this.envRT && time - this.envAt < 0.25)) return;
    this.envKey = key;
    this.envAt = time;
    const u = this.envMat.uniforms;
    u.uNadir.value.set(...d.nadirBody);
    u.uSun.value.set(...d.sunBody);
    u.uA.value = (R_EARTH + d.altitudeKm) / R_EARTH;
    u.uSunlit.value = d.light.fraction;
    const prevTarget = this.gl.getRenderTarget();
    const rt = this.pmrem.fromScene(this.envScene, 0, 0.1, 100);
    this.gl.setRenderTarget(prevTarget);
    this.envRT?.dispose();
    this.envRT = rt;
    this.ext.environment = rt.texture;
  }

  private updateOverlays(p: SpaceParams, rect: Rect) {
    const ov = p.overlays ?? {};
    const d = p.d, c = p.config;
    const key = JSON.stringify(c.orbit);
    if (ov.orbit && key !== this.orbitKey) {
      this.orbitKey = key;
      const P = orbitPeriod(c.orbit), pts: number[] = [];
      for (let i = 0; i <= 256; i++) {
        const s = stateAt(c.orbit, (i / 256) * P).r;
        pts.push(s[0], s[1], s[2]);
      }
      this.orbitLine.geometry.dispose();
      this.orbitLine.geometry = new LineGeometry().setPositions(pts);
    }
    this.orbitLine.visible = !!ov.orbit;
    this.trackLine.visible = !!ov.track;
    if (ov.track) {
      // Ground track over ±0.6 orbit: the sub-satellite point at t′ is fixed to the Earth, so at the
      // current time it has rotated by ωE (t − t′) about the pole.
      const P = d.periodS, pts: number[] = [];
      for (let i = -90; i <= 90; i++) {
        const tp = d.met + (i / 150) * P;
        const r = unit(stateAt(c.orbit, tp).r);
        const ang = OMEGA_EARTH * (d.met - tp);
        const cs = Math.cos(ang), sn = Math.sin(ang);
        const x = r[0] * cs - r[1] * sn, y = r[0] * sn + r[1] * cs;
        const k = R_EARTH * 1.002;
        pts.push(x * k, y * k, r[2] * k);
      }
      this.trackLine.geometry.dispose();
      this.trackLine.geometry = new LineGeometry().setPositions(pts);
    }
    this.sunLine.visible = !!ov.sun;
    if (ov.sun) {
      const s = scale(d.sun, R_EARTH * 2.1);
      this.sunLine.geometry.dispose();
      this.sunLine.geometry = new LineGeometry().setPositions([0, 0, 0, s[0], s[1], s[2]]);
      this.sunLine.computeLineDistances();
    }
    this.normalLine.visible = !!ov.normal;
    if (ov.normal) {
      const n = scale(orbitNormal(c.orbit), R_EARTH * 1.8);
      this.normalLine.geometry.dispose();
      this.normalLine.geometry = new LineGeometry().setPositions([0, 0, 0, n[0], n[1], n[2]]);
      this.normalLine.computeLineDistances();
    }
    this.shadow.visible = !!ov.shadow;
    if (ov.shadow) {
      const s = new THREE.Vector3(...d.sun);
      this.shadow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), s.clone().negate());
      this.shadow.position.copy(s.multiplyScalar(-3 * R_EARTH));
    }
    this.marker.visible = !!ov.marker;
    if (ov.marker) this.marker.position.set(...d.r);
    for (const m of this.lineMats) m.resolution.set(rect.w, rect.h);
    this.env.overlay.updateMatrixWorld(true);
  }

  draw(gl: THREE.WebGLRenderer, rect: Rect, info: FrameInfo, raw: unknown) {
    const p = raw as SpaceParams;
    const d = p.d;
    const aspect = rect.w / Math.max(1, rect.h);
    const cam = p.camera;
    // Environment camera (ECI).
    let eciPos: Vec3, qEciCam: Quat;
    if (cam.frame === "body") {
      eciPos = add(d.r, scale(qrot(d.qEciBody, cam.position), 1e-3));
      qEciCam = qmul(d.qEciBody, cam.q);
    } else {
      eciPos = cam.position;
      qEciCam = cam.q;
    }
    const dist = Math.hypot(...eciPos);
    const proj = this.proj;
    proj.fov = cam.fovDeg;
    proj.aspect = aspect;
    proj.near = cam.frame === "eci" ? Math.max(1, (dist - R_EARTH) * 0.02) : 0.05;
    proj.far = cam.frame === "eci" ? dist + R_EARTH * 8 : 4000;
    proj.updateProjectionMatrix();
    // Lens shift (NDC): frames the subject off-centre without turning the camera (hero composition).
    const shift = cam.shift;
    if (shift) {
      proj.projectionMatrix.elements[8] -= shift[0];
      proj.projectionMatrix.elements[9] -= shift[1];
    }
    gl.toneMappingExposure = p.exposure;
    const eu = this.env.earth.uniforms;
    eu.uNightGain.value = p.nightGain ?? 0.006;
    eu.uGlare.value = p.glare ?? 1;
    this.env.prepare(d, { position: eciPos, q: qEciCam, projection: proj.projectionMatrix }, 1, info.dpr);
    this.env.render(gl);

    const ov = p.overlays;
    const anyOverlay = !!ov && Object.values(ov).some(Boolean);

    if (cam.frame === "body" && (p.exterior !== false || p.interior)) {
      gl.clearDepth();
      const c = this.cam;
      c.fov = cam.fovDeg;
      c.aspect = aspect;
      c.near = cam.near ?? (p.interior ? 0.03 : 0.08);
      c.far = 4000;
      c.updateProjectionMatrix();
      if (shift) {
        c.projectionMatrix.elements[8] -= shift[0];
        c.projectionMatrix.elements[9] -= shift[1];
        c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
      }
      c.position.set(...cam.position);
      c.quaternion.set(cam.q[0], cam.q[1], cam.q[2], cam.q[3]);
      c.layers.set(0);
      if (!cam.display) c.layers.enable(WINDOW_LAYER);
      c.updateMatrixWorld(true);

      if (p.exterior !== false) {
        if (!this.envRT) this.frame(d, info.time);
        // Sun.
        const L = (d.sunlight[0] + d.sunlight[1] + d.sunlight[2]) / 3;
        this.sun.visible = L > 1e-5;
        if (L > 1e-5) this.sun.color.setRGB(d.sunlight[0] / L, d.sunlight[1] / L, d.sunlight[2] / L);
        this.sun.intensity = Math.PI * L;
        this.sun.position.set(d.sunBody[0] * 70 - 1, d.sunBody[1] * 70, d.sunBody[2] * 70);
        this.sun.target.position.set(-1, 0, 0);
        this.sun.target.updateMatrixWorld();
        const earthLit = Math.max(0, -(d.nadirBody[0] * d.sunBody[0] + d.nadirBody[1] * d.sunBody[1] + d.nadirBody[2] * d.sunBody[2]));
        this.ext.environmentIntensity = 0.25 + 0.75 * Math.sqrt(earthLit);
        // Arrays track the Sun about the joint axis.
        const ang = wingAngle(d.sunBody);
        for (const w of this.station.wings) w.rotation.y = ang;
        const v = p.visitor;
        this.station.visitor.visible = !!v;
        if (v) {
          this.station.visitor.position.set(...v.position);
          this.station.visitor.quaternion.set(v.q[0], v.q[1], v.q[2], v.q[3]);
        }
        const fl = p.floods ?? 0;
        for (const f of this.station.floods) f.intensity = fl * 3.2;
        gl.render(this.ext, c);
      }
      if (p.interior) {
        aimBeams(this.interior, d.sunBody, d.sunlight);
        gl.render(this.int, c);
      }
    }
    if (anyOverlay) {
      gl.clearDepth();
      this.updateOverlays(p, rect);
      gl.render(this.env.overlay, this.env.overlayCamera);
    }
  }

  dispose() {
    this.env.dispose();
    this.envRT?.dispose();
    this.roomRT.dispose();
    this.pmrem.dispose();
    for (const m of this.lineMats) m.dispose();
    this.ext.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.int.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  }
}

/** ECI camera looking at the Earth from a distance (km) along a direction, north up. */
export function globeCamera(dir: Vec3, distKm: number, fovDeg = 32, target: Vec3 = [0, 0, 0]): SpaceCamera {
  const u = unit(dir);
  const eye: Vec3 = [target[0] + u[0] * distKm, target[1] + u[1] * distKm, target[2] + u[2] * distKm];
  _m.lookAt(new THREE.Vector3(...eye), new THREE.Vector3(...target), new THREE.Vector3(0, 0, 1));
  _q.setFromRotationMatrix(_m);
  return { frame: "eci", position: eye, q: [_q.x, _q.y, _q.z, _q.w], fovDeg };
}
