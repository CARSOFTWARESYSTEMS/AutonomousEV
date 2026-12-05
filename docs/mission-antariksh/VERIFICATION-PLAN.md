# Verification plan — Mission ANTARIKSH

## Automated (run with `npx vitest run src/lib/mission-antariksh src/data/mission-antariksh`)

| Area | Test | What it proves |
|---|---|---|
| Requirements baseline | `registry.test.ts` | Every page 1–35 has a requirement; IDs unique; every Appendix ID present (CRF-01…10, AIM-01…10, SI-01…07, SsET 01…15, 05.1); dimensions verbatim; every "tested"/"visualised" claim names evidence files that exist (and "tested" names a test file); bidder items never satisfied |
| System registry | `registry.test.ts` | 39 systems by category; exact EoI names; no invented IDs for E/F; links to models, clarifications and interfaces resolve; "Simulation (tested)" only with a tested simulation |
| Model registry | `registry.test.ts` | Every model's implementation and test file exist |
| Evaluation | `registry.test.ts` | 50 + 40 + 10 = 100; lines sum per criterion; minima sum 55 flagged; forms A, B, C, D, H, I, J, K, L only |
| CRF layout | `crfLayout.test.ts` | All checks pass on the layout; boundary failures at 71.9 m width, 14.9 m height, corridor intrusion, 5.9 m door, 840 m² zone |
| Arm | `armKinematics.test.ts` | FK zero pose; yaw convention; IK→FK round trip to 1e-9; unreachable and joint-limit reasons; NaN rejected; quintic rest-to-rest; interlock trips/clears |
| Solar array | `solarArray.test.ts` | Lock-in time vs θ/ω; torque limit; stow; jam → stall, never locks; determinism; fold angles; invalid input |
| Relative motion | `relativeMotion.test.ts` | Period; RK4 vs closed form; −12π·x0 drift per orbit; V-bar equilibrium; pilot capture; fast approach refused; dropout flags; invalid altitude |
| Buoyancy | `buoyancy.test.ts` | 500 m³; ρgh; ballast to neutral; neutral holds, buoyant reaches terminal velocity; anchoring load; invalid inputs |
| Pump | `pumpSystem.test.ts` | Operating point on both curves; ~4 h turnover; clogging; affinity; dead-head; fill time; invalid inputs |
| Beam | `trussBeam.test.ts` | 5wL⁴/384EI; PL³/48EI; symmetry; representative case passes; load outside span rejected |
| Yaw chair | `yawChair.test.ts` | Tracking; torque limit; e-stop time = analytic; reference ends at 0; excessive speed rejected |
| Seat vibration | `seatVibration.test.ts` | T(√2)=1; T(1) closed form; isolation; peak frequency; time response amplitude; excessive amplitude rejected |
| Orbit view | `orbitView.test.ts` | 92.4 min; 36 min eclipse; no eclipse beyond β*; sampled = analytic; day/night points; invalid altitude |
| Gravity offload | `gravityOffload.test.ts` | Tension and residual weight; tracking lag v·τ; lateral force; invalid fraction |
| Air bearing | `airBearing.test.ts` | Momentum conserved; energy loss for e<1, kept for e=1; exponential friction; invalid e |
| Hatch | `hatchMechanism.test.ts` | Full cycle; out-of-order refused; airlock interlock; jam + reset; docking sequence; aborted capture |
| Torso | `torsoCompression.test.ts` | Never above limit; tracking; rate limit; jam holds; invalid duration |
| Camera | `cameraCoverage.test.ts` | 90° HFOV case; footprint; frustum in/out; invalid focal length |
| Telemetry | `telemetry.test.ts` | Seed reproducibility; provenance fields; dropout → UNAVAILABLE; LIVE HARDWARE refused without binding; unit/finite checks; alarms; replay as RECORDED; CSV header |
| Scenario | `scenario.test.ts` | DR + 6 campaigns in 2 × 3; contract months; contiguous phases; every phase/fault names a real system; events ordered; cues and abort |

Existing site regression: `src/app/space/page.test.tsx` and the full suite (see `docs/known-test-failures.md` for pre-existing failures).

## Browser (Playwright, GA hosts stubbed; scripts kept outside the repo)

- `/space` at 1440 × 900 and 390 × 844: cinematic renders, all eight scenes selectable, readouts update, no console errors.
- `/space/human-spaceflight`, a project page with a running simulation, a full Studio, the mission simulator: no console errors; screenshots reviewed.
- Pending: the full viewport matrix of brief §22, WebKit and Firefox engines from the Playwright cache, real iOS Safari and Android Chrome, Lighthouse, axe.

## Not verified (and not claimed)

Physical behaviour of any hardware; human factors; structural adequacy; any HSFC acceptance criterion. Safety-related models are verified as simulation logic only.
