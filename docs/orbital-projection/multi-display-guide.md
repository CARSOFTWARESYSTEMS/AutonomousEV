# Multi-monitor and local-network demonstration

## Local development

```bash
npm install
npm run dev            # http://localhost:3000/space/human-spaceflight/projects/orbital-projection-screen
npx vitest run src/lib/orbital-projection src/components/orbital-projection
```

Production check (as the QA run does): `npm run build && npm run start -- --port 3100`, then
`node scripts/test-orbital-projection.cjs`. `next build` downloads Google Fonts, so it needs network.

## One computer, several monitors (BroadcastChannel)

1. Open the page and choose **03 Operate**. This window is Mission Control and holds the mission clock.
2. Pick a profile next to **Launch Display** (Nadir, Zenith, Forward, Aft, Custom, EVA, Overview) and press
   it. Each press opens an independent display window. Allow pop-ups for the site if the browser asks.
3. Drag each window to its monitor and press **F** in it for fullscreen (the browser requires a key press or
   click inside that window). **H** hides the overlay; **I** flashes the display's name.
4. The new window appears under **Display clients** with its state age, update rate, ΔMET (the MET it
   showed minus the host's at the same instant), clock uncertainty (±RTT/2) and frame rate.
5. Any window can also be opened directly:
   `…/orbital-projection-screen?client=display&profile=forward` (add `&quality=standard` on a weak GPU).

All windows must be in the same browser profile and on the same origin. Mission Control keeps sending while
its own tab is in the background.

## Several computers on one LAN (WebSocket relay)

1. On a facility PC with Node 20 or later, run:
   ```bash
   npm run orbital-projection:relay -- --port 8787 --host 0.0.0.0
   ```
   It prints its address; `http://<pc-address>:8787/health` shows connected peers and message counts.
2. In Mission Control, enter `ws://<pc-address>:8787` in **LAN relay** and press **Connect**. The chip turns
   to **Connected**.
3. On each display computer, open
   `https://<site>/space/human-spaceflight/projects/orbital-projection-screen?client=display&profile=nadir&relay=ws://<pc-address>:8787`
   Launch Display adds the relay to the URL automatically once Mission Control is connected.

Notes:

- A page served over HTTPS may not open a plain `ws://` connection to a LAN address (mixed content). For a
  LAN demonstration serve the site locally over HTTP (`npm run start`) on the same network, or put the relay
  behind TLS.
- The relay has no authentication and no TLS. Use it on a closed LAN only; `--allow-origin https://…`
  restricts which page origin may connect.
- The hosted website (serverless) cannot run the relay; it must run on a machine you control.

## What to show

- **Synchronisation:** change rate, seek, orbit or attitude in Mission Control; every display follows.
- **Fault:** Fault injection → Unplug RN-3 network: forward and aft go STALE after 1 s and LOST after 4 s,
  holding the last image; Restore all → they resynchronise. Unplug nadir video shows NO SIGNAL on the nadir
  display only.
- **Network emulation:** open a client row under Display clients and add delay, jitter or take the link
  down; the client reports its state age and recovers when cleared.
- **Recording:** Record, run the scenario, Stop, then Replay or export JSON/CSV.

## What is and is not synchronised

Mission time and configuration are synchronised; each display renders on its own. Frame presentation,
vsync and genlock are not synchronised and no hardware frame-lock is claimed. ΔMET is zero in steady state
by construction and only shows held, slewing or out-of-date state; the clock agreement itself is bounded
by ±RTT/2 of each display's best ping. Both are measured between browser processes on the machines in use
at that moment.
