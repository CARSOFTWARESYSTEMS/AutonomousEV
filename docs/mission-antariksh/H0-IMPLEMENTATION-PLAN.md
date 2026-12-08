# H0 · Implementation plan (workstream H: hardware realism)

## 1. Relation to existing work

- Builds on R1 (registry, models, Lab), R2 (decluttered hero, flicker and performance work, `5a637f2`) and the UI/flicker pass `34ba3de` (section at the end of `/space`, framed with an edge light, smoothstep camera, no bloom).
- Extends the existing registry (`src/data/mission-antariksh/assemblies/*`) and renderer (`src/components/mission-antariksh/three/*`). No second registry, no new runtime dependency, no third-party assets.
- Scope is the Human Spaceflight section (hero and full screen) and the Lab/studio views that share the registry. Other `/space` sections, the site header and host branding are out of scope and untouched.
- The owner authorised running H0 → H6 end to end on 8 December 2026. Commit and push are **not** authorised; all work stays in the working tree.

## 2. Owner decisions (recorded as defaults; the owner can overturn any)

| ID | Decision | Default taken | Why |
|---|---|---|---|
| HD1 | How to cite reference sources when the site may not name other countries or companies | Generic reference classes (e.g. "end-suction centrifugal pump practice") in `references.ts`; no names displayed; no third-party geometry or textures | Naming rule; licensing stays clean |
| HD2 | Mapping the brief's six data classes onto the registry | Reuse `Classification`; add `estimate` (ENGINEERING ESTIMATE). Table in `H0-HARDWARE-REFERENCE-MATRIX.md` §2 | One provenance field, no duplicate |
| HD3 | Registry shape | Extend `PartNode` / `Assembly` with optional fields (kind, feature, detail, specs, route, refs) | Backward compatible with all 35 assemblies and their tests |
| HD4 | Asset pipeline | Procedural geometry only (existing shape kinds + builders); no GLB downloads | No licence exposure; consistent materials; small bundle |
| HD5 | Level of detail | Deterministic per scene (`detail` on the scene), full detail for the selected/isolated subtree; no distance-based switching | Distance LOD pops and flickers during camera moves (brief §14) |
| HD6 | Dimensions for standard hardware | Standard dimensional series (metric fasteners, PN16 flanges, 35 mm DIN rail, 19-inch racks) classed ENGINEERING ESTIMATE | Credible without inventing part numbers or ratings |
| HD7 | Mass, ratings, pressures, forces | Not recorded unless an existing model already uses the value | Brief: do not invent operating parameters |
| HD8 | Hero inspection tools | Reuse the existing viewer-tool rail and details panel; add Isolate, X-ray and Explode for a picked part; no new panels | Brief §9 "one compact, contextual inspector" |
| HD9 | Rotating machinery shown at true speed would alias into flicker | Rotation is displayed slowed and labelled "display rate"; the inspector shows the modelled value | Stability (brief §14) without misrepresenting the model |

## 3. Entry tasks (done in H0)

| Task | Status |
|---|---|
| E1 Regression baseline (tests, types, lint, production build) | Done (`H0-HARDWARE-REALISM-AUDIT.md` §7) |
| E2 Registry census and traceability join | Done (`H0-REQUIREMENTS-TRACEABILITY.md`) |
| E3 Performance baseline on production | Done (`H0-RENDERING-PERFORMANCE-BASELINE.md`) |
| E4 Before screenshots, ten scenes, desktop and phone | Done (`visual-audit/h0-baseline/`) |

## 4. Stages

### H1 — Reusable hardware architecture

Deliverables:
- `assemblies/types.ts`: optional `kind` (component category), `feature` (construction feature, not a modelled component), `detail` (1 equipment, 2 subsystem construction, 3 component inspection), `specs` (value + classification), `route` (drawn cable, hose or pipe between two part IDs), `Assembly.refs`; `Classification` gains `estimate`.
- `assemblies/references.ts`: reference record per major assembly (generic class, what it informs, classification, licence).
- `assemblies/hardware.ts`: shared component builders: fasteners and bolt circles, flanges, motors, gear units, bearings, linear guides and ball screws, couplings and guards, valves, gauges, sensors (temperature, pressure, flow, load cell, accelerometer, encoder, proximity, limit switch, current), enclosures with gland plates, DIN-rail modules, PCBs laid out by function, cable trays, pipe supports, cable and pipe routes.
- `three/library.ts`: finishes for cast iron, stainless steel, machine paint, galvanised steel, cable jacket, hose and brass.
- `three/AssemblyView.tsx`: detail gating (`ViewState.detail`) with full detail inside the selected or isolated subtree.
- `lib/mission-antariksh/hardware/connectivity.ts`: connections of a part (interfaces + routes) and world-space bounds for validation.
- Tests: hierarchy integrity, references, classifications, route endpoints, transforms.

Acceptance: all existing tests still pass; draw calls in every scene unchanged within 2 % (no visible change yet).

### H2 — Facility and analog infrastructure

- SI-07 pump room rebuilt at component level (pump sets, valves, instruments, piping, supports, starter panel, cabling).
- CRF: column base plates and anchor bolts, crane hook block and hoist, cable trays and distribution boards, fire-safety points.
- AIM: truss node plates and bolt groups; node and module flange bolting and seals; rack power and data connections; NBS inlet/outlet fittings, underwater lights and cameras, pool-to-pump-room pipe route.
- SI-01: rack equipment (servers, switch, patch panel, UPS) and monitors as constructed items.

Acceptance: wide scenes (01, 10) within +10 % draw calls of baseline; scene 08 shows the pump room hardware at full detail when selected.

### H3 — Electromechanical systems

- Gravity offload (SsET 06) and EVA gantry (SsET 10) share one trolley/winch module (bogies, drum, motor and gear unit, sheave, load cell, control enclosure, festoon).
- Docking platform (SsET 05.1): profile rails and carriages, ball screws, servo motors with encoders, limit switches, cable carrier, controller enclosure.
- Yaw chair (SsET 09): motor, gear unit, slew-bearing gear, slip ring, encoder, brake, restraints, E-stop.
- Vibro-acoustic seat (SsET 03): electrodynamic exciters, isolation mounts, accelerometers with cables, amplifier and DAQ rack.
- Torso compression (SsET 02): electromechanical actuator with guides, load cell, controller, E-stop, wiring.
- Solar array (SsET 11): hinge pins, drive unit, latch, limit switches, cell interconnects, harness loops.
- Arm, air-bearing, cameras: cable routing along links, air-bearing pads and air feed, lens and connector detail.

Acceptance: every joint still driven by its model; no new degrees of freedom; scene draw calls within +15 % of baseline at scene detail.

### H4 — Electronics and simulation integration

- Engineering bench: DIN-rail gateway enclosure (PSU, controller, I/O, switch, terminals, ducts), telemetry PCB by function, sensor family with mounts and cables.
- Behaviour from existing models only: pump rotor and gauges from `M-PUMP-OP`; trolley and load-cell state from `M-OFFLOAD`; chair drive from `M-SMS-YAW`; others unchanged. Anything without a model is captioned a demonstration sequence.

### H5 — UI, mobile and rendering

- Hero details panel becomes the contextual inspector for a picked part: identity, parent assembly, kind, function, specifications with classification, connected parts, model and live state, references and provenance.
- Isolate, X-ray and Explode for the picked assembly on the existing viewer-tool rail (desktop and full screen), bottom sheet on phones.
- Detail levels per scene; flicker re-check on every scene.

### H6 — Verification and release readiness

- Tests: hierarchy, references, interface connectivity, transforms, joint constraints, model-to-animation bindings, scene selection, camera reset, full-screen control, inspector, CTA links, resource cleanup.
- Full suite, types, lint; perf and flicker re-measure; after screenshots (ten scenes, desktop/tablet/phone, close-ups, full screen); reports: `H6-VERIFICATION-REPORT.md` (behaviour, construction, requirements, interaction), performance and flicker results, known limitations.

## 5. Risks

| Risk | Mitigation |
|---|---|
| Draw calls grow with component detail | Instancing for repeats; detail gating per scene; measure after each stage |
| New thin geometry or coplanar faces reintroduce flicker | Minimum feature sizes for distant parts; offsets for coplanar plates; flicker capture after H2, H3, H5 |
| Shared checkout with the header/branding session | Touch only mission-antariksh files and docs |
| Machine load distorts frame-rate figures | Record load average; compare counters, not FPS, across stages |
