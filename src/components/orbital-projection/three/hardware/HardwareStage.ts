// Hardware studio: one assembly at a time on a turntable floor, lit like a product photograph. Tools act
// on the registry's component ids: explode (along each component's registry direction, ranked by depth),
// assembly sequence, part lift, x-ray, cutaway, isolate, measure, optical path and failure-mode marks.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { componentById, COMPONENTS, descendants } from "@/lib/orbital-projection/hardware/registry";
import { type Materials } from "../kit";
import type { FrameInfo, Rect, Stage } from "../Renderer";
import { sph, type RigPose } from "../rig";
import { BUILDERS, type AssemblyModel } from "./assemblies";

export interface HardwareParams {
  pose: RigPose;
  assembly: string;
  selected: string | null;
  explode: number;
  /** Disassembly steps shown (null = off). */
  sequence: number | null;
  xray: boolean;
  cutaway: boolean;
  isolate: boolean;
  measure: boolean;
  optical: boolean;
  failure: boolean;
  hovered?: string | null;
}

export interface Label {
  id: string;
  text: string;
  x: number;
  y: number;
  kind: "measure" | "part";
}

const XRAY = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  uniforms: { uColor: { value: new THREE.Color("#78a9d6") } },
  vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 uColor; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2); gl_FragColor = vec4(uColor, 0.03 + 0.42 * f); }`,
});

interface PartState {
  id: string;
  holder: THREE.Object3D;
  home: THREE.Vector3;
  dir: THREE.Vector3;
  /** Explode distance multiplier (rank along its direction, 1-based). */
  rank: number;
  /** Disassembly order (registry step), 0-based. */
  order: number;
  meshes: THREE.Mesh[];
  offset: THREE.Vector3;
}

export class HardwareStage implements Stage {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(32, 1, 0.01, 200);
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private models = new Map<string, AssemblyModel>();
  private parts = new Map<string, PartState[]>();
  private current: string | null = null;
  private floor: THREE.Mesh;
  private floorGlow: THREE.ShaderMaterial;
  private key: THREE.DirectionalLight;
  private cut = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
  private cutState = false;
  private xrayState = false;
  private brackets = new THREE.Group();
  private bracketMat = new THREE.LineBasicMaterial({ color: "#78a9d6", transparent: true, opacity: 1, depthTest: false });
  private failMat = new THREE.LineBasicMaterial({ color: "#e3b45a", transparent: true, opacity: 0.9, depthTest: false });
  private measureGroup = new THREE.Group();
  private measureMat = new THREE.LineBasicMaterial({ color: "#f1f5f9", transparent: true, opacity: 0.85, depthTest: false });
  private optical: THREE.Mesh | null = null;
  private opticalMat: THREE.ShaderMaterial;
  labels: Label[] = [];
  /** Radius of the current assembly, for camera framing. */
  radius = 1;
  centre = new THREE.Vector3();

  constructor(private gl: THREE.WebGLRenderer, private m: Materials) {
    gl.localClippingEnabled = true;
    this.pmrem = new THREE.PMREMGenerator(gl);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.03);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.7;
    this.scene.background = new THREE.Color("#070b12");
    const fog = new THREE.Fog("#070b12", 6, 30);
    this.scene.fog = fog;
    // Studio floor: shadow catcher over a subtle radial floor.
    const floorMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uR: { value: 3 } },
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uR; varying vec3 vW; void main(){ float r = length(vW.xz) / uR; float a = smoothstep(1.0, 0.0, r) * 0.55; vec2 g = abs(fract(vW.xz * 2.0) - 0.5); float line = smoothstep(0.49, 0.5, max(g.x, g.y)) * 0.18 * smoothstep(1.0, 0.2, r); gl_FragColor = vec4(vec3(0.07, 0.10, 0.15) + line, a); }`,
    });
    const base = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), floorMat);
    base.rotation.x = -Math.PI / 2;
    base.renderOrder = -1;
    this.floorGlow = floorMat;
    this.scene.add(base);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.45 }));
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.y = 0.0005;
    this.floor.receiveShadow = true;
    this.scene.add(this.floor);
    this.key = new THREE.DirectionalLight("#fff6ea", 2.4);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.02;
    const rim = new THREE.DirectionalLight("#9cc3ff", 1.4);
    rim.position.set(-4, 3, -5);
    const fill = new THREE.HemisphereLight("#cfe0ff", "#0b0f15", 0.35);
    this.scene.add(this.key, this.key.target, rim, fill, this.brackets, this.measureGroup);
    this.opticalMat = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform float uTime; varying vec2 vUv; void main(){ float d = fract(vUv.x * 18.0 - uTime * 1.6); float pulse = smoothstep(0.0, 0.15, d) * smoothstep(0.6, 0.15, d); vec3 c = mix(vec3(0.35, 0.55, 1.0), vec3(1.0, 0.95, 0.8), vUv.x); gl_FragColor = vec4(c * (0.35 + 1.4 * pulse), 1.0); }`,
    });
  }

  /** Build (once) and show an assembly; returns its framing radius. */
  show(id: string) {
    if (this.current === id) return;
    if (this.current) this.models.get(this.current)!.root.visible = false;
    let model = this.models.get(id);
    if (!model) {
      const b = BUILDERS[id];
      if (!b) return;
      model = b(this.m);
      this.models.set(id, model);
      // Sit the assembly on the floor.
      const box = new THREE.Box3().setFromObject(model.root);
      model.root.position.y -= Math.min(0, box.min.y);
      if (box.min.y > 0.05 && id !== "SCR" && id !== "NET" && id !== "PWR" && id !== "CAL" && id !== "MCW") model.root.position.y = -box.min.y + 0.02;
      model.root.traverse((o) => {
        const me = o as THREE.Mesh;
        if (me.isMesh) {
          me.castShadow = true;
          me.receiveShadow = true;
          me.userData.mat = me.material;
        }
      });
      this.scene.add(model.root);
      this.parts.set(id, this.indexParts(model));
    }
    model.root.visible = true;
    this.current = id;
    this.cutState = false;
    this.xrayState = false;
    this.brackets.clear();
    this.measureGroup.clear();
    model.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model.root);
    box.getCenter(this.centre);
    this.radius = model.radius;
    const r = Math.max(1.2, model.radius * 2.2);
    this.key.position.set(this.centre.x + r * 0.9, this.centre.y + r * 1.6, this.centre.z + r * 1.1);
    this.key.target.position.copy(this.centre);
    const sc = this.key.shadow.camera;
    sc.left = sc.bottom = -r;
    sc.right = sc.top = r;
    sc.near = 0.05;
    sc.far = r * 6;
    sc.updateProjectionMatrix();
    this.floorGlow.uniforms.uR.value = r * 1.4;
    this.cut.constant = this.centre.x;
    if (this.optical) {
      this.scene.remove(this.optical);
      this.optical.geometry.dispose();
      this.optical = null;
    }
    if (model.optical) {
      const pts = model.optical.map((p) => new THREE.Vector3(...p).add(model!.root.position));
      const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.01);
      this.optical = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, model.radius * 0.006, 6), this.opticalMat);
      this.optical.renderOrder = 10;
      this.scene.add(this.optical);
    }
  }

  private indexParts(model: AssemblyModel): PartState[] {
    const list: PartState[] = [];
    const centre = new THREE.Box3().setFromObject(model.root).getCenter(new THREE.Vector3()).sub(model.root.position);
    for (const [id, holder] of model.parts) {
      const c = componentById(id);
      const home = (holder.userData.home as THREE.Vector3).clone();
      let dir = c?.explode ? new THREE.Vector3(...c.explode) : home.clone().sub(centre);
      if (dir.lengthSq() < 1e-6) dir = new THREE.Vector3(0, 1, 0);
      dir.normalize();
      const meshes: THREE.Mesh[] = [];
      holder.children[0]?.traverse((o) => (o as THREE.Mesh).isMesh && meshes.push(o as THREE.Mesh));
      list.push({ id, holder, home, dir, rank: 1, order: c?.step ?? 50, meshes, offset: new THREE.Vector3() });
    }
    // Rank along each direction by how far the part already sits along it (outer parts travel further).
    const groups = new Map<string, PartState[]>();
    for (const p of list) {
      const k = p.dir.toArray().map((v) => v.toFixed(2)).join(",");
      groups.set(k, [...(groups.get(k) ?? []), p]);
    }
    for (const g of groups.values()) {
      g.sort((a, b) => a.home.dot(a.dir) - b.home.dot(b.dir));
      g.forEach((p, i) => (p.rank = 1 + i * 0.75));
    }
    // Disassembly order: registry step ascending.
    [...list].sort((a, b) => a.order - b.order).forEach((p, i) => (p.order = i));
    return list;
  }

  /** Number of steps in the current assembly's disassembly sequence. */
  steps(id: string) {
    return COMPONENTS.filter((c) => c.assembly === id && c.parent).length;
  }
  /** Component removed at disassembly step i (for the sequence caption). */
  sequenceAt(id: string, i: number) {
    const list = this.parts.get(id);
    return list?.find((p) => p.order === i)?.id ?? null;
  }

  private setXray(on: boolean, keep: Set<string>) {
    const list = this.parts.get(this.current!)!;
    for (const p of list)
      for (const me of p.meshes) {
        const orig = me.userData.mat as THREE.Material;
        me.material = on && !keep.has(p.id) ? XRAY : orig;
        me.castShadow = !(on && !keep.has(p.id));
      }
  }

  private setCut(on: boolean) {
    const list = this.parts.get(this.current!)!;
    for (const p of list)
      for (const me of p.meshes) {
        const mat = me.userData.mat as THREE.Material;
        const want = on ? [this.cut] : null;
        if ((mat.clippingPlanes?.length ?? 0) !== (want?.length ?? 0)) {
          mat.clippingPlanes = want;
          mat.clipShadows = true;
          mat.side = on ? THREE.DoubleSide : mat.side;
          mat.needsUpdate = true;
        }
      }
  }

  /** Corner brackets around each listed part, updated in place every frame (parts move while exploding). */
  private updateBrackets(ids: string[], mat: THREE.LineBasicMaterial, pad: number, tag: string) {
    const model = this.models.get(this.current!)!;
    const used = new Set<THREE.Object3D>();
    for (const id of ids) {
      const h = model.parts.get(id);
      if (!h) continue;
      const b = new THREE.Box3().setFromObject(h);
      if (b.isEmpty()) continue;
      b.expandByScalar(pad);
      const s = b.getSize(new THREE.Vector3()), mn = b.min, L = Math.min(s.x, s.y, s.z) * 0.3 + pad;
      const name = `${tag}:${id}`;
      let line = this.brackets.getObjectByName(name) as THREE.LineSegments | undefined;
      if (!line) {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(8 * 6 * 3), 3));
        line = new THREE.LineSegments(g, mat);
        line.name = name;
        line.renderOrder = 20;
        line.frustumCulled = false;
        this.brackets.add(line);
      }
      const a = line.geometry.attributes.position as THREE.BufferAttribute;
      let k = 0;
      for (let i = 0; i < 8; i++) {
        const cx = i & 1 ? b.max.x : mn.x, cy = i & 2 ? b.max.y : mn.y, cz = i & 4 ? b.max.z : mn.z;
        const sx = i & 1 ? -1 : 1, sy = i & 2 ? -1 : 1, sz = i & 4 ? -1 : 1;
        for (const [dx, dy, dz] of [[sx * L, 0, 0], [0, sy * L, 0], [0, 0, sz * L]]) {
          a.setXYZ(k++, cx, cy, cz);
          a.setXYZ(k++, cx + dx, cy + dy, cz + dz);
        }
      }
      a.needsUpdate = true;
      used.add(line);
    }
    for (const o of [...this.brackets.children]) if (o.name.startsWith(`${tag}:`) && !used.has(o)) {
      this.brackets.remove(o);
      (o as THREE.LineSegments).geometry.dispose();
    }
  }

  /** Overall dimension lines of the selected part (or the whole assembly), updated in place. */
  private updateMeasure(id: string | null) {
    const model = this.models.get(this.current!)!;
    const target = id ? model.parts.get(id) : model.root;
    if (!target) return [];
    const b = new THREE.Box3().setFromObject(target);
    if (b.isEmpty()) return [];
    const s = b.getSize(new THREE.Vector3());
    const off = Math.max(s.x, s.y, s.z) * 0.08 + 0.01;
    const lines: [THREE.Vector3, THREE.Vector3][] = [
      [new THREE.Vector3(b.min.x, b.min.y, b.max.z + off), new THREE.Vector3(b.max.x, b.min.y, b.max.z + off)],
      [new THREE.Vector3(b.max.x + off, b.min.y, b.max.z), new THREE.Vector3(b.max.x + off, b.max.y, b.max.z)],
      [new THREE.Vector3(b.max.x + off, b.min.y, b.min.z), new THREE.Vector3(b.max.x + off, b.min.y, b.max.z)],
    ];
    let line = this.measureGroup.children[0] as THREE.LineSegments | undefined;
    if (!line) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(18 * 3), 3));
      line = new THREE.LineSegments(g, this.measureMat);
      line.renderOrder = 21;
      line.frustumCulled = false;
      this.measureGroup.add(line);
    }
    const a = line.geometry.attributes.position as THREE.BufferAttribute;
    const tick = off * 0.4;
    let k = 0;
    for (const [p0, p1] of lines) {
      a.setXYZ(k++, p0.x, p0.y, p0.z);
      a.setXYZ(k++, p1.x, p1.y, p1.z);
      const n = p1.clone().sub(p0).normalize(), t = Math.abs(n.y) > 0.5 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      for (const e of [p0, p1]) {
        a.setXYZ(k++, e.x - t.x * tick, e.y - t.y * tick, e.z - t.z * tick);
        a.setXYZ(k++, e.x + t.x * tick, e.y + t.y * tick, e.z + t.z * tick);
      }
    }
    a.needsUpdate = true;
    const fmt = (v: number) => `${(v * 1000).toFixed(v < 0.01 ? 1 : 0)} mm`;
    return lines.map(([p0, p1], i) => ({ p: p0.clone().add(p1).multiplyScalar(0.5), text: `${["W", "H", "D"][i]} ${fmt(p0.distanceTo(p1))}` }));
  }

  pick(ndc: THREE.Vector2): string | null {
    if (!this.current) return null;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const model = this.models.get(this.current)!;
    const hits = ray.intersectObject(model.root, true);
    for (const h of hits) {
      if (!h.object.visible) continue;
      if (this.cutState && h.point.x > this.cut.constant) continue;
      const id = h.object.userData.component as string | undefined;
      if (id) return id;
    }
    return null;
  }

  draw(gl: THREE.WebGLRenderer, rect: Rect, info: FrameInfo, raw: unknown) {
    const p = raw as HardwareParams;
    this.show(p.assembly);
    if (!this.current) return;
    const list = this.parts.get(this.current)!;
    const model = this.models.get(this.current)!;
    // Selection set: the selected part and its sub-parts.
    const sel = p.selected && model.parts.has(p.selected) ? new Set([p.selected, ...descendants(p.selected)]) : null;
    // Explode, sequence and lift.
    const kf = 1 - Math.exp(-info.dt / 0.18);
    for (const part of list) {
      let e = p.explode;
      if (p.sequence !== null) e = Math.max(e, Math.max(0, Math.min(1, p.sequence - part.order)));
      let dist = e * part.rank * model.explodeScale;
      if (sel?.has(part.id) && p.selected === part.id && !p.isolate) dist += model.explodeScale * 0.35 * (p.explode > 0.05 ? 0.4 : 1);
      const goal = part.dir.clone().multiplyScalar(dist);
      part.offset.lerp(goal, kf);
      part.holder.position.copy(part.home).add(part.offset);
      const vis = !p.isolate || !sel || sel.has(part.id);
      if (part.holder.children[0]) part.holder.children[0].visible = vis;
    }
    // X-ray and cutaway materials change only on toggles.
    const xkey = p.xray ? `x:${p.selected}` : "";
    if (xkey !== (this.xrayState ? `x:${this.lastSel}` : "")) {
      this.setXray(p.xray, sel ?? new Set());
      this.xrayState = p.xray;
      this.lastSel = p.selected;
    }
    if (p.cutaway !== this.cutState) {
      this.setCut(p.cutaway);
      this.cutState = p.cutaway;
    }
    // Brackets: selection (blue, breathing) and failure-mode parts (amber); dimension lines.
    model.root.updateMatrixWorld(true);
    const fails = p.failure ? list.filter((x) => x.id !== p.selected && componentById(x.id)?.failure?.length && x.holder.children[0]?.visible).map((x) => x.id) : [];
    this.updateBrackets(sel && p.selected ? [p.selected] : [], this.bracketMat, model.radius * 0.015, "sel");
    this.updateBrackets(fails, this.failMat, model.radius * 0.01, "fail");
    this.bracketMat.opacity = 0.55 + 0.45 * Math.sin(info.time * 3.2) ** 2;
    const measurePts = p.measure ? this.updateMeasure(p.selected) : [];
    this.measureGroup.visible = p.measure;
    if (this.optical) {
      this.optical.visible = p.optical;
      this.opticalMat.uniforms.uTime.value = info.time;
    }
    // Camera.
    const c = this.camera, pose = p.pose;
    const dir = sph(pose.az, pose.el, "yup");
    const tgt = new THREE.Vector3(...pose.target).add(this.centre);
    c.position.set(tgt.x + dir[0] * pose.dist, tgt.y + dir[1] * pose.dist, tgt.z + dir[2] * pose.dist);
    c.lookAt(tgt);
    c.fov = pose.fov;
    c.aspect = rect.w / Math.max(1, rect.h);
    c.near = Math.max(0.005, pose.dist * 0.01);
    c.far = pose.dist * 40 + 20;
    c.updateProjectionMatrix();
    c.updateMatrixWorld(true);
    // Labels for the DOM overlay (CSS px).
    const cssW = rect.w / info.dpr, cssH = rect.h / info.dpr;
    this.labels = measurePts.map((m, i) => {
      const v = m.p.clone().project(c);
      return { id: `m${i}`, text: m.text, x: ((v.x + 1) / 2) * cssW, y: ((1 - v.y) / 2) * cssH, kind: "measure" as const };
    });
    if (p.selected && model.parts.has(p.selected)) {
      const h = model.parts.get(p.selected)!;
      const b = new THREE.Box3().setFromObject(h);
      if (!b.isEmpty()) {
        const v = new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2).project(c);
        if (v.z < 1) this.labels.push({ id: "sel", text: componentById(p.selected)?.name ?? p.selected, x: ((v.x + 1) / 2) * cssW, y: ((1 - v.y) / 2) * cssH, kind: "part" });
      }
    }
    gl.toneMappingExposure = 1.0;
    gl.shadowMap.needsUpdate = true;
    gl.render(this.scene, c);
  }
  private lastSel: string | null = null;

  dispose() {
    this.envRT.dispose();
    this.pmrem.dispose();
    for (const m of this.models.values()) m.root.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  }
}
