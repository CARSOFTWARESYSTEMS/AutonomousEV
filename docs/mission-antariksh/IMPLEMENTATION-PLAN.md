# Implementation plan and phase status — Mission ANTARIKSH

Status as of 5 December 2026. "Done" means implemented and checked as described in VERIFICATION-PLAN.md; it never means physically validated.

| Phase | Scope (brief §32) | Status | Evidence | Remaining |
|---|---|---|---|---|
| 0 Requirements analysis | Page-by-page review, requirements, traceability, registries, assumptions, clarifications, architecture, plans | **Done** | `docs/mission-antariksh/*`, `registry.test.ts` | Re-run the generator after any registry change |
| 1 Flagship landing | Full-viewport section on /space, eight-scene real-time cinematic, two CTAs, controls, narration, reduced motion, poster fallback | **Done (first version)** | `AntarikshHero.tsx`, browser screenshots | Visual polish per owner review; iOS Safari / Android Chrome on devices |
| 2 Facility and catalogue | Registry of 39 systems, Lab page, 39 project pages, integrated facility model | **Done** | routes, `FacilityExplorer` | Owner review of system texts |
| 3 Asset pipeline | Hierarchical, dimensioned, source-documented assemblies for all 34 hardware systems + facility | **Done (procedural, representative)** | `assemblies/*`, HARDWARE-COMPONENT-REGISTRY.md | STEP/GLB import path once authorised CAD exists; deeper internal elements (level 7) for more parts |
| 4 Engineering Studio | Tree, selection, hover, exploded view, x-ray, section, isolation, hide/show, inspector, parameters, playback, charts, events, full screen, responsive | **Done (first version)** | `studio/*` | Measurement tool, wireframe mode, per-part material inspection beyond text, keyboard shortcuts |
| 5 Functional simulation | System-specific models | **17 models implemented and tested** | `src/lib/mission-antariksh/models` | Models for SsET 01 reach, SsET 14, SI rooms' occupancy/egress, CRF lighting/HVAC/egress, structural frame of the building |
| 6 In-house subsystems | IoT, sensors, telemetry, mission control | **Software slice done** | `telemetry.ts`, `scenario.ts` | Physical gateway, MQTT/TLS transport, device registry persistence |
| 7 HW/SW interfaces | SDKs, APIs, virtual adapters, SIL, bench HIL | **Planned** (virtual HIL interface shown, nothing connected) | — | Device adapter API, SIL harness |
| 8 Mission integration | Mission clock, events, telemetry, scenarios | **Done (representative scenario)** | `mission-simulator` | HSFC scenarios when provided; recording/export UI |
| 9 Engineering assurance | Traceability, tests, calibration, QC, security | **Traceability done; registers planned** | requirements explorer | Asset/calibration registers, NC workflow, security controls (server side) |
| 10 Responsive UI and performance | All device classes, browsers, accessibility | **Partly done** | screenshots at 1440 × 900 and 390 × 844 | Full viewport matrix (§22), Lighthouse, real-device tests, axe audit |
| 11 Customer demonstration | Guided demonstration, reports | **Partly done**: the cinematic and the simulator serve a guided demo | — | A dedicated guided-tour mode across all ten topics (§29) |

## Next steps, in order

1. Owner review of the landing cinematic and the Lab on real devices; fix what they flag.
2. Decide access (`public` vs `optional-login`) for the new routes.
3. Guided customer-demonstration mode (§29).
4. Remaining models (Phase 5) and the measurement/wireframe tools (Phase 4).
5. Device adapter and SIL interfaces (Phase 7) — only with an approved bench.
