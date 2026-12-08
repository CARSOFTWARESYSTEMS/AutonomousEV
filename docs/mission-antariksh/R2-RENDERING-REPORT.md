# R2 rendering report — flicker, stability and performance

Covers brief §24 (flickering), §25 (adaptive quality), §26 (performance) and §27 (full screen) for the flagship section on `/space` (`landing/AntarikshHero.tsx`, `landing/AntarikshCanvas.tsx`) and the Lab workspace on `/space/human-spaceflight` (`lab/Workspace.tsx`, `lab/WorkspaceCanvas.tsx`). Dated 8 December 2026. Nothing here is committed, pushed or deployed.

**How to read the numbers.** Every measurement below was taken on one Apple M1 MacBook in headless Chromium driven by Playwright (`--use-angle=metal --enable-gpu`), against the local Next.js 16.2.3 dev server, with analytics stubbed. Headless frame rates are not a phone, a Windows laptop or a desktop GPU; no physical iPhone, iPad or Android device was tested (see "What was not measured").

## 1. Method

| Check | How | Tool |
|---|---|---|
| Visible flicker while the tour plays | Record every painted frame with the DevTools screencast, then count pixels whose brightness goes up then down (or down then up) by more than 18 levels across three consecutive frames. Smooth motion changes a pixel one way; flicker alternates. Pixels on or next to an edge are excluded (that is sub-pixel edge motion). Reported as the share of interior pixels that flip at least three times ("interior") and that flip three times inside any eight frames ("burst"), with a heat map | `capture.cjs` + `flick.py` (scratch scripts, kept out of the repo) |
| Z-fighting | `TwinProbe` (`three/probe.tsx`) holds the camera and nudges it sideways on alternate frames: ±2 mm in the facility shots, ±0.5 mm on a Lab close-up. Well under a pixel at those distances, so only surfaces whose depth order swaps (coplanar or overlapping faces) change colour | `window.__twinProbe.run(frames, eps)`, in development or with `?twin-debug` |
| Temporal noise | Same probe with a nudge of 0: any pixel that changes on a still camera is noise (AO, shadow or a material that changes on its own) | as above |
| Stability | 40 scene changes, 5 full-screen toggles and 60 s of playback in one page; 47 Lab selections. Renderer counts (`gl.info`), JS heap, console errors, canvas identity | `stability.cjs`, `remount.cjs` |
| Performance | Each of the ten scenes at 1440 × 900 after 5 s: average FPS, 95th-percentile frame time, draw calls, triangles, pixel ratio (`window.__antariksh.info()`) | `matrix.cjs` |

## 2. Flicker: what was checked, what was found, what changed (§24)

| §24 item | Finding | Resolution |
|---|---|---|
| Z-fighting, coplanar surfaces, overlapping meshes | Probe on scenes 1, 4, 5, 8 and 10 and on two Lab views (facility, Bharat Arm end-effector): interior flips 0.000–0.004 % of pixels, i.e. single stray pixels, no surface | None needed. No depth bias was added to hide anything |
| Camera near and far planes; large-scale precision | Facility and orbital worlds need very different ranges | Per-world depth range: facility 0.1–900 m, orbit 0.5–12 000 m, switched with the world (`AntarikshCanvas.tsx`). Orbit geometry stays near the origin |
| Bump-mapped panels and cladding (the main visible shimmer) | Bump maps shade from screen-space derivatives, which alias as the camera moves: wall cladding and module panels crawled. Scene 1 tour: burst **9.5 %**, interior **20.5 %** | Replaced every bump map with a mip-filtered normal map built from the same height field (`three/textures.ts → relief()`). Same shot after: burst **2.4 %**, interior **14.0 %**; final build: burst **1.8 %**, interior **10.7 %** (section 2a) |
| Transparent object sorting | Glass, water and visors are few and do not overlap in the tour shots; no sorting swaps seen in the heat maps | None |
| Shadow maps and bias | Still-camera probe: 0 % of pixels change over 71–78 frames, so shadows, AO and materials are stable | None |
| Ambient occlusion | Still camera: no AO noise (0 % changed). In motion, AO off lowered the bump-map build's burst share from 9.5 % to 5.3 %, but that capture ran at a higher frame rate (253 frames against 193), which by itself lowers the figure; the normal-map fix did more (2.4 % with AO on) | AO kept at half resolution, desktop only; never on touch devices |
| Conflicting camera controllers; multiple loops | One director drives the camera; OrbitControls takes over only after a real visitor gesture (> 5 px drag, pinch, modifier wheel). One frame loop per canvas | Unchanged (already correct) |
| React and canvas remounting; unstable keys | The canvas is created once per section; scene changes never remount it (same canvas element through 40 scene changes) | Unchanged. New in R2: while the hero is full screen a spacer keeps the page height, so the CubeSat showcase further down no longer mounts a second WebGL context per toggle (`AntarikshHero.tsx`) |
| Per-frame React state | The anchored label is moved by writing its transform from the frame loop; readouts update at 4 Hz in their own component | Unchanged |
| Texture loading flashes; world changes | Both worlds stay mounted once needed; the orbital world mounts one scene early so its Earth imagery is decoded before it is shown. A world change toggles visibility, fog, environment and depth range only | Unchanged. No fade inside the facility: the camera flies from shot to shot |
| Material and geometry recreation | Geometries stay at 662 after the first pass through all scenes and do not grow with repetition | Unchanged |
| Device pixel ratio changes | **Bug found**: the adaptive governor could step the ratio above the screen's own (1.5 on a 1× screen), so scenes 8 and 10 rendered 2.25× the pixels at 35 fps | Ceiling is now the screen's ratio, capped at the quality maximum (`Adaptive` in `AntarikshCanvas.tsx`). Hysteresis kept: two slow windows step down, four fast windows step up, at most three changes, then fixed |
| Quality change visible as flicker | Economy mode used to drop multisampling as well as AO, so edges suddenly began to crawl | Economy now drops AO only; MSAA stays (4× on desktop). Touch devices never use MSAA (battery, heat), by design |
| Orientation and full-screen transitions | Five full-screen toggles in the stability run: same canvas element, no errors, draw calls and memory flat. Orientation changes were not tested (no physical device) | Spacer (above). Native Fullscreen API with a CSS fallback, unchanged |
| Context loss; GPU memory | No context loss in any run. Shader programs grow as new scenes compile (46 at start, 132 after 60 s of playback); geometries stay at 662 and textures at 60–70 | None; a longer soak test is still to do |
| Offscreen rendering | The canvas renders on demand when paused and not at all when the section is out of view (IntersectionObserver) | Unchanged |

### 2a. Scene 1 tour, frame by frame

Six seconds of the scene 1 camera flight at 1440 × 900, every painted frame captured:

| Build | Frames | Interior flips | Burst |
|---|---|---|---|
| Bump maps (start of the flicker work) | 193 | 20.5 % | 9.5 % |
| Bump maps, AO off | 253 | 18.2 % | 5.3 % |
| Normal maps | 276 | 14.0 % | 2.4 % |
| Final build (this report) | 341 | 10.7 % | 1.8 % |
| Final build, still camera | 71 | 0 % | 0 % |

The pixels still flagged lie almost all on the epoxy floor. Removing the floor's finest roughness grain as a test did not change the figure (11.9 %, within run-to-run spread), so they are most likely the floor's own texture and reflections moving past the camera, which this metric cannot tell apart from flicker; the burst figure, the stricter of the two, is 1.8 %. Heat maps were reviewed for each capture. Verified in Chromium only: Safari and Android browsers on real devices were not available (§24 asks for them).

## 3. Stability (§24 "repeated scene switching and full-screen toggling")

One page, `/space` at 1440 × 900, headless Chromium:

| Step | Draw calls | Triangles | Geometries | Textures | Programs | FPS | p95 frame (ms) | JS heap (MB) |
|---|---|---|---|---|---|---|---|---|
| Start | 1,155 | 423,677 | 474 | 66 | 46 | 33.1 | 23.4 | 73 |
| After 10 scene changes | 1,155 | 423,677 | 662 | 70 | 97 | 47.7 | 22.9 | 73 |
| After 20 | 1,155 | 423,677 | 662 | 70 | 97 | 46.1 | 25.0 | 73 |
| After 30 | 1,118 | 414,536 | 662 | 60 | 96 | 57.9 | 18.1 | 73 |
| After 40 | 1,118 | 414,536 | 662 | 60 | 96 | 58.0 | 18.5 | 73 |
| After 5 full-screen toggles | 782 | 311,324 | 662 | 60 | 96 | 58.6 | 18.5 | 73 |
| After 60 s playback | 792 | 327,120 | 662 | 60 | 132 | 59.8 | 16.8 | 73 |

No console errors, no context loss, the same canvas element throughout, heap flat at 73 MB. Lab: 47 selections across the hierarchy in 48 s, canvas intact, no errors, heap 141 MB. Raw data: `visual-audit/r2-after/stability.json`.

## 4. Performance (§26)

Each scene at 1440 × 900, pixel ratio 1, measured 5 s after selecting it (`visual-audit/r2-before/report.json`, `visual-audit/r2-after/report-scenes.json`).

| Scene | Before: FPS | p95 ms | Draw calls | Triangles | After: FPS | p95 ms | Draw calls | Triangles | 16:47 build FPS | FPS range today |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 44.5 | 28.3 | 894 | 252 k | 40.4 | 33.5 | 1,211 | 456 k | 46.9 | 25–46.9 |
| 2 | 48.2 | 25.4 | 713 | 240 k | 48.9 | 21.7 | 859 | 343 k | 45.8 | 37.3–48.9 |
| 3 | 45.7 | 25.4 | 808 | 261 k | 42.1 | 31.8 | 823 | 312 k | 45.3 | 39–45.4 |
| 4 | 46.5 | 24.8 | 734 | 249 k | 39.8 | 32.0 | 851 | 354 k | 43.3 | 24.8–55.5 |
| 5 | 41.4 | 37.0 | 554 | 162 k | 38.7 | 35.9 | 794 | 322 k | 47.7 | 35.9–47.7 |
| 6 | 60 | 18.2 | 224 | 121 k | 58.8 | 17.8 | 235 | 127 k | 60 | 52.8–60 |
| 7 | 44.7 | 28.8 | 619 | 179 k | 47.7 | 24.1 | 866 | 345 k | 47.4 | 23.5–47.7 |
| 8 | 39.6 | 31.2 | 631 | 225 k | 47.5 | 22.5 | 792 | 340 k | 46.9 | 24.5–49.4 |
| 9 | 39.6 | 31.3 | 504 | 154 k | 51.7 | 21.4 | 663 | 259 k | 49.4 | 22.3–51.7 |
| 10 | 38.8 | 35.0 | 892 | 252 k | 47.7 | 22.2 | 1,211 | 456 k | 45.5 | 24.8–47.7 |

- **Before**: the R1 build at the start of R2. **After**: the current working tree, on a quiet machine. **16:47 build**: after the pixel-ratio fix and before the EoI review added hardware (committed as `9bf8671`). **FPS range today**: all six measurements of the scene on 8 December, three of them taken while macOS background work had the load average at 10–27.
- Headless frame rates on this machine vary by up to 30 fps between runs of the same code, so differences of a few frames between the columns are noise. What the table does show: frame rate stayed level with R1 while the hardware detail grew (draw calls up to 43 % more, triangles up to 99 % more, scene 5).
- The desktop target of a sustained 60 FPS (§26) is met only on scene 6 in this headless setup; p95 frame time is 17.8–35.9 ms. A real browser on the same M1 was not measured, and nothing here predicts phones.
- Initial load (time to the `load` event on the dev server) and the first-paint frame rate are in `r2-after/report.json` per viewport; dev-server timings are not production timings.

## 5. Adaptive quality (§25)

| Tier | When | What changes |
|---|---|---|
| High, desktop | `quality = high`, fine pointer | Shadows (PCF), AO at half resolution, bloom, vignette, AgX tone mapping, 4× MSAA, pixel ratio up to 1.75 (never above the screen's) |
| High, touch | `quality = high`, coarse pointer | Shadows and tone mapping; no AO, no MSAA; pixel ratio up to 2 |
| Economy | Two slow windows at ratio 1 | AO off; MSAA kept |
| Low | `quality = low`: software WebGL, ≤ 2 GB device memory or ≤ 2 cores (`useStageQuality`) | No shadows, no post-processing (tone mapping applied directly), ratio 1; same geometry, selection, inspector and models |
| Reduced motion | `prefers-reduced-motion` | The tour does not start on its own and the scene clock does not advance; the camera cuts to each shot instead of flying |

The engineering model is the same at every tier: only rendering changes.

## 6. What was not measured

- Physical devices: no iPhone, iPad, Android phone, Windows laptop or desktop GPU. WebKit and Firefox were run headless on the M1 only; their frame rates (12–17 fps) look like software rendering in headless mode and are not evidence of real Safari or Firefox performance.
- JavaScript bundle size and asset download size were not measured in this round.
- Frame-time distributions beyond the 95th percentile; texture memory estimates beyond `gl.info` counts.
- Real-browser frame rates on the M1, and any measurement of a production build.
