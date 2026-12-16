# SsET 13 Orbital Projection Screen — proof of concept

Route: `/space/human-spaceflight/projects/orbital-projection-screen` (Mission ANTARIKSH Research Lab, on
every host that serves `/space`). It replaces the generic project page for this system.

> HSFC EoI No. 02/2026-27, SsET 13 (page 35): "Provide an integrated visual display system presenting
> synchronised orbital Earth views, space backgrounds and day/night transitions for module viewports and EVA
> simulation activities."

One mission engine drives three modes:

- **Experience** — 30 guided scenes in five acts, from Earth orbit to the analogue facility and its evidence.
- **Engineering** — hardware assemblies A–I with an 11-tab inspector, facility, connectivity, optics lab,
  experiments, EoI traceability, verification and references.
- **Operate** — Mission Control: scenarios, clock, orbit and attitude, a six-client display wall, Launch
  Display windows, a LAN relay, fault injection, network emulation, recording, replay and export.

An executive demonstration (`#demo`) runs ten one-minute steps on the live simulator.

## Documents

| Document | Contents |
|---|---|
| [completion-report.md](completion-report.md) | What was built, tested, measured and left open |
| [architecture.md](architecture.md) | Engine, renderer, modes, sync protocol, transports, recording format, profiles |
| [scientific-model.md](scientific-model.md) | Equations, assumptions, uncertainty, limitations |
| [traceability.md](traceability.md) | EoI requirements → modules, scenarios, tests (generated) |
| [verification-and-validation.md](verification-and-validation.md) | Automated tests, browser checks, what validation still needs |
| [visual-qa-report.md](visual-qa-report.md) | All 30 scenes at three sizes plus tablet screens, with the real screenshots and review findings |
| [performance-report.md](performance-report.md) | Frame rate, CPU frame time and draw calls measured in the QA run (one machine) |
| [multi-display-guide.md](multi-display-guide.md) | Local development, several monitors, LAN relay |
| [demo-guide.md](demo-guide.md) | The 10-minute executive demonstration |
| [hardware-registry.md](hardware-registry.md) | Assemblies A–I, components, specification classes, cabling (generated) |
| [experiments.md](experiments.md) | The 15 experiments (generated) |
| [references-and-provenance.md](references-and-provenance.md) | Reference registry, asset sources and licences (generated) |
| [evidence/](evidence/) | Unit-test JSON, browser QA results JSON, contact sheets, key screenshots |

## Commands

```bash
npm run dev                                                    # then open the route above
npx vitest run src/lib/orbital-projection src/components/orbital-projection
node scripts/test-orbital-projection.cjs                       # needs `npm run build && npm run start -- --port 3100`
node --experimental-strip-types scripts/orbital-projection-docs.mts   # regenerate the generated documents
npm run orbital-projection:relay -- --port 8787                # LAN relay for display clients on other machines
```

The browser QA script uses the Playwright Chromium in the local cache with the Metal ANGLE backend
(`--use-angle=metal`), blocks analytics, writes screenshots to `/private/tmp/orbital-projection-qa` and
evidence to `docs/orbital-projection/evidence/`.

## Status in one line

A working software proof of concept, verified by automated tests and browser checks on one Apple M1 machine.
Nothing is validated against facility hardware; frame-lock, PTP and the physical displays, projectors and
render nodes are RFP-dependent and untested.
