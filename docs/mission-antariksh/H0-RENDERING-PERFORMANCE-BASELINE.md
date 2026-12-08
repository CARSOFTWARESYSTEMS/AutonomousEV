# H0 · Rendering and performance baseline

Measured on 8 December 2026 against the live production build (`https://aerospace.ev.engineer/space?twin-debug`, commit `34ba3de`). `?twin-debug` exposes `window.__antariksh.info()` in production; it changes nothing else. Raw data: `visual-audit/h0-baseline/report-desktop.json`, `report-phone.json`.

## 1. Method

- Headless Chromium (Playwright) on the M1 development machine with the Metal ANGLE backend (`--use-angle=metal --enable-gpu --ignore-gpu-blocklist`), device scale factor 1, analytics hosts stubbed.
- Page loaded, scrolled to `#human-spaceflight-lab`, waited for `[data-ready]` (3D first frame), then each scene selected in turn from the scene list; counters read 5.5 s after selection: mean FPS and 95th-percentile frame time over the last 240 frames, draw calls and triangles of the last full frame (every pass), live geometries, textures and shader programs, pixel ratio, JS heap.
- Script: `h0perf.cjs` (session scratchpad; the same procedure as `matrix.cjs` in R2).
- **Machine load was high and rising** during the runs (1-minute load average 3.5 → 6.8 during the desktop run and 5.3 → 26.5 during the phone run; another build was running). Frame rates below are therefore lower than R2's quiet-machine figures and must be compared only with runs taken under similar load. Counters that do not depend on load (draw calls, triangles, geometries, programs) are directly comparable.

## 2. Page load

| Viewport | `load` event | 3D ready after scroll | Console errors | JS heap |
|---|---|---|---|---|
| 1440 × 900 | 0.66 s | 2.30 s | 0 | 54 MB |
| 390 × 844 (touch) | 0.57 s | 4.45 s | 0 | 33 MB |

## 3. Per scene, 1440 × 900

| Scene | FPS | p95 ms | Draw calls | Triangles | Geometries | Textures | Programs | Load avg |
|---|---|---|---|---|---|---|---|---|
| 01 Facility | 29.5 | 51.3 | 1,156 | 444.6 k | 500 | 50 | 44 | 3.5 |
| 02 Crew & service modules | 38.7 | 36.0 | 797 | 322.0 k | 511 | 50 | 44 | 3.5 |
| 03 Station modules | 30.0 | 64.0 | 798 | 308.8 k | 511 | 50 | 44 | 4.8 |
| 04 Inside the modules | 22.4 | 73.2 | 836 | 351.7 k | 584 | 50 | 66 | 6.7 |
| 05 Docking and robotics | 26.2 | 53.5 | 782 | 325.0 k | 584 | 50 | 66 | 7.2 |
| 06 Orbital context | 28.2 | 53.7 | 204 | 99.1 k | 689 | 54 | 99 | 6.9 |
| 07 Crew training | 30.2 | 52.0 | 831 | 343.9 k | 689 | 54 | 126 | 6.6 |
| 08 Neutral buoyancy | 26.2 | 63.4 | 745 | 330.2 k | 689 | 54 | 126 | 6.6 |
| 09 Mission control | 22.6 | 71.0 | 622 | 252.9 k | 689 | 54 | 126 | 6.5 |
| 10 Integrated facility | 21.9 | 70.6 | 1,157 | 444.7 k | 689 | 54 | 126 | 6.3 |

## 4. Per scene, 390 × 844 (touch, isMobile)

| Scene | FPS | p95 ms | Draw calls | Triangles | Load avg |
|---|---|---|---|---|---|
| 01 | 36.9 | 46.3 | 988 | 368.5 k | 5.5 |
| 02 | 60.0 | 17.6 | 733 | 301.8 k | 5.3 |
| 03 | 46.8 | 41.7 | 721 | 288.6 k | 6.0 |
| 04 | 48.1 | 24.6 | 775 | 340.6 k | 7.3 |
| 05 | 41.6 | 41.1 | 735 | 302.3 k | 14.0 |
| 06 | 23.8 | 41.7 | 151 | 77.9 k | 14.4 |
| 07 | 20.3 | 67.9 | 762 | 312.6 k | 17.2 |
| 08 | 41.3 | 37.8 | 706 | 304.1 k | 19.9 |
| 09 | 40.9 | 44.3 | 621 | 253.4 k | 23.2 |
| 10 | 43.1 | 29.2 | 1,128 | 433.6 k | 26.5 |

The phone viewport on the M1 says nothing about real phones; it shows that the narrower frustum culls little (draw calls fall by 5–15 %).

## 5. Comparison with R2 (quiet machine, same procedure, `R2-RENDERING-REPORT.md` §4)

| Scene | R2 after: FPS / calls / triangles | H0 today: FPS / calls / triangles |
|---|---|---|
| 01 | 40.4 / 1,211 / 456 k | 29.5 / 1,156 / 445 k |
| 05 | 38.7 / 794 / 322 k | 26.2 / 782 / 325 k |
| 07 | 47.7 / 866 / 345 k | 30.2 / 831 / 344 k |
| 10 | 47.7 / 1,211 / 456 k | 21.9 / 1,157 / 445 k |

Draw calls and triangles match R2 within 5 % (bloom removal and the shroud/array simplifications in `34ba3de` account for the small drop). The lower frame rates track the machine load, not the build.

## 6. Observations that set H1–H6 budgets

1. **Wide shots are the budget limit**: scenes 01 and 10 draw ~1,160 calls and ~445 k triangles. Component detail added in H2–H4 must not be drawn in these shots: detail levels (H1) gate construction features by scene, and full detail is drawn only for the selected or isolated assembly.
2. **Draw calls, not triangles, dominate** at this scale (one mesh per part). New builders must reuse instancing for repeated features (fasteners, rungs, fins, cells) so that a bolt circle costs one call, not twelve.
3. **Shader programs grow 44 → 126 over the first visit to all scenes**, geometries 500 → 689, textures 50 → 54. This is first-use compilation and lazily built geometry; R2's five-cycle stability run showed flat counts on repeat. H6 repeats a two-cycle run to confirm no accumulation after H2–H4.
4. **Targets** (brief §15): about 60 FPS on capable desktops, 30 FPS or better on supported mobiles. On this machine only scene 06 reached 60 FPS even when quiet (R2). The H6 report will state measured figures and machine load, not claim the targets.

## 7. Not measured

Physical iOS/Android/iPad devices, Windows GPUs, Safari and Firefox with hardware acceleration (headless WebKit and Firefox run in software on this machine). These remain open in H6.
