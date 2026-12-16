# Measured performance

Generated 2026-12-16 from `docs/orbital-projection/evidence/e2e-results.json` by `scripts/orbital-projection-docs.mts`. Re-run the browser QA and this script to refresh it.

Browser run 2026-12-16T15:16:30.889Z → 2026-12-16T15:23:05.771Z, HeadlessChrome/151.0.7922.34, GPU `ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)`, against a production build (`next start`).

These are the renderer's own counters read in the page during the visual QA run: **frame rate** is requestAnimationFrame frames drawn in the last second (the headless browser presents at up to 60 Hz); **CPU frame time** is the main-thread time to issue one frame's draw commands, smoothed — not GPU time; **draw calls** are the WebGL calls of the last frame. One device only; they are not facility hardware figures and not a claim for any other machine.

| Size | Pixels drawn | Frame rate min / median / max | CPU frame time median (max) | Draw calls median (max) |
|---|---|---|---|---|
| Desktop 1440 × 900 (DPR 2) | 4.84 Mpx | 53 / 61 / 61 fps | 1.47 ms (2.90) | 47 (257) |
| Laptop 1280 × 800 (DPR 2) | 3.79 Mpx | 60 / 61 / 61 fps | 1.60 ms (3.00) | 47 (225) |
| Phone 390 × 844 (DPR 3, touch) | 0.48 Mpx | 60 / 61 / 61 fps | 1.29 ms (2.88) | 47 (141) |

### Per scene (desktop)

| # | Scene | Frame rate | CPU frame time | Draw calls | Views |
|---|---|---|---|---|---|
| 1 | Earth from orbit | 61 fps | 0.45 ms | 2 | 1 |
| 2 | Reveal the station | 60 fps | 0.94 ms | 47 | 1 |
| 3 | Enter the spacecraft | 61 fps | 1.53 ms | 49 | 1 |
| 4 | Observe Earth through the viewport | 53 fps | 1.47 ms | 47 | 1 |
| 5 | Orbital daylight and sunset | 60 fps | 1.12 ms | 47 | 1 |
| 6 | Eclipse and sunrise | 61 fps | 0.92 ms | 27 | 1 |
| 7 | Orbital geometry | 60 fps | 1.04 ms | 39 | 1 |
| 8 | Orbital experiments | 60 fps | 0.85 ms | 6 | 1 |
| 9 | Earth, Sun and spacecraft | 61 fps | 0.87 ms | 8 | 1 |
| 10 | Beta angle | 61 fps | 0.86 ms | 9 | 1 |
| 11 | Viewport orientations | 61 fps | 0.73 ms | 30 | 1 |
| 12 | Attitude experiment | 61 fps | 1.8 ms | 84 | 5 |
| 13 | Transition to the analogue facility | 61 fps | 2.9 ms | 221 | 1 |
| 14 | Explore the facility | 61 fps | 2.32 ms | 125 | 1 |
| 15 | Hardware architecture | 60 fps | 2.76 ms | 194 | 1 |
| 16 | Internal construction | 55 fps | 2.45 ms | 96 | 1 |
| 17 | Optical projection engineering | 61 fps | 2.27 ms | 122 | 1 |
| 18 | Calibration | 61 fps | 2.24 ms | 99 | 1 |
| 19 | Initialise the integrated system | 61 fps | 2.53 ms | 169 | 1 |
| 20 | Operate synchronised viewports | 61 fps | 2.29 ms | 98 | 1 |
| 21 | EVA environment | 61 fps | 1.16 ms | 47 | 1 |
| 22 | EVA orbital lighting | 53 fps | 1.06 ms | 47 | 1 |
| 23 | Approaching spacecraft | 59 fps | 1.17 ms | 47 | 1 |
| 24 | Integrated visual environment | 61 fps | 2.63 ms | 191 | 1 |
| 25 | Simulated display fault | 61 fps | 2.86 ms | 178 | 1 |
| 26 | Diagnose and recover | 61 fps | 2.55 ms | 148 | 1 |
| 27 | Orbital physics verification | 61 fps | 0.87 ms | 7 | 1 |
| 28 | Projection engineering verification | 61 fps | 0.78 ms | 30 | 1 |
| 29 | The complete integrated facility | 61 fps | 2.89 ms | 257 | 1 |
| 30 | Launch a complete operational mission | 60 fps | 1.11 ms | 47 | 1 |

### Display client window

A zenith display window at 1440 × 900, DPR 2, beside the console: 61, 60, 60, 61, 61, 61, 60, 61, 61, 61 fps over its first 10 half-second samples.

### Earlier profiling (not from this run)

- The display client at 2880 × 1800 was slow; disabling parts of the atmosphere shader showed the per-sample sun transmittance in the ray march dominated. It was replaced by a 256 × 96 optical-depth table (checked against the analytic functions within 0.0052) and the march now takes fewer steps on short paths.
- Repeated measurements after the change varied widely from run to run on the same machine, so no speed-up figure is claimed.
