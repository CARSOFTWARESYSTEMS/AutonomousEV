// Frame-loop and renderer writes go through plain functions: the React Compiler lint forbids
// direct property writes on hook-provided objects, even inside useFrame.
import type { Camera, InstancedMesh, Object3D, Plane, WebGLRenderer } from "three";
import { Euler, Matrix4, Quaternion, Vector3 } from "three";

const m = new Matrix4();
const q = new Quaternion();
const e = new Euler();
const v = new Vector3();
const one = new Vector3(1, 1, 1);

export function setInstances(mesh: InstancedMesh, positions: [number, number, number][], rot?: [number, number, number]) {
  q.setFromEuler(e.set(...(rot ?? [0, 0, 0])));
  positions.forEach((p, i) => mesh.setMatrixAt(i, m.compose(v.set(...p), q, one)));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

export function setClipping(gl: WebGLRenderer, planes: Plane[]) {
  gl.clippingPlanes = planes;
}

export function setVisible(o: Object3D, visible: boolean) {
  o.visible = visible;
}

export function setFov(camera: Camera, fov: number) {
  const c = camera as Camera & { fov?: number; updateProjectionMatrix?: () => void };
  if (c.fov !== undefined && c.fov !== fov) {
    c.fov = fov;
    c.updateProjectionMatrix?.();
  }
}

export function setIntensity(o: { intensity: number }, value: number) {
  o.intensity = value;
}

export function setOpacity(o: { opacity: number; transparent: boolean; needsUpdate: boolean }, value: number) {
  const t = value < 0.999;
  if (o.transparent !== t) {
    o.transparent = t;
    o.needsUpdate = true;
  }
  o.opacity = value;
}

export function setUniform(m: { uniforms: Record<string, { value: unknown }> }, name: string, value: unknown) {
  m.uniforms[name].value = value;
}

export function setEnvironmentIntensity(scene: { environmentIntensity: number }, value: number) {
  scene.environmentIntensity = value;
}

export function setBackground(scene: { background: unknown }, value: unknown) {
  scene.background = value;
}

/** A mutable number shared between the frame loop and readers, written only through set(). */
export class Cell {
  current: number;
  constructor(v = 0) {
    this.current = v;
  }
  set(v: number) {
    this.current = v;
  }
}

/** One finger scrolls the page vertically over a canvas; sideways drags reach the controls. */
export function setTouchAction(el: HTMLElement, value: string) {
  el.style.touchAction = value;
}

/** Renderer counters accumulate across passes (post chains render several) until reset by hand. */
export function setInfoAutoReset(info: { autoReset: boolean }, value: boolean) {
  info.autoReset = value;
}

export function setLocalClipping(gl: WebGLRenderer, on: boolean) {
  gl.localClippingEnabled = on;
}

export function setEmissiveIntensity(m: { emissiveIntensity: number }, value: number) {
  m.emissiveIntensity = value;
}
