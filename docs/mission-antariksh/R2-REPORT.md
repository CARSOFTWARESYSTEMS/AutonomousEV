# R2 report — Mission ANTARIKSH flagship section and Research Lab

The R2 redesign of the Human Spaceflight section on `/space` and the Research Lab at `/space/human-spaceflight`, against the R2 brief (`writing-block (1).md`) and the public Expression of Interest HSFC/EoI/02/2026-27 of 26 November 2026. Dated 8 December 2026.

**State:** all R2 work is in the working tree on `main`. Part of it was committed by the owner (`9bf8671`, 8 Dec); the rest is uncommitted. Nothing has been pushed or deployed by this work (brief: "Do not commit, push or deploy changes until explicitly instructed").

Rendering, flicker, stability and performance are reported separately in [R2-RENDERING-REPORT.md](R2-RENDERING-REPORT.md).

## Deliverables (brief §35)

| # | Deliverable | Where |
|---|---|---|
| 1 | Existing implementation audit | §1 below; Gate 1 audit in [VISUAL-AUDIT.md](VISUAL-AUDIT.md); baseline captures in `visual-audit/r2-before/` |
| 2 | EoI requirements traceability matrix | [REQUIREMENTS-TRACEABILITY-MATRIX.md](REQUIREMENTS-TRACEABILITY-MATRIX.md) (generated); §5 below for the R2 EoI review |
| 3 | Updated UI design system | `src/components/mission-antariksh/design/tokens.module.css`; §2 below |
| 4 | Redesigned landing section | `landing/AntarikshHero.tsx`, `hero.module.css`, `AntarikshCanvas.tsx`; §3 |
| 5 | Redesigned research workspace | `lab/Workspace.tsx`, `WorkspaceCanvas.tsx`, `workspaceTree.ts`; §4 |
| 6 | 3D asset inventory | [HARDWARE-COMPONENT-REGISTRY.md → Asset manifest](HARDWARE-COMPONENT-REGISTRY.md); §6 |
| 7 | Hardware and subsystem registry | [HARDWARE-COMPONENT-REGISTRY.md](HARDWARE-COMPONENT-REGISTRY.md), [PROJECT-REGISTRY.md](PROJECT-REGISTRY.md) |
| 8 | Engineering reference and assumptions register | [SOURCE-AND-ASSUMPTIONS.md](SOURCE-AND-ASSUMPTIONS.md) (R2 rows added), [RFP-CLARIFICATIONS.md](RFP-CLARIFICATIONS.md) |
| 9 | Before-and-after screenshots, all scenes | `visual-audit/r2-before/scene-01…10-1440.jpg` and `visual-audit/r2-after/scene-01…10-1440.jpg` |
| 10–13 | Desktop, iPhone, Android and tablet browser screenshots | `visual-audit/r2-after/` (§7). Emulated viewports in desktop Chromium; no physical devices |
| 14–16 | Rendering stability, flicker root cause, performance | [R2-RENDERING-REPORT.md](R2-RENDERING-REPORT.md) |
| 17 | Browser compatibility | §8 |
| 18 | Regression test results | §9 |
| 19 | Remaining limitations | §10 |
| 20 | Production-readiness assessment | §11 |

## 1. Audit of the R1 state (before R2)

Measured on the R1 build at the start of R2 (`visual-audit/r2-before/`, `report.json`).

| Area | Finding |
|---|---|
| Hero | The 3D film was a backdrop: no engineering panel, no category navigation, no hardware selection. The primary call to action repeated the full section title. Cyan-on-navy theme, unlike the graphite reference |
| Lab first screen | A 60 px title, a six-line paragraph, a notice box, five statistic cards and three buttons; no 3D in the first viewport at any size. The facility explorer sat further down in a bordered card |
| Hardware | Flagship systems (Bharat Arm, docking adaptor) had little internal detail: no joint drives, fasteners, seals or end-effector parts to inspect |
| Public naming | Agency names appeared in public copy (disclaimers and notices) |
| Performance (scenes 1–10, 1440 × 900) | 38.8–60 fps, p95 frame 18–37 ms, 224–894 draw calls, 120–261 k triangles |
| Flicker | Shimmer on bump-mapped cladding and module panels while the camera moves: 9.5 % of pixels in fast alternation on the scene 1 tour (root cause and fix in the rendering report; 1.8 % now) |
| Tests | No test for the public naming rule or the workspace hierarchy (R2 added `naming.test.ts` and `workspaceTree.test.ts`) |

## 2. Design system

Tokens in `design/tokens.module.css`, scoped to the two pages (the rest of the site keeps its theme):

| Token | Value | Use |
|---|---|---|
| `--ma-bg`, `--ma-bg-2`, `--ma-panel`, `--ma-raised` | #080808, #101010, #171717, #252525 | Graphite stage and surfaces |
| `--ma-glass`, `--ma-blur` | rgba(18,18,18,0.72), blur 14 px | Floating cards over the 3D |
| `--ma-ink` … `--ma-ink-4` | #f5f5f5 … #6b6b6b | Text; `--ma-ink-3` keeps ≥ 4.5:1 on the backgrounds; `--ma-ink-4` is decorative only |
| `--ma-accent` | #ff7837 | The selected part, the current scene, focus rings. Never used for a status |
| `--ma-nominal`, `--ma-warning`, `--ma-critical` | #a5e86d, #ffb454, #ff5252 | States, always with a word ("Meets", "Does not meet") |
| `--ma-data` | #9cc7ff | Provenance of simulated values, with a "Simulated" tag |
| Type | Inter (display and text), system monospace for IDs and labels | |
| Radii, target | 28/20/14/10 px; 44 px touch target | |

## 3. Landing section (`/space`, first section)

- Edge-to-edge 3D stage of the integrated facility; title, tagline and the two calls to action ("Explore Research Lab", "Learn to Protect Missions") in the negative space. The existing ten scenes, links and calls to action are kept; the `/space` page tests pass unchanged.
- Category navigation (CRF, AIM, SsET, SI) jumps to each category's first scene.
- One engineering card (R2 declutter): scene, caption and "Inspect in the Research Lab" link; then the scene's engineering values, two lines each (label; reading, state and model); then "Systems in view" behind a disclosure with the scene's honesty note. It replaces three stacked cards, the last of which was hidden on screens 900 px tall or less; nothing was removed.
- Selecting hardware pauses the tour, shows a selected-hardware card (system, size, geometry status) and links to the same part in the Lab (`?select=<part>#workspace`).
- Dock: previous, play/pause, next, a ten-step timeline and the scene list. Tool rail: reset view, labels, details, sound, full screen (and, on touch, an interact toggle so one finger scrolls the page by default).
- Full screen covers the whole section, calls to action included, with a window-filling fallback where the Fullscreen API is missing; both calls to action leave full screen first.

## 4. Research workspace (`/space/human-spaceflight#workspace`)

- Desktop: hierarchy | 3D | inspector. Tablet: 3D beside a tabbed side panel. Phone: 3D with a three-state bottom sheet.
- Hierarchy from the facility to individual fasteners (891 component nodes across 35 assemblies), with search, counts and internal parts marked.
- Inspector (R2 declutter): a breadcrumb that folds the middle levels of deep parts, then Overview · Engineering · Verification tabs. Overview: what it is, hardware, specifications or internal construction. Engineering: interfaces, physics and mathematics, behaviour, software, telemetry, sensors, fault modes, maintenance. Verification: safety, tests, the EoI source quote and page, and what is not claimed. Each tab shows how many sections it holds; a tab with none is not shown; the tab chosen is kept as the selection changes. Every section that existed before is still there.
- Selection is synchronised three ways: 3D click, hierarchy and inspector links; `?select=` opens a selection from a link.

## 5. EoI project review (8 Dec 2026)

Every one of the 43 numbered Appendix entries (CRF 10, AIM 10, SI 7, SsET 16) was re-read against the EoI and against what the Lab draws and says. The registry's EoI text and specifications were already verbatim for all entries (`registry.test.ts` pins the IDs). Placements were confirmed: service module below the crew module; BAS node between the lab and utility modules with the crew support module on its radial port. Gaps found and fixed:

| Entry | EoI asks for | Before | Now |
|---|---|---|---|
| CRF-05 | Main heavy-vehicle entry/exits with motorised rolling shutters, at least 6 m × 6 m | Three shutters drawn, but personnel exits were listed under CRF-05 as "item-2 exits" | Three main heavy-vehicle entry/exits with motorised rolling shutters, 6 m × 6 m each. Personnel fire exits are drawn under fire safety (8a(c)), not as CRF-05 items. Clarification RFP-CRF-03 updated |
| SsET 01 | Simulation suits reproducing intra-vehicular **and** extra-vehicular suits, with cooling, communications, monitoring and suspension interfaces | EVA suit only | Representative IVA suit added beside the EVA suit: helmet, visor, torso, cuffs, gloves, boots, ventilation (to the crew module), communications (to mission control software) and biomedical (to the sensor arrays) interfaces |
| SsET 04 | Interfaces to the Mechanical Docking Platform | No explicit platform interface part | Docking-platform interface unit added (data to and from SsET 05.1) |
| SsET 09 | Monitoring interfaces and operator supervision | No monitoring hardware drawn | Occupant monitor on the rotor; supervision camera on a mast (data to SsET 12) |
| SsET 10 | External task positioning, restraints | Gantry over static array panels; no task hardware or restraint | EVA task board (panel, cover, frame, handrails) and a foot restraint (post and plate); the static arrays moved to SsET 11 |
| SsET 11 | Service-module deployment/stowage demonstrator **and** representative static BAS solar-array assemblies | SM demonstrator; the static arrays were only panels inside the SsET 10 gantry | Static BAS solar-array assembly added beside it (base, mast, yoke, four frames and panels, handrails, junction box), placed clear of the utility module and the buoyancy pool |
| SsET 14, 15 | Health and fitness; virtual reality | Representative | Left representative: the EoI says the details come with the RFP |

Registry and docs regenerated (`node --experimental-strip-types scripts/mission-antariksh-docs.mts`).

## 6. 3D asset inventory

35 assemblies, 891 component nodes, 2,496 parts counting repeated instances, 32 placements in the facility view; all procedural, representative geometry generated in this repository (asset source level 4). No external models, no third-party textures except the Earth imagery already in the repository. Surface detail is procedural (canvas textures and normal maps built from height fields). Per-assembly counts: [HARDWARE-COMPONENT-REGISTRY.md](HARDWARE-COMPONENT-REGISTRY.md).

## 7. Screenshots

`visual-audit/r2-after/` (headless Chromium, analytics stubbed; touch emulation below 768 px):

| Group | Files | Viewports |
|---|---|---|
| Desktop and laptop | `space-` and `lab-` `laptop-1280`, `laptop-1440`, `desktop-1920`, `desktop-2560` | 1280 × 800, 1440 × 900, 1920 × 1080, 2560 × 1440 |
| iPhone sizes (emulated) | `phone-320`, `phone-375`, `phone-390`, `phone-landscape-844` | 320 × 568, 375 × 667, 390 × 844, 844 × 390 |
| Android size (emulated) | `android-412` | 412 × 915 |
| Tablet (emulated) | `tablet-768`, `tablet-820`, `tablet-landscape-1024` | 768 × 1024, 820 × 1180, 1024 × 768 |
| All ten scenes, before and after | `r2-before/scene-NN-1440.jpg`, `r2-after/scene-NN-1440.jpg` | 1440 × 900 |
| WebKit and Firefox | `webkit-*`, `firefox-*` | 390 × 844, 820 × 1180, 1440 × 900 |

Automated layout audit on every capture (`report.json`): hero title block, category navigation, tool rail, engineering panel and dock checked for overlaps and for leaving the stage; page checked for sideways scroll; touch targets under 44 px listed; console and page errors recorded.

- Overlaps: none at any size. Elements outside the stage: none. Sideways scroll: none, on both pages.
- Console or page errors: none on any capture.
- Touch targets under 44 px: the scene timeline dots (23–42 px wide, 22–32 px tall; previous and next are 44 px), and, at 1024 × 768 with touch, the four category buttons (40 px tall). The category buttons are now 44 px tall on touch screens (`hero.module.css`, `pointer: coarse`).
- Lab workspace: hierarchy, 3D toolbar and inspector present at every size; tabbed panel on phones and tablets, three panes from 1280 px.

## 8. Browser compatibility

| Browser | How tested | Result |
|---|---|---|
| Chromium (desktop) | Headless on the M1, GPU via Metal: 12 viewports, both pages, all ten scenes | Works; layout audit above |
| WebKit (desktop build) | Headless, 390 × 844, 820 × 1180, 1440 × 900, both pages | Renders and works; 12 fps at 1440 × 900 (headless, likely software rendering) |
| Firefox | Headless, same three sizes | Renders and works; 17 fps at 1440 × 900 (same caveat) |
| iPhone / iPad Safari, Chrome on iOS | **Not tested on a device** | Desktop WebKit is not a substitute for an iPhone GPU (brief §29) |
| Android Chrome, Samsung Internet, Firefox | **Not tested on a device** | Phone sizes were emulated in Chromium only |
| Windows Chrome, Edge, Firefox | **Not tested** | |

## 9. Regression tests

Run on 8 December 2026 after the last change, unless stated otherwise.

| Check | Command or tool | Result |
|---|---|---|
| Unit and page tests for both pages, the registries, the models and the naming rule | `npx vitest run src/components/mission-antariksh src/data/mission-antariksh src/lib/mission-antariksh src/app/space` | **44 files, 498 tests passed** |
| Whole repository test suite | `npm test` (earlier on 8 Dec, before the declutter pass) | 497 of 498 passed; the one failure was the `space-station` page test timing out under full-suite load. It passes on its own and is unrelated (pre-existing) |
| Type check | `npx tsc --noEmit` | Clean |
| Lint | `npx eslint src/components/mission-antariksh` | Clean. Repository-wide, one pre-existing error in an unrelated file (§10) |
| Layout audit, 12 viewports × 2 pages + 10 scenes | `matrix.cjs` (Playwright, Chromium) | No overlaps, nothing outside the stage, no sideways scroll, no console errors (§7) |
| Hero panel | Playwright at 390 × 844, 820 × 1180 and 1440 × 900: open the panel, open "Systems in view" | Opens; the card scrolls inside itself when taller than the space; solid where it overlays the scene |
| Inspector tabs | Playwright at 390 × 844, 820 × 1180 and 1440 × 900: select the Bharat Arm, switch tabs by click and by arrow key | Overview 3, Engineering 5, Verification 4 sections; arrow keys move focus and selection |
| Ten-scene navigation, CTAs, links, full screen | `src/app/space/page.test.tsx` (above); stability run earlier on 8 Dec, before the declutter pass (40 scene changes, 5 full-screen toggles, 60 s playback) | Pass; see the rendering report §3 |
| Physics and mathematics | Model tests in `src/lib/mission-antariksh/` (in the vitest run above) | Pass, unchanged |
| Requirement mappings | `registry.test.ts`, `naming.test.ts`, `workspaceTree.test.ts` | Pass |

Not run: tests on physical devices; a production build (`next build` needs network access for fonts and was not run in this round).

## 10. Remaining limitations

- No physical-device testing (iPhone, iPad, Android, Windows). Frame rates are headless Chromium on one M1; WebKit and Firefox figures are not representative.
- JavaScript bundle size and asset download size were not measured.
- Orientation changes (portrait ↔ landscape, also in full screen) were not tested; they need a device.
- No soak test longer than the 2-minute stability run; shader programs keep compiling as new scenes are visited.
- Frame rate: the desktop 60 FPS target is met only on scene 6 in headless Chromium (others 39–52 fps on a quiet machine); headless figures vary by up to 30 fps between runs.
- Scene timeline dots are 22–32 px targets on touch; previous and next (44 px) are the accessible route.
- Scene 4's section cut shows the cut solids without caps (dark faces); pre-existing.
- The site header's partner buttons are shared site chrome and were not changed in this work.
- Unrelated pre-existing lint error in `src/app/space/satellite-energy-academy/components/LessonEngine.tsx` (set-state-in-effect).
- `space-station` page test can time out under full-suite load; passes on its own (pre-existing, unrelated).
- All hardware is representative design inside EoI envelopes; nothing is physically validated, and no hardware is connected.

## 11. Production readiness

Ready for owner review, not yet for release:

- **Done:** both pages redesigned; no content, link or call to action removed; naming rule enforced by test; EoI gaps closed; flicker root cause fixed and measured; pixel-ratio bug fixed; type check and lint clean on changed files; regression suites run (§9).
- **Before release:** owner review of the hero and workspace; a check on at least one real iPhone and one Android phone (touch, full screen, frame rate); a production build (`next build`) and bundle-size check; then commit, push and deploy only on the owner's instruction.
