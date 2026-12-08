# H0 · Scene inventory

The ten scenes of the Mission ANTARIKSH cinematic (`src/components/mission-antariksh/landing/cinematic.ts`), as they stood on 8 December 2026 (`34ba3de`, live). Screenshots: `visual-audit/h0-baseline/scene-NN-desktop.jpg` (1440 × 900) and `scene-NN-phone.jpg` (390 × 844). Part counts are drawn parts (instances counted) from the registry census. Distances are camera-to-target at the start and end of each shot.

Ratings follow `H0-HARDWARE-REALISM-AUDIT.md` §5 (A credible construction, B simplified construction, C symbolic).

## Common to every scene

| Aspect | State |
|---|---|
| Renderer | One R3F canvas, mounted lazily 1,200 px before the section enters the viewport; `frameloop` driven by the director; adaptive DPR (ceiling = screen ratio) |
| Lighting | Hangar: hemisphere + steep warm key (shadows on capable devices, 4,096² map) + fills + prefiltered hangar reflection map. Orbit: studio reflections + sun |
| Post | N8AO (half resolution), AgX tone mapping, vignette. **No bloom** (removed in `34ba3de`) |
| Camera | Shot `from` → `to` with a smoothstep ease (peak speed 1.5× the average, was 3× with the cubic ease) |
| Picking | Every drawn part is pickable; the details panel shows the part's system, function, material, dimensions and interfaces |
| Honesty | Each scene has an always-visible honesty line; readouts carry `SIMULATED` and the model ID |
| Flicker (after `34ba3de`) | Scene 01 burst metric 5.75 % → 0.79 %, interior 17.1 % → 4.9 %; no z-fighting found by the ±eps camera probe in R2 |

## Scene 01 — Closed Roof Facility (CRF)

| Item | Detail |
|---|---|
| Systems | `closed-roof-facility`, `facility-utilities` |
| Camera | 110.8 m → 77.7 m, roof cut away (`cutaway`) |
| Models and drivers | `M-CRF-LAYOUT` readouts (CRF-02 area, CRF-03 clear height, CRF-04 AIM clearance); demonstration sequences for blackout (CRF-06), crane and forklift |
| Hardware present | Steel columns, roof trusses with diagonals, purlins, cladding, three 6 × 6 m doors, corridor, crane bridge, forklift, ventilation ducts, sprinklers, windows with blackout covers, floor markings, apron (869 parts) |
| Gaps | Column base plates and anchor bolts, crane trolley/hoist/hook block as a device, cable trays and conduit, distribution boards, luminaires as fittings, fire detection and extinguisher points, drainage |
| Detail level needed | Facility overview (LOD 0–1): component detail must not be drawn at 78–111 m |
| Rating | B |

## Scene 02 — Gaganyaan Crew & Service Modules (AIM)

| Item | Detail |
|---|---|
| Systems | `gaganyaan-crew-module`, `gaganyaan-service-module`, `deployable-solar-array` |
| Camera | 15.8 m → 8.8 m (closest exterior shot of the tour) |
| Models and drivers | `M-SOLAR-DEPLOY` drives wing hinge angle and panel fold (`theta`, `fold`); readouts: hinge angle with lock state, EoI envelopes AIM-01/02 |
| Hardware present | CM shell (lathe), hatch assembly, cabin interior (seats, panel), ladder; SM shell, radiator band, thruster quads (visual), interface ring, hinge brackets, harness pass-throughs; two wings with yokes and panels (162 parts) |
| Gaps | Hinge pins, drive motor and gear unit, limit switches and latch at the hinge line, cell interconnects, harness loops across the hinges; CM interior hand controllers, switch panels and connector panels; SM internal frame and equipment plates |
| Rating | B (CM), C (SM), B (array) |

## Scene 03 — BAS Station Modules (AIM)

| Item | Detail |
|---|---|
| Systems | Airlock, Lab, Node, Utility, Crew Support modules; truss |
| Camera | 27.5 m → 24.9 m |
| Models and drivers | `M-CRF-LAYOUT` (BCM area per crew member), `M-SSTS-BEAM` (bearer deflection and utilisation); offload trolley runs from `M-OFFLOAD` |
| Hardware present | Shells with ring frames and shield panels, berthing flanges, handrails, grapple fixtures; truss columns, bearers, cross beams, bracing, saddles, base plates, anchor bolts (368 parts) |
| Gaps | Bolted connection plates and gussets at truss nodes, flange bolting and seals between modules, service routes between modules |
| Rating | B |

## Scene 04 — Inside the Modules (AIM)

| Item | Detail |
|---|---|
| Systems | `bas-lab-module`, `internal-gravity-offload-system`, `bas-utility-module` |
| Camera | 10.2 m → 9.3 m inside a section box (9.6–30 m × 0.35–6.5 m × 3–12 m) |
| Models and drivers | `M-OFFLOAD` trolley position and residual weight |
| Hardware present | Racks, deck, handrails, ring frames, ceiling rail, trolley body, four wheels, winch cylinder, load cell, cable, spreader bar, harness, mannequin, tracking cameras, fall-arrest line |
| Gaps | **Offload hardware is symbolic**: no guide-wheel bogies, no drum/motor/gear unit, no cable guides or sheaves, no control enclosure or festoon cable; racks have no power/data connections |
| Rating | B (modules), C (offload) |

## Scene 05 — Docking and Robotics (SsET)

| Item | Detail |
|---|---|
| Systems | Docking platform, adaptor and hatch, docking kit, Bharat Arm, air-bearing floor |
| Camera | 13.6 m → 14.5 m |
| Models and drivers | `M-CW-REL` (final 5.66 m flown 1:1 by the platform: `px`), `M-HATCH` (ring, hooks), `M-ARM-KIN` (q1–q5 trajectory), `M-AIRBEARING` (two floating bodies) |
| Hardware present | Adaptor with 12 hooks, guide ring and petals, six actuators, hatch with hinge (201 parts, rating A); arm with per-joint housings and links (244 parts, A); platform base, two rails, carriage, lateral and lift stages, yaw table, F/T sensor, payload mock-up, cabinet, light-curtain posts (21 parts, C); air-bearing table, floating models, mini arm, mocap cameras (52 parts, B) |
| Gaps | **Docking platform**: linear guide carriages, ball screws and servo motors per axis, encoders, limit switches, cable carrier, cabinet construction. Air-bearing pads and air feed on the floating models |
| Rating | A / A / C / B |

## Scene 06 — Orbital Context (SsET)

| Item | Detail |
|---|---|
| Systems | CM, SM, Lab, Node, docking kit (orbital representation) |
| Camera | 56.9 m → 36.2 m, orbit world (Earth, sun, station stack) |
| Models and drivers | `M-CW-REL` approach range; `M-ORBIT-VIEW` period and eclipse |
| Hardware present | Representative vehicle and station stack; no facility hardware |
| Gaps | None required by the brief beyond keeping the existing orbital visualisation; this scene is context, not hardware |
| Rating | n/a (context scene, kept as is) |

## Scene 07 — Crew Training Systems (SsET)

| Item | Detail |
|---|---|
| Systems | Motion-sickness chair, vibro-acoustic seat, torso compression, EVA gantry, fitness, VR |
| Camera | 17.7 m → 16.3 m |
| Models and drivers | `M-SMS-YAW` (yaw), `M-VIB-SDOF` (seat displacement, amplified ×20 and captioned), `M-TORSO` (stroke), `M-OFFLOAD` (gantry hoist) |
| Hardware present | Chair base, rotor, slew ring, shell, restraints, console, E-stop, camera mast (18 parts); vibration platform, four "shakers", moving seat, two accelerometers, speakers, amplifier rack (16); torso seat, actuator body and rod, load cell, arm, controller, limiter (11); gantry columns, runway beams, bridge, hoist, gimbal, mannequin (26); fitness (8) and VR (10) as boxes |
| Gaps | **Symbolic drive trains everywhere**: chair motor/reducer/encoder hidden as plain cylinders, no slip ring; exciters are cylinders without isolation mounts; torso actuator has no guide or transmission; no cabling from any device to its controller; fitness and VR equipment are boxes |
| Rating | C |

## Scene 08 — Neutral Buoyancy and EVA (AIM)

| Item | Detail |
|---|---|
| Systems | NBS, static BAS module (AIM-09), pump room, suits, cameras |
| Camera | 18.8 m → 17.3 m |
| Models and drivers | `M-PUMP-OP` (circulation flow and turnover), `M-NBS-BUOY` (ballast to neutral, floor pressure); gantry hoist from `M-OFFLOAD` |
| Hardware present | Modular tank, water volume, handrails, ladders, static module (frames, longerons, perforated skin, handrails, task panel, cradles, anchors); pump room in the background (39 parts) |
| Gaps | Pool inlet/outlet fittings, underwater lights and cameras as devices, the pipe route from the pool to the pump room; **pump room is symbolic** (brief asks for the highest fidelity here) |
| Rating | B (pool), C (pump room) |

## Scene 09 — Mission Control Centre (SI)

| Item | Detail |
|---|---|
| Systems | MCC, mission-control software, telemetry modules, cameras |
| Camera | 13.2 m → 12.6 m |
| Models and drivers | Screens show the scenario clock and model values labelled SIMULATED (`M-SCENARIO`, `M-TELEMETRY`) |
| Hardware present | Room shell, six operator stations, video wall, two racks (boxes), cable tray, intercom (45 parts) |
| Gaps | Rack equipment (servers, network switch, patch panel, UPS), monitors with stands and bezels, cable management to the racks |
| Rating | C |

## Scene 10 — One Integrated Facility (CRF)

| Item | Detail |
|---|---|
| Systems | CRF, IoT frameworks, sensor arrays, telemetry modules, mission-control software |
| Camera | 92.7 m → 99.5 m, roof cut away |
| Models and drivers | Appendix mapping (43 numbered entries); the engineering bench hosts the in-house hardware |
| Hardware present | Whole facility; engineering bench with gateway box, three sensor boards, telemetry box with LEDs, workstation, harness, PSU, oscilloscope (44 parts) |
| Gaps | The bench electronics are symbolic: no DIN-rail construction, no PCB functional layout, no sensor family with mounts and cables. At 93–100 m none of this can be read, so the inspectable detail belongs to selection and full-screen close-ups, not the wide shot |
| Rating | C (bench) |

## Systems not shown in any scene

SI-02 crew quarters, SI-03 ground-crew accommodation, SI-04 medical room, SI-05 visitor and media area, SI-06 machine room (all placed along the south wall and visible in the wide shots 01 and 10), SsET 13 orbital projection screen and AIM-09 as a separate assembly (AIM-09 is drawn inside the NBS assembly). The brief asks to use the existing scene mapping and not to create new scenes; these remain reachable by selection in full screen and in the Lab workspace.
