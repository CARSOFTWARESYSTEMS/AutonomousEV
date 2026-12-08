# H0 · Hardware reference matrix

Two parts: (1) how each CubeTwin Hardware Explorer capability maps onto Mission ANTARIKSH, and (2) the reference class and data classification for every major assembly. The naming rule of this site applies to anything displayed: no other companies' or countries' names; India, Bharath, Gamyaa Aero Systems and EV.ENGINEER only. Reference classes below are therefore generic descriptions of public engineering practice, not named sources.

## 1. CubeTwin capability → Mission ANTARIKSH

| CubeTwin capability | Where it lives in CubeTwin | Mission ANTARIKSH today | Gap | Stage |
|---|---|---|---|---|
| Typed hardware record (level, parent, geometry, mass basis, nets, interfaces, telemetry origin, fidelity V/B, provenance, references, licence) | `packages/core/src/hardware/registry.ts` | `PartNode` / `Assembly` (`assemblies/types.ts`): id, name, function, shape, transform, material, explode, instances, dims, interfaces, states, model, sensors, failures, maintenance, fidelity, source, joint, internal, children | No category, no feature flag, no reference IDs per assembly, three of six provenance classes in use, no detail level | H1 |
| Interface records (PWR/GND/SIG/DATA/RF/MECH/THM) with endpoints and routes | `InterfaceRecord` | `PartInterface` (Mechanical/Electrical/Data/Fluid/Thermal, direction, target system) | Endpoints are systems, not parts; no drawn route | H1 |
| Harness routes as tubes with endpoints on connectors | `three/src/hardware/Harness.tsx` | 11 tube shapes, mostly decorative | Route model with part-anchored ends and validation | H1, H2–H4 |
| Parametric geometry (rounded boxes, extruded and lathed profiles) | `three/src/hardware/geometry.ts` | `rbox`, `extrude`, `lathe`, `annulus`, `hex`, `ibeam`, `angle`, `rhs` already in `assemblies/build.ts` | Component builders (motor, gear unit, valve, sensor…) on top of these | H1 |
| Shared PBR material library, created once per model | `three/src/hardware/materials.ts` | `three/library.ts` (`FINISHES`, cached variants, world-scale UVs, procedural surfaces) | Few finishes for cable jackets, cast iron, stainless, PCB solder mask variants, rubber hose | H1 |
| Instanced fasteners and repeated parts with registry IDs for picking | `Assemblies.tsx`, `Board.tsx` | `instances` on any part, `InstancedMesh` with picking by part ID | Fastener builders (heads, washers, nuts) and bolt circles | H1 |
| PCB boards with functional placement | `Board.tsx` | Sensor boards and gateway board as flat boxes | Functional PCB builder (MCU, power, transceiver, connectors, mounting holes) | H4 |
| Physical / Functional tree with fidelity badges | `experience/src/hardware/HardwareTree.tsx` | Lab workspace tree (`workspaceTree.ts`, role=tree) with system and category filters | Fidelity and provenance badges per node | H5 |
| Explode and lift sliders, Assemble/Cinematic | `HardwareExplorer.tsx` | Studios: explode scrubber; hero: none | Explode and internals in hero full screen | H5 |
| Cutaway / X-ray / Internals / Isolate | `HardwareStage.tsx` | `AssemblyView`: isolate with ghosted ancestors, X-ray, internal parts; Lab: X-ray toggle; hero: section box in scene 04 | Isolate/X-ray for a picked part in the hero full screen | H5 |
| Harness / power-flow / ground overlays | `Schematic.tsx`, stage overlays | None | Route highlight for the selected part's connections | H5 |
| Inspector tabs (Overview, Hardware, Internal construction, Specifications, Interfaces, Evidence) | `Inspector.tsx` | Hero details panel; Lab inspector sections | Connected parts, model state, provenance class and reference record | H5 |
| Adaptive DPR, economy shading | `three/src/hardware/adaptive.ts` | `Adaptive` in `AntarikshCanvas.tsx` (DPR steps with hysteresis, ceiling = screen ratio) | Detail levels by scene; full detail for selection | H1, H5 |
| Mobile Parts/Inspector toggle, bottom sheet | Explorer layout | Hero: one-finger interact toggle, panel as sheet on phones | Inspector content for a picked part as a dismissible sheet | H5 |
| "Educational reference design · not flight hardware" banner | Explorer header | Always-visible honesty line and SIMULATED tags | Kept; extended with provenance class per part | H5 |

## 2. Data classification

The brief's six classes map onto the existing `Classification` values in `src/data/mission-antariksh/types.ts` so that one field keeps carrying provenance:

| Brief class | Registry value | Meaning in this project |
|---|---|---|
| SOURCE-VERIFIED | `eoi` | Stated in the EoI baseline (page and section cited in `source.ts` / `requirements.ts`) |
| DERIVED | `derived` | Follows from an EoI value by recorded reasoning (e.g. module spacing from envelope plus clearance) |
| REPRESENTATIVE | `representative` | Our own engineering configuration, consistent with EoI envelopes; not official geometry |
| ENGINEERING ESTIMATE | `estimate` (new in H1) | A dimension taken from common engineering practice or a dimensional standard series (fastener, flange, rail, enclosure sizes), to be confirmed against the procured item |
| ASSUMPTION | `assumption` | A simulation parameter chosen for the model; replace with approved data |
| RFP CLARIFICATION REQUIRED | `rfp` | The EoI is silent or ambiguous; recorded in `clarifications.ts` |

`implemented`, `planned` and `validated` stay as implementation statuses. Nothing is `validated`: no physical test evidence exists.

## 3. Assembly reference record

Every major assembly gets a reference record in H1 (`references.ts`), using the classes below. "Procedural" means geometry and textures are generated in this repository; no third-party asset is used.

| Assembly | Reference class (generic) | What it informs | Dominant classification | Licence |
|---|---|---|---|---|
| CRF structure | Portal-frame steel building practice; overhead travelling crane practice | Column/base-plate/anchor arrangement, truss nodes, crane hook block | EoI (envelope) + representative (members) | Procedural |
| Crew module, service module | Public imagery of crew-capsule ground mock-ups; EoI envelopes | Silhouette, hatch, interior arrangement | EoI envelope + representative interior | Procedural |
| Station modules, node, airlock | Public imagery of station module mock-ups | Ring frames, shield panels, berthing hardware | EoI envelope + representative | Procedural |
| Neutral buoyancy simulator | Public literature on neutral-buoyancy training pools | Inlet/outlet fittings, lighting, access, handling | EoI (10 × 10 × 5 m) + representative | Procedural |
| Pump room | End-suction centrifugal pump practice (back-pull-out, bearing frame, mechanical seal, spacer coupling, baseplate); PN16 flanged valves and fittings | Pump set construction, valve arrangement, instrumentation | Representative + estimate (flange and fastener series) | Procedural |
| Truss | Hot-rolled sections and bolted end-plate connections | Members, plates, bolt groups | EoI (mild steel) + assumption (sections, `M-SSTS-BEAM`) | Procedural |
| Gravity offload, EVA gantry | Public gravity-offload research systems (overhead track, tracking trolley, constant-tension winch, load sensing) | Trolley bogies, winch drum, motor and gear unit, sheaves, load cell | Representative | Procedural |
| Docking platform | Multi-axis linear positioning stages (profile rail guides, ball screws, servo motors with encoders, limit switches, cable carrier) | Axis construction | Representative + estimate (rail series) | Procedural |
| Docking adaptor and hatch | Public descriptions of androgynous docking mechanisms | Ring, petals, hooks, actuators, hatch | Representative | Procedural |
| Bharat Arm | Six-axis industrial and space-arm joint practice (servo, strain-wave reducer, encoder, brake) | Joint modules, cable routing | Representative (five joints kept, no DoF added) | Procedural |
| Air-bearing floor | Planar air-bearing test-bed practice (flat granite, porous pads, air tanks, regulators) | Floating-body construction | Representative | Procedural |
| Yaw chair | Rotating-chair practice (motor and reducer, slew bearing, slip ring, encoder, restraints, E-stop) | Drive train | Representative | Procedural |
| Vibro-acoustic seat | Electrodynamic exciter and isolation-mount practice; accelerometer and DAQ practice | Exciters, mounts, amplifier, sensors | Representative | Procedural |
| Torso compression | Electromechanical linear actuator practice (motor, belt or screw, guide rods, load cell) | Actuator construction | Representative; no force or exposure values | Procedural |
| Solar array | Deployable array practice (hinge with pin and spring, drive motor and gear unit, latch, limit switches, harness loop) | Hinge line, cells, interconnects | Representative; deployment from `M-SOLAR-DEPLOY` | Procedural |
| Cameras, projection screen | Fixed and pan-tilt camera practice; display-panel mounting | Lens, housing, mounts, cables | Representative | Procedural |
| IoT, sensors, telemetry, MCS | DIN-rail (35 mm top-hat) control-panel practice; industrial sensor families; PCB functional layout practice; 19-inch rack practice | Gateway, I/O, PSU, switch, PCB, sensors, racks | Representative + estimate (rail and rack series) | Procedural |

## 4. Rules carried into H1–H6

- No manufacturer names, part numbers, certifications or operating ratings. Where a device needs a size, it uses a standard dimensional series and is classed ENGINEERING ESTIMATE.
- Mass is not recorded unless a model already uses it (for example the offload mannequin mass in `M-OFFLOAD`); no mass is invented for display.
- Interior and equipment geometry of the crew module and station modules is representative and never presented as official design data.
- Nothing is labelled physically validated, human-rated, flight-qualified or approved for human suspension.
