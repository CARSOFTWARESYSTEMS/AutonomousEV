# H0 · Requirements traceability

Generated on 8 December 2026 from the registry (`SYSTEMS`, `REQUIREMENTS`, `MODELS`, `CLARIFICATIONS`, `ASSEMBLIES`, `PLACEMENTS`, `SCENES`) at `34ba3de`. The hardware redesign must preserve every mapping here: no requirement text, ID, system assignment, model or verification method is changed by H1–H6. The full requirement matrix remains `REQUIREMENTS-TRACEABILITY-MATRIX.md`; this document adds the hardware and scene dimension.

## 1. Totals

| Item | Count |
|---|---|
| Systems (A CRF 1, B AIM 10, C SI 7, D SsET 16 incl. 05.1, E CORE 4, F OPS 3) | 41 |
| Requirements | 196 (engineering 48, administrative 32, vendor responsibility 28, evaluation 23, agency responsibility 18, scope 9, form 9, eligibility 6, objective 5, schedule 5, process 5, contract 4, technology transfer 2, resources 2) |
| Requirement status | documented 55, not applicable 51, tested 40, bidder evidence (private) 29, visualised 20, planned 1 |
| Engineering requirements | 48: tested 33, visualised 13, documented 2 |
| Engineering models | 17, all with automated tests (`status: tested`) |
| Clarifications | 32 |
| Assemblies | 35 (33 placed in the facility; `bas-static-module-nbl` is drawn inside the NBS, `orbital-projection-screen` is shown on its own pages) |

## 2. System → hardware → model → scene

Parts = drawn parts (instances counted). "Part interfaces" = `PartInterface` records on the assembly's parts.

| Cat | EoI ID | System | Maturity | Assembly | Placed | Parts | Part interfaces | Joints | Models | Scenes | Requirements (engineering) | Clarifications |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| CRF | CRF-01…CRF-10 | `closed-roof-facility` | Simulation (tested) | `facility` | yes | 869 | 0 | 2 | M-CRF-LAYOUT | 01, 10 | 23 (14) | 6 |
| AIM | AIM-01 | `gaganyaan-crew-module` | Visualisation | `gaganyaan-crew-module` | yes | 100 | 16 | 1 | M-SCENARIO | 02, 06 | 2 (1) | 1 |
| AIM | AIM-02 | `gaganyaan-service-module` | Simulation (tested) | `gaganyaan-service-module` | yes | 16 | 3 | 0 | M-SOLAR-DEPLOY | 02, 06 | 1 (1) | 0 |
| AIM | AIM-03 | `bas-airlock-module` | Simulation (tested) | `bas-airlock-module` | yes | 43 | 6 | 2 | M-HATCH | 03 | 1 (1) | 1 |
| AIM | AIM-04 | `bas-lab-module` | Visualisation | `bas-lab-module` | yes | 87 | 8 | 0 | M-OFFLOAD | 03, 04, 06 | 2 (1) | 1 |
| AIM | AIM-05 | `bas-utility-module` | Visualisation | `bas-utility-module` | yes | 86 | 7 | 0 | M-TELEMETRY | 03, 04 | 1 (1) | 2 |
| AIM | AIM-06 | `bas-crew-support-module` | Simulation (tested) | `bas-crew-support-module` | yes | 39 | 2 | 0 | M-CRF-LAYOUT | 03 | 1 (1) | 1 |
| AIM | AIM-07 | `bas-node-module` | Simulation (tested) | `bas-node-module` | yes | 12 | 3 | 0 | M-HATCH | 03, 06 | 1 (1) | 2 |
| AIM | AIM-08 | `neutral-buoyancy-simulator` | Simulation (tested) | `neutral-buoyancy-simulator` | yes | 106 | 4 | 0 | M-NBS-BUOY, M-PUMP-OP | 08 | 2 (1) | 2 |
| AIM | AIM-09 | `bas-static-module-nbl` | Simulation (tested) | `bas-static-module-nbl` | no | 32 | 0 | 0 | M-NBS-BUOY | 08 | 1 (1) | 2 |
| AIM | AIM-10 | `supporting-structural-truss-system` | Simulation (tested) | `supporting-structural-truss-system` | yes | 101 | 2 | 0 | M-SSTS-BEAM | 03 | 2 (2) | 1 |
| SI | SI-01 | `mission-control-centre` | Simulation (tested) | `mission-control-centre` | yes | 45 | 3 | 0 | M-SCENARIO, M-TELEMETRY | 09 | 5 (1) | 1 |
| SI | SI-02 | `astronaut-isolation-crew-quarters` | Simulation (tested) | `astronaut-isolation-crew-quarters` | yes | 23 | 0 | 0 | M-CRF-LAYOUT | — | 1 (1) | 1 |
| SI | SI-03 | `ground-crew-accommodation` | Simulation (tested) | `ground-crew-accommodation` | yes | 31 | 0 | 0 | M-CRF-LAYOUT | — | 1 (1) | 0 |
| SI | SI-04 | `medical-room` | Simulation (tested) | `medical-room` | yes | 14 | 0 | 0 | M-CRF-LAYOUT | — | 2 (1) | 2 |
| SI | SI-05 | `visitor-media-area` | Visualisation | `visitor-media-area` | yes | 17 | 0 | 0 | — | — | 1 (1) | 1 |
| SI | SI-06 | `mechanical-machine-room` | Simulation (tested) | `mechanical-machine-room` | yes | 20 | 1 | 0 | M-CRF-LAYOUT | — | 1 (1) | 0 |
| SI | SI-07 | `pump-room` | Simulation (tested) | `pump-room` | yes | 39 | 5 | 0 | M-PUMP-OP | 08 | 2 (2) | 1 |
| SsET | SsET 01 | `iva-eva-simulation-suits` | Visualisation | `iva-eva-simulation-suits` | yes | 70 | 9 | 2 | — | 08 | 1 (1) | 0 |
| SsET | SsET 02 | `upper-torso-compression-system` | Simulation (tested) | `upper-torso-compression-system` | yes | 11 | 2 | 1 | M-TORSO | 07 | 1 (1) | 1 |
| SsET | SsET 03 | `vibro-acoustic-simulation-system` | Simulation (tested) | `vibro-acoustic-simulation-system` | yes | 16 | 2 | 1 | M-VIB-SDOF, M-SCENARIO | 07 | 1 (1) | 1 |
| SsET | SsET 04 | `docking-simulation-kit` | Simulation (tested) | `docking-simulation-kit` | yes | 14 | 3 | 2 | M-CW-REL | 05, 06 | 2 (1) | 0 |
| SsET | SsET 05 | `docking-adaptors-and-hatches` | Simulation (tested) | `docking-adaptors-and-hatches` | yes | 201 | 8 | 14 | M-HATCH | 05 | 1 (1) | 0 |
| SsET | SsET 05.1 | `mechanical-docking-platform` | Simulation (tested) | `mechanical-docking-platform` | yes | 21 | 3 | 4 | M-CW-REL, M-HATCH | 05 | 1 (1) | 1 |
| SsET | SsET 06 | `internal-gravity-offload-system` | Simulation (tested) | `internal-gravity-offload-system` | yes | 17 | 1 | 1 | M-OFFLOAD | 04 | 1 (1) | 1 |
| SsET | SsET 07 | `bharat-arm` | Simulation (tested) | `bharat-arm` | yes | 244 | 23 | 5 | M-ARM-KIN | 05 | 2 (1) | 1 |
| SsET | SsET 08 | `planar-air-bearing-floor` | Simulation (tested) | `planar-air-bearing-floor` | yes | 52 | 1 | 6 | M-AIRBEARING | 05 | 1 (1) | 0 |
| SsET | SsET 09 | `space-motion-sickness-induction-chair` | Simulation (tested) | `space-motion-sickness-induction-chair` | yes | 18 | 3 | 1 | M-SMS-YAW | 07 | 1 (1) | 1 |
| SsET | SsET 10 | `eva-mobility-simulation-systems` | Simulation (tested) | `eva-mobility-simulation-systems` | yes | 26 | 0 | 2 | M-OFFLOAD | 07 | 2 (1) | 1 |
| SsET | SsET 11 | `deployable-solar-array` | Simulation (tested) | `deployable-solar-array` | yes | 46 | 3 | 6 | M-SOLAR-DEPLOY | 02 | 1 (1) | 1 |
| SsET | SsET 12 | `camera-system` | Simulation (tested) | `camera-system` | yes | 15 | 2 | 2 | M-CAMERA | 08, 09 | 1 (1) | 0 |
| SsET | SsET 13 | `orbital-projection-screen` | Simulation (tested) | `orbital-projection-screen` | no | 7 | 1 | 0 | M-ORBIT-VIEW | — | 1 (1) | 1 |
| SsET | SsET 14 | `health-and-fitness-system` | Visualisation | `health-and-fitness-system` | yes | 8 | 1 | 0 | — | 07 | 1 (1) | 1 |
| SsET | SsET 15 | `virtual-reality-systems` | Visualisation | `virtual-reality-systems` | yes | 10 | 0 | 0 | — | 07 | 1 (1) | 1 |
| CORE | — | `iot-frameworks` | Simulation (tested) | `engineering-bench` | yes | 44 | 0 | 0 | M-TELEMETRY | 10 | 4 (0) | 0 |
| CORE | — | `specialized-sensor-arrays` | Simulation (tested) | `engineering-bench` | yes | 44 | 0 | 0 | M-TELEMETRY | 10 | 5 (0) | 0 |
| CORE | — | `telemetry-modules` | Simulation (tested) | `engineering-bench` | yes | 44 | 0 | 0 | M-TELEMETRY | 09, 10 | 5 (0) | 0 |
| CORE | — | `mission-control-software` | Simulation (tested) | `engineering-bench` | yes | 44 | 0 | 0 | M-SCENARIO, M-TELEMETRY | 09, 10 | 9 (2) | 0 |
| OPS | — | `mission-campaigns` | Simulation (tested) | — | no | 0 | 0 | 0 | M-SCENARIO | — | 17 (0) | 0 |
| OPS | — | `engineering-assurance` | Specification | — | no | 0 | 0 | 0 | — | — | 38 (0) | 0 |
| OPS | — | `facility-utilities` | Visualisation | — | no | 0 | 0 | 0 | — | 01 | 2 (0) | 0 |

Notes:
- The four CORE systems share one assembly, the engineering bench (`engineering-bench`, 44 parts).
- OPS systems are organisational (campaigns, assurance, utilities); the brief says not to invent hardware for them. `facility-utilities` is represented by the CRF services and appears in scene 01.
- Systems in no scene: SI-02 to SI-06 (visible in the wide shots, not named by a scene) and SsET 13.

## 3. Engineering requirements

| Requirement | EoI ID | Systems | Verification | Status |
|---|---|---|---|---|
| MA-APX-00 | — | closed-roof-facility | Review | documented |
| MA-CRF-A | — | closed-roof-facility | Analysis | tested |
| MA-CRF-01 | CRF-01 | closed-roof-facility | Inspection | visualised |
| MA-CRF-02 | CRF-02 | closed-roof-facility | Analysis | tested |
| MA-CRF-03 | CRF-03 | closed-roof-facility | Analysis | tested |
| MA-CRF-04 | CRF-04 | closed-roof-facility | Analysis | tested |
| MA-CRF-05 | CRF-05 | closed-roof-facility | Analysis | tested |
| MA-CRF-06 | CRF-06 | closed-roof-facility | Demonstration | visualised |
| MA-CRF-07 | CRF-07 | closed-roof-facility | Analysis | tested |
| MA-CRF-08 | CRF-08 | closed-roof-facility | Analysis | tested |
| MA-CRF-09 | CRF-09 | closed-roof-facility | Analysis | tested |
| MA-CRF-10 | CRF-10 | closed-roof-facility, supporting-structural-truss-system | Demonstration | visualised |
| MA-AIM-B | — | closed-roof-facility | Review | visualised |
| MA-AIM-01 | AIM-01 | gaganyaan-crew-module | Inspection | visualised |
| MA-AIM-02 | AIM-02 | gaganyaan-service-module | Inspection | visualised |
| MA-AIM-03 | AIM-03 | bas-airlock-module | Test | tested |
| MA-AIM-04 | AIM-04 | bas-lab-module | Inspection | visualised |
| MA-AIM-05 | AIM-05 | bas-utility-module | Inspection | visualised |
| MA-AIM-06 | AIM-06 | bas-crew-support-module | Analysis | tested |
| MA-AIM-07 | AIM-07 | bas-node-module | Inspection | visualised |
| MA-AIM-08 | AIM-08 | neutral-buoyancy-simulator, pump-room | Analysis | tested |
| MA-AIM-09 | AIM-09 | bas-static-module-nbl | Analysis | tested |
| MA-AIM-10 | AIM-10 | supporting-structural-truss-system | Analysis | tested |
| MA-SI-C | — | closed-roof-facility | Analysis | tested |
| MA-SI-01 | SI-01 | mission-control-centre, mission-control-software | Demonstration | tested |
| MA-SI-02 | SI-02 | astronaut-isolation-crew-quarters | Analysis | tested |
| MA-SI-03 | SI-03 | ground-crew-accommodation | Analysis | tested |
| MA-SI-04 | SI-04 | medical-room | Analysis | tested |
| MA-SI-05 | SI-05 | visitor-media-area | Inspection | visualised |
| MA-SI-06 | SI-06 | mechanical-machine-room | Analysis | tested |
| MA-SI-07 | SI-07 | pump-room | Analysis | tested |
| MA-SSET-00 | — | mission-control-software | Review | documented |
| MA-SSET-01 | SsET 01 | iva-eva-simulation-suits | Inspection | visualised |
| MA-SSET-02 | SsET 02 | upper-torso-compression-system | Test | tested |
| MA-SSET-03 | SsET 03 | vibro-acoustic-simulation-system | Test | tested |
| MA-SSET-04 | SsET 04 | docking-simulation-kit | Test | tested |
| MA-SSET-05 | SsET 05 | docking-adaptors-and-hatches | Test | tested |
| MA-SSET-05.1 | SsET 05.1 | mechanical-docking-platform | Test | tested |
| MA-SSET-06 | SsET 06 | internal-gravity-offload-system | Test | tested |
| MA-SSET-07 | SsET 07 | bharat-arm | Test | tested |
| MA-SSET-08 | SsET 08 | planar-air-bearing-floor | Test | tested |
| MA-SSET-09 | SsET 09 | space-motion-sickness-induction-chair | Test | tested |
| MA-SSET-10 | SsET 10 | eva-mobility-simulation-systems | Test | tested |
| MA-SSET-11 | SsET 11 | deployable-solar-array | Test | tested |
| MA-SSET-12 | SsET 12 | camera-system | Test | tested |
| MA-SSET-13 | SsET 13 | orbital-projection-screen | Test | tested |
| MA-SSET-14 | SsET 14 | health-and-fitness-system | Inspection | visualised |
| MA-SSET-15 | SsET 15 | virtual-reality-systems | Inspection | visualised |

## 4. Model → animation bindings that must survive the redesign

| Model | Drives (assembly · driver) | Readouts | Scenes |
|---|---|---|---|
| `M-SOLAR-DEPLOY` | `deployable-solar-array` · `theta`, `fold` | Hinge angle, lock | 02 (all other scenes: deployed and locked end state) |
| `M-CW-REL` | `orbit` · `approach`; `mechanical-docking-platform` · `px` | Range to port | 05, 06 |
| `M-HATCH` | `docking-adaptors-and-hatches` · `ring`, `hatch`, `hooks` | — | 05 |
| `M-ARM-KIN` | `bharat-arm` · `q1`–`q5` | — | 05 |
| `M-AIRBEARING` | `planar-air-bearing-floor` · `aX`, `aZ`, `aR`, `bX`, `bZ`, `bR` | — | 05 |
| `M-OFFLOAD` | `internal-gravity-offload-system` · `trolley`; `eva-mobility-simulation-systems` · `hoistX`, `hoistY` | Residual weight, trolley position | 03, 04, 07, 08 |
| `M-SMS-YAW` | `space-motion-sickness-induction-chair` · `yaw` | Yaw rate | 07 |
| `M-VIB-SDOF` | `vibro-acoustic-simulation-system` · `seatY` (×20, captioned) | Transmissibility at 3 Hz | 07 |
| `M-TORSO` | `upper-torso-compression-system` · `stroke` | — | 07 |
| `M-CRF-LAYOUT` | — | CRF-02/03/04 checks, BCM area per crew | 01, 03 |
| `M-SSTS-BEAM` | — | Bearer deflection, utilisation | 03 |
| `M-PUMP-OP` | — (H4 adds impeller and gauge behaviour) | Flow and turnover | 08 |
| `M-NBS-BUOY` | — | Ballast to neutral, floor pressure | 08 |
| `M-ORBIT-VIEW` | Orbit world | Period, eclipse | 06 |
| `M-SCENARIO`, `M-TELEMETRY` | MCC screens | Clock, telemetry with source | 09, 10 |
| `M-CAMERA` | Camera field of view | — | Lab, studios |

Any new hardware behaviour in H2–H4 must be a function of these same simulation states (or be captioned a demonstration sequence). Automated tests in H6 assert the bindings still resolve to existing joints and drivers.

## 5. Gaps recorded (not changed by this work)

- No requirement assigns hardware detail beyond envelopes for AIM, SI or SsET systems; component-level construction is therefore REPRESENTATIVE throughout, with standard-series dimensions as ENGINEERING ESTIMATE.
- RFP clarifications that touch hardware detail (interiors RFP-AIM-05, reference drawings for the CRF layout) remain open; the honesty copy keeps saying so.
