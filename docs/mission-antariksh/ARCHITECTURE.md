# Architecture — Human Spaceflight Engineering & Digital Twin Research Lab

## Stack (reused, nothing new installed)

Next.js 16.2 (App Router, static generation), React 19, TypeScript, three.js 0.186 with @react-three/fiber 9 and drei 10, KaTeX, lucide-react, Vitest + Testing Library, Playwright for browser checks. Fonts, header, footer, theme and host branding come from `/space` (`src/app/space/*`).

## One source of truth

```
src/data/mission-antariksh/
  source.ts            EoI metadata, dates, procedure, quantum, evaluation matrix, eligibility, forms
  requirements.ts      ~190 requirements, pages 1–35, kind, systems, verification, status, evidence
  clarifications.ts    RFP clarification register
  systems/             39 systems (A CRF, B AIM, C SI, D SsET, E in-house, F operations)
  assemblies/          component trees with geometry for 34 assemblies + the facility
  models.ts            model registry (equations, variables, ranges, method, tests)
  registry.test.ts     consistency of all of the above with the EoI and the repository
src/lib/mission-antariksh/
  models/*.ts          17 pure, deterministic engineering models (fixed-step RK4/Euler or closed form)
  telemetry.ts         provenance, seeded sensor model, alarms, recorder/replay
  scenario.ts          campaign plan, mission clock, phases → systems, cues, faults
```

The UI, the 3D renderer and the generated documents (`scripts/mission-antariksh-docs.mts`) all read these; nothing restates a requirement, a dimension or a model output by hand.

## Common contract between models, 3D, telemetry and controls

- A **model** is a pure function of parameters → samples (`src/lib/mission-antariksh/models`). It never touches React or three.js and is unit-tested.
- A **SimDef** (`src/components/mission-antariksh/studio/sims.ts`) adapts a model for the Studio: parameters (with units and ranges) → `Run { series, events, driversAt(t), readouts(t) }`.
- An **assembly node** may carry a `joint { kind, axis, driver }`; `driversAt(t)` supplies the driver values; the renderer applies them every frame from a mutable ref, so a running simulation never re-renders the React tree.
- Every **readout** names its model; the UI shows it as `SIMULATED · M-…`. Telemetry samples carry `source`, `quality`, `unit`, `t`, `component`, `model`.

## Rendering

- `three/library.ts` — one material (PBR finishes per `MaterialId`) and geometry cache per canvas, disposed on unmount; highlight/hover/x-ray/ghost variants cloned on demand.
- `three/AssemblyView.tsx` — recursive renderer: instanced meshes for repeated parts, selection, hover, isolation, x-ray, internal parts, exploded offsets and joints applied in `useFrame`.
- `three/scene.tsx` — library provider, driver banks, studio reflections (RoomEnvironment PMREM), hangar lighting with blackout, the composed facility (`PLACEMENTS`).
- `three/OrbitalScene.tsx` — Scene 01: Earth (existing `RealEarth`, NASA imagery), stars, representative stack built from the same assemblies.
- Canvases are loaded with `next/dynamic({ ssr: false })` only on the client, behind the `/space` quality probe (`useStageQuality`: low on software rendering, ≤ 2 GB memory or ≤ 2 cores). Pixel ratio drops to 1 if the first frames are slow. The landing cinematic pauses off screen and in hidden tabs.

## Routes

| Route | What |
|---|---|
| `/space` (first section) | `AntarikshHero`: full-viewport cinematic, eight scenes, two CTAs |
| `/space/human-spaceflight` | Research Lab: facility explorer, catalogue, simulator teaser, requirements explorer, coverage, compliance explorer, documentation, labels, researcher |
| `/space/human-spaceflight/projects/[slug]` | 39 statically generated project pages (`dynamicParams = false`) |
| `/space/human-spaceflight/projects/[slug]/studio` | Full-screen Engineering Studio for every system with an assembly or model |
| `/space/human-spaceflight/mission-simulator` | Integrated mission simulator |

All new routes use the default access (`optional-login`) of `src/config/premiumAuthRoutes.ts`. Making them `public` (no five-minute prompt during a customer demonstration) is a decision for the owner.

## Hosts

`SpaceLanding` is shared, so the new section appears on every `/space` host (aerospace.ev.engineer, autonomous.ev.engineer, aerospace.ishavasyam.org, aerospace.stellrspace.com). The lab routes are not in `STELLR_SPACE.paths`, so on aerospace.stellrspace.com they are served from the default pages, whose header swaps to the STELLR SPACE brand through the existing pre-paint flag. No host rewrite was changed.

## Security

Section 8a(q) requires confidentiality of mission data, telemetry, crew data and documents. In this public demonstrator:

- No mission, crew, HSFC or bidder data exists in client assets; every value is simulated and labelled; no hardware binding exists.
- The browser has no command path to any equipment. Physical safety controls (e-stops, force limiters, light curtains, interlocks) are shown as independent hardware in every assembly and must never depend on the website, a browser, an AI service or a cloud backend.
- The site's sign-in is a rendering gate, not access control (see `src/config/premiumAuthRoutes.ts`).

Planned for any real data (not implemented): server-side authentication with roles and command authorisation; per-device identity (X.509) and mutual TLS; MQTT over TLS with signed configuration; encryption at rest; audit logging; network segregation of building management, simulation and MCC; dependency and secret management; backup and retention; a threat model per 8a(q).

## AI

No AI model is implemented. Each system page states where AI is planned (e.g. camera-based inspection, turbidity estimation, vision-based arm alignment) and that AI must not authorise safety-critical physical actions. No accuracy figure is shown anywhere.
