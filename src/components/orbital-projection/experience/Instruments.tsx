"use client";
// Scene instruments: small, real controls on the shared engine. Each one sends the same commands Mission
// Control sends, so what a visitor changes here is what Operate shows.
import { useState } from "react";
import { ArrowRight, ExternalLink, RotateCcw } from "lucide-react";
import { MU_EARTH, R_EARTH } from "@/lib/orbital-projection/engine/constants";
import { eclipseFraction, betaStar } from "@/lib/orbital-projection/engine/illumination";
import { attitudeOf, eclipseSummary } from "@/lib/orbital-projection/engine/mission";
import { circularSpeed, period } from "@/lib/orbital-projection/engine/orbit";
import { RATES } from "@/lib/orbital-projection/engine/engine";
import { EVA_POINTS, WINDOWS } from "@/lib/orbital-projection/engine/station";
import { windowFov, type ProfileId } from "@/lib/orbital-projection/engine/viewports";
import { ASSEMBLIES } from "@/lib/orbital-projection/hardware/registry";
import { FAULT_PRESETS } from "@/lib/orbital-projection/hardware/connectivity";
import { blendSum, pixelsPerDegree, screenLuminance, segmentThrow, totalArc } from "@/lib/orbital-projection/optics/optics";
import type { Director } from "../director";
import { useRuntimeVersion } from "../hooks";
import type { Runtime } from "../runtime";
import { useUi } from "../store";
import { EVA_SCREEN } from "../three/facility/FacilityStage";
import { clientSummary, fmtT, nextTransition } from "../ui/live";
import { ProfileView } from "../ui/ProfileView";
import { openDisplay } from "../operate/launch";
import type { Instrument as Kind, Scene } from "./scenes";
import styles from "../op.module.css";

export function Instrument({ kind, scene, rt, director }: { kind: Kind; scene: Scene; rt: Runtime; director: Director }) {
  useRuntimeVersion(rt);
  switch (kind) {
    case "time":
      return <TimeInstr rt={rt} />;
    case "orbit":
      return <OrbitInstr rt={rt} />;
    case "beta":
      return <BetaInstr rt={rt} />;
    case "views":
      return <ViewsInstr director={director} scene={scene} />;
    case "attitude":
      return <AttitudeInstr rt={rt} />;
    case "facility":
      return <FacilityInstr director={director} />;
    case "hardware":
      return <HardwareInstr director={director} scene={scene} />;
    case "optics":
      return <OpticsInstr />;
    case "calibration":
      return <CalibrationInstr rt={rt} director={director} />;
    case "sync":
      return <SyncInstr rt={rt} />;
    case "eva":
      return <EvaInstr director={director} />;
    case "fault":
      return <FaultInstr rt={rt} />;
    case "verify":
      return <VerifyInstr rt={rt} scene={scene} />;
    case "launch":
      return <LaunchInstr />;
    default:
      return null;
  }
}

function Head({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className={styles.panelHead}>
      <span className={styles.panelTitle}>{title}</span>
      {sub && <span className={styles.note}>{sub}</span>}
    </div>
  );
}

function Slider({ label, value, unit, min, max, step, onChange, fmt }: { label: string; value: number; unit: string; min: number; max: number; step: number; onChange: (v: number) => void; fmt?: (v: number) => string }) {
  return (
    <label className={styles.field}>
      <span className={styles.fieldHead}>
        <span>{label}</span>
        <span className={`${styles.fieldVal} ${styles.num}`}>
          {fmt ? fmt(value) : value}
          {unit}
        </span>
      </span>
      <input className={styles.range} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

// ───────────────────────── time
function TimeInstr({ rt }: { rt: Runtime }) {
  const e = rt.engine, c = e.clock;
  const n = nextTransition(rt);
  return (
    <>
      <Head title="Mission time" sub={`${c.rate}× real time`} />
      <div className={styles.panelBody}>
        <div className={styles.instrRow}>
          <div className={styles.seg} role="group" aria-label="Time rate">
            {RATES.map((r) => (
              <button key={r} type="button" aria-pressed={c.rate === r} onClick={() => e.apply({ type: "rate", rate: r })}>
                {r}×
              </button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => e.apply({ type: c.running ? "pause" : "play" })}>
              {c.running ? "Pause" : "Run"}
            </button>
            {n && (
              <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => e.apply({ type: "seek", met: rt.d.met + n.inS - 45 })}>
                Jump to {n.kind === "entry" ? "sunset" : "sunrise"}
              </button>
            )}
          </div>
          <Slider label="Scrub this orbit" value={Math.round(rt.d.met % rt.d.periodS)} unit=" s" min={0} max={Math.round(rt.d.periodS)} step={1} fmt={(v) => fmtT(v)} onChange={(v) => e.apply({ type: "seek", met: rt.d.met - (rt.d.met % rt.d.periodS) + v })} />
          <p className={styles.note}>{n ? `${n.kind === "entry" ? "Eclipse entry" : "Eclipse exit"} in ${fmtT(n.inS)} of mission time.` : "No eclipse on this orbit at the current beta angle."}</p>
        </div>
      </div>
    </>
  );
}

// ───────────────────────── orbit
function OrbitInstr({ rt }: { rt: Runtime }) {
  const o = rt.engine.config.orbit;
  const set = (p: Partial<typeof o>) => rt.engine.apply({ type: "orbit", orbit: p });
  const a = R_EARTH + o.altitudeKm;
  return (
    <>
      <Head title="Orbit" sub="Circular, two-body" />
      <div className={styles.panelBody}>
        <div className={styles.instrRow}>
          <Slider label="Altitude" value={o.altitudeKm} unit=" km" min={200} max={1200} step={10} onChange={(v) => set({ altitudeKm: v })} />
          <Slider label="Inclination" value={o.inclinationDeg} unit="°" min={0} max={98} step={0.1} onChange={(v) => set({ inclinationDeg: v })} />
          <Slider label="Phase" value={Math.round(o.phaseDeg)} unit="°" min={0} max={359} step={1} onChange={(v) => set({ phaseDeg: v })} />
          <div className={styles.formula}>
            T = 2π√(a³/μ) = {(period(o) / 60).toFixed(2)} min
            <br />v = √(μ/a) = {circularSpeed(o).toFixed(3)} km/s
            <br />a = R⊕ + h = {a.toFixed(0)} km, μ = {MU_EARTH.toFixed(1)} km³/s²
          </div>
          <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => set({ altitudeKm: 400, inclinationDeg: 51.6 })}>
            <RotateCcw size={13} /> Reference: 400 km, 51.6°
          </button>
        </div>
      </div>
    </>
  );
}

// ───────────────────────── beta
function BetaInstr({ rt }: { rt: Runtime }) {
  const env = rt.engine.config.environment;
  const beta = env.mode === "beta" ? env.betaDeg : rt.d.betaDeg;
  const az = env.mode === "beta" ? env.sunAzimuthDeg : 90;
  const s = eclipseSummary(rt.engine.config, rt.d.met);
  const set = (b: number, a: number) => rt.engine.apply({ type: "environment", environment: { mode: "beta", betaDeg: b, sunAzimuthDeg: a } });
  return (
    <>
      <Head title="Beta angle experiment" sub={env.mode === "beta" ? "Experiment mode" : "Epoch Sun"} />
      <div className={styles.panelBody}>
        <div className={styles.instrRow}>
          <Slider label="Beta β" value={Math.round(beta * 10) / 10} unit="°" min={-90} max={90} step={0.5} onChange={(v) => set(v, az)} />
          <Slider label="Sun azimuth in the orbit plane" value={Math.round(az)} unit="°" min={0} max={359} step={1} onChange={(v) => set(beta, v)} />
          <dl className={styles.kv}>
            <dt>Eclipse per orbit</dt>
            <dd>{s.eclipseS > 0 ? `${(s.eclipseS / 60).toFixed(1)} min` : "none"}</dd>
            <dt>Sunlight per orbit</dt>
            <dd>{(s.sunlitS / 60).toFixed(1)} min</dd>
            <dt>Continuous sunlight above</dt>
            <dd>|β| {betaStar(rt.engine.config.orbit).toFixed(1)}°</dd>
          </dl>
          <p className={styles.note}>Experiment mode sets the Sun relative to the orbit plane and is labelled as such everywhere; it does not move the calendar.</p>
          {env.mode === "beta" && (
            <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => rt.engine.apply({ type: "environment", environment: { mode: "epoch" } })}>
              <RotateCcw size={13} /> Return to the epoch Sun
            </button>
          )}
        </div>
      </div>
    </>
  );
}

// ───────────────────────── views
const VIEW_LIST: { id: ProfileId; label: string }[] = [
  { id: "nadir", label: "Nadir" },
  { id: "zenith", label: "Zenith" },
  { id: "forward", label: "Forward" },
  { id: "aft", label: "Aft" },
  { id: "custom", label: "Custom" },
];
function ViewsInstr({ director, scene }: { director: Director; scene: Scene }) {
  const cur = director.shot.kind === "window" ? director.shot.profile : null;
  return (
    <>
      <Head title="Viewports" sub="One state, five windows" />
      <div className={styles.panelBody}>
        <div className={styles.instrRow}>
          <div className={styles.seg} role="group" aria-label="Viewport" style={{ flexWrap: "wrap" }}>
            {VIEW_LIST.map((v) => (
              <button key={v.id} type="button" aria-pressed={cur === v.id} onClick={() => director.go({ kind: "window", profile: v.id })}>
                {v.label}
              </button>
            ))}
          </div>
          {scene.shot.kind === "interior" && (
            <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => director.go(scene.shot)}>
              Back to the cabin
            </button>
          )}
          <dl className={styles.kv}>
            {WINDOWS.map((w) => (
              <div key={w.id} style={{ display: "contents" }}>
                <dt>{w.id[0].toUpperCase() + w.id.slice(1)} window</dt>
                <dd>
                  Ø{(w.clearDiameter * 1000).toFixed(0)} mm · {windowFov(w.clearDiameter, w.eye).toFixed(0)}° at {(w.eye * 100).toFixed(0)} cm
                </dd>
              </div>
            ))}
          </dl>
          <p className={styles.note}>Drag to look around inside the window&apos;s field; the view follows your eye, as head tracking would.</p>
        </div>
      </div>
    </>
  );
}

// ───────────────────────── attitude
function AttitudeInstr({ rt }: { rt: Runtime }) {
  const a = rt.engine.config.attitude;
  const set = (p: Partial<typeof a>) => rt.engine.apply({ type: "attitude", attitude: p });
  const cur = attitudeOf(rt.d);
  const q = rt.d.qLvlhBody;
  return (
    <>
      <div className={styles.panel}>
        <Head title="Attitude" sub="3-2-1 Euler → quaternion" />
        <div className={styles.panelBody}>
          <div className={styles.instrRow}>
            <Slider label="Yaw" value={a.yawDeg} unit="°" min={-180} max={180} step={1} onChange={(v) => set({ yawDeg: v })} />
            <Slider label="Pitch" value={a.pitchDeg} unit="°" min={-90} max={90} step={1} onChange={(v) => set({ pitchDeg: v })} />
            <Slider label="Roll" value={a.rollDeg} unit="°" min={-180} max={180} step={1} onChange={(v) => set({ rollDeg: v })} />
            <div className={styles.formula}>
              q = [{q.map((x) => x.toFixed(3)).join(", ")}]
              <br />
              back to Euler: {cur.yawDeg.toFixed(1)}°, {cur.pitchDeg.toFixed(1)}°, {cur.rollDeg.toFixed(1)}°
            </div>
            <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => set({ yawDeg: 0, pitchDeg: 0, rollDeg: 0 })}>
              <RotateCcw size={13} /> Level (LVLH)
            </button>
          </div>
        </div>
      </div>
      <div className={styles.miniGrid} aria-label="Live viewport previews">
        {(["nadir", "zenith", "forward", "aft"] as ProfileId[]).map((p) => (
          <figure key={p} className={styles.mini}>
            <ProfileView id={`att-${p}`} profile={p} className={styles.miniView} />
            <figcaption>{p}</figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}

// ───────────────────────── facility
export const ZONES: { id: string; label: string; shot: Extract<Parameters<Director["go"]>[0], { kind: "facility" }> }[] = [
  { id: "overview", label: "Whole hall", shot: { kind: "facility", az: 32, el: 36, dist: 30, target: [3, 1.5, 0], fov: 40, cutaway: true, hall: 0.8 } },
  { id: "mockup", label: "Habitat mockup", shot: { kind: "facility", az: 12, el: 22, dist: 17, target: [-4, 2.4, -1.5], fov: 40, cutaway: true, hall: 0.7, highlight: "VPA" } },
  { id: "displays", label: "Viewport displays", shot: { kind: "facility", az: 350, el: 30, dist: 8, target: [-4.8, 3.2, -1.5], fov: 40, cutaway: true, hall: 0.5, highlight: "VPD" } },
  { id: "eva", label: "EVA projection bay", shot: { kind: "facility", az: 8, el: 22, dist: 12, target: [9.5, 1.4, -2.5], fov: 40, hall: 0.4, highlight: "SCR" } },
  { id: "rack", label: "Render rack", shot: { kind: "facility", az: 200, el: 18, dist: 5, target: [12.9, 1.1, 7.4], fov: 40, hall: 0.8, highlight: "RN" } },
  { id: "mcc", label: "Mission Control", shot: { kind: "facility", az: 300, el: 22, dist: 6, target: [1.5, 1.1, 7.6], fov: 40, hall: 0.7, highlight: "MCW" } },
  { id: "power", label: "Electrical", shot: { kind: "facility", az: 240, el: 20, dist: 9, target: [16, 1.4, 7], fov: 40, hall: 0.8, highlight: "PWR" } },
];
function FacilityInstr({ director }: { director: Director }) {
  const s = director.shot;
  const cut = s.kind === "facility" ? !!s.cutaway : false;
  return (
    <>
      <Head title="Facility" sub="Representative layout" />
      <div className={styles.panelBody}>
        <div className={styles.instrRow}>
          {ZONES.map((z) => (
            <button key={z.id} type="button" className={styles.treeItem} aria-current={s.kind === "facility" && s.highlight === z.shot.highlight && s.target === z.shot.target ? "true" : undefined} onClick={() => director.go(z.shot)}>
              {z.label}
            </button>
          ))}
          {s.kind === "facility" && (
            <button type="button" className={`${styles.btn} ${styles.btnSm}`} aria-pressed={cut} onClick={() => director.go({ ...s, cutaway: !cut })}>
              {cut ? "Close the mockup" : "Cut away the mockup"}
            </button>
          )}
          <p className={styles.note}>White structure is the physical mockup; black hardware is projection and display equipment; the rack and console carry the simulation and control.</p>
        </div>
      </div>
    </>
  );
}

// ───────────────────────── hardware
function HardwareInstr({ director, scene }: { director: Director; scene: Scene }) {
  const set = useUi((u) => u.set);
  const s = director.shot;
  return (
    <>
      <Head title="Assemblies A–I" sub={s.kind === "hardware" ? "Exploded" : "In the hall"} />
      <div className={styles.panelBody}>
        <div className={styles.instrRow}>
          {ASSEMBLIES.map((a) => {
            const on = (s.kind === "hardware" && s.assembly === a.id) || (s.kind === "facility" && s.highlight === a.id);
            return (
              <button
                key={a.id}
                type="button"
                className={styles.treeItem}
                aria-current={on ? "true" : undefined}
                onClick={() => (scene.shot.kind === "hardware" ? director.go({ kind: "hardware", assembly: a.id, explode: 0.8, optical: a.id === "PJ" || a.id === "VPD" || a.id === "VPA", az: 32, el: 22, dist: undefined }) : director.go({ ...(scene.shot as Extract<typeof scene.shot, { kind: "facility" }>), highlight: a.id }))}
              >
                <span className={styles.treeLetter}>{a.letter}</span>
                {a.name}
              </button>
            );
          })}
          {s.kind === "hardware" && (
            <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => set({ mode: "engineering", engTab: "hardware", assembly: s.assembly, selected: s.assembly })}>
              Open in Engineering <ArrowRight size={13} />
            </button>
          )}
        </div>
      </div>
    </>
  );
}

// ───────────────────────── optics
function OpticsInstr() {
  const [offset, setOffset] = useState(1.6);
  const [lumens, setLumens] = useState(20000);
  const c = EVA_SCREEN;
  const t = segmentThrow(c, offset);
  const area = t.chord * t.imageHeight;
  const L = screenLuminance(lumens, area, 1.0);
  const pitch = t.chord / 1920;
  return (
    <>
      <Head title="Projection geometry" sub="EVA screen, one segment" />
      <div className={styles.panelBody}>
        <div className={styles.instrRow}>
          <Slider label="Projector behind the observer" value={offset} unit=" m" min={0} max={3} step={0.1} onChange={setOffset} fmt={(v) => v.toFixed(1)} />
          <Slider label="Projector output" value={lumens} unit=" lm" min={5000} max={30000} step={500} onChange={setLumens} fmt={(v) => v.toLocaleString("en-GB")} />
          <dl className={styles.kv}>
            <dt>Screen</dt>
            <dd>
              R {c.radius} m · {totalArc(c)}° arc · {c.height} m high
            </dd>
            <dt>Segment chord</dt>
            <dd>{t.chord.toFixed(2)} m</dd>
            <dt>Throw distance</dt>
            <dd>{t.distance.toFixed(2)} m</dd>
            <dt>Throw ratio needed</dt>
            <dd>{t.throwRatio.toFixed(2)} : 1</dd>
            <dt>Image luminance (gain 1.0)</dt>
            <dd>{L.toFixed(0)} cd/m²</dd>
            <dt>Resolution at the eye (WUXGA)</dt>
            <dd>{pixelsPerDegree(pitch, c.radius).toFixed(1)} px/°</dd>
          </dl>
          <p className={styles.note}>Throw ratio = distance ÷ image width. L = G·Φ/(π·A) for a Lambertian screen. Lens choice and lumens are RFP items.</p>
        </div>
      </div>
    </>
  );
}

// ───────────────────────── calibration
function CalibrationInstr({ rt, director }: { rt: Runtime; director: Director }) {
  const s = director.shot;
  const blend = s.kind === "facility" ? (s.blend ?? 0) : 0;
  const mis = !!rt.engine.config.faults.misaligned["PJ-2"];
  const setBlend = (b: 0 | 1 | 2) => {
    if (s.kind === "facility") director.go({ ...s, blend: b });
  };
  const gammaUsed = blend === 1 ? 1 : 2.2;
  const samples = Array.from({ length: 121 }, (_, i) => -totalArc(EVA_SCREEN) / 2 + (i / 120) * totalArc(EVA_SCREEN));
  const sums = samples.map((az) => (blend === 2 ? blendSumOff(az) : blendSum(EVA_SCREEN, az, 2.2, 1, gammaUsed)));
  const dev = Math.max(...sums.map((x) => Math.abs(x - 1)));
  const toggleMis = () => {
    const f = rt.engine.config.faults;
    const m = { ...f.misaligned };
    if (mis) delete m["PJ-2"];
    else m["PJ-2"] = [1.2, -0.6];
    rt.engine.apply({ type: "faults", faults: { ...f, misaligned: m } });
  };
  return (
    <>
      <Head title="Edge blending" sub="3 projectors, 9° overlaps" />
      <div className={styles.panelBody}>
        <div className={styles.instrRow}>
          <div className={styles.seg} role="group" aria-label="Blend mode">
            <button type="button" aria-pressed={blend === 0} onClick={() => setBlend(0)}>
              Gamma-corrected
            </button>
            <button type="button" aria-pressed={blend === 1} onClick={() => setBlend(1)}>
              Uncorrected
            </button>
            <button type="button" aria-pressed={blend === 2} onClick={() => setBlend(2)}>
              Off
            </button>
          </div>
          <svg viewBox="0 0 240 70" className={styles.plot} role="img" aria-label="Summed light across the screen">
            <line x1="0" y1="35" x2="240" y2="35" stroke="currentColor" strokeOpacity="0.25" strokeDasharray="3 3" />
            <polyline fill="none" stroke="var(--accent)" strokeWidth="1.6" points={sums.map((v, i) => `${(i / 120) * 240},${70 - Math.min(2, v) * 35}`).join(" ")} />
          </svg>
          <p className={styles.note}>
            Summed light across the arc (dashed = uniform). Worst deviation {(dev * 100).toFixed(1)} %.
          </p>
          <button type="button" className={`${styles.btn} ${styles.btnSm}`} aria-pressed={mis} onClick={toggleMis}>
            {mis ? "Re-align projector 2" : "Knock projector 2 out of alignment"}
          </button>
        </div>
      </div>
    </>
  );
}
const blendSumOff = (az: number) => {
  let n = 0;
  for (let k = 0; k < EVA_SCREEN.projectors; k++) {
    const centre = -totalArc(EVA_SCREEN) / 2 + EVA_SCREEN.segmentDeg / 2 + k * (EVA_SCREEN.segmentDeg - EVA_SCREEN.overlapDeg);
    if (Math.abs(az - centre) <= EVA_SCREEN.segmentDeg / 2) n++;
  }
  return n;
};

// ───────────────────────── sync
function SyncInstr({ rt }: { rt: Runtime }) {
  const sum = clientSummary(rt);
  const now = rt.engine.now();
  return (
    <>
      <Head title="Display clients" sub={`${sum.ok} of ${sum.total} live`} />
      <div className={styles.panelBody}>
        <div className={styles.instrRow}>
          {[...rt.host.clients.values()]
            .filter((c) => !c.closed)
            .map((c) => {
              const l = rt.host.link(c, now);
              const a = rt.host.alignmentMs(c);
              return (
                <div key={c.id} className={styles.clientRow}>
                  <span className={styles.link} data-link={l}>
                    {l}
                  </span>
                  <span>
                    {c.label} · {c.profile}
                    <span className={styles.clientSub}>
                      {c.transport} · age {c.status ? `${c.status.stateAgeMs} ms` : "—"} · {a === null ? "offset —" : `offset ${a.toFixed(1)} ms`}
                    </span>
                  </span>
                </div>
              );
            })}
          <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => openDisplay("forward")}>
            Open a display window <ExternalLink size={13} />
          </button>
          <p className={styles.note}>Offsets are measured from each client&apos;s heartbeats; a new window joins over the browser channel.</p>
        </div>
      </div>
    </>
  );
}

// ───────────────────────── EVA
function EvaInstr({ director }: { director: Director }) {
  const s = director.shot;
  return (
    <>
      <Head title="EVA positions" sub="Visual environment only" />
      <div className={styles.panelBody}>
        <div className={styles.instrRow}>
          {EVA_POINTS.map((p) => (
            <button key={p.id} type="button" className={styles.treeItem} aria-current={s.kind === "eva" && s.point === p.id ? "true" : undefined} onClick={() => director.go({ kind: "eva", point: p.id, fov: p.fovDeg, floods: s.floods })}>
              {p.name}
            </button>
          ))}
          {s.kind === "eva" && (
            <button type="button" className={`${styles.btn} ${styles.btnSm}`} aria-pressed={!!s.floods} onClick={() => director.go({ ...s, floods: s.floods ? 0 : 1 })}>
              Floodlights {s.floods ? "on" : "off"}
            </button>
          )}
        </div>
      </div>
    </>
  );
}

// ───────────────────────── faults
function FaultInstr({ rt }: { rt: Runtime }) {
  const f = rt.engine.config.faults;
  const active = (p: (typeof FAULT_PRESETS)[number]) =>
    (p.faults.cables ?? []).every((c) => f.cables.includes(c)) && (p.faults.unpowered ?? []).every((u) => f.unpowered.includes(u)) && Object.keys(p.faults.misaligned ?? {}).every((k) => k in f.misaligned) && !!(p.faults.cables?.length || p.faults.unpowered?.length || Object.keys(p.faults.misaligned ?? {}).length);
  const toggle = (p: (typeof FAULT_PRESETS)[number]) => {
    const on = active(p);
    const cables = on ? f.cables.filter((c) => !(p.faults.cables ?? []).includes(c)) : [...new Set([...f.cables, ...(p.faults.cables ?? [])])];
    const unpowered = on ? f.unpowered.filter((c) => !(p.faults.unpowered ?? []).includes(c)) : [...new Set([...f.unpowered, ...(p.faults.unpowered ?? [])])];
    const misaligned = { ...f.misaligned };
    for (const [k, v] of Object.entries(p.faults.misaligned ?? {})) {
      if (on) delete misaligned[k];
      else misaligned[k] = v;
    }
    rt.engine.apply({ type: "faults", faults: { cables, unpowered, misaligned } });
  };
  const sum = clientSummary(rt);
  return (
    <>
      <Head title="Fault injection" sub={`${sum.ok} live · ${sum.stale} stale · ${sum.lost} lost`} />
      <div className={styles.panelBody}>
        <div className={styles.instrRow}>
          {FAULT_PRESETS.map((p) => (
            <button key={p.id} type="button" className={styles.treeItem} aria-current={active(p) ? "true" : undefined} onClick={() => toggle(p)} title={p.detail}>
              <span className={styles.dot} style={{ background: active(p) ? "var(--warn)" : "var(--line-2)" }} />
              {p.label}
            </button>
          ))}
          {rt.facility.notes.slice(0, 3).map((n) => (
            <p key={n} className={styles.note}>
              {n}
            </p>
          ))}
          <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => rt.engine.apply({ type: "faults", faults: { cables: [], unpowered: [], misaligned: {} } })}>
            <RotateCcw size={13} /> Restore all
          </button>
        </div>
      </div>
    </>
  );
}

// ───────────────────────── verification
function VerifyInstr({ rt, scene }: { rt: Runtime; scene: Scene }) {
  if (scene.id === "verify-projection") {
    const st = rt.renderer?.stats;
    const sum = clientSummary(rt);
    const dev = Math.max(...Array.from({ length: 121 }, (_, i) => Math.abs(blendSum(EVA_SCREEN, -totalArc(EVA_SCREEN) / 2 + (i / 120) * totalArc(EVA_SCREEN)) - 1)));
    const nad = WINDOWS[0];
    return (
      <>
        <Head title="Projection checks" sub="Computed and measured now" />
        <div className={styles.panelBody}>
          <dl className={styles.kv}>
            <dt>Nadir window field of view</dt>
            <dd>{windowFov(nad.clearDiameter, nad.eye).toFixed(1)}°</dd>
            <dt>Blend uniformity (worst)</dt>
            <dd>{(dev * 100).toFixed(2)} %</dd>
            <dt>Clients live</dt>
            <dd>
              {sum.ok} of {sum.total}
            </dd>
            <dt>Worst MET difference</dt>
            <dd>{sum.worstAlignmentMs === null ? "—" : `${sum.worstAlignmentMs.toFixed(1)} ms`}</dd>
            <dt>Clock uncertainty (±RTT/2)</dt>
            <dd>{sum.clockUncertaintyMs === null ? "—" : `±${sum.clockUncertaintyMs.toFixed(1)} ms`}</dd>
            <dt>This page: frame rate</dt>
            <dd>{st ? `${st.fps} fps` : "—"}</dd>
            <dt>This page: CPU frame time</dt>
            <dd>{st ? `${st.frameMs.toFixed(1)} ms` : "—"}</dd>
          </dl>
          <p className={styles.note}>Measured in this browser on this device; not a claim for the facility hardware.</p>
        </div>
      </>
    );
  }
  const o = rt.engine.config.orbit;
  const a = R_EARTH + o.altitudeKm;
  const Tref = 2 * Math.PI * Math.sqrt(a ** 3 / MU_EARTH);
  const vref = Math.sqrt(MU_EARTH / a);
  const b = rt.d.betaDeg;
  const ecRef = eclipseFraction(o, b) * Tref;
  const rows: [string, string, string][] = [
    ["Period", `${(Tref / 60).toFixed(3)} min`, `${(rt.d.periodS / 60).toFixed(3)} min`],
    ["Speed", `${vref.toFixed(4)} km/s`, `${rt.d.speedKms.toFixed(4)} km/s`],
    ["Eclipse at β " + b.toFixed(1) + "°", `${(ecRef / 60).toFixed(2)} min`, `${(rt.d.eclipseS / 60).toFixed(2)} min`],
  ];
  return (
    <>
      <Head title="Reference check" sub={`${o.altitudeKm} km circular`} />
      <div className={styles.panelBody}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Quantity</th>
              <th>Closed form</th>
              <th>Engine</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]}>
                <td>{r[0]}</td>
                <td className={styles.num}>{r[1]}</td>
                <td className={styles.num}>{r[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={styles.note} style={{ marginTop: 8 }}>
          Two-body, spherical Earth, cylindrical shadow. Ignores J2, drag and the penumbra width; adequate for visual timing, not for flight dynamics.
        </p>
      </div>
    </>
  );
}

// ───────────────────────── launch
function LaunchInstr() {
  const set = useUi((u) => u.set);
  return (
    <>
      <Head title="Mission Control" />
      <div className={styles.panelBody}>
        <div className={styles.instrRow}>
          <p className={styles.note}>The orbit, attitude, scenario, faults and clock carry over unchanged.</p>
          <button type="button" className={`${styles.cta} ${styles.ctaPrimary}`} onClick={() => set({ mode: "operate" })}>
            Launch Simulation <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </>
  );
}
