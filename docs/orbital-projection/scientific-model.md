# Scientific model

Structured after the documentation elements of NASA-STD-7009B (intended use, assumptions, verification,
validation, uncertainty, limitations). It is used as a documentation framework only: no credibility
assessment against the standard has been performed, and no NASA, ISRO or HSFC body has reviewed this work.

## Intended use

Visual timing and geometry for a ground-based visual display system: which way each viewport looks, what
it sees, when sunrise and sunset happen, and how independent displays stay on one mission clock. It is
**not** a flight-dynamics, navigation or mission-planning tool.

## Reference case (POC assumptions, not HSFC parameters)

| Quantity | Value | Source |
|---|---|---|
| Orbit | circular, 400 km, inclination 51.6° | POC assumption (brief §20) |
| Period | 92.56 min (brief: ≈ 92.6 min) | computed |
| Speed | 7.669 km/s (brief: ≈ 7.67 km/s) | computed |
| Eclipse at β = 0 | 36.1 min, cylindrical shadow (brief: ≈ 36 min) | computed |
| β* (no eclipse beyond) | 70.2° | computed |
| μ⊕, R⊕ | 398 600.4418 km³/s², 6 378.137 km | WGS 84 |

## Equations implemented

| Model | Equation | Code |
|---|---|---|
| Circular orbit | a = R⊕ + h; n = √(μ/a³); T = 2π/n; v = √(μ/a) | `engine/orbit.ts` |
| Position, velocity | r = a(cosΩ cos u − sinΩ sin u cos i, sinΩ cos u + cosΩ sin u cos i, sin u sin i), u = u₀ + n t | `engine/orbit.ts` |
| Orbit normal | ĥ = (sin i sinΩ, −sin i cosΩ, cos i) | `engine/orbit.ts` |
| Horizon | dip = acos(R/(R+h)); Earth angular radius = asin(R/(R+h)) | `engine/orbit.ts` |
| Sun direction | Astronomical Almanac low-precision formulas (≈ 0.01°, 1950–2050) | `engine/ephemeris.ts` |
| Earth rotation | IAU 1982 GMST; ECEF = R_z(GMST)·ECI | `engine/ephemeris.ts` |
| Beta angle | β = asin(ŝ·ĥ) | `engine/illumination.ts` |
| Eclipse fraction (cylindrical) | f = (1/π)·acos(√(h² + 2Rh)/(a cos β)) for |β| < β*, β* = asin(R/a) | `engine/illumination.ts` |
| Shadow entry/exit | roots of the signed distance to the shadow cylinder, bracketed and bisected to 1 ms | `engine/illumination.ts` |
| Penumbra | conical model: overlap area of the solar and Earth discs seen from the spacecraft | `engine/illumination.ts` |
| Grazing sunlight colour | Chapman column through the tangent atmosphere, Rayleigh + Mie + ozone | `engine/illumination.ts` |
| Frames | ECI, ECEF, LVLH (+X ram, +Z nadir), body (3-2-1 yaw-pitch-roll), camera (−Z look, +Y up) | `engine/attitude.ts` |
| Window field of view | FOV = 2·atan(D / 2d) | `engine/viewports.ts` |
| Atmosphere rendering | single scattering, ray-marched; Rayleigh 5.802/13.558/33.1 × 10⁻³ km⁻¹ (H 8 km), Mie 3.996 × 10⁻³ km⁻¹ (H 1.2 km, g 0.8), ozone tent at 25 km | `three/env/earthShader.ts` |
| Clock offset | θ = ((t1 − t0) + (t2 − t3))/2; δ = (t3 − t0) − (t2 − t1) | `sync/client.ts` |
| Projection | throw ratio = d / w; keystone from the projected frustum corners; homography pre-warp | `optics/optics.ts` |
| Edge blending | smoothstep ramps across 9° overlaps, linearised by display γ = 2.2 | `optics/optics.ts` |
| Screen luminance | L = Φ·G / (π·A) | `optics/optics.ts` |

Radiometric scale: top-of-atmosphere solar irradiance E = π, so a white Lambertian surface at normal
incidence has radiance 1. The space and station passes use one scale, so one exposure serves both. Views
adapt exposure in log space with a 0.7 s time constant, like a camera.

## Two Sun modes, kept separate

- **Epoch mode** — the Sun from the ephemeris at the scenario's UTC.
- **β experiment mode** — the Sun placed to give a chosen β (and azimuth) for teaching eclipse geometry.
  The UI labels it as an experiment; it is not a date.

## Verification

Automated (`npx vitest run src/lib/orbital-projection src/components/orbital-projection`): see
[verification-and-validation.md](verification-and-validation.md). Highlights:

- the analytic orbit agrees with an independent RK4 integration within 1 m over two orbits;
- the numerically found shadow entry and exit agree with the analytic eclipse duration within 0.1 s;
- GMST at J2000.0 is 280.46°, solar declination at the 2026 solstices and equinox, perihelion distance;
- the sun-path transmittance table matches the analytic functions within 0.0052 (absolute).

## Validation

Not performed. Validation needs the facility hardware, HSFC's acceptance criteria and comparison with
flight imagery or trusted simulators. Nothing in this POC is marked validated.

## Uncertainty and limitations

- Two-body circular orbit: no J2, drag or third bodies. Over one orbit J2 moves the node about 0.33° at 400 km and 51.6°; the
  POC is for visual timing, not prediction.
- Cylindrical shadow for durations (the brief's reference); conical model only for the penumbra look.
- UTC stands in for TT and UT1 (≤ 70 s); precession and nutation are ignored (≈ 0.35° frame drift).
- Earth imagery is a fixed cloud composite from VIIRS for specific days, not live weather; city lights
  are a cloud-free composite dimmed under the day image's clouds.
- Brightest stars are at catalogue positions; fainter stars are a labelled synthetic field.
- Station, facility and hardware geometry are representative, not HSFC-approved and not the BAS design.
- The approaching spacecraft is illustrative.
- Browser synchronisation is of mission time only; no hardware frame-lock was tested.
