# Visual audit — Mission ANTARIKSH (Gate 1)

Date: 5 December 2026. Method: real Chromium (Playwright, M1 GPU via ANGLE/Metal, analytics stubbed), dev server, viewports 1920 × 1080, 1440 × 900, 1024 × 768, 820 × 1180 and 390 × 844 (touch). Every finding below was read off a screenshot in `visual-audit/before/` or `visual-audit/reference/`, or measured in the browser. No console errors, page errors or WebGL errors were recorded on any of the 20 local captures.

## 1. Why the public /space showed the previous landing section

- Cause: **deployment timing**, not routing or conditional rendering. The new section was in the working tree only until commit `2a2373e` (5 Dec 2026, 14:42 IST). Before that, production had no such code.
- Checked at 09:23 UTC: `https://aerospace.ev.engineer/space`, `https://autonomous.ev.engineer/space` and `https://aerospace.stellrspace.com/space` all serve HTML containing `id="human-spaceflight-lab"`. The response had `x-vercel-cache: HIT` and `age: 442 s`, so a page viewed in the first minutes after the push could still be the cached earlier build.
- Host variants all render the same `SpaceLanding`, which places the section first, so no host hides it.

## 2. Full-screen CTA defect (release-blocking) — reproduced

Reproduced at 1440 × 900 (`fsrepro.cjs`, results below):

| Step | Observed | Expected |
|---|---|---|
| Full screen → "Learn to Protect Missions" | URL becomes `/space#home`; the browser stays in full screen on the hero; `scrollY` 0. The target section is outside the full-screen element, so nothing visible happens. | Leave full screen, then scroll to the original section |
| Full screen → Research Lab CTA | Navigates; Chromium leaves full screen only because the full-screen element is removed. Not guaranteed in WebKit, and leaves no chance to restore the page. | Leave full screen explicitly, then navigate |
| iPhone Safari | The Fullscreen API is not offered for elements, so the full-screen control is hidden. | An immersive fallback that fills the browser window |
| Hit test on the CTAs in full screen | The anchor is the top element (no overlay intercepts it). | — |

Root causes: the CTA handlers ignored the full-screen state; there was no CSS fallback; no Escape/Back handling for the fallback; no regression test.

## 3. /space hero — problems

| Area | Finding |
|---|---|
| Composition | Text column, a large scene card on the right and an eight-tab rail cover most of the frame. The 3D is the background, not the hero. On 390 × 844 the first screen is all text and chips; the hardware is not visible. On 820 × 1180 the scene card takes the lower third. |
| Opening | The film opens in orbit, so the facility (what ANTARIKSH actually is) appears only in scene 2. |
| Hardware realism | Station modules read as plain white cylinders and boxes; the truss is a single bar; the crew module is small and flat-shaded; no panel lines, blankets, handrails, berthing rings or fasteners. |
| Lighting and materials | No tone mapping, no shadows, no ambient occlusion; one generic room environment for reflections; materials are flat colours without surface detail. |
| Typography and density | Title 64–70 px in a heavy weight, plus a five-line paragraph, five capability chips, a scene card with readouts and links, an eight-tab rail and a disclaimer: too many elements competing with the scene. |
| Controls | Square icon buttons and a full-width rail; scene titles truncated ("Human Spaceflight Mission E…"). |

## 4. /space/human-spaceflight Lab — problems

| Area | Finding |
|---|---|
| First screen | Breadcrumb, a 60 px title, a six-line paragraph, a notice box, five statistic cards and three buttons. No 3D in the first viewport at any size. |
| Facility | Shown second, inside a bordered card, as a cut-away building seen from far away; white walls dominate; systems are small and unlabeled; the roof grid hides the interior. |
| Navigation | The catalogue is the way in; the facility cannot be navigated by area. |

## 5. Reference (itelematics.com, `?space_digital_twin=4`) — what to reuse

Source read in `~/iTelematics/iTelematicsWebApp/src/components/space-twin/` (`SpaceTwinViewer.tsx`, `SpaceTwinCanvas.tsx`, `rig.tsx`, `environment.tsx`, `device.ts`, `scenes/lighting.tsx`, `textures.ts`).

- **Full screen**: the whole viewer (controls included) is the full-screen element; a `data-present` state also fills the window where the API is missing (iPhone); Escape and the system gesture leave; the scroll position is restored after leaving. Reused here.
- **Camera**: the story drives the camera with exponential damping until the visitor drags; a reset returns it. Portrait screens shift the view offset so the model sits above the text. One-finger vertical drag scrolls the page; wheel zoom needs Ctrl/⌘. Reused here.
- **Rendering**: one shared canvas, mounted only near the viewport, `frameloop="demand"` when paused, adaptive pixel ratio, quality tier from measured WebGL capability (not the user agent). Prefiltered reflection environment built from a few light panels. Procedural canvas textures (solar cells, crinkled MLI, radiator tiles), so nothing is downloaded. Reused and extended here.
- **Layout**: a slim stage chip with a progress bar, round tool buttons at the corner, telemetry in one compact card labelled "Simulated telemetry", short pill labels on the parts.

## 6. Actions (Gates 2–4)

1. Hero: an edge-to-edge 3D stage at the full dynamic viewport height. The title, "Mission ANTARIKSH", "Design. Develop. Simulate. Validate." and the two CTAs sit in the negative space. Scene details go into a collapsible card. The description and capability chips move into a band directly below the stage: kept, not deleted.
2. Full screen as in the reference, with CTA handlers that leave full screen first, a window-filling fallback, and an automated browser regression test.
3. Film reordered facility-first, nine scenes; the orbit appears only as a synchronised simulation context.
4. Rendering: AgX tone mapping, soft shadows, ambient occlusion, a hangar reflection environment, world-scale UVs and procedural surface textures for paint, MLI, beta cloth, floor, cladding, heat shield and solar cells. All tiers adapt to the measured device.
5. Hardware detail for the hero assemblies: CM, SM, BAS modules and truss, hangar structure. Then the Lab's facility-first navigation (Gate 3) and the Bharat Arm benchmark (Gate 4).
