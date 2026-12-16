# Completion report — SsET 13 Orbital Projection Screen POC

Route `/space/human-spaceflight/projects/orbital-projection-screen`, Mission ANTARIKSH Research Lab.
Report date 16 December 2026. Nothing has been committed; every change below is in the working tree.

Status words used here: **Completed** — built and exercised by an automated test or a recorded browser
check; **Partial** — built but only part of it is exercised, or it falls short of the brief; **Not
implemented** — absent. Nothing is **validated**: validation needs the facility hardware and HSFC.

## 1. Files

**Created**

| Path | What |
|---|---|
| `src/app/space/human-spaceflight/projects/orbital-projection-screen/page.tsx` | The route, inside the lab shell (same chrome and access rule as before) |
| `src/app/space/human-spaceflight/projects/orbital-projection-screen/studio/page.tsx` | Redirects the old Studio URL to Engineering → Hardware |
| `src/lib/orbital-projection/` (26 files, ≈3.4k lines) | Engine (orbit, ephemeris, illumination, attitude, viewports, scenarios, recorder), sync protocol/host/client/transports/worker timer, hardware registry and connectivity, optics, requirements and references, 5 test files |
| `src/components/orbital-projection/` (39 files, ≈10.9k lines) | Runtime, renderer and stages (space, station exterior/interior, facility, hardware), director and rig, Experience, Engineering, Operate, display client, executive demo, styles |
| `public/space/human-spaceflight/orbital-projection/earth/` (6 files, 7.0 MB) | NASA VIIRS and Black Marble imagery as WebP |
| `scripts/orbital-projection-sync-relay.mjs` | Dependency-free LAN WebSocket relay |
| `scripts/test-orbital-projection.cjs` | Browser acceptance and visual QA (Playwright) |
| `scripts/orbital-projection-docs.mts` | Generates the data- and evidence-driven documents |
| `docs/orbital-projection/` | The documents listed in [README.md](README.md), and `evidence/` |

**Modified**

| Path | Change |
|---|---|
| `src/app/space/human-spaceflight/projects/[slug]/page.tsx` | No longer generates this slug (the dedicated route serves it) |
| `src/app/space/human-spaceflight/projects/[slug]/studio/page.tsx` | Same, for the Studio page |
| `package.json` | Adds `npm run orbital-projection:relay` |

No other project, SsET system or CubeTwin file was changed.

## 2. Architecture

One authoritative `MissionEngine` (configuration + mission clock + event log) feeds a `SyncHost`, which
publishes stamped state at 20 Hz to display clients over an in-page hub, BroadcastChannel or a WebSocket
relay. Every view — the Experience stage, the six-tile wall, launched display windows, the facility's
own screens — is a pure function of that state, drawn by one WebGL renderer per page with scissored
views. Details: [architecture.md](architecture.md).

## 3. Functionality

| Area | Status | Evidence |
|---|---|---|
| Opening view, three modes on one engine, deep links | Completed | Browser checks "Opening and light theme", scene sweeps |
| Experience: 5 acts, 15 chapters, 30 scenes with live instruments | Completed | 30 scenes × 3 sizes audited and photographed |
| Orbital environment: Earth (VIIRS day, Black Marble night), single-scattering atmosphere, stars, Sun, eclipse, penumbra | Completed (single scattering only) | Physics tests; transmittance table test; screenshots |
| Spacecraft exterior and interior (representative, BAS-inspired, not HSFC-approved) | Completed | Scenes 2–4, 11–12, 21–23 |
| Module viewports (nadir, zenith, forward, aft, custom) and EVA positions | Completed | Scenes 4, 11, 12, 21–22; viewport tests |
| Terrestrial facility (hall, mock-up, viewport displays, EVA screen, rack, Mission Control) | Completed (representative) | Scenes 13–15, 24–26, 29 |
| Hardware digital twins A–I, explorer, 11-tab inspector, X-ray, cutaway, measure | Completed (representative geometry) | Browser check "Engineering…"; hardware tests |
| Physical connectivity model and fault evaluation | Completed | Hardware tests (cable continuity, power redundancy, faults) |
| Optics lab: keystone, lens shift, cylinder blending, luminance, window parallax | Completed (calculations and diagrams) | Optics tests |
| 15 experiments | Completed (each is a configuration of the working code) | [experiments.md](experiments.md) |
| Mission Control: scenarios, clock, orbit, attitude, β experiment | Completed | Browser checks |
| Independent display clients (Launch Display, `?client=display`) | Completed in software | Browser check with a separate window |
| Multi-display synchronisation over BroadcastChannel | Completed in software | Measured, see §8 |
| Multi-display over the LAN relay | Partial: exercised on one machine (loopback) only | Browser check through the relay |
| Fault injection and recovery; network emulation (delay, jitter, loss, link-down) | Completed in software | Browser checks; sync tests |
| Recording, replay, JSON and CSV export | Completed | Browser check; recorder test |
| Executive 10-minute demo on the live simulator | Completed | Browser check of all ten steps |
| Responsive: desktop, laptop, tablet, phone | Completed for the layouts checked | Audits at four sizes |
| Dark and light themes | Completed | Browser check of the light theme |
| Accessibility | Partial: keyboard shortcuts, labels, live regions, reduced motion; no screen-reader or WCAG audit | — |
| Hardware frame-lock, PTP, genlock | Not implemented (needs hardware) | — |
| Multiple scattering, ocean glint model, live weather | Not implemented | — |

## 4. Visual assets

All geometry, materials and the star field are procedural, written for this page: station modules,
arrays, radiators, airlock and interior (racks, ring frames, handrails, ducts, lights); the hall,
mock-up, EVA screen, projectors, rack, cabling and Mission Control; the nine hardware assemblies part by
part. No third-party 3D models were used.

## 5. External assets and licences

NASA GIBS VIIRS corrected reflectance (day, global and regional) and NASA Earth Observatory Black Marble
2016 (night): NASA imagery, free to use with credit, no endorsement. Details and the reference registry:
[references-and-provenance.md](references-and-provenance.md).

## 6. Equations

Two-body circular orbit (period, speed, state vectors), horizon geometry, low-precision solar ephemeris,
IAU 1982 GMST, β angle, cylindrical eclipse fraction and shadow crossings, conical penumbra, grazing
transmittance, frame transforms (ECI/ECEF/LVLH/body), window field of view, single-scattering
atmosphere, NTP offset and delay, throw ratio, keystone and homography, edge-blend weights, screen
luminance. See [scientific-model.md](scientific-model.md).

## 7. Requirement coverage

| Id | Requirement | Status |
|---|---|---|
| REQ-01 | Integrated visual display system | Demonstrated in software (POC) |
| REQ-02 | Synchronised orbital Earth views | Demonstrated in software (POC) |
| REQ-03 | Space backgrounds | Demonstrated in software (POC) |
| REQ-04 | Day/night transitions | Demonstrated in software (POC) |
| REQ-05 | Module viewports | Demonstrated in software (POC) |
| REQ-06 | EVA simulation activities | Partially demonstrated |

None is validated. Traceability to modules, scenarios and tests: [traceability.md](traceability.md).

## 8. Test execution results

Recorded on 16 December 2026 against a production build (`next start`), on one Apple M1 computer
(headless Chromium 151, ANGLE Metal). Full detail: [verification-and-validation.md](verification-and-validation.md).

| Suite | Result |
|---|---|
| Unit and functional tests (Vitest, 5 files: physics, transmittance table, optics, hardware, sync) | **61 of 61 passed** |
| Browser acceptance checks (Playwright, `scripts/test-orbital-projection.cjs`) | **12 of 12 passed**, 0 page errors |
| Layout audits (clipped text, controls past the screen edge, overlapping panels, horizontal overflow) | 125 screens, 0 findings |
| Visual QA | 30 scenes at 1440 × 900, 1280 × 800 and 390 × 844, plus tablet 768 × 1024 screens; contact sheets in [visual-qa-report.md](visual-qa-report.md) |
| Type check (`tsc`) and lint (ESLint) on the new code | Clean |
| Production build (`next build`) | Passed; the route and its Studio redirect are static |

Reviewing the screenshots, and the audits once corrected, found eleven defects in the page and one in
the QA script itself (its overlap audit never compared panels). All twelve are fixed and listed in the
visual QA report. They included Earth's night side in the opening view, the grey nadir window, blank
facility shots, black viewport previews, and controls on phones that were off-screen or hidden but still
reachable by keyboard.

## 9. Rendering performance (measured, one machine)

| Size | Frame rate min / median / max | CPU frame time, median | Draw calls, median (max) |
|---|---|---|---|
| Desktop 1440 × 900, DPR 2 | 53 / 61 / 61 fps | 1.47 ms | 47 (257) |
| Laptop 1280 × 800, DPR 2 | 60 / 61 / 61 fps | 1.60 ms | 47 (225) |
| Phone 390 × 844, DPR 3 | 60 / 61 / 61 fps | 1.29 ms | 47 (141) |

The headless browser presents at up to 60 Hz, so about 60 fps is the ceiling, not headroom. Four desktop
scenes (4, 16, 22, 23) sampled at 53–59 fps while CPU frame time stayed below 2.5 ms. The cause was not
profiled. GPU time and triangle counts were not measured. A display window beside the console ran at
60–61 fps. None of these are facility figures. Details: [performance-report.md](performance-report.md).

## 10. Multi-display test results (software, one machine)

- **Fault injection** (unplug RN-3 network): the affected wall clients went STALE after 1078 ms and LOST
  after 4081 ms (thresholds 1000 and 4000 ms, sampled every 100 ms). They resynchronised 84 ms after the
  restore, and the unaffected client stayed OK.
- **Display window over BroadcastChannel:**
  - Joined 536 ms after opening; 20.5 Hz state updates.
  - Clock offset 0.2 ms, RTT 0.6 ms, so the clock is known to ±0.3 ms.
  - ΔMET 0 ms over 10 heartbeats. This is zero by construction in steady state, so it is not evidence
    of frame alignment.
  - With an emulated 300 ms one-way delay, the state age read 323 ms.
  - After an emulated link-down, it recovered 11 ms after the link returned.
  - Closing the window was reported to the host.
- **Display in a separate browser context through the WebSocket relay** (loopback on the same machine):
  - Joined 573 ms after opening.
  - Steady state: 20.5 Hz, RTT 1 ms, offset −0.5 ms, state age 12 ms; the relay rejected 0 messages.
  - The first recorded run had read 2 s offset and 0.5 Hz because it sampled during start-up. The check
    now samples after a 3 s settle.
- **Not tested:** clients on other machines across a LAN, more than one external display window at a
  time, frame presentation and frame-lock.


## 11. Known limitations

- Circular two-body orbit (no J2, drag or third bodies); the nodal drift J2 would add, about 0.33° per orbit
  at 400 km and 51.6°, is not modelled. Suitable for visual timing, not flight dynamics.
- Cylindrical shadow for eclipse durations; conical model only for the look of the penumbra.
- Low-precision solar ephemeris (≈0.01°), IAU 1982 GMST, no polar motion or UT1−UTC.
- Single-scattering atmosphere; no multiple scattering, ozone absorption profile, aerosols or live weather.
  Earth imagery is a fixed composite, so clouds do not move with the mission date.
- Station, interior, facility and hardware geometry are representative: BAS-inspired at most, not
  HSFC-approved, and the visiting spacecraft is illustrative.
- From a forward or aft window in a local-vertical attitude most of the field is black sky. That is
  correct, but it looks empty in a demonstration.
- Synchronisation covers mission time and configuration between browser processes. Frame presentation,
  vsync and genlock are not synchronised.
- The LAN relay has no authentication or TLS and cannot be hosted on the serverless website; it runs
  on a machine on the facility network.
- Accessibility: keyboard paths, labels, live regions and reduced motion are in place, but no
  screen-reader walkthrough or WCAG audit has been done.

## 12. Remaining physical validation

None of this can be done in software:

- Projector, display and EVA-screen photometry: luminance, contrast, colour, uniformity and blend seams,
  measured with a photometer and a calibration camera.
- Frame-lock and PTP timing on the selected GPUs and switch, measured with photodiodes or a high-speed
  camera; end-to-end latency from Mission Control to photons on each display.
- Window parallax and head tracking with the selected tracker in the mock-up.
- Comparison of rendered views with flight imagery for given times, attitudes and orbits.
- Thermal, acoustic, power and EMI behaviour of the rack and projectors in the hall.
- Crew and instructor evaluation, against HSFC acceptance criteria.

## 13. RFP-dependent specifications

Projector make, model, brightness, resolution and lens; display panels for each viewport; EVA screen
size, gain and material; render-node GPUs and frame-lock cards; network switch, PTP grandmaster and
cabling; the facility drawings and mock-up geometry; window positions and sizes on the real module;
synchronisation tolerances; luminance targets; acceptance criteria. The page shows these as specification
classes (see [hardware-registry.md](hardware-registry.md)) and does not name a selected product.

## 14. Unresolved issues

- The four desktop scenes that sampled at 53–59 fps (§9) have not been profiled.
- The LAN relay has been exercised only over loopback. A test across two machines on the facility
  network is still needed, using the steps in [multi-display-guide.md](multi-display-guide.md).
- EVA activity is shown as views and lighting only (REQ-06 partial): no EVA procedures, tools or
  translation paths.
- No screen-reader or WCAG audit.
- Nothing is committed. All the files above are uncommitted in the working tree.

## 15. Deliverables (§40)

| # | Deliverable | Status |
|---|---|---|
| 1 | Redesigned page at the route | Completed |
| 2 | Independent simulation architecture | Completed |
| 3 | Immersive opening experience | Completed |
| 4 | 5 acts, 15 chapters, 30 scenes | Completed |
| 5 | Credible orbital environment | Completed (limits in §11) |
| 6 | Spacecraft exterior | Completed (representative) |
| 7 | Spacecraft interior | Completed (representative) |
| 8 | Terrestrial facility | Completed (representative) |
| 9 | Projection hardware digital twins | Completed (representative, specification classes) |
| 10 | Hardware explorer | Completed |
| 11 | Component hierarchy and inspector | Completed |
| 12 | Physical connectivity model | Completed |
| 13 | Optical engineering lab | Completed (calculations) |
| 14 | Calibration experiments | Completed in software; physical calibration not done |
| 15 | Mission Control | Completed |
| 16 | Independent fullscreen display clients | Completed |
| 17 | Multi-display synchronisation | Completed in software on one machine; LAN across machines not tested |
| 18 | EVA visual environment | Partial: EVA views and the projection bay exist; no EVA procedures or suit/tool interaction |
| 19 | Scientific experiments | Completed (15) |
| 20 | Fault injection and recovery | Completed in software |
| 21 | Recording and replay | Completed |
| 22 | JSON and CSV export | Completed |
| 23 | Responsive desktop, tablet, phone | Completed for the sizes checked |
| 24 | Dark and light themes | Completed |
| 25 | Automated tests | Completed |
| 26 | Engineering reference registry | Completed ([references-and-provenance.md](references-and-provenance.md)) |
| 27 | Asset provenance and licences | Completed (same document) |
| 28 | Scientific model documentation | Completed ([scientific-model.md](scientific-model.md)) |
| 29 | Architecture and interfaces | Completed ([architecture.md](architecture.md)) |
| 30 | EoI traceability | Completed ([traceability.md](traceability.md)) |
| 31 | Visual QA report | Completed ([visual-qa-report.md](visual-qa-report.md)) |
| 32 | V&V report | Completed; validation itself not performed ([verification-and-validation.md](verification-and-validation.md)) |
| 33 | Measured performance report | Completed, one machine ([performance-report.md](performance-report.md)) |
| 34 | Local development instructions | Completed ([README.md](README.md), [multi-display-guide.md](multi-display-guide.md)) |
| 35 | Multi-monitor and LAN instructions | Completed ([multi-display-guide.md](multi-display-guide.md)) |
| 36 | Executive demonstration guide | Completed ([demo-guide.md](demo-guide.md)) |
