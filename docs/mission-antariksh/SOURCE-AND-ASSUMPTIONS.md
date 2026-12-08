# Sources and assumptions — Mission ANTARIKSH

## Authoritative source

| Item | Value |
|---|---|
| Document | Invitation for Expression of Interest [EoI] for End-to-End Realization of Mission ANTARIKSH |
| Reference | HSFC/EoI/02/2026-27, dated 26.11.2026 |
| Issuer | Human Space Flight Centre, ISRO, Department of Space, Bengaluru |
| File | `EOI_26112026 (1).pdf`, 35 physical pages (footers "of 36"), SHA-256 `bf4535a1…97d4fd` |
| Brief | `writing-block (1).md` (Master Development Prompt), SHA-256 `2cd9fabe…bb9199` |
| Data file | `src/data/mission-antariksh/source.ts` |

No other source defines a requirement. The demonstrator does not use any ISRO/HSFC drawing, interface data, procedure or reference configuration: none was provided (Section 5 makes them conditional on the RFP).

## The eight classifications

Every requirement, specification, component and simulation carries one of these (`src/data/mission-antariksh/types.ts → CLASSIFICATIONS`):

1. **EoI-specified** — stated in the EoI; page and section cited.
2. **Derived requirement** — follows from an EoI requirement by recorded reasoning (e.g. 500 m³ from 10 × 10 × 5 m).
3. **Representative design** — our configuration inside the EoI envelope; never official geometry.
4. **Simulation assumption** — a model parameter to be replaced by approved data.
5. **RFP clarification** — the EoI is silent or ambiguous (RFP-CLARIFICATIONS.md).
6. **Implemented & tested** — runs in this repository with automated tests as evidence.
7. **Planned** — designed or scheduled; never shown as working.
8. **Physically validated** — needs recorded hardware evidence. **Nothing is in this state.**

## Asset source hierarchy and what was used

| Level | Source | Used |
|---|---|---|
| 1 | Authorised official engineering geometry | No — none provided |
| 2 | Manufacturer CAD with usage rights | No |
| 3 | Verified public technical reference geometry | No |
| 4 | Dimensionally consistent representative geometry created for this demonstrator | **Yes, for every assembly** |

Every assembly is procedural geometry generated from the component trees in `src/data/mission-antariksh/assemblies/` (no external models, no AI-generated imagery, no third-party textures except NASA Blue Marble Earth imagery already in the repository at `public/space/satellite-explorer/`, used in the orbital scene). Envelopes that come from the EoI are flagged "EoI envelope"; everything inside them is "Representative".

## Engineering assumptions by system

| System | Assumption | Where |
|---|---|---|
| CRF | 72.0 × 50.0 m internal footprint (exactly 3,600 m²); fans' underside 15.5 m; trusses 18 m; AIM zone 36 × 24 m = 864 m²; corridor 4 m; parking on site, 45 m walk; forklift travel aisle 3.5 m | `crfLayout.ts` |
| CRF | Columns on the wall line so the internal area is clear | `facility.ts` |
| AIM-01 | Truncated-cone outer mould line, side hatch, three seats, ladder platform at hatch sill | `assemblies/aim.ts` |
| AIM-02 | Visual mock-up only; two hinge lines for SsET 11 | `assemblies/aim.ts` |
| AIM-03 | Inner and outer hatch; procedural interlock; not a pressure vessel | `hatchMechanism.ts` |
| AIM-04/05 | Adapter extension 1.2 m / 1.0 m of the stated length; rack layout | `assemblies/aim.ts` |
| AIM-06 | Four crew stations, hygiene, galley along the 12.2 m length | `assemblies/aim.ts` |
| AIM-07 | Axial ports to BLM and BUM, radial port to BCM | `assemblies/aim.ts` |
| AIM-08 | Above-floor modular steel tank; fresh water 997 kg/m³ at 25 °C | `buoyancy.ts` |
| AIM-09 | 3:4 of the BAS Lab Module → 3.0 m Ø × 6.45 m; aluminium flooded structure 2,400 kg | `buoyancy.ts`, RFP-AIM-04 |
| AIM-10 | Bearer span 8 m, I = 2.04 × 10⁻⁴ m⁴, depth 0.4 m, 61.6 kg/m; E 200 GPa; fy 250 MPa; FoS 1.5; span/300; lab module 6,000 kg | `trussBeam.ts`, RFP-AIM-06 |
| SI-05 | 12 × 6 m gallery | `crfLayout.ts`, RFP-SI-02 |
| SI-07 | Pump curve H0 18 m, k 6 × 10⁻⁴, system r 4 × 10⁻⁴ m/(m³/h)², static 2 m, η 0.7 | `pumpSystem.ts` |
| SsET 02 | Actuator τ 0.12 s, rate 0.08 m/s, stroke 60 mm, mannequin 8,000 N/m, **test-rig** limit 300 N (not a human limit) | `torsoCompression.ts` |
| SsET 03 | Seat + mannequin 90 kg, fn 5 Hz, ζ 0.2; 3D motion amplified ×20 | `seatVibration.ts` |
| SsET 04/05.1 | 400 km circular reference orbit; capture envelope ≤ 0.10 m lateral, 0.02–0.10 m/s closing; platform reproduces the final 5.66 m at 1:1 | `relativeMotion.ts`, RFP-SSET-05 |
| SsET 05 | Transition times: unlatch 4 s, open 6 s, close 6 s, latch 4 s; capture 1 + 3 + 8 s | `hatchMechanism.ts` |
| SsET 06/10 | 120 kg mannequin + suit; 5/6 offload; τT 0.08 s, τx 0.25 s, vmax 1.2 m/s, cable 2.5 m | `gravityOffload.ts` |
| SsET 07 | Five joints: shoulder 1.4 m, links 2.4/2.2 m, wrist 0.6 m; joint limits as coded | `armKinematics.ts`, RFP-SSET-04 |
| SsET 08 | Viscous coefficient 0.002 N·s/m; restitution 0.6; disk models 20 and 30 kg | `airBearing.ts` |
| SsET 09 | J 25 kg·m², b 0.5, drive 60 N·m, brake 80 N·m; mannequin only | `yawChair.ts` |
| SsET 11 | Three panels per wing, vertical hinge axis on the ground demonstrator, J 6 kg·m², N 100, η 0.7, motor 0.45 N·m | `solarArray.ts`, RFP-SSET-02 |
| SsET 12 | 1/1.8" sensor (7.2 × 5.4 mm), 4 mm lens | `cameraCoverage.ts` |
| SsET 13 | 400 km circular, β = 0°, cylindrical shadow | `orbitView.ts`, RFP-SSET-03 |
| CORE | Gaussian sensor noise from a seeded PRNG; no device bindings | `telemetry.ts` |
| OPS | Compressed 290 s representative rehearsal with twelve phases | `scenario.ts` |
| SsET 05 (R2) | Representative peripheral adaptor on a ground test stand: port axis 1.4 m above the floor; mounting ring Ø 2.24 m; flange Ø 1.9 m with 36 bolts; twelve structural hooks on Ø 1.64 m; guide ring with three petals on six actuators; two seal rings; crew hatch hinged at the side, opening away from the approaching vehicle. Counts and sizes are illustrative, not an interface definition. Ring travel, hook closure and hatch swing follow M-HATCH | `assemblies/dock.ts` |
| SsET 07 (R2) | Joint drives drawn as a drum with motor, harmonic gear, crossed-roller bearing, encoder and brake inside; booms as tubes with bolted end fittings; grapple end-effector with force/torque sensor and camera; control cabinet, operator console, keep-out marking (r = 2.9–3.0 m), light-curtain posts and beacon. Only the M-ARM-KIN link lengths and joint axes are model values; all other sizes are representative | `assemblies/arm.ts` |
| CRF (R2) | Column anchor nuts, door guides and motors, exit signs, extinguishers, duct hangers and diffusers, cable-tray supports and forklift detail are representative fit-out, placed by eye; none is a stated requirement | `assemblies/facility.ts` |
| All (R2) | A part without a stated size shows its modelled envelope (from the drawn shape) and is labelled representative; it is not a specification | `assemblies/dims.ts` |

## What is never assumed

- No official Gaganyaan, BAS or Bharat Arm geometry, specification, joint count or payload.
- No human exposure limit (compression, vibration, acoustic, rotation) and no medical, diving or physiological protocol.
- No ISRO/HSFC approval, affiliation, selection, certification or contract.
- No bidder evidence (missions, terrains, IGSA validation, finances): it is private and never assessed on the public site.
- No live telemetry: `DEVICE_BINDINGS` is empty and a test enforces that LIVE HARDWARE cannot be emitted without one.
