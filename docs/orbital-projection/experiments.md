# Experiments

Generated 2026-12-16 from `src/lib/orbital-projection/content/assurance.ts` by `scripts/orbital-projection-docs.mts`. The page shows the same data.

Each experiment is a configuration of the working engine, optics and connectivity code (Engineering → Experiments → Run).

| No | Experiment | What | Changes | Logic |
|---|---|---|---|---|
| 1 | Nominal orbit | One representative 400 km orbital mission. | Scenario: India daylight pass, real time. | engine/orbit.ts, engine/mission.ts |
| 2 | Orbital sunrise | Calculated eclipse exit across several viewports. | Clock placed 75 s before the computed exit. | EclipseSchedule (engine/mission.ts) |
| 3 | Orbital sunset | Calculated eclipse entry. | Clock placed 110 s before the computed entry. | EclipseSchedule (engine/mission.ts) |
| 4 | Eclipse passage | The complete orbital night. | 30× time through the shadow. | engine/illumination.ts |
| 5 | High beta angle | A geometry with continuous sunlight. | Experiment mode β = 75°. | betaAngle, eclipseFraction |
| 6 | Altitude comparison | Period, velocity and Earth viewing geometry against altitude. | Orbit altitude slider (200–1200 km). | engine/orbit.ts |
| 7 | Spacecraft attitude | Pitch, roll and yaw with every viewport responding. | 3-2-1 Euler angles → quaternion. | engine/attitude.ts |
| 8 | Independent viewport perspectives | Nadir, zenith, forward and aft compared. | Wall in quad layout. | engine/viewports.ts |
| 9 | EVA visual environment | Structures and orbital illumination from external positions. | Three EVA eye points; floodlights. | engine/station.ts EVA_POINTS |
| 10 | Projection geometry | Screen dimensions and projector distance. | Optics lab: throw, chord, luminance. | optics/optics.ts segmentThrow, screenLuminance |
| 11 | Optical calibration | Alignment, keystone distortion and its correction. | Projector pitch and lens shift; homography correction. | optics/optics.ts homography, keystoneCorrection |
| 12 | Multi-projector edge blending | Overlapping projection regions. | Blend mode; projector 2 misalignment. | optics/optics.ts blendWeight, blendSum |
| 13 | Multi-display synchronisation | Independent displays from one mission clock. | Wall clients plus launched windows. | sync/host.ts, sync/client.ts |
| 14 | Network delay | Controlled simulated communication latency. | Per-client delay and jitter emulation. | ImpairedTransport (sync/transport.ts) |
| 15 | Client disconnection and recovery | Fault detection and resynchronisation. | Network fault on RN-3, then restore. | SyncClient link states; connectivity evaluate() |
