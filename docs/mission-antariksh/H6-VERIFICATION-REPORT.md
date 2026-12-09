# H6 · Verification and release readiness

Hardware-realism programme (stages H0–H6) for the Mission ANTARIKSH hero on `/space#human-spaceflight-lab` and the Lab on `/space/human-spaceflight`. Dated 9 December 2026. Baseline: `H0-RENDERING-PERFORMANCE-BASELINE.md` (commit `34ba3de`, live production). Plan and acceptance lines: `H0-IMPLEMENTATION-PLAN.md`.

Every value added in H1–H5 carries a classification (source-verified, derived, representative, engineering estimate, assumption or RFP clarification required). Standard dimensional series (metric fasteners, PN16 flanges, 35 mm DIN rail, 19-inch racks) are classed "estimate". Nothing here is an official design, physically validated, approved for human use or flight qualified.

## 1. What each stage delivered

| Stage | Delivered | Main files |
|---|---|---|
| H1 Architecture | Shared component library: motors, servos, gear units, couplings, guards, valves, strainers, gauges, transmitters, flow meters, probes, load cells, accelerometers, limit and proximity switches, encoders, E-stops, DIN rails, ducts, enclosures, PCBs by function, cable trays, racks, monitors, cameras, profile rails and carriages, ball screws and nuts, rope drums, sheaves, pipe runs and supports. Part kinds, feature flag, detail levels 1–3, specifications and drawn routes on the part tree | `assemblies/hardware.ts`, `assemblies/types.ts` |
| H2 Facility and analog infrastructure | Pump room rebuilt at component level (duty/standby pump sets on a common baseplate, headers and branches, isolating and check valves, gauges and flow meter, sand filter with nozzles, starter panel with DIN rails and E-stop, cable trays and supply cables, supply tank). Crane crab, hoist, ropes, block and hook. Truss columns with caps and bolts, bearers with stiffeners, bolted cross-members and bracing, saddles, base plates and anchor bolts. Module collars with bolt circles. Mission-control racks with real unit layouts and monitor stands | `assemblies/pumproom.ts`, `si.ts`, `aim.ts`, `facility.ts` |
| H3 Electromechanical systems | Docking platform (profile rails and carriages, rack and pinion drive, lateral screw axis, lift sleeve and servo, yaw servo, cabinet, E-stop, drag-chain cable). Gravity offload trolley and winch with load cell. EVA hoist unit. Yaw chair drive train, slip ring, encoder and slewing-bearing bolts. Vibro-acoustic exciters with flexures and cables. Torso actuator with belt drive and in-line load cell. Solar array root drives, locks and limit switches. Camera shields | `assemblies/sset.ts` |
| H4 Electronics and model binding | Engineering bench: DIN-rail gateway, gateway, IMU, load and environment boards laid out by function, load cell and accelerometer under test, harness and data link. Pump gauges driven by `M-PUMP-OP` (`gaugeAngle`); the hero shows the pressure falling to static head during the facility scene's trip sequence | `assemblies/core.ts`, `models/pumpSystem.ts`, `landing/cinematic.ts`, `studio/sims.ts` |
| H5 UI and inspection | The hero details panel became an inspector for the picked part: kind, system, dimensions with classification, geometry, model, material, specifications, drawn connections and reference basis. Isolate, X-ray and Explode on the picked assembly, with the camera refitting to the exploded part. Phone: the inspector replaces the scene card, capped at 42 % of the screen height. Lab: kind, specifications, drawn connections and references for the picked part. Studio chart hydration mismatch fixed | `hardware/inspect.ts`, `landing/AntarikshHero.tsx`, `landing/AntarikshCanvas.tsx`, `three/AssemblyView.tsx`, `lab/Workspace.tsx`, `studio/Chart.tsx` |
| H6 Verification | Detail budget, flicker fix, measurements, after-screenshots, this report | `three/scene.tsx`, `three/AssemblyView.tsx`, `landing/cinematic.ts` |

## 2. H6 changes

Draw calls after H5 were well over budget (scenes 01/10 +28 %, close scenes +50–65 %), so H6 changed how much of the new hardware the tour draws:

1. **Every non-subject assembly draws at detail 1** in every scene (bodies and main construction), not just the two wide shots.
2. **Secondary hardware moved to detail 2** through a `d2` wrapper: pipe supports, valve flanges and handwheels, gauge assemblies, filter nozzles and gauges, guards, casing covers and nozzles, plinths, E-stops, cable trays, rack units, board controllers and headers, DIN modules, small drives, gear units, limit switches and load cells. Detail-1 meshes across the facility: 780 → 643 (H0: 613).
3. **Subjects draw their construction (detail 2); fine features (fasteners, holes, teeth, fins, pins, LEDs) are drawn only for the assembly holding the selection or isolation.** This is what H0 set out (baseline §6.1). It also removed new flicker: at tour distance the docking-platform rail holes are about 2 px and shimmered as the camera moved (§4).
4. **Fine features receive shadows but cast none**: their shadows are sub-pixel at tour distance, and the shadow pass would otherwise redraw each one.
5. **A scene can name which subjects are in shot** (`inShot`). Scene 08 lists the pump room in its story but never frames it (behind the camera at the start of the move, about 57° off-axis at the end against a 27.5° horizontal half-angle), so it no longer draws there in full.

Picking any part still shows its assembly at full detail, and the Lab is unchanged.

## 3. Performance

Production build (`next build` + `next start`), headless Chromium with Metal ANGLE, device scale factor 1, analytics stubbed. The laptop was on battery (60 % → 40 %) for every run below, so H6 and live H0 were measured back to back under the same conditions instead of being compared with the H0 figures, which were taken under heavy load.

### 3a. Draw calls, H6 against live H0 (median of 10 samples over each camera move)

| Scene | H0 live | H6 | Change | Acceptance |
|---|---|---|---|---|
| 01 Facility (wide) | 1,156 | 1,212 | +4.8 % | ≤ +10 % ✓ |
| 02 Crew & service modules | 817 | 905 | +10.8 % | ≤ +15 % ✓ |
| 03 Station modules | 807 | 860 | +6.6 % | ✓ |
| 04 Inside the modules | 844 | 993 | +17.7 % | over by 2.7 points |
| 05 Docking and robotics | 800 | 922 | +15.3 % | at the line |
| 06 Orbital context | 203 | 248 | +45 calls | small base; see note |
| 07 Crew training | 832 | 892 | +7.2 % | ✓ |
| 08 Neutral buoyancy | 753 | 781 | +3.7 % | ✓ |
| 09 Mission control | 622 | 686 | +10.3 % | ✓ |
| 10 Integrated facility (wide) | 1,157 | 1,213 | +4.8 % | ≤ +10 % ✓ |

Phone viewport (390 × 844, touch, mean of samples): +4 % to +15 % across scenes; wide scenes +5 %. Raw samples: `visual-audit/h6-after/calls-*.json`.

Scene 04's subject is the gravity-offload trolley and winch, and scene 05's is the docking platform's drive axes. Their construction is the H3 deliverable. Gating it further would hide what the stage adds, so the overrun is left in place and stated here. Scene 06 draws ~200 calls, so its percentage is not meaningful; the +45 calls are the station node and crew-module construction.

A single sample per scene varies by about ±3 % between identical runs (the sample may fall during a camera move), which is why medians over the move are used. Single-sample runs are in `report-*.json`.

### 3b. Frame rate

| Run (same session, battery) | Desktop 1440 × 900 | Phone 390 × 844 | Tablet 768 × 1024 |
|---|---|---|---|
| Live H0 | 42–60 FPS | — | — |
| H6, first cycle | 56–60 FPS | 60 FPS every scene | 60 FPS every scene |
| H6, second cycle | 37–60 FPS (load average 5–6, battery 45 %) | — | — |

The two builds ran at the same frame rate whenever measured back to back. Frame rate on this machine follows its power state and load more than the build, so these numbers say there is no regression, not that the brief's targets are met on other hardware.

### 3c. Stability over two cycles

Geometries 520 → 831 over the first visit to all ten scenes, then flat; shader programs 44 → 127, then flat; textures 50 → 54; JS heap 65 MB; no console errors on any viewport. This matches R2: first-use compilation and lazily built geometry, no accumulation.

## 4. Flicker

Every painted frame captured for six seconds (DevTools screencast), scored as in R2: interior pixels flipping brightness three or more times, and three flips inside eight frames ("burst").

| Capture | Frames | Interior | Burst | Pixels with ≥ 20 flips |
|---|---|---|---|---|
| R2 final, scene 01 in flight | 341 | 10.7 % | 1.8 % | — |
| H6, scene 01 in flight | 330 | 5.0 % | 1.7 % | 0 |
| Live H0, scene 05 in flight | 338 | 10.8 % | 4.5 % | 40 |
| H6 before the subject change, scene 05 | 267 | 12.0 % | 4.7 % | 409 |
| H6 final, scene 05 in flight | 264 | 11.2 % | 4.2 % | 112 |
| H6 final (second run), scene 05 | 194 | 11.9 % | 4.3 % | 6 |
| H6, scene 04 in flight | 301 | 0.3 % | 0.1 % | 0 |
| H6, scenes 01, 04 and 05 still | 224–239 | 0 % | 0 % | 0 |

The 409 hot pixels before the change were the docking-platform rail holes (about 2 px each at that distance). With fine features drawn only on selection, scene 05 matches live H0. The pixels still flagged in flight lie on the floor and large painted surfaces, which is the floor texture and reflections moving past the camera (R2 §2a); this metric cannot tell those from flicker. Scores fall with frame count, so only rows with similar frame counts compare directly. Chromium only.

## 5. Tests, types and lint

| Check | Result |
|---|---|
| Mission tests (`data/mission-antariksh`, `lib/mission-antariksh`, `components/mission-antariksh`, `app/space`) | 47 files, 523 tests, all pass |
| Full suite (`vitest run`, 180 files) | 2,692 passed, 1 skipped, 4 failed. None of the four is in mission code: two toolkit tests pass when run alone (load-sensitive); the satellite-explorer EXPLODE test also fails on `main`; the `ishavasyam-space` partners test failed at `HEAD` too, because its `next/navigation` mock lacked `useRouter`, which the hero already used. That mock is fixed in this change and the test passes |
| Types (`tsc --noEmit`) | Clean |
| Lint, mission folders | Clean |
| Lint, whole repository | 348 errors and 60 warnings, all in files this work does not touch (internship pages, `scripts/`, a build folder under `ev-engineer/`) |

Areas covered by tests: part hierarchy, references and naming (`registry`, `naming`); builder construction, transforms and detail levels (`assemblies/hardware.test.ts`); every simulation model, including the pump gauge binding (`models/*.test.ts`); the inspector (`hardware/inspect.test.ts`: kinds, models, power route from motor to panel, explode targets, classification); page content, CTA links and routing (`app/space/**`). Camera reset, full-screen control and resource cleanup have no unit tests: they were checked in the browser (full-screen screenshots, the two-cycle stability run above).

## 6. After screenshots

`visual-audit/h6-after/`:

- `scene-01…10-desktop|tablet|phone.jpg`: the ten scenes on three viewports;
- `fullscreen-scene-01|05-desktop.jpg`;
- `closeup-pump-1…4-*.jpg` (pick, isolate, explode, X-ray on a pump set), `closeup-phone-1…4-*.jpg` (the same on a phone);
- `lab-connections-motor.jpg`;
- `studio-*.jpg` (docking platform, gravity offload, engineering bench, yaw chair, solar array).

## 7. Known limitations

Not done from the H0 plan:

- CRF distribution boards and fire-safety points.
- Module seals; NBS inlet and outlet fittings, underwater lights and cameras; the pool-to-pump-room pipe route.
- Gravity-offload control enclosure and festoon.
- Yaw-chair brake, restraints and E-stop; torso-compression controller and E-stop; vibro-acoustic amplifier and DAQ rack.
- Solar-array cell interconnects; cable routing along the arm links; air-bearing pads and air feed.

Model binding and budgets:

- The sand-filter gauges are not model-driven: only the discharge gauges follow `M-PUMP-OP`.
- Scenes 04 and 05 are 2.7 and 0.3 points over the +15 % draw-call line (§3a).

Not measured:

- Physical iOS and Android phones and iPads; Windows GPUs.
- Safari and Firefox with hardware acceleration (headless WebKit and Firefox run in software on this machine).
- Frame rate on mains power with an idle machine.
