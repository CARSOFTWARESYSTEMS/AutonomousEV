// EnvRenderer: draws the orbital environment (stars, Earth, atmosphere, Sun) for one camera, from the
// mission state. Camera-relative ECI kilometres throughout.
import * as THREE from "three";
import { R_EARTH, R_SUN } from "@/lib/orbital-projection/engine/constants";
import { qconj, qrot, sub, norm, type Quat, type Vec3 } from "@/lib/orbital-projection/engine/math";
import { illumination } from "@/lib/orbital-projection/engine/illumination";
import type { Derived } from "@/lib/orbital-projection/engine/mission";
import { EARTH_VERTEX, earthFragment } from "./earthShader";
import { transmittanceTexture } from "./transmittance";
import { buildStarGeometry, starMaterial } from "./stars";
import type { EarthTextures } from "../textures";
import { QUALITY, type Quality } from "../quality";

export interface EnvCamera {
  /** Camera position, ECI km (absolute, Earth-centred). */
  position: Vec3;
  /** q_ECI_CAM. */
  q: Quat;
  projection: THREE.Matrix4;
}

const REGION = new THREE.Vector4(50, -5, 95, 40);

export class EnvRenderer {
  readonly scene = new THREE.Scene();
  readonly overlay = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(50, 1, 0.001, 10);
  private quad: THREE.Mesh;
  private stars: THREE.Points;
  readonly earth: THREE.ShaderMaterial;
  readonly starMat: THREE.ShaderMaterial;
  /** Camera used for overlays: km, camera-relative, large far plane. */
  readonly overlayCamera = new THREE.PerspectiveCamera(50, 1, 1, 2e6);

  constructor(private tex: EarthTextures, quality: Quality) {
    const q = QUALITY[quality];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.earth = new THREE.ShaderMaterial({
      vertexShader: EARTH_VERTEX,
      fragmentShader: earthFragment(q.atmosphereSteps),
      uniforms: {
        uInvProj: { value: new THREE.Matrix4() },
        uCamToEci: { value: new THREE.Matrix3() },
        uEarthCentre: { value: new THREE.Vector3() },
        uEciToEcef: { value: new THREE.Matrix3() },
        uSun: { value: new THREE.Vector3(1, 0, 0) },
        uSunCos: { value: Math.cos(0.00465) },
        uSunFraction: { value: 1 },
        uNightGain: { value: 0.006 },
        uDay: { value: tex.day },
        uNight: { value: tex.night },
        uRegion: { value: tex.region },
        uRegionNight: { value: tex.regionNight },
        uRegionBox: { value: REGION },
        uRegionOn: { value: q.region ? 1 : 0 },
        uGlare: { value: 1 },
        uTransLut: { value: transmittanceTexture() },
      },
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.quad = new THREE.Mesh(g, this.earth);
    this.quad.frustumCulled = false;
    this.quad.renderOrder = 2;
    this.starMat = starMaterial();
    this.stars = new THREE.Points(buildStarGeometry(q.stars), this.starMat);
    this.stars.frustumCulled = false;
    this.stars.renderOrder = 1;
    this.scene.add(this.stars, this.quad);
    this.scene.matrixAutoUpdate = false;
  }

  setTextures(t: EarthTextures) {
    this.tex = t;
    const u = this.earth.uniforms;
    u.uDay.value = t.day;
    u.uNight.value = t.night;
    u.uRegion.value = t.region;
    u.uRegionNight.value = t.regionNight;
  }
  setRegion(on: boolean) {
    this.earth.uniforms.uRegionOn.value = on ? 1 : 0;
  }

  private m4 = new THREE.Matrix4();
  private qt = new THREE.Quaternion();

  /** Prepare uniforms and cameras for a view. `exposure` scales the stars; the tone-mapping exposure is set by the caller. */
  prepare(d: Derived, cam: EnvCamera, exposure: number, pixelRatio: number) {
    const u = this.earth.uniforms;
    u.uInvProj.value.copy(cam.projection).invert();
    this.qt.set(cam.q[0], cam.q[1], cam.q[2], cam.q[3]);
    this.m4.makeRotationFromQuaternion(this.qt);
    u.uCamToEci.value.setFromMatrix4(this.m4);
    const c = sub([0, 0, 0], cam.position);
    u.uEarthCentre.value.set(c[0], c[1], c[2]);
    const g = d.gmst, cg = Math.cos(g), sg = Math.sin(g);
    // ECEF = Rz(−θ)·ECI, row-major set().
    u.uEciToEcef.value.set(cg, sg, 0, -sg, cg, 0, 0, 0, 1);
    u.uSun.value.set(d.sun[0], d.sun[1], d.sun[2]);
    const sunDist = d.sunDistanceKm;
    u.uSunCos.value = Math.cos(Math.asin(R_SUN / sunDist));
    const nearSpacecraft = norm(sub(cam.position, d.r)) < 1;
    u.uSunFraction.value = nearSpacecraft ? d.light.fraction : illumination(cam.position, d.sun, sunDist).fraction;
    // Stars and overlays share the camera's orientation; stars sit on a unit sphere.
    this.camera.projectionMatrix.copy(cam.projection);
    this.camera.projectionMatrixInverse.copy(cam.projection).invert();
    this.camera.quaternion.copy(this.qt);
    this.camera.position.set(0, 0, 0);
    this.camera.updateMatrixWorld(true);
    this.starMat.uniforms.uExposure.value = exposure;
    this.starMat.uniforms.uPixel.value = pixelRatio;
    this.overlayCamera.projectionMatrix.copy(cam.projection);
    this.overlayCamera.projectionMatrixInverse.copy(cam.projection).invert();
    this.overlayCamera.quaternion.copy(this.qt);
    this.overlayCamera.position.set(0, 0, 0);
    this.overlayCamera.updateMatrixWorld(true);
    this.overlay.position.set(-cam.position[0], -cam.position[1], -cam.position[2]);
    this.overlay.updateMatrixWorld(true);
  }

  /** Earth, atmosphere and stars. The overlay scene is drawn by its owner, only for views that ask for it. */
  render(gl: THREE.WebGLRenderer) {
    gl.render(this.scene, this.camera);
  }

  dispose() {
    (this.earth.uniforms.uTransLut.value as THREE.Texture).dispose();
    this.earth.dispose();
    this.starMat.dispose();
    this.stars.geometry.dispose();
    this.quad.geometry.dispose();
  }
}

/** Where a body-frame direction points in ECI for this state. */
export const bodyToEci = (d: Derived, v: Vec3) => qrot(d.qEciBody, v);
export const eciToBody = (d: Derived, v: Vec3) => qrot(qconj(d.qEciBody), v);
export const EARTH_RADIUS_KM = R_EARTH;
