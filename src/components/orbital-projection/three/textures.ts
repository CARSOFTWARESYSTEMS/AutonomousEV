// Earth imagery: a usable 2k set loads first, then the 4k global and the regional (India, 1.2 km/px)
// imagery stream in for High and Ultra. NASA imagery; see the reference registry for provenance.
import * as THREE from "three";
import type { Quality } from "./quality";
import { QUALITY } from "./quality";

export const EARTH_BASE = "/space/human-spaceflight/orbital-projection/earth";

export interface EarthTextures {
  day: THREE.Texture;
  night: THREE.Texture;
  region: THREE.Texture;
  regionNight: THREE.Texture;
  /** Resolution of the global day image currently bound. */
  dayWidth: number;
}

function placeholder(c: [number, number, number]) {
  const t = new THREE.DataTexture(new Uint8Array([c[0], c[1], c[2], 255]), 1, 1);
  t.needsUpdate = true;
  return t;
}

function load(loader: THREE.TextureLoader, url: string, anisotropy: number): Promise<THREE.Texture> {
  return new Promise((resolve, reject) =>
    loader.load(
      url,
      (t) => {
        t.colorSpace = THREE.NoColorSpace; // decoded by hand in the shader
        t.anisotropy = anisotropy;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.generateMipmaps = true;
        resolve(t);
      },
      undefined,
      reject,
    ),
  );
}

export function initialTextures(): EarthTextures {
  return { day: placeholder([22, 40, 70]), night: placeholder([0, 0, 0]), region: placeholder([22, 40, 70]), regionNight: placeholder([0, 0, 0]), dayWidth: 1 };
}

/** Streams textures in, calling back after each improvement. */
export async function streamTextures(quality: Quality, anisotropy: number, update: (t: EarthTextures) => void, signal: { cancelled: boolean }) {
  const loader = new THREE.TextureLoader();
  const t = initialTextures();
  const [day2, night] = await Promise.all([load(loader, `${EARTH_BASE}/earth-day-viirs-2k.webp`, anisotropy), load(loader, `${EARTH_BASE}/earth-night-2k.webp`, anisotropy)]);
  if (signal.cancelled) return;
  t.day = day2;
  t.night = night;
  t.dayWidth = 2048;
  update({ ...t });
  const q = QUALITY[quality];
  if (q.earth === "4k") {
    const day4 = await load(loader, `${EARTH_BASE}/earth-day-viirs-4k.webp`, anisotropy);
    if (signal.cancelled) return;
    t.day = day4;
    t.dayWidth = 4096;
    update({ ...t });
  }
  if (q.region) {
    const [reg, regN] = await Promise.all([load(loader, `${EARTH_BASE}/earth-region-viirs-${quality === "ultra" ? "4k" : "2k"}.webp`, anisotropy), load(loader, `${EARTH_BASE}/earth-region-night.webp`, anisotropy)]);
    if (signal.cancelled) return;
    for (const x of [reg, regN]) x.wrapS = x.wrapT = THREE.ClampToEdgeWrapping;
    t.region = reg;
    t.regionNight = regN;
    update({ ...t });
  }
}
