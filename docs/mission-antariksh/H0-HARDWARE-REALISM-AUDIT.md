# H0 · Hardware realism audit

Scope: the Human Spaceflight Engineering & Digital Twin Research Lab section at the end of `/space` (hero `#human-spaceflight-lab`, full screen included), its ten-scene cinematic, the Research Lab workspace (`/space/human-spaceflight`) and the per-project studios that share the same assembly registry. Benchmark: the CubeTwin Hardware Explorer (`cubetwin.ev.engineer/hardware`, repository `CubeSatDigitalTwin`). Audit date: 8 December 2026, against `main` at `34ba3de` (live on production).

## 1. Verdict

The section already has the hard part a hardware explorer needs: **one typed, hierarchical, dimensioned registry** (35 assemblies, 894 nodes, 2,500 drawn parts) that drives the 3D view, the exploded view, the inspector and the documentation, and **17 tested engineering models** that move 52 joints. What it lacks is **component-level construction**. Most devices are one primitive per component: a pump is a cylinder for the motor, a cylinder for the casing and a box for the base; a gravity-offload winch is one cylinder; a telemetry module is a steel box with four LEDs. Cables and pipes are mostly absent or end in space (5 of 11 tube shapes are cables or pipes; 7 fluid interfaces exist as data only). Provenance is recorded per part, but only in three classes the inspector shows, and there is no record of which public reference informed which assembly.

So the work is an **extension, not a rebuild**: keep the registry, the scenes, the models, the drivers and the flicker fixes; add a shared library of credible engineering components (motors, gear units, bearings, guides, valves, flanges, gauges, sensors, enclosures, DIN-rail modules, PCBs, fasteners, cable and pipe routes), rebuild the weakest assemblies from it, and show the result through the existing inspector, explode, X-ray and isolate machinery.

## 2. Scope and method

| Step | What was done | Evidence |
|---|---|---|
| CubeTwin reference | Read `packages/core/src/hardware/registry.ts`, `catalog.ts`, `layout.ts`; `packages/three/src/hardware/*` (geometry, materials, Board, Harness, Structure, Assemblies, adaptive DPR); `packages/experience/src/hardware/*` (explorer, tree, inspector, schematic); the H0 and B0 documents and the battery evidence images | `H0-HARDWARE-REFERENCE-MATRIX.md` §1 |
| Registry census | Walked every assembly node (shape kind, material, joints, interfaces, internal flags, models, sources) with a throw-away Vitest script | Counts in §4 and `H0-SCENE-INVENTORY.md` |
| Scene review | Read `landing/cinematic.ts` (scene definitions, `driversAt`, `readoutsAt`) and captured every scene on the live site at 1440 × 900 and 390 × 844 | `visual-audit/h0-baseline/scene-NN-{desktop,phone}.jpg` |
| Requirements | Joined `SYSTEMS`, `REQUIREMENTS`, `MODELS`, `CLARIFICATIONS`, `ASSEMBLIES`, `PLACEMENTS` and `SCENES` | `H0-REQUIREMENTS-TRACEABILITY.md` |
| Rendering | Renderer counters and frame times per scene on production (`?twin-debug`), plus the R2 measurements | `H0-RENDERING-PERFORMANCE-BASELINE.md` |
| Regression baseline | Full Vitest suite, serial re-runs of failures, type check, scoped lint | §7 |

## 3. What is already right (retain)

- **One registry drives everything.** `src/data/mission-antariksh/assemblies/*` (PartNode trees, `PLACEMENTS`) feed the hero, the Lab workspace, the project studios, the hardware registry document and the tests. The brief's "do not introduce a duplicate registry" is satisfied by extending these types.
- **Engineering model → state → hardware → picture** already holds for every animated part: joints read drivers (`DriverBank`) written by `driversAt()` from the models (`M-SOLAR-DEPLOY`, `M-CW-REL`, `M-ARM-KIN`, `M-AIRBEARING`, `M-OFFLOAD`, `M-SMS-YAW`, `M-VIB-SDOF`, `M-TORSO`, `M-HATCH`). Readouts name their model. Facility moves without a model (crane, forklift, blackout) are captioned as demonstration sequences.
- **Honesty copy** on every scene (`honesty` field), the "Representative / EoI envelope" fidelity flag, the `source` classification and the 32-entry clarification register.
- **Rendering stability work from R2 and 34ba3de**: smoothstep camera ease, no bloom, satin epoxy floor, softened cladding relief, logarithmic-depth-free near/far ranges per world, shared materials and geometries per canvas (`Library`), instanced repeats (`instances`), lazy canvas mount, adaptive DPR with a ceiling at the screen's ratio, one render loop, no per-frame React state.
- **Inspection machinery** in `three/AssemblyView.tsx`: select, hover, isolate (ghosting ancestors), X-ray, internal parts, exploded offsets, per-instance picking.
- **Procedural assets only.** No third-party meshes or textures are used anywhere in the section, so there is no licensing exposure today (§6).

## 4. Cross-cutting findings

| # | Finding | Evidence | Consequence | Stage |
|---|---|---|---|---|
| F1 | Component construction is one primitive per component for most electromechanical devices | Shapes: box 1,099, cylinder 877, rounded box 151, torus 90, lathe 48, extrusion 30, sphere 18, tube 11 | Motors, pumps, winches, actuators, sensors and electronics are not recognisable as real devices on close inspection | H1 library, H2–H4 |
| F2 | Cables and pipes are largely missing; 122 interfaces are recorded as data, few are drawn | Interfaces: Data 61, Mechanical 32, Electrical 22, Fluid 7; 11 tube shapes in total | "Wires terminating in empty space" and unconnected devices; the brief's §11 is not met | H1 routes, H2–H4 |
| F3 | Provenance has three working classes, not the brief's six | Part sources: representative 822, eoi 63, assumption 7, rfp 2; no "derived" or "estimate" on parts | Inspector cannot distinguish an engineering estimate from a representative configuration | H1 |
| F4 | No reference-source record per assembly | No field in `Assembly`; references live only in model records | Brief §4 "maintain a source record for every major assembly" unmet | H1 |
| F5 | No distinction between modelled components and construction features (bolt heads, seams, louvres) | No field | Inspector would list a bolt circle as a component | H1 |
| F6 | No level-of-detail control: everything a scene places is drawn at full detail | Scenes 1 and 10 draw 1,157 calls / 445 k triangles | Adding component detail naïvely would push wide shots past budget | H1 (detail levels), H5 |
| F7 | Hero inspector shows part identity, function, material, dimensions and interfaces by system, but not connected parts, routes, model state or provenance class | `AntarikshHero.tsx` details panel | Brief §9 items 6–8 partly unmet | H5 |
| F8 | Explode, X-ray and isolate exist in the Lab workspace and studios, not in the hero full screen | `Workspace.tsx`, `Studio.tsx` vs `AntarikshHero.tsx` | Full-screen inspection lacks exploded and internal views | H5 |
| F9 | Shader programs grow from 44 to 126 while visiting all ten scenes once (geometries 500 → 689) | Baseline run | Expected first-visit compilation; must be checked for growth on repeat cycles | H6 |
| F10 | SI-02 to SI-06 and SsET 13 appear in no scene; AIM-09 and SsET 13 assemblies are not placed in the facility | Traceability join | Coverage gap for "complete hardware coverage" inside the existing ten scenes | H2 (scene 09/10 framing), recorded |
| F11 | Two pre-existing test failures on `main` | §7 | Must be reported separately, not fixed silently | Reported |

## 5. Component inventory by system (summary)

Ratings: **A** recognisable at close range, credible construction; **B** recognisable silhouette, simplified construction; **C** symbolic (one or two primitives per device). Full per-scene detail is in `H0-SCENE-INVENTORY.md`.

| System | Assembly (nodes / parts) | Rating | Main gaps against the brief |
|---|---|---|---|
| CRF facility | `facility` (72 / 869) | B | Column base plates and anchor bolts, crane hook block and hoist, cable trays, distribution boards, fire-safety devices, drainage |
| AIM-01 crew module | `gaganyaan-crew-module` (54 / 100) | B | Seat brackets and harness buckles, panel switches and bezels, hand controllers, connector panels, harness runs |
| AIM-02 service module | `gaganyaan-service-module` (10 / 16) | C | Internal support frame, equipment plates, harness to the array |
| AIM-03 airlock | `bas-airlock-module` (24 / 43) | B | Latch-state sensors, mechanical stops, interlock indicators |
| AIM-04/05 lab, utility | `bas-lab-module` (27 / 87), `bas-utility-module` (27 / 86) | B | Rack power and data connections, service-panel enclosures, cable routes |
| AIM-06 crew support | `bas-crew-support-module` (17 / 39) | C | Sleep compartments and cabinets as constructed furniture |
| AIM-07 node | `bas-node-module` (8 / 12) | C | Flange bolting, seal rings, hatch hardware |
| AIM-08/09 NBS, static module | `neutral-buoyancy-simulator` (34 / 106), `bas-static-module-nbl` (10 / 32) | B | Inlet/outlet fittings, underwater lights and cameras as devices, pipe connections to the pump room |
| AIM-10 truss | `supporting-structural-truss-system` (11 / 101) | B | Bolted connection plates, gussets; beam analysis shown on the bearers |
| SI-01 MCC | `mission-control-centre` (15 / 45) | C | Rack equipment (switch, patch panel, UPS), real monitors, cable management |
| SI-02–SI-06 rooms | 10–17 nodes each | C | Furniture and equipment as constructed items; generator set detail |
| SI-07 pump room | `pump-room` (30 / 39) | C | **Highest priority (brief: particularly high fidelity)**: end-suction pump with volute, impeller, bearing frame, seal, coupling and guard, motor, baseplate, flanged valves, check valve, gauges, flow meter, strainer, pipe supports, motor starter |
| SsET 01 suits | `iva-eva-simulation-suits` (60 / 70) | B | Cooling and comms connectors, suspension points |
| SsET 02 torso compression | 11 / 11 | C | Guided actuator with transmission, guards, controller and wiring |
| SsET 03 vibro-acoustic | 11 / 16 | C | Electrodynamic exciters, isolation mounts, amplifier and DAQ with cabling |
| SsET 04 docking kit | 12 / 14 | C | Hand-controller and panel hardware |
| SsET 05 adaptor and hatch | 100 / 201 | A | Already detailed (hooks, petals, actuators, hinge); add sensor cabling |
| SsET 05.1 docking platform | 17 / 21 | C | Linear guides with carriages, ball screws, servo motors, encoders, limit switches, cable carrier, controller enclosure |
| SsET 06 gravity offload | 13 / 17 | C | Trolley with guide wheels, winch with drum, motor and gearbox, load cell, cable guides, control enclosure |
| SsET 07 arm | 101 / 244 | A | Per-joint motor, reducer, encoder and connector are present in part; cable routing along links |
| SsET 08 air bearing | 29 / 52 | B | Air-bearing pads and air distribution on the floating models |
| SsET 09 yaw chair | 17 / 18 | C | Drive train (motor, reducer, slew bearing), slip ring, encoder, restraints, E-stop hardware |
| SsET 10 EVA gantry | 20 / 26 | B | Hoist with drum, load cell, pendant; reuse the offload trolley |
| SsET 11 solar array | 39 / 46 | B | Hinge pins, drive motor and gearbox, limit switches, latch, cell interconnects, harness loops across hinges |
| SsET 12 cameras | 15 / 15 | B | Lens assembly, connectors, cable |
| SsET 13 projection screen | 7 / 7 | C | Not placed; display controller and signal cabling |
| SsET 14/15 fitness, VR | 7 / 8, 7 / 10 | C | Constructed equipment frames, headset and controllers |
| CORE bench (IoT, sensors, telemetry, MCS) | `engineering-bench` (24 / 44) | C | DIN-rail gateway with PSU, I/O and switch; telemetry PCB laid out by function; sensor family with mounts and cables |

## 6. Licensing status of current assets

Every mesh is generated at runtime from the registry's parametric shapes; every surface texture is generated procedurally in `three/textures.ts`. No third-party CAD, mesh, HDRI or texture file is shipped. This remains the rule for H1–H6 (decision HD4 in `H0-IMPLEMENTATION-PLAN.md`).

## 7. Regression baseline (before any production change)

| Check | Result |
|---|---|
| Full Vitest suite (load average 10–27 during the run) | 177 files: 167 passed, 9 failed, 1 skipped; 2,671 tests: 2,656 passed, 14 failed, 1 skipped (265 s) |
| Failed files re-run one at a time | All twelve time-outs pass (169/169 in the seven page files) |
| Failures that remain | `src/components/satellite-explorer/ui/ui.test.tsx` "offers EXPLODE, a 0–100 scrubber and X-RAY" (known failure on `main`); `src/app/ishavasyam-space/partners.test.tsx` (its `next/navigation` mock has no `useRouter`, which the Mission ANTARIKSH hero calls; fails on every commit since the hero joined the landing page). Both are unrelated to this brief and are not changed by it. |
| Type check (`tsc --noEmit`) | Clean |
| Scoped lint (mission-antariksh, space) | Clean |
| Production build | Vercel production deployment of `34ba3de` succeeded; live site equals `main` |

## 8. References used in H0

- CubeTwin repository: hardware registry, three.js hardware package, experience package, H0/B0 documentation (internal, own product).
- Mission ANTARIKSH registry, models and documents in this repository (`docs/mission-antariksh/*`).
- The EoI requirement baseline as encoded in `src/data/mission-antariksh/requirements.ts` and `source.ts`.
- No external engineering references were consulted in H0; reference classes for H1–H4 are listed in `H0-HARDWARE-REFERENCE-MATRIX.md` §3.
