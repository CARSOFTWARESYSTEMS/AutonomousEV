# Verification and validation

Generated 2026-12-16 from `docs/orbital-projection/evidence/*.json` by `scripts/orbital-projection-docs.mts`. Re-run the browser QA and this script to refresh it.

Verification here means: the software does what the model and the interfaces say, checked by automated tests and recorded browser runs. **Validation** — showing the system is fit for HSFC crew training — has **not** been performed and needs the facility hardware, HSFC acceptance criteria and comparison with flight imagery or trusted simulators.

## Unit and functional tests (Vitest)

Recorded in `evidence/test-results.json`: **61 of 61 passed**, 0 failed, in 5 files.

### `src/lib/orbital-projection/engine/physics.test.ts`

| Test | Result |
|---|---|
| orbit (circular two-body) › 400 km reference: period ≈ 92.6 min and speed ≈ 7.67 km/s | passed |
| orbit (circular two-body) › radius is constant, velocity is perpendicular and of circular magnitude | passed |
| orbit (circular two-body) › orbit normal is r × v and gives the inclination | passed |
| orbit (circular two-body) › matches an independent RK4 integration of the equations of motion within 1 m over two orbits | passed |
| orbit (circular two-body) › viewing geometry at 400 km: horizon dip ≈ 19.8°, Earth angular radius ≈ 70.2° | passed |
| ephemeris and Earth rotation › GMST at J2000.0 is 280.46°, and advances 360.9856° per day | passed |
| ephemeris and Earth rotation › solar declination at the 2026 solstices and equinox | passed |
| ephemeris and Earth rotation › subsolar point at 12:00 UTC on 21 Dec 2026 is near 23.4° S, 0° (± equation of time) | passed |
| ephemeris and Earth rotation › Earth–Sun distance in December is near perihelion (≈ 0.984 AU) | passed |
| eclipse and illumination › β = 0, 400 km: cylindrical eclipse ≈ 36 min (the POC reference value) | passed |
| eclipse and illumination › the numerically found shadow entry and exit agree with the analytic duration within 0.1 s | passed |
| eclipse and illumination › β set in the experiment mode is the β the geometry produces | passed |
| eclipse and illumination › eclipse shrinks with β and vanishes beyond β* ≈ 70.2° (continuous sunlight) | passed |
| eclipse and illumination › conical model: penumbra lasts ≈ 8–10 s at β = 0, and full shadow lies inside the cylindrical shadow | passed |
| eclipse and illumination › disc overlap: none, partial and full | passed |
| eclipse and illumination › grazing sunlight reddens: red survives better than blue, and high tangents are clear | passed |
| eclipse and illumination › illumination is consistent: sunlit when the Sun is above the local horizon | passed |
| attitude, frames and viewports › 3-2-1 Euler angles round-trip through the quaternion | passed |
| attitude, frames and viewports › LVLH: body +X is the velocity, body +Z points at the Earth's centre | passed |
| attitude, frames and viewports › the nadir viewport camera looks at the Earth's centre; zenith looks away | passed |
| attitude, frames and viewports › pitching the spacecraft 90° nose-down turns the forward viewport to nadir | passed |
| attitude, frames and viewports › camera basis is orthonormal with up on screen | passed |

### `src/lib/orbital-projection/hardware/hardware.test.ts`

| Test | Result |
|---|---|
| hardware registry › ids are unique, every parent exists and every assembly has its root | passed |
| hardware registry › every graph node, reference and spec reference resolves | passed |
| hardware registry › every part removed in a teardown has an assembly direction | passed |
| hardware registry › search finds components by name and id | passed |
| physical connection integrity › every cable terminates at two existing nodes on named ports | passed |
| physical connection integrity › every video chain is continuous: render node → transmitter → receiver → display | passed |
| physical connection integrity › every load and active device has a power input; every render node has two | passed |
| hardware behaviour under faults › nominal: everything powered, reachable and showing video | passed |
| hardware behaviour under faults › a disconnected video cable: that display loses signal, the console can name the cable | passed |
| hardware behaviour under faults › network interruption: the render node stays powered but stops receiving state | passed |
| hardware behaviour under faults › PDU-A off: redundant supplies keep the nodes and switch up; single-fed GM-1 stops | passed |
| hardware behaviour under faults › mains failure: UPS on battery carries the rack; mockup displays and projectors go dark | passed |
| hardware behaviour under faults › every preset is accepted by the evaluator | passed |

### `src/lib/orbital-projection/sync/sync.test.ts`

| Test | Result |
|---|---|
| mission engine › advances only while running, at the set rate, and never leaps after a stall | passed |
| mission engine › seek, reset and validated orbit changes; every command is logged | passed |
| mission engine › a scenario can place the clock just before the next eclipse entry | passed |
| mission engine › logs eclipse entry and exit as the clock crosses them | passed |
| recording and replay › replay reproduces the recorded mission time and configuration | passed |
| synchronisation protocol › rejects foreign or wrong-version messages | passed |
| synchronisation protocol › NTP offset arithmetic | passed |
| synchronisation protocol › a client shows the host's mission time, after estimating a 5 s clock skew | passed |
| synchronisation protocol › a goodbye marks the display closed; a later heartbeat (window restored) reopens it | passed |
| synchronisation protocol › host registers the client and measures its alignment from heartbeats | passed |
| synchronisation protocol › stale after 1 s, lost after 4 s holding the last state, then recovers by a cut | passed |
| synchronisation protocol › an emulated one-way delay doubles the round trip, keeps the offset unbiased and shows in the state age | passed |
| synchronisation protocol › emulated loss drops state; link-down cuts it; the management path restores it | passed |
| synchronisation protocol › one host, several clients: same environment, different perspectives | passed |

### `src/lib/orbital-projection/optics/optics.test.ts`

| Test | Result |
|---|---|
| projection geometry › throw ratio = distance / width, and an on-axis projector draws a rectangle of that width | passed |
| projection geometry › pitching the projector produces keystone; lens shift moves the image without it | passed |
| projection geometry › homography maps the four points exactly and inverts | passed |
| projection geometry › keystone correction finds a rectangle inside the keystoned image | passed |
| projection geometry › off-axis frustum is symmetric for a centred eye and skews when the head moves | passed |
| projection geometry › luminance and acuity figures | passed |
| three-projector cylindrical blend › covers 156° with 9° overlaps | passed |
| three-projector cylindrical blend › blends to constant light across the arc when the gamma is matched | passed |
| three-projector cylindrical blend › a gamma mismatch leaves a visible band in each overlap | passed |

### `src/components/orbital-projection/three/env/transmittance.test.ts`

| Test | Result |
|---|---|
| sun-path transmittance table › matches the analytic transmittance within 0.01 absolute wherever the Sun is above the local horizon | passed |
| sun-path transmittance table › keeps the colour of grazing light: red transmits more than blue near the horizon | passed |
| sun-path transmittance table › is clear high in the atmosphere toward the zenith | passed |

## Browser acceptance (Playwright)

Browser run 2026-12-16T15:16:30.889Z → 2026-12-16T15:23:05.771Z, HeadlessChrome/151.0.7922.34, GPU `ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)`, against a production build (`next start`).

**12 of 12 checks passed**; 0 page errors.

| Check | Result | Duration |
|---|---|---|
| Experience: 30 scenes render and audit clean at desktop 1440×900 | pass | 89.8 s |
| Experience: 30 scenes render and audit clean at laptop 1280×800 | pass | 88.9 s |
| Experience: 30 scenes render and audit clean at phone 390×844 | pass | 88.3 s |
| Engineering: eight sections, hardware tools and the 11-tab inspector | pass | 19.6 s |
| Operate: fault injection drives clients STALE/LOST and recovery resynchronises | pass | 11.4 s |
| Operate: recording, JSON and CSV export, replay | pass | 5.8 s |
| Display client in its own window joins over BroadcastChannel and follows the mission clock | pass | 16.8 s |
| Display client on a separate browser context joins through the local WebSocket relay | pass | 8.3 s |
| Executive demo: ten live steps without covering the workspace | pass | 30.2 s |
| Opening and light theme | pass | 8.4 s |
| Phone: opening, engineering and operate fit the screen | pass | 11.1 s |
| Tablet 768×1024: opening, a scene, engineering and operate fit the screen | pass | 13.7 s |

Layout audits: 125 screens checked for clipped text, controls past the screen edge, overlapping floating panels and horizontal overflow; 0 with findings.

## Synchronisation measurements (this run, one machine)

- **Fault "Unplug RN-3 network"** (in-page wall clients): STALE after 1078 ms, LOST after 4081 ms (thresholds 1000 / 4000 ms, sampled every 100 ms), recovered 84 ms after restore; unaffected client stayed "ok".
- **Display window over BroadcastChannel:** joined 536 ms after opening; MET difference 0 to 0 ms over 10 heartbeats (zero in steady state by construction: host and client extrapolate the same stamped state); clock offset 0.2 ms and RTT 0.6 ms (medians), so the clock is known to ±0.30 ms; state updates 20.5 Hz; client frame rate 61 fps (median, includes start-up); with an emulated 300 ms one-way delay the state age read 323 ms; after an emulated link-down it recovered 11 ms after the link came back; window close reported to the host: true.
- **Display in a separate browser context through the WebSocket relay:** joined 573 ms after opening; host sees transport socket, link connected. Steady state (6 samples 0.5 s apart, after 3 s), medians: 20.5 Hz state updates, RTT 1 ms, clock offset -0.5 ms, state age 12 ms, 49 fps; links ok. Relay health at the end: {"relay":"sset13-sync","connected":2,"messages":221,"bytes":84263,"rejected":0}. Both clients on one machine (loopback); LAN timing not measured here.

All of these are browser processes on one Apple M1 computer. They say nothing about LAN latency, display latency or frame presentation; hardware frame-lock was not tested.

## Verification map

| Group | File | Covers |
|---|---|---|
| physics | `src/lib/orbital-projection/engine/physics.test.ts` | Period and velocity, RK4 cross-check, GMST, solar declination, eclipse duration and β*, penumbra, Euler/quaternion round trip, LVLH and viewport cameras. |
| sync | `src/lib/orbital-projection/sync/sync.test.ts` | Clock behaviour, command log, eclipse events, replay, protocol validation, clock-offset estimate, stale/lost/recovery, emulated delay, multi-client consistency. |
| hardware | `src/lib/orbital-projection/hardware/hardware.test.ts` | Registry integrity, cable terminations, continuous video chains, redundant power, fault behaviour for every preset. |
| optics | `src/lib/orbital-projection/optics/optics.test.ts` | Throw ratio, keystone and lens shift, homography, off-axis frustum, luminance and acuity, cylindrical blend uniformity and gamma mismatch. |

Also: `src/components/orbital-projection/three/env/transmittance.test.ts` (atmosphere optical-depth table against the analytic functions).

## What validation still needs

- HSFC acceptance criteria and the RFP's display, projector, render-node and facility specifications.
- Measured luminance, contrast, colour and uniformity on the selected displays and EVA screen (calibration camera, photometer).
- Frame-lock and PTP timing on the selected GPUs and network, measured with photodiodes or a high-speed camera.
- End-to-end latency from Mission Control to photons on each display.
- Comparison of rendered views with flight imagery for given times, attitudes and orbits.
- Crew and instructor evaluation in the mock-up.

## Documented limitations

- Circular two-body orbit: no J2, drag or third bodies; suitable for visual timing, not flight dynamics.
- Cylindrical eclipse for durations (the POC reference); conical model for the penumbra appearance.
- Low-precision solar ephemeris (≈0.01°) and IAU 1982 GMST; no polar motion or UT1−UTC.
- Representative station and facility geometry; not HSFC-approved and not the BAS design.
- Browser synchronisation of mission time only; no hardware frame-lock was tested.
- Performance figures are measured on the viewing device at the moment shown; they are not facility hardware figures.
