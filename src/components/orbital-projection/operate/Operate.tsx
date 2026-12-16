"use client";
// 03 Operate: Mission Control. Left: mission controls. Centre: the display wall — independent display
// clients, each rendering its own copy of the state it last received. Right: telemetry, clients and events.
// Every figure shown is computed by the engine or measured from the clients' own reports.
import { useRef, useState } from "react";
import { Circle, Download, ExternalLink, Pause, Play, RotateCcw, Square, Upload, Wifi, WifiOff } from "lucide-react";
import { fmtMet, RATES } from "@/lib/orbital-projection/engine/engine";
import { attitudeOf } from "@/lib/orbital-projection/engine/mission";
import { isRecording, toCsv, type Recording } from "@/lib/orbital-projection/engine/recorder";
import { SCENARIO_LIST } from "@/lib/orbital-projection/engine/scenarios";
import { PROFILES, type ProfileId } from "@/lib/orbital-projection/engine/viewports";
import { FAULT_PRESETS } from "@/lib/orbital-projection/hardware/connectivity";
import { NO_IMPAIRMENT, TIMING } from "@/lib/orbital-projection/sync/protocol";
import { useRuntime, useRuntimeVersion, useTicker } from "../hooks";
import type { Runtime, Tile } from "../runtime";
import { useUi, type Layout } from "../store";
import { clientSummary, fmtT, identifying, lightLabel, nextTransition } from "../ui/live";
import { ProfileView } from "../ui/ProfileView";
import { openDisplay } from "./launch";
import styles from "../op.module.css";

const LAYOUTS: { id: Layout; label: string; n: number }[] = [
  { id: "single", label: "Single", n: 1 },
  { id: "dual", label: "Dual", n: 2 },
  { id: "quad", label: "Quad", n: 4 },
  { id: "eva", label: "EVA focus", n: 5 },
  { id: "overview", label: "Overview", n: 5 },
];

export default function Operate() {
  const rt = useRuntime();
  useRuntimeVersion(rt);
  useTicker(4);
  if (!rt) return null;
  return (
    <div className={styles.op}>
      <div className={styles.opCol} aria-label="Mission controls">
        <MissionPanel rt={rt} />
        <FaultPanel rt={rt} />
        <RecordPanel rt={rt} />
      </div>
      <Wall rt={rt} />
      <div className={styles.opCol} aria-label="Telemetry and clients">
        <Telemetry rt={rt} />
        <Clients rt={rt} />
        <Events rt={rt} />
        <Diagnostics rt={rt} />
      </div>
    </div>
  );
}

function Panel({ title, sub, children }: { title: string; sub?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={styles.panel}>
      <div className={styles.panelHead}>
        <span className={styles.panelTitle}>{title}</span>
        {sub && <span className={styles.note}>{sub}</span>}
      </div>
      <div className={styles.panelBody}>{children}</div>
    </section>
  );
}

function Num({ label, value, unit, min, max, step, onCommit }: { label: string; value: number; unit: string; min: number; max: number; step: number; onCommit: (v: number) => void }) {
  return (
    <label className={styles.field}>
      <span className={styles.fieldHead}>
        <span>{label}</span>
        <span className={`${styles.fieldVal} ${styles.num}`}>
          {value}
          {unit}
        </span>
      </span>
      <input className={styles.range} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onCommit(Number(e.target.value))} />
    </label>
  );
}

// ───────────────────────── mission
function MissionPanel({ rt }: { rt: Runtime }) {
  const e = rt.engine, c = e.clock, cfg = e.config;
  const replay = !!rt.replay;
  const [seek, setSeek] = useState("");
  const env = cfg.environment;
  return (
    <Panel title="Mission" sub={replay ? "Replay: live control locked" : cfg.scenario}>
      <fieldset disabled={replay} className={styles.fieldset}>
        <div className={styles.instrRow}>
          <div style={{ display: "flex", gap: 6 }}>
            <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => e.apply({ type: c.running ? "pause" : "play" })}>
              {c.running ? <Pause size={14} /> : <Play size={14} />} {c.running ? "Pause" : "Start"}
            </button>
            <button type="button" className={styles.btn} onClick={() => e.apply({ type: "reset" })} title="Reset the clock to MET 0">
              <RotateCcw size={14} /> Reset
            </button>
          </div>
          <div className={styles.seg} role="group" aria-label="Time rate">
            {RATES.map((r) => (
              <button key={r} type="button" aria-pressed={c.rate === r} onClick={() => e.apply({ type: "rate", rate: r })}>
                {r}×
              </button>
            ))}
          </div>
          <form
            style={{ display: "flex", gap: 6 }}
            onSubmit={(ev) => {
              ev.preventDefault();
              const p = seek.split(":").map(Number);
              const s = p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length === 2 ? p[0] * 60 + p[1] : p[0];
              if (Number.isFinite(s) && s >= 0) e.apply({ type: "seek", met: s });
              setSeek("");
            }}
          >
            <input className={styles.input} placeholder={`Seek MET (now ${fmtMet(rt.d.met)})`} value={seek} onChange={(ev) => setSeek(ev.target.value)} aria-label="Seek to mission elapsed time, hh:mm:ss" />
            <button type="submit" className={styles.btn}>
              Seek
            </button>
          </form>
          <label className={styles.field}>
            <span className={styles.fieldHead}>Scenario</span>
            <select className={styles.select} value={SCENARIO_LIST.find((s) => s.id === cfg.scenario)?.id ?? ""} onChange={(ev) => {
              const s = SCENARIO_LIST.find((x) => x.id === ev.target.value);
              if (s) e.apply({ type: "scenario", scenario: s });
            }}>
              <option value="" disabled>
                Custom
              </option>
              {SCENARIO_LIST.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </label>
          <Num label="Altitude" value={cfg.orbit.altitudeKm} unit=" km" min={200} max={1200} step={10} onCommit={(v) => e.apply({ type: "orbit", orbit: { altitudeKm: v } })} />
          <Num label="Inclination" value={cfg.orbit.inclinationDeg} unit="°" min={0} max={98} step={0.1} onCommit={(v) => e.apply({ type: "orbit", orbit: { inclinationDeg: v } })} />
          <Num label="Yaw" value={cfg.attitude.yawDeg} unit="°" min={-180} max={180} step={1} onCommit={(v) => e.apply({ type: "attitude", attitude: { yawDeg: v } })} />
          <Num label="Pitch" value={cfg.attitude.pitchDeg} unit="°" min={-90} max={90} step={1} onCommit={(v) => e.apply({ type: "attitude", attitude: { pitchDeg: v } })} />
          <Num label="Roll" value={cfg.attitude.rollDeg} unit="°" min={-180} max={180} step={1} onCommit={(v) => e.apply({ type: "attitude", attitude: { rollDeg: v } })} />
          <div className={styles.seg} role="group" aria-label="Sun model">
            <button type="button" aria-pressed={env.mode === "epoch"} onClick={() => e.apply({ type: "environment", environment: { mode: "epoch" } })}>
              Epoch Sun
            </button>
            <button type="button" aria-pressed={env.mode === "beta"} onClick={() => e.apply({ type: "environment", environment: { mode: "beta", betaDeg: Math.round(rt.d.betaDeg), sunAzimuthDeg: 90 } })}>
              β experiment
            </button>
          </div>
          {env.mode === "beta" && <Num label="Beta" value={env.betaDeg} unit="°" min={-90} max={90} step={0.5} onCommit={(v) => e.apply({ type: "environment", environment: { ...env, betaDeg: v } })} />}
        </div>
      </fieldset>
    </Panel>
  );
}

// ───────────────────────── faults
function FaultPanel({ rt }: { rt: Runtime }) {
  const f = rt.engine.config.faults;
  const has = f.cables.length + f.unpowered.length + Object.keys(f.misaligned).length > 0;
  return (
    <Panel title="Fault injection" sub={has ? <span style={{ color: "var(--warn)" }}>Active</span> : "None"}>
      <div className={styles.instrRow}>
        {FAULT_PRESETS.map((p) => {
          const on = (p.faults.cables ?? []).some((c) => f.cables.includes(c)) || (p.faults.unpowered ?? []).some((u) => f.unpowered.includes(u)) || Object.keys(p.faults.misaligned ?? {}).some((k) => k in f.misaligned);
          return (
            <button
              key={p.id}
              type="button"
              className={styles.treeItem}
              aria-current={on ? "true" : undefined}
              title={p.detail}
              disabled={!!rt.replay}
              onClick={() => {
                const cables = on ? f.cables.filter((c) => !(p.faults.cables ?? []).includes(c)) : [...new Set([...f.cables, ...(p.faults.cables ?? [])])];
                const unpowered = on ? f.unpowered.filter((c) => !(p.faults.unpowered ?? []).includes(c)) : [...new Set([...f.unpowered, ...(p.faults.unpowered ?? [])])];
                const misaligned = { ...f.misaligned };
                for (const [k, v] of Object.entries(p.faults.misaligned ?? {})) {
                  if (on) delete misaligned[k];
                  else misaligned[k] = v;
                }
                rt.engine.apply({ type: "faults", faults: { cables, unpowered, misaligned } });
              }}
            >
              <span className={styles.dot} style={{ background: on ? "var(--warn)" : "var(--line-2)" }} />
              {p.label}
            </button>
          );
        })}
        {has && (
          <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => rt.engine.apply({ type: "faults", faults: { cables: [], unpowered: [], misaligned: {} } })}>
            <RotateCcw size={13} /> Restore all
          </button>
        )}
      </div>
    </Panel>
  );
}

// ───────────────────────── recording
function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function RecordPanel({ rt }: { rt: Runtime }) {
  const rec = rt.recorder;
  const last = rt.lastRecording;
  const file = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState("");
  const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  return (
    <Panel title="Recording and replay" sub={rec.active ? <span style={{ color: "var(--bad)" }}>● Recording {fmtT(rec.recording?.durationS ?? 0)}</span> : last ? `${last.durationS.toFixed(0)} s recorded` : "Nothing recorded"}>
      <div className={styles.instrRow}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {!rec.active ? (
            <button type="button" className={styles.btn} onClick={() => rt.startRecording()} disabled={!!rt.replay}>
              <Circle size={13} style={{ color: "var(--bad)" }} /> Record
            </button>
          ) : (
            <button type="button" className={styles.btn} onClick={() => rt.stopRecording()}>
              <Square size={13} /> Stop
            </button>
          )}
          {last && !rt.replay && !rec.active && (
            <button type="button" className={styles.btn} onClick={() => rt.startReplay(last)}>
              <Play size={13} /> Replay
            </button>
          )}
        </div>
        {last && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => download(`sset13-recording-${stamp()}.json`, JSON.stringify(last, null, 2), "application/json")}>
              <Download size={13} /> JSON
            </button>
            <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => download(`sset13-samples-${stamp()}.csv`, toCsv(last), "text/csv")}>
              <Download size={13} /> CSV
            </button>
          </div>
        )}
        <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => file.current?.click()} disabled={rec.active}>
          <Upload size={13} /> Load a recording (JSON)
        </button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (ev) => {
            const fl = ev.target.files?.[0];
            ev.target.value = "";
            if (!fl) return;
            try {
              const data: unknown = JSON.parse(await fl.text());
              if (!isRecording(data)) throw new Error("Not an SsET 13 recording");
              setErr("");
              rt.loadRecording(data as Recording);
            } catch (x) {
              setErr(x instanceof Error ? x.message : "Could not read the file");
            }
          }}
        />
        {err && <p className={styles.note} style={{ color: "var(--bad)" }}>{err}</p>}
        <p className={styles.note}>Records configuration, state samples every 0.5 s, eclipse events, connectivity, scenarios, faults and operator actions.</p>
      </div>
    </Panel>
  );
}

// ───────────────────────── wall
function Wall({ rt }: { rt: Runtime }) {
  const ui = useUi();
  const [launchProfile, setLaunchProfile] = useState<ProfileId>("nadir");
  const [relay, setRelay] = useState("ws://localhost:8787");
  const [blocked, setBlocked] = useState(false);
  const n = LAYOUTS.find((l) => l.id === ui.layout)?.n ?? 4;
  const tiles = [...rt.tiles.values()];
  const order = ui.layout === "eva" ? ["WALL-5", "WALL-1", "WALL-2", "WALL-3", "WALL-4"] : ui.layout === "overview" ? ["WALL-6", "WALL-1", "WALL-2", "WALL-3", "WALL-4"] : ["WALL-1", "WALL-2", "WALL-3", "WALL-4", "WALL-5", "WALL-6"];
  const shown = order.map((id) => tiles.find((t) => t.id === id)!).filter(Boolean).slice(0, n);
  const relayState = rt.relay?.state();
  const r = rt.replay;
  return (
    <div className={styles.wallWrap}>
      <div className={styles.wallBar}>
        <div className={styles.seg} role="group" aria-label="Wall layout">
          {LAYOUTS.map((l) => (
            <button key={l.id} type="button" aria-pressed={ui.layout === l.id} onClick={() => ui.set({ layout: l.id })}>
              {l.label}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <select className={styles.select} value={launchProfile} onChange={(e) => setLaunchProfile(e.target.value as ProfileId)} aria-label="Profile for the new display window" style={{ width: "auto" }}>
            {PROFILES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => setBlocked(!openDisplay(launchProfile, rt.relay ? rt.relay.url : null))}>
            Launch Display <ExternalLink size={13} />
          </button>
        </div>
      </div>
      {blocked && <p className={styles.note} style={{ color: "var(--warn)", margin: 0 }}>The browser blocked the new window. Allow pop-ups for this site and try again.</p>}
      {r && (
        <div className={styles.replayBanner} role="status">
          REPLAY · {fmtT(r.tau)} / {fmtT(r.recording.durationS)}
          <input className={styles.range} style={{ flex: 1 }} type="range" min={0} max={r.recording.durationS} step={0.1} value={r.tau} onChange={(e) => rt.replayControl({ tau: Number(e.target.value) })} aria-label="Replay position" />
          <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => rt.replayControl({ playing: !r.playing })}>
            {r.playing ? <Pause size={13} /> : <Play size={13} />}
          </button>
          <select className={styles.select} style={{ width: "auto" }} value={r.rate} onChange={(e) => rt.replayControl({ rate: Number(e.target.value) })} aria-label="Replay speed">
            {[0.5, 1, 2, 5, 10].map((x) => (
              <option key={x} value={x}>
                {x}×
              </option>
            ))}
          </select>
          <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => rt.stopReplay()}>
            Exit replay
          </button>
        </div>
      )}
      <div className={styles.wall} data-layout={ui.layout}>
        {shown.map((t) => (
          <WallTile key={t.id} rt={rt} tile={t} focus={ui.focus === t.id} onFocus={() => ui.set({ focus: t.id })} />
        ))}
      </div>
      <div className={styles.wallBar}>
        <form
          style={{ display: "flex", gap: 6, alignItems: "center", flex: "1 1 360px", minWidth: 0 }}
          onSubmit={(e) => {
            e.preventDefault();
            if (rt.relay) rt.disconnectRelay();
            else if (/^wss?:\/\//.test(relay)) rt.connectRelay(relay);
          }}
        >
          {rt.relay ? <Wifi size={14} /> : <WifiOff size={14} style={{ opacity: 0.6 }} />}
          <span className={styles.note} style={{ whiteSpace: "nowrap" }} title="Run: npm run orbital-projection:relay on a facility PC, then connect here with ws://<its address>:8787">
            LAN relay
          </span>
          <input className={styles.input} value={relay} onChange={(e) => setRelay(e.target.value)} disabled={!!rt.relay} aria-label="Local relay address" style={{ width: 200, flex: "0 1 200px" }} />
          <button type="submit" className={`${styles.btn} ${styles.btnSm}`}>
            {rt.relay ? "Disconnect" : "Connect"}
          </button>
          {rt.relay && <span className={styles.chip} data-tone={relayState === "open" ? "ok" : "warn"}>{relayState === "open" ? "Connected" : "Connecting…"}</span>}
        </form>
        <span className={`${styles.note} ${styles.wideOnly}`}>Windows on this device join over BroadcastChannel. Other devices need the relay.</span>
      </div>
    </div>
  );
}

function WallTile({ rt, tile, focus, onFocus }: { rt: Runtime; tile: Tile; focus: boolean; onFocus: () => void }) {
  const c = tile.client;
  const link = c.link();
  const p = rt.facility.profile.get(c.profile);
  const video = p?.video ?? "ok";
  const shownMet = c.displayMet();
  const rec = rt.host.clients.get(tile.id);
  const align = rec ? rt.host.alignmentMs(rec) : null;
  const ident = identifying(c);
  return (
    <div className={styles.tile} data-focus={focus ? "true" : "false"} onPointerDown={onFocus}>
      <ProfileView id={`tile-${tile.id}`} profile={c.profile} tile={tile} className={styles.tileView} />
      {(video === "off" || video === "no-signal") && (
        <div className={styles.noSignal} data-off={video === "off" ? "true" : "false"}>
          <strong>{video === "off" ? "" : "NO SIGNAL"}</strong>
          <span>{video === "off" ? "" : p?.reasons[0] ?? "Video input lost"}</span>
        </div>
      )}
      {link === "lost" && video !== "off" && video !== "no-signal" && <div className={styles.lostVeil}>Link lost · holding the last state</div>}
      {ident && <div className={styles.identify}>{tile.label}</div>}
      <div className={styles.tileHud}>
        <span className={styles.tileName}>
          {tile.label}
          <select className={styles.tileSelect} value={c.profile} onChange={(e) => rt.setTileProfile(tile.id, e.target.value as ProfileId)} aria-label={`${tile.label} profile`}>
            {PROFILES.map((pp) => (
              <option key={pp.id} value={pp.id}>
                {pp.short}
              </option>
            ))}
          </select>
        </span>
        <span className={styles.link} data-link={link === "waiting" ? "stale" : link}>
          {link}
        </span>
      </div>
      <div className={styles.tileMeta}>
        <span className={styles.num}>MET {shownMet !== null ? fmtMet(shownMet) : "—"}</span>
        {align !== null && link === "ok" && <span className={styles.num}>Δ {`${align >= 0 ? "+" : "−"}${Math.abs(align).toFixed(1)} ms`}</span>}
        {rec?.transport && <span>{rec.transport}</span>}
      </div>
    </div>
  );
}

// ───────────────────────── telemetry
function Telemetry({ rt }: { rt: Runtime }) {
  const d = rt.d;
  const n = nextTransition(rt);
  const a = attitudeOf(d);
  const env = rt.engine.config.environment;
  return (
    <Panel title="Telemetry" sub={rt.replay ? "Replay" : env.mode === "beta" ? "β experiment" : "Epoch"}>
      <dl className={styles.kv}>
        <dt>MET · rate</dt>
        <dd>
          {fmtMet(d.met)} · {rt.engine.clock.rate}×{rt.engine.clock.running ? "" : " (paused)"}
        </dd>
        <dt>UTC</dt>
        <dd>{new Date(d.utcMs).toISOString().slice(0, 19).replace("T", " ")}</dd>
        <dt>Altitude · speed</dt>
        <dd>
          {d.altitudeKm.toFixed(1)} km · {d.speedKms.toFixed(3)} km/s
        </dd>
        <dt>Period</dt>
        <dd>{(d.periodS / 60).toFixed(2)} min</dd>
        <dt>Sub-satellite point</dt>
        <dd>
          {d.latDeg.toFixed(2)}°, {d.lonDeg.toFixed(2)}°
        </dd>
        <dt>Illumination</dt>
        <dd>
          {lightLabel(d.light.state)} ({(d.light.fraction * 100).toFixed(0)} %)
        </dd>
        <dt>Next transition</dt>
        <dd>{n ? `${n.kind === "entry" ? "Sunset" : "Sunrise"} in ${fmtT(n.inS)}` : "None"}</dd>
        <dt>Beta · eclipse</dt>
        <dd>
          {d.betaDeg.toFixed(1)}° · {(d.eclipseS / 60).toFixed(1)} min
        </dd>
        <dt>Yaw · pitch · roll</dt>
        <dd>
          {a.yawDeg.toFixed(1)}° · {a.pitchDeg.toFixed(1)}° · {a.rollDeg.toFixed(1)}°
        </dd>
      </dl>
    </Panel>
  );
}

// ───────────────────────── clients
function Clients({ rt }: { rt: Runtime }) {
  const now = rt.engine.now();
  const sum = clientSummary(rt);
  const [open, setOpen] = useState<string | null>(null);
  const list = [...rt.host.clients.values()].filter((c) => !c.closed);
  return (
    <Panel title="Display clients" sub={`${sum.ok} live · ${sum.stale} stale · ${sum.lost} lost`}>
      <div className={styles.instrRow}>
        {list.map((c) => {
          const l = rt.host.link(c, now);
          const a = rt.host.alignmentMs(c);
          const im = rt.impairments.get(c.id) ?? NO_IMPAIRMENT;
          return (
            <div key={c.id} className={styles.clientCard}>
              <button type="button" className={styles.clientRow} onClick={() => setOpen(open === c.id ? null : c.id)} aria-expanded={open === c.id}>
                <span className={styles.link} data-link={l}>
                  {l}
                </span>
                <span className={styles.clientMain}>
                  {c.label} <span className={styles.note}>· {c.profile} · {c.transport}</span>
                </span>
                <span className={styles.clientSub}>
                  <span>age {c.status ? `${c.status.stateAgeMs} ms` : "—"}</span>
                  <span>{c.status ? `${c.status.updateHz.toFixed(0)} Hz` : ""}</span>
                  <span title="MET the client showed minus the host's MET at the same instant">{a !== null ? `ΔMET ${a.toFixed(1)} ms` : "ΔMET —"}</span>
                  <span title="Clock-offset uncertainty: half the round trip of the best ping">{c.status?.rttMs != null ? `±${(c.status.rttMs / 2).toFixed(1)} ms` : ""}</span>
                  <span>{c.status?.fps ? `${c.status.fps} fps` : ""}</span>
                </span>
              </button>
              {open === c.id && (
                <div className={styles.clientActions}>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => rt.host.control(c.id, "identify")}>
                      Identify
                    </button>
                    <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => rt.host.control(c.id, "resync")}>
                      Resync
                    </button>
                    {c.transport !== "loopback" && (
                      <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => rt.host.control(c.id, "close")}>
                        Close
                      </button>
                    )}
                  </div>
                  <label className={styles.field}>
                    <span className={styles.fieldHead}>
                      <span>Emulated delay</span>
                      <span className={styles.num}>{im.delayMs} ms</span>
                    </span>
                    <input className={styles.range} type="range" min={0} max={2000} step={10} value={im.delayMs} onChange={(e) => rt.setImpairment(c.id, { ...im, delayMs: Number(e.target.value) })} />
                  </label>
                  <label className={styles.field}>
                    <span className={styles.fieldHead}>
                      <span>Jitter</span>
                      <span className={styles.num}>± {im.jitterMs} ms</span>
                    </span>
                    <input className={styles.range} type="range" min={0} max={500} step={5} value={im.jitterMs} onChange={(e) => rt.setImpairment(c.id, { ...im, jitterMs: Number(e.target.value) })} />
                  </label>
                  <label className={styles.treeItem}>
                    <input type="checkbox" checked={im.down} onChange={() => rt.setImpairment(c.id, { ...im, down: !im.down })} /> Take the link down
                  </label>
                  <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => rt.setImpairment(c.id, NO_IMPAIRMENT)}>
                    Clear emulation
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// ───────────────────────── events
function Events({ rt }: { rt: Runtime }) {
  const ev = rt.engine.events.slice(-60).reverse();
  return (
    <Panel title="Event log" sub={`${rt.engine.events.length} events`}>
      <ol className={styles.events} aria-live="polite">
        {ev.map((e) => (
          <li key={e.i} className={styles.event} data-kind={e.kind}>
            <span className={`${styles.eventTime} ${styles.num}`}>{fmtMet(e.met)}</span>
            <span className={styles.eventText}>{e.text}</span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

// ───────────────────────── diagnostics
function Diagnostics({ rt }: { rt: Runtime }) {
  const st = rt.renderer?.stats;
  return (
    <section className={styles.panel}>
      <details className={styles.details} style={{ padding: "10px 14px" }}>
        <summary>Advanced diagnostics</summary>
        <dl className={styles.kv} style={{ marginTop: 8 }}>
          <dt>Protocol</dt>
          <dd>sset13-sync v1</dd>
          <dt>State sequence · messages sent</dt>
          <dd>
            {rt.host.seq} · {rt.host.sent}
          </dd>
          <dt>State rate · heartbeat · ping</dt>
          <dd>
            {TIMING.stateHz} Hz · {TIMING.heartbeatMs} ms · {TIMING.pingMs} ms
          </dd>
          <dt>Stale · lost thresholds</dt>
          <dd>
            {TIMING.staleMs} ms · {TIMING.lostMs} ms
          </dd>
          <dt>Config version</dt>
          <dd>{rt.engine.configVersion}</dd>
          <dt>Console frame rate</dt>
          <dd>{st ? `${st.fps} fps · ${st.frameMs.toFixed(1)} ms CPU` : "—"}</dd>
          <dt>Draw calls · views</dt>
          <dd>{st ? `${st.calls} · ${st.views}` : "—"}</dd>
        </dl>
        <p className={styles.note}>Measured in this browser. Mission-time alignment only; hardware frame-lock is not implemented or claimed.</p>
      </details>
    </section>
  );
}
