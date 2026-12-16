"use client";
// An independent display client: what one viewport display or projector would run. It owns its renderer
// and its copy of the mission state, joins Mission Control over BroadcastChannel (same device) or the local
// WebSocket relay (?relay=ws://…, other devices), and degrades exactly as the protocol documents.
// H toggles the overlay, F requests fullscreen, I identifies the display.
import { useEffect, useRef, useState } from "react";
import { Maximize2 } from "lucide-react";
import { fmtMet } from "@/lib/orbital-projection/engine/engine";
import { referenceConfig } from "@/lib/orbital-projection/engine/mission";
import { PROFILES, type ProfileId } from "@/lib/orbital-projection/engine/viewports";
import { evaluate } from "@/lib/orbital-projection/hardware/connectivity";
import { newClientId, SyncClient, type Link } from "@/lib/orbital-projection/sync/client";
import { BroadcastTransport, channelName, ImpairedTransport, SocketTransport, type Transport } from "@/lib/orbital-projection/sync/transport";
import { Renderer } from "../three/Renderer";
import { Adapt, profileCamera, SpaceStage, targetExposure, type SpaceParams } from "../three/SpaceStage";
import { defaultQuality, type Quality } from "../three/quality";
import { initialTextures, streamTextures } from "../three/textures";
import styles from "../op.module.css";

interface Hud {
  id: string;
  label: string;
  profile: ProfileId;
  link: Link;
  met: number | null;
  rate: number;
  running: boolean;
  offsetMs: number | null;
  rttMs: number | null;
  hz: number;
  fps: number;
  transport: string;
  relayState: string;
  video: "ok" | "no-signal" | "off";
  reason: string;
  identify: boolean;
  events: string[];
}

const isProfile = (p: string | null): p is ProfileId => !!p && PROFILES.some((x) => x.id === p);

export default function DisplayClient() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const clientRef = useRef<SyncClient | null>(null);
  const [hud, setHud] = useState<Hud | null>(null);
  const [show, setShow] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current, el = viewRef.current;
    if (!canvas || !el) return;
    const q = new URLSearchParams(window.location.search);
    const profile: ProfileId = isProfile(q.get("profile")) ? (q.get("profile") as ProfileId) : "nadir";
    const relay = q.get("relay");
    const quality = (["standard", "high", "ultra"].includes(q.get("quality") ?? "") ? q.get("quality") : defaultQuality()) as Quality;
    // A stable id per window, so a reload rejoins as the same display.
    const id = sessionStorage.getItem("sset13-display-id") ?? newClientId();
    sessionStorage.setItem("sset13-display-id", id);
    const inner: Transport = relay && /^wss?:\/\//.test(relay) ? new SocketTransport(relay) : new BroadcastTransport(channelName(referenceConfig().missionId));
    const transport = new ImpairedTransport(inner, () => id);
    const label = `${PROFILES.find((p) => p.id === profile)?.short ?? profile} display ${id.slice(2)}`;
    const client = new SyncClient(transport, id, profile, label);
    clientRef.current = client;
    client.onControl = (a) => {
      if (a === "close") window.close();
    };
    const size = () => (client.size = { width: Math.round(window.innerWidth * devicePixelRatio), height: Math.round(window.innerHeight * devicePixelRatio) });
    size();
    window.addEventListener("resize", size);
    client.start();
    document.title = `${label} · SsET 13 display client`;

    const r = new Renderer(canvas, quality);
    const space = new SpaceStage(r.gl, initialTextures(), quality);
    const sig = { cancelled: false };
    streamTextures(quality, Math.min(8, r.maxAnisotropy), (t) => !sig.cancelled && space.setTextures(t), sig).catch(() => {});
    const adapt = new Adapt(1);
    let video: Hud["video"] = "ok", reason = "";
    r.onBeforeFrame((info) => {
      const snap = client.snapshot;
      if (snap) {
        const p = evaluate(snap.config.faults).profile.get(client.profile);
        video = p?.video === "off" ? "off" : p?.video === "no-signal" ? "no-signal" : "ok";
        reason = p?.reasons[0] ?? "";
        client.video = video === "ok" ? "ok" : "no-signal";
      }
      const d = video === "ok" ? client.derived() : null;
      if (d) {
        space.frame(d, info.time);
        adapt.update(targetExposure(d, "exterior"), info.dt || 1 / 60);
      }
    });
    const off = r.add("display", {
      el,
      stage: space,
      params: (): SpaceParams | null => {
        if (video !== "ok" || !client.snapshot) return null;
        const d = client.derived();
        if (!d) return null;
        client.frame();
        return { d, config: client.snapshot.config, camera: profileCamera(client.profile, performance.now() / 1000), exposure: adapt.value, exterior: true, interior: false, nightGain: 0.006 };
      },
    });
    r.run();
    // Exposed for the automated visual and timing checks, like the console runtime.
    (globalThis as { __orbitalDisplay?: unknown }).__orbitalDisplay = { renderer: r, space, client };

    // Closing the window does not unmount React: say goodbye as the page goes away.
    const leaving = () => client.bye();
    window.addEventListener("pagehide", leaving);

    const tick = setInterval(() => {
      const st = client.status();
      const s = client.snapshot;
      setHud({
        id,
        label,
        profile: client.profile,
        link: client.link(),
        met: client.snapshot ? client.displayMet() : null,
        rate: s?.clock.rate ?? 0,
        running: s?.clock.running ?? false,
        offsetMs: st.offsetMs,
        rttMs: st.rttMs,
        hz: st.updateHz,
        fps: st.fps,
        transport: inner.kind === "socket" ? `Relay ${relay}` : "BroadcastChannel (this device)",
        relayState: inner.state(),
        video,
        reason,
        identify: client.identifyUntil > performance.now(),
        events: client.events.slice(-4).map((e) => e.text),
      });
    }, 250);

    return () => {
      sig.cancelled = true;
      window.removeEventListener("pagehide", leaving);
      clearInterval(tick);
      window.removeEventListener("resize", size);
      off();
      client.stop();
      transport.close();
      inner.close();
      space.dispose();
      r.dispose();
      clientRef.current = null;
    };
  }, []);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "h" || e.key === "H") setShow((s) => !s);
      if (e.key === "f" || e.key === "F") void document.documentElement.requestFullscreen?.().catch(() => {});
      if ((e.key === "i" || e.key === "I") && clientRef.current) clientRef.current.identifyUntil = performance.now() + 4000;
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  const h = hud;
  return (
    <div className={styles.display} data-hud={show ? "true" : "false"}>
      <canvas ref={canvasRef} className={styles.canvas} aria-label="Display client output" />
      <div ref={viewRef} style={{ position: "absolute", inset: 0 }} />
      {h && h.video !== "ok" && (
        <div className={styles.noSignal} data-off={h.video === "off" ? "true" : "false"} style={{ zIndex: 2 }}>
          <strong>{h.video === "off" ? "" : "NO SIGNAL"}</strong>
          <span>{h.video === "off" ? "" : `Emulated fault: ${h.reason || "video input lost"}`}</span>
        </div>
      )}
      {h && h.link === "lost" && h.video === "ok" && <div className={styles.lostVeil} style={{ zIndex: 2 }}>Link lost · holding the last state</div>}
      {h && h.link === "waiting" && (
        <div className={styles.noSignal} style={{ zIndex: 2, background: "#05080f" }}>
          <strong>Waiting for Mission Control</strong>
          <span>{h.transport.startsWith("Relay") ? `Connecting to the relay (${h.relayState})` : "Open Operate on this device in another tab or window"}</span>
        </div>
      )}
      {h?.identify && <div className={styles.identify}>{h.label}</div>}
      {show && h && (
        <div className={styles.dispHud}>
          <div className={styles.dispCard} role="status">
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
              <strong style={{ fontSize: 13 }}>{h.label}</strong>
              <span className={styles.link} data-link={h.link === "waiting" ? "stale" : h.link}>
                {h.link}
              </span>
            </div>
            <dl className={styles.kv} style={{ marginTop: 8 }}>
              <dt>Profile</dt>
              <dd>{PROFILES.find((p) => p.id === h.profile)?.label}</dd>
              <dt>MET shown</dt>
              <dd>
                {h.met !== null ? fmtMet(h.met) : "—"} {h.met !== null ? `· ${h.rate}×${h.running ? "" : " paused"}` : ""}
              </dd>
              <dt>Clock offset · RTT</dt>
              <dd>{h.offsetMs !== null ? `${h.offsetMs.toFixed(1)} ms · ${h.rttMs?.toFixed(1)} ms` : "measuring…"}</dd>
              <dt>State updates · frames</dt>
              <dd>
                {h.hz.toFixed(0)} Hz · {h.fps} fps
              </dd>
              <dt>Transport</dt>
              <dd style={{ maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis" }}>{h.transport}</dd>
            </dl>
            {h.events.length > 0 && (
              <ol className={styles.list} style={{ marginTop: 6, fontSize: 11, color: "#91a3b8" }}>
                {h.events.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ol>
            )}
            <p className={styles.note} style={{ color: "#91a3b8", margin: "6px 0 0" }}>
              Measured by this client. Mission-time alignment only, no hardware frame-lock. H hides this card.
            </p>
          </div>
          <button type="button" className={styles.btn} onClick={() => void document.documentElement.requestFullscreen?.().catch(() => {})} aria-label="Full screen">
            <Maximize2 size={14} /> Full screen
          </button>
        </div>
      )}
    </div>
  );
}
