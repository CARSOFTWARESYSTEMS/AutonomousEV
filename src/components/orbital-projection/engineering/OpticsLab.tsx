"use client";
// Optics lab: three working instruments on the same functions the tests verify — keystone and its
// homography correction, the EVA cylinder layout with edge blending, and window parallax.
import { useMemo, useState } from "react";
import { blendSum, blendWeight, keystoneCorrection, keystoneRatio, parallaxMargin, projectedCorners, screenLuminance, segmentCentre, segmentThrow, totalArc, type CylinderLayout } from "@/lib/orbital-projection/optics/optics";
import { windowFov } from "@/lib/orbital-projection/engine/viewports";
import styles from "../op.module.css";

function Slider({ label, value, unit, min, max, step, onChange, digits = 1 }: { label: string; value: number; unit: string; min: number; max: number; step: number; onChange: (v: number) => void; digits?: number }) {
  return (
    <label className={styles.field}>
      <span className={styles.fieldHead}>
        <span>{label}</span>
        <span className={`${styles.fieldVal} ${styles.num}`}>
          {value.toFixed(digits)}
          {unit}
        </span>
      </span>
      <input className={styles.range} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export function OpticsLab() {
  return (
    <div className={styles.docPane}>
      <div className={styles.docInner}>
        <div className={styles.docGrid} style={{ gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))" }}>
          <Keystone />
          <Cylinder />
          <Parallax />
        </div>
      </div>
    </div>
  );
}

function Keystone() {
  const [pitch, setPitch] = useState(12);
  const [yaw, setYaw] = useState(0);
  const [shift, setShift] = useState(0);
  const [tr, setTr] = useState(1.2);
  const [correct, setCorrect] = useState(true);
  const d = 4;
  const q = projectedCorners({ distance: d, throwRatio: tr, aspect: 16 / 10, yawDeg: yaw, pitchDeg: pitch, shiftV: shift, shiftH: 0 });
  const k = keystoneCorrection(q, 16 / 10);
  const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const s = Math.min(300 / (maxX - minX), 170 / (maxY - minY));
  const tx = (x: number) => 160 + (x - (minX + maxX) / 2) * s, ty = (y: number) => 100 - (y - (minY + maxY) / 2) * s;
  const poly = (pts: [number, number][]) => pts.map((p) => `${tx(p[0])},${ty(p[1])}`).join(" ");
  return (
    <section className={styles.card}>
      <div className={styles.eyebrow}>Experiment 11 · Calibration</div>
      <h3 className={styles.cardTitle}>Keystone and its correction</h3>
      <svg viewBox="0 0 320 200" className={styles.plot} role="img" aria-label="Projected image on a flat screen and the corrected rectangle">
        <polygon points={poly(q)} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth={1.2} />
        {correct && <polygon points={poly(k.rect)} fill="none" stroke="currentColor" strokeWidth={1.4} strokeDasharray="4 3" />}
        {q.map((p, i) => (
          <circle key={i} cx={tx(p[0])} cy={ty(p[1])} r={2.5} fill="var(--accent)" />
        ))}
      </svg>
      <div className={styles.instrRow} style={{ marginTop: 10 }}>
        <Slider label="Projector pitch" value={pitch} unit="°" min={-25} max={25} step={0.5} onChange={setPitch} />
        <Slider label="Projector yaw" value={yaw} unit="°" min={-25} max={25} step={0.5} onChange={setYaw} />
        <Slider label="Vertical lens shift" value={shift} unit="" min={-0.5} max={0.5} step={0.01} onChange={setShift} digits={2} />
        <Slider label="Throw ratio" value={tr} unit=" : 1" min={0.6} max={2.5} step={0.05} onChange={setTr} digits={2} />
        <label className={styles.treeItem}>
          <input type="checkbox" checked={correct} onChange={() => setCorrect(!correct)} /> Show the corrected 16:10 image (homography pre-warp)
        </label>
        <dl className={styles.kv}>
          <dt>Keystone (top ÷ bottom)</dt>
          <dd>{keystoneRatio(q).toFixed(3)}</dd>
          <dt>Image kept after correction</dt>
          <dd>{(k.usedFraction * 100).toFixed(1)} %</dd>
        </dl>
        <p className={styles.note}>Tilting the projector keystones the image; lens shift moves it without distortion. Correction pre-warps the image with the homography that maps the keystoned quad back to a rectangle, at the cost of pixels.</p>
      </div>
    </section>
  );
}

function Cylinder() {
  const [radius, setRadius] = useState(4);
  const [seg, setSeg] = useState(58);
  const [overlap, setOverlap] = useState(9);
  const [behind, setBehind] = useState(1.6);
  const [lumens, setLumens] = useState(20000);
  const [gammaOk, setGammaOk] = useState(true);
  const c: CylinderLayout = useMemo(() => ({ radius, height: 2.4, projectors: 3, segmentDeg: seg, overlapDeg: overlap }), [radius, seg, overlap]);
  const t = segmentThrow(c, behind);
  const L = screenLuminance(lumens, t.chord * t.imageHeight, 1);
  const arc = totalArc(c);
  const N = 160;
  const sums = Array.from({ length: N + 1 }, (_, i) => blendSum(c, -arc / 2 + (i / N) * arc, 2.2, 1, gammaOk ? 2.2 : 1));
  const dev = Math.max(...sums.map((x) => Math.abs(x - 1)));
  const S = 26; // px per m in the top view
  const cx = 160, cy = 30;
  const pt = (az: number, r: number) => [cx + Math.sin((az * Math.PI) / 180) * r * S, cy + Math.cos((az * Math.PI) / 180) * r * S];
  const arcPath = (a0: number, a1: number, r: number) => {
    const n = 32;
    return Array.from({ length: n + 1 }, (_, i) => pt(a0 + ((a1 - a0) * i) / n, r).join(",")).join(" ");
  };
  return (
    <section className={styles.card}>
      <div className={styles.eyebrow}>Experiments 10 and 12 · Projection geometry and blending</div>
      <h3 className={styles.cardTitle}>EVA cylinder: three projectors</h3>
      <svg viewBox="0 0 320 150" className={styles.plot} role="img" aria-label="Top view of the cylindrical screen with three projector segments">
        {[0, 1, 2].map((k) => {
          const ctr = segmentCentre(c, k);
          const col = ["#78a9d6", "#9b8cd6", "#6cc4c0"][k];
          const [px, py] = [cx + (k - 1) * 1.4 * S * 0.6, cy - behind * S * 0.4];
          const [ax, ay] = pt(ctr - seg / 2, radius), [bx, by] = pt(ctr + seg / 2, radius);
          return (
            <g key={k}>
              <polygon points={`${px},${py} ${ax},${ay} ${bx},${by}`} fill={col} fillOpacity={0.08} stroke={col} strokeOpacity={0.5} />
              <polyline points={arcPath(ctr - seg / 2, ctr + seg / 2, radius + 0.08 * (k - 1))} fill="none" stroke={col} strokeWidth={2.4} />
              <rect x={px - 5} y={py - 4} width={10} height={8} rx={2} fill={col} />
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r={3} fill="currentColor" />
        <text x={cx + 6} y={cy - 4} className={styles.svgNote}>
          eye point
        </text>
      </svg>
      <svg viewBox="0 0 320 70" className={styles.plot} style={{ marginTop: 6 }} role="img" aria-label="Summed light across the arc">
        <line x1="0" y1="35" x2="320" y2="35" stroke="currentColor" strokeOpacity="0.25" strokeDasharray="3 3" />
        {[0, 1, 2].map((k) => (
          <polyline
            key={k}
            fill="none"
            stroke={["#78a9d6", "#9b8cd6", "#6cc4c0"][k]}
            strokeOpacity={0.55}
            points={Array.from({ length: N + 1 }, (_, i) => {
              const az = -arc / 2 + (i / N) * arc;
              return `${(i / N) * 320},${70 - Math.pow(blendWeight(c, k, az, gammaOk ? 2.2 : 1), 2.2) * 35}`;
            }).join(" ")}
          />
        ))}
        <polyline fill="none" stroke="currentColor" strokeWidth={1.6} points={sums.map((v, i) => `${(i / N) * 320},${70 - Math.min(2, v) * 35}`).join(" ")} />
      </svg>
      <div className={styles.instrRow} style={{ marginTop: 10 }}>
        <Slider label="Screen radius" value={radius} unit=" m" min={2.5} max={6} step={0.1} onChange={setRadius} />
        <Slider label="Segment per projector" value={seg} unit="°" min={40} max={70} step={1} onChange={setSeg} digits={0} />
        <Slider label="Overlap" value={overlap} unit="°" min={2} max={16} step={0.5} onChange={setOverlap} />
        <Slider label="Projectors behind the eye point" value={behind} unit=" m" min={0} max={3} step={0.1} onChange={setBehind} />
        <Slider label="Projector output" value={lumens} unit=" lm" min={5000} max={30000} step={500} onChange={setLumens} digits={0} />
        <label className={styles.treeItem}>
          <input type="checkbox" checked={gammaOk} onChange={() => setGammaOk(!gammaOk)} /> Blend ramps corrected for display gamma (2.2)
        </label>
        <dl className={styles.kv}>
          <dt>Arc covered</dt>
          <dd>{arc.toFixed(1)}°</dd>
          <dt>Chord · throw distance</dt>
          <dd>
            {t.chord.toFixed(2)} m · {t.distance.toFixed(2)} m
          </dd>
          <dt>Throw ratio needed</dt>
          <dd>{t.throwRatio.toFixed(2)} : 1</dd>
          <dt>Luminance (gain 1)</dt>
          <dd>{L.toFixed(0)} cd/m²</dd>
          <dt>Blend uniformity (worst)</dt>
          <dd>{(dev * 100).toFixed(1)} %</dd>
        </dl>
      </div>
    </section>
  );
}

function Parallax() {
  const [D, setD] = useState(508);
  const [eye, setEye] = useState(400);
  const [gap, setGap] = useState(160);
  const [head, setHead] = useState(100);
  const fov = windowFov(D / 1000, eye / 1000);
  const margin = parallaxMargin(head / 1000, eye / 1000, gap / 1000) * 1000;
  // Rays from an eye displaced ±head through the aperture edges, continued to the display plane.
  const need = D + ((D + 2 * head) * gap) / eye;
  return (
    <section className={styles.card}>
      <div className={styles.eyebrow}>Module viewports</div>
      <h3 className={styles.cardTitle}>Window, eye and display</h3>
      <svg viewBox="0 0 320 120" className={styles.plot} role="img" aria-label="Side view of the eye, the window and the display behind it">
        <line x1={250} y1={60 - D / 10} x2={250} y2={60 - D / 20} stroke="currentColor" strokeWidth={3} />
        <line x1={250} y1={60 + D / 20} x2={250} y2={60 + D / 10} stroke="currentColor" strokeWidth={3} />
        <line x1={250 + gap / 10} y1={60 - need / 20} x2={250 + gap / 10} y2={60 + need / 20} stroke="var(--accent)" strokeWidth={4} />
        <circle cx={250 - eye / 10} cy={60 - head / 20} r={4} fill="currentColor" />
        <line x1={250 - eye / 10} y1={60 - head / 20} x2={250 + gap / 10} y2={60 - head / 20 + ((D / 20 + head / 20) * (eye + gap)) / eye} stroke="currentColor" strokeOpacity={0.4} />
        <line x1={250 - eye / 10} y1={60 - head / 20} x2={250 + gap / 10} y2={60 - head / 20 - ((D / 20 - head / 20) * (eye + gap)) / eye} stroke="currentColor" strokeOpacity={0.4} />
      </svg>
      <div className={styles.instrRow} style={{ marginTop: 10 }}>
        <Slider label="Window clear diameter" value={D} unit=" mm" min={250} max={800} step={2} onChange={setD} digits={0} />
        <Slider label="Eye to window" value={eye} unit=" mm" min={200} max={900} step={10} onChange={setEye} digits={0} />
        <Slider label="Window to display" value={gap} unit=" mm" min={20} max={400} step={5} onChange={setGap} digits={0} />
        <Slider label="Head movement" value={head} unit=" mm" min={0} max={250} step={5} onChange={setHead} digits={0} />
        <dl className={styles.kv}>
          <dt>Field of view through the window</dt>
          <dd>{fov.toFixed(1)}°</dd>
          <dt>Image shift on the display</dt>
          <dd>{margin.toFixed(0)} mm</dd>
          <dt>Display height needed</dt>
          <dd>{need.toFixed(0)} mm</dd>
        </dl>
        <p className={styles.note}>A flat display behind a window looks right from one eye point only; moving the head shifts what the window frames. Head tracking with an off-axis frustum would correct it — modelled here, not implemented on the displays.</p>
      </div>
    </section>
  );
}
