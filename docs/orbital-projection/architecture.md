# Architecture and interfaces

SsET 13 Orbital Projection Screen — proof of concept at
`/space/human-spaceflight/projects/orbital-projection-screen`.

## One engine, three modes

```
                       ┌──────────────────────────── page (one per browser tab) ───────────────────────────┐
                       │                                                                                    │
  Commands ──────────► │  MissionEngine ──► SyncHost ──► BroadcastChannel ──► display windows (same device)  │
  (Experience scenes,  │   (config +         │  ▲        WebSocket relay  ──► display clients (other devices)│
   Operate controls,   │    clock, events)   │  │        LoopbackHub      ──► the six wall clients in Operate │
   demo steps)         │        │            │  └── heartbeats, pings, status                               │
                       │        ▼            ▼                                                              │
                       │   derive(config, MET) ──► Renderer (one WebGL canvas, scissored views)            │
                       │                            ├─ SpaceStage     Earth, atmosphere, stars, station     │
                       │                            ├─ FacilityStage  hall, mockup, EVA screen, rack, MCC   │
                       │                            └─ HardwareStage  assemblies A–I, tools                 │
                       │   Recorder / replay   ·   evaluate(faults) → facility state (power, video, network) │
                       └────────────────────────────────────────────────────────────────────────────────────┘
```

- **State.** `MissionEngine` (`src/lib/orbital-projection/engine/engine.ts`) holds the only authoritative
  state: the mission configuration (orbit, Sun model, attitude, scenario, hardware faults) and the
  mission clock (MET, rate, running). Every view is a pure function of `derive(config, met)`; nothing runs
  on its own timer. Commands (`play`, `pause`, `reset`, `seek`, `rate`, `orbit`, `environment`,
  `attitude`, `epoch`, `scenario`, `faults`, `load`) are validated and logged as events.
- **Modes.** Experience, Engineering and Operate are React views over the same `Runtime`
  (`src/components/orbital-projection/runtime.ts`). Switching modes never resets the mission.
- **Rendering.** One `THREE.WebGLRenderer` per page (`three/Renderer.ts`). Each view is a DOM element; per
  frame the renderer measures the element, scissors its rectangle and asks the view's stage to draw it.
  The Mission Control wall, the Experience stage and inspector previews share textures, the shadow map
  and the frame. Facility displays and EVA projector segments render the space stage into render targets
  on a per-frame budget (1, 2 or 4 feeds per frame for Standard, High, Ultra).
- **Director** (`director.ts`). Camera shots (chase, interior, window, EVA, globe, facility, hardware).
  Shots of the same kind ease; a change of kind fades through a cut.

## Source map

| Area | Path |
|---|---|
| Orbit, Sun, frames, eclipse, attitude, viewports, scenarios, engine, recorder | `src/lib/orbital-projection/engine/` |
| Sync protocol, host, client, transports, unthrottled timers | `src/lib/orbital-projection/sync/` |
| Hardware registry (A–I, 106 entries) and connectivity model | `src/lib/orbital-projection/hardware/` |
| Optics: throw, keystone, homography, cylinder layout, blending, parallax | `src/lib/orbital-projection/optics/` |
| Requirements, experiments, verification map, references | `src/lib/orbital-projection/content/` |
| Renderer and stages | `src/components/orbital-projection/three/` |
| Experience (30 scenes, instruments) | `src/components/orbital-projection/experience/` |
| Engineering (hardware, facility, connectivity, optics, docs tabs) | `src/components/orbital-projection/engineering/` |
| Operate, display client, launch | `src/components/orbital-projection/operate/` |
| Executive demo | `src/components/orbital-projection/demo/Demo.tsx` |
| LAN relay | `scripts/orbital-projection-sync-relay.mjs` |
| Browser acceptance and visual QA | `scripts/test-orbital-projection.cjs` |
| Route | `src/app/space/human-spaceflight/projects/orbital-projection-screen/page.tsx` |

The generic `[slug]` project template and its `studio` page no longer generate this slug: the dedicated
route replaces them. `…/orbital-projection-screen/studio` redirects to the new page.

## Synchronisation protocol (`sset13-sync`, version 1)

JSON messages, each `{ p: "sset13-sync", v: 1, type, … }`; anything else is dropped.

| Message | From → to | Content |
|---|---|---|
| `state` | host → all, 20 Hz and on every change | sequence, host wall time `sent`, engine snapshot (config, clock, mode) |
| `heartbeat` | host and clients, every 500 ms | client status: profile, last sequence, state age, update rate, clock offset, RTT, fps, shown MET, link, video |
| `hello` / `bye` | client → host | join (profile, label) and leave |
| `ping` / `pong` | client ↔ host, every 1 s | NTP-style times t0, t1, t2, t3 |
| `control` | host → client | `resync`, `identify`, `profile`, `close` |
| `impair` | host → client | emulated delay, jitter, loss, link-down (operator network emulation) |

- **Clock offset.** θ = ((t1 − t0) + (t2 − t3)) / 2 and δ = (t3 − t0) − (t2 − t1) (RFC 5905); a filter of
  the last eight samples keeps the minimum-delay one.
- **Shown MET.** MET at the snapshot plus (host-now − `sent`) × rate, where host-now = local time + θ.
- **Degraded behaviour.** OK below 1 s of state age; STALE above 1 s (keeps extrapolating, amber);
  LOST above 4 s (holds the MET reached at the loss, dims, says so); on return a jump under 2 s is slewed
  out over 0.5 s, a larger one is cut.
- **ΔMET** reported per client is the MET the client showed at its heartbeat minus the host's MET at the
  same instant (the client's send time corrected by θ). In steady state it is zero by construction, because
  both sides extrapolate the same stamped state; it becomes non-zero while a client holds (LOST), slews
  after a resync, or still extrapolates a state the host has already changed (a seek or rate change in
  flight, emulated delay). It is not a measure of clock agreement or frame presentation.
- **Clock uncertainty** is ±RTT/2 of the client's best ping: the bound on the offset estimate's error, and
  so on how far its MET can differ from the host's when nothing is in flight.
- **Not synchronised:** frame presentation, vsync, genlock or frame-lock. A facility would add Quadro
  Sync-class frame lock and PTP (IEEE 1588) timing; neither is implemented or claimed.
- **Background tabs.** Browsers throttle timers in hidden tabs, so the host's publish and heartbeat ticks
  run from a dedicated worker (`sync/timer.ts`), falling back to `setInterval` where workers are not
  available.

## Transports

| Transport | Reach | Where |
|---|---|---|
| `LoopbackHub` | in page | the six wall clients of Operate; each wrapped in `ImpairedTransport` for emulation |
| `BroadcastChannel` | windows and tabs of one browser profile, same origin | Launch Display, `?client=display&profile=…` |
| WebSocket relay | other devices on the LAN | `npm run orbital-projection:relay`, then Connect in Operate; displays add `&relay=ws://host:8787` |

A serverless deployment (Vercel) cannot hold persistent WebSockets, so the relay is a separate Node
process for a facility PC. It forwards protocol messages only, has no state, no authentication and no TLS,
and is for a closed LAN.

## Display client

`?client=display&profile=nadir|zenith|forward|aft|custom|eva|overview[&relay=ws://…][&quality=standard|high|ultra]`
renders one profile full-window with its own renderer and its own copy of the state. H toggles the
overlay, F requests fullscreen, I identifies. It evaluates the connectivity model on the faults it
receives, so an emulated cut video cable shows NO SIGNAL on that client.

## Recording format

`sset13-recording` version 1 (`engine/recorder.ts`): start configuration, every event with a full
configuration copy after each change, and state samples every 0.5 s (MET, rate, sub-satellite point,
altitude, β, illumination, attitude, client count, console fps). CSV export holds the samples. Replay is
keyframe-based and locks live control until the operator exits.

## Rendering profiles

| Profile | Max DPR | Atmosphere steps | Earth imagery | Shadow map | Feed target | MSAA |
|---|---|---|---|---|---|---|
| Standard | 1.25 | 12 | 2k | 1024 | 384 px | off |
| High | 2 | 20 | 4k + regional 4k | 2048 | 640 px | on |
| Ultra | 2.5 | 32 | 4k + regional 4k | 4096 | 1024 px | on |

Phones and coarse pointers start in Standard. The atmosphere march uses a precomputed sun-path
optical-depth table (`three/env/transmittance.ts`, verified against the analytic functions within 0.0052)
and takes fewer steps on short paths; grazing limb rays keep the full count.
