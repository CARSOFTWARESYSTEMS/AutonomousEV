"use client";
// The integrated mission simulator: one mission clock across the facility. Each phase names the EoI
// systems that act; the camera goes to them; joints move from the engineering models; telemetry
// carries provenance; faults can be injected and appear in the event log. Representative scenario.
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Pause, Play, RotateCcw } from "lucide-react";
import { FAULTS, MISSION_END, PHASES, cuesAt, eventsUntil, phaseAt } from "@/lib/mission-antariksh/scenario";
import { operatingPoint, PUMP_DEFAULTS } from "@/lib/mission-antariksh/models/pumpSystem";
import { timelines } from "../landing/cinematic";
import { system } from "@/data/mission-antariksh/systems";
import { useStageQuality } from "@/app/space/components/showcase/useStage";
import viewer from "../studio/viewer.module.css";
import styles from "./simulator.module.css";

const SimCanvas = dynamic(() => import("./SimCanvas"), { ssr: false });

type Row = { channel: string; value: string; unit: string; source: "SIMULATED" | "UNAVAILABLE"; quality: "GOOD" | "SUSPECT" | "MISSING"; model: string; system: string };

function at<T extends { t: number }>(rows: T[], t: number): T {
  let lo = 0;
  let hi = rows.length - 1;
  if (t <= rows[0].t) return rows[0];
  if (t >= rows[hi].t) return rows[hi];
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (rows[m].t <= t) lo = m;
    else hi = m;
  }
  return rows[lo];
}

/** Telemetry for the mission time, each value from a named model. */
function telemetry(t: number, injected: string[]): Row[] {
  const T = timelines();
  const p = phaseAt(t);
  const u = (t - p.from) / (p.to - p.from);
  const cues = cuesAt(t, injected);
  const rows: Row[] = [
    { channel: "Mission phase", value: p.label, unit: "", source: "SIMULATED", quality: "GOOD", model: "M-SCENARIO", system: "mission-control-software" },
    { channel: "Compression cue (SsET 02)", value: cues.compression.toFixed(2), unit: "0–1", source: "SIMULATED", quality: cues.compression >= 1 ? "SUSPECT" : "GOOD", model: "M-SCENARIO", system: "upper-torso-compression-system" },
    { channel: "Vibration cue (SsET 03)", value: cues.vibration.toFixed(2), unit: "0–1", source: "SIMULATED", quality: "GOOD", model: "M-SCENARIO", system: "vibro-acoustic-simulation-system" },
  ];
  const solarEnd = T.solar[T.solar.length - 1].t;
  const jam = injected.includes("F-ARRAY-JAM") && t >= 60;
  const th = p.id === "orbit" ? at(T.solar, u * solarEnd).theta : t > 80 ? Math.PI / 2 : 0;
  rows.push({ channel: "SM wing hinge angle", value: ((jam ? Math.min(th, (40 * Math.PI) / 180) : th) * 57.2958).toFixed(1), unit: "°", source: "SIMULATED", quality: jam ? "SUSPECT" : "GOOD", model: "M-SOLAR-DEPLOY", system: "deployable-solar-array" });
  const approachEnd = T.approach[T.approach.length - 1].t;
  const dropped = injected.includes("F-RANGE-DROP") && t >= 100 && t <= 112;
  if (p.id === "rendezvous" || p.id === "docking") {
    const a = p.id === "rendezvous" ? at(T.approach, u * approachEnd) : at(T.dock, u * T.dock[T.dock.length - 1].t);
    rows.push({ channel: "Range to port", value: dropped ? "—" : Math.max(0, a.y).toFixed(2), unit: "m", source: dropped ? "UNAVAILABLE" : "SIMULATED", quality: dropped ? "MISSING" : "GOOD", model: "M-CW-REL", system: "docking-simulation-kit" });
    rows.push({ channel: "Closing speed", value: dropped ? "—" : a.closing.toFixed(3), unit: "m/s", source: dropped ? "UNAVAILABLE" : "SIMULATED", quality: dropped ? "MISSING" : "GOOD", model: "M-CW-REL", system: "docking-simulation-kit" });
  }
  if (p.id === "docking" || p.id === "transfer") {
    const latchJam = injected.includes("F-LATCH-JAM") && t >= 140;
    rows.push({ channel: "Docking interface", value: p.id === "transfer" || u > 0.7 ? (latchJam ? "hatch latch jammed" : "hard-latched") : u > 0.4 ? "retracting" : "soft-capture", unit: "", source: "SIMULATED", quality: latchJam ? "SUSPECT" : "GOOD", model: "M-HATCH", system: "docking-adaptors-and-hatches" });
  }
  if (p.id === "robotics") {
    const keep = injected.includes("F-ARM-KEEPOUT") && t >= 190;
    rows.push({ channel: "Arm interlock", value: keep ? "TRIPPED" : "clear", unit: "", source: "SIMULATED", quality: keep ? "SUSPECT" : "GOOD", model: "M-ARM-KIN", system: "bharat-arm" });
  }
  const clog = injected.includes("F-FILTER") && t >= 230 ? 2 : 0;
  const op = operatingPoint({ ...PUMP_DEFAULTS, clog });
  rows.push({ channel: "NBS circulation flow", value: op.q.toFixed(1), unit: "m³/h", source: "SIMULATED", quality: clog ? "SUSPECT" : "GOOD", model: "M-PUMP-OP", system: "pump-room" });
  rows.push({ channel: "NBS turnover", value: op.turnoverHours.toFixed(2), unit: "h", source: "SIMULATED", quality: clog ? "SUSPECT" : "GOOD", model: "M-PUMP-OP", system: "neutral-buoyancy-simulator" });
  return rows;
}

export default function MissionSimulator() {
  const quality = useStageQuality();
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [injected, setInjected] = useState<string[]>([]);
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      if (dt >= 1 / 20) {
        last = now;
        setT((x) => {
          const nx = x + dt * speed;
          if (nx >= MISSION_END) {
            setRunning(false);
            return MISSION_END;
          }
          return nx;
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, speed]);
  const phase = phaseAt(t);
  const rows = useMemo(() => telemetry(t, injected), [t, injected]);
  const events = useMemo(() => eventsUntil(t, injected).reverse(), [t, injected]);
  const toggle = (id: string) => setInjected((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
  return (
    <div className={styles.sim}>
      <div className={styles.top}>
        <div className={styles.view}>
          {quality ? <SimCanvas t={t} phase={phase.id} quality={quality} /> : <div className={viewer.poster}>Loading the facility…</div>}
          <div className={styles.phaseTag}>
            <span>
              T+{t.toFixed(0)} s · Phase {PHASES.indexOf(phase) + 1}/{PHASES.length}
            </span>
            <b>{phase.label}</b>
          </div>
        </div>
        <aside className={styles.console} aria-label="Mission control console">
          <div className={styles.controls}>
            <button type="button" className={viewer.tool} onClick={() => (t >= MISSION_END ? (setT(0), setRunning(true)) : setRunning((r) => !r))}>
              {running ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />} {running ? "Pause" : "Run"}
            </button>
            <button type="button" className={viewer.tool} onClick={() => { setRunning(false); setT(0); }} aria-label="Reset the mission clock">
              <RotateCcw size={16} aria-hidden /> Reset
            </button>
            <label className={styles.speed}>
              Speed
              <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className={viewer.toolSelect}>
                {[1, 2, 5, 10].map((s) => (
                  <option key={s} value={s}>
                    ×{s}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <input className={styles.scrub} type="range" min={0} max={MISSION_END} step={0.5} value={t} onChange={(e) => setT(Number(e.target.value))} aria-label="Mission clock" />
          <h2 className={styles.h}>Telemetry</h2>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Channel</th>
                  <th scope="col">Value · source</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.channel} data-q={r.quality}>
                    <td>
                      <Link href={`/space/human-spaceflight/projects/${r.system}`}>{r.channel}</Link>
                    </td>
                    <td>
                      <span className={styles.val}>
                        {r.value} {r.unit}
                      </span>
                      <span className={styles.src}>
                        {r.source} · {r.quality} · {r.model}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h2 className={styles.h}>Fault injection</h2>
          <ul className={styles.faults}>
            {FAULTS.map((f) => (
              <li key={f.id}>
                <label>
                  <input type="checkbox" checked={injected.includes(f.id)} onChange={() => toggle(f.id)} /> <span className={styles.mono}>T+{f.at}s</span> {f.text}
                </label>
              </li>
            ))}
          </ul>
        </aside>
      </div>
      <div className={styles.bottom}>
        <ol className={styles.phases} aria-label="Mission phases">
          {PHASES.map((p, i) => (
            <li key={p.id} data-current={p.id === phase.id || undefined} data-past={p.to <= t || undefined}>
              <button type="button" onClick={() => setT(p.from + 0.01)}>
                <span className={styles.mono}>
                  {String(i + 1).padStart(2, "0")} · T+{p.from}s
                </span>
                <b>{p.label}</b>
                <span className={styles.systems}>
                  {p.systems.map((s) => system(s)?.eoiId ?? system(s)?.name).filter(Boolean).join(" · ")}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <div className={styles.log}>
          <h2 className={styles.h}>Event log</h2>
          <ol>
            {events.map((e, i) => (
              <li key={`${e.t}-${i}`} data-kind={e.kind}>
                <span className={styles.mono}>T+{e.t.toFixed(0)}s</span> {e.text}
              </li>
            ))}
          </ol>
        </div>
      </div>
      <p className={styles.note}>Representative rehearsal in compressed time ({MISSION_END} s). Official mission profiles, campaign schedules and scenarios are defined by the issuing agency (8b(d)). Values are SIMULATED by the named models; no live hardware or spacecraft data.</p>
    </div>
  );
}
