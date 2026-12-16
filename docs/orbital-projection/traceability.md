# EoI requirements traceability

Generated 2026-12-16 from `src/lib/orbital-projection/content/assurance.ts` by `scripts/orbital-projection-docs.mts`. The page shows the same data.

SsET 13, HSFC EoI No. 02/2026-27, page 35:

> Provide an integrated visual display system presenting synchronised orbital Earth views, space backgrounds and day/night transitions for module viewports and EVA simulation activities.

Status vocabulary: *Demonstrated in software (POC)* — working in the browser simulator; *Partially demonstrated*; *Not started*. **No requirement is marked validated**: validation needs the facility hardware and HSFC acceptance.

| Id | Requirement | Status | Demonstration | Tests |
|---|---|---|---|---|
| REQ-01 | Integrated visual display system | Demonstrated in software (POC) | Scenes 19–20, 24, 29; Experiment 13 | sync, hardware |
| REQ-02 | Synchronised orbital Earth views | Demonstrated in software (POC) | Scenes 11, 20; Experiments 08, 13 | sync |
| REQ-03 | Space backgrounds | Demonstrated in software (POC) | Scenes 1, 4, 11 | physics |
| REQ-04 | Day/night transitions | Demonstrated in software (POC) | Scenes 5, 6, 9, 10, 22, 24; Experiments 02–05 | physics, sync |
| REQ-05 | Module viewports | Demonstrated in software (POC) | Scenes 3, 4, 11, 12 | physics |
| REQ-06 | EVA simulation activities | Partially demonstrated | Scenes 21, 22; Experiments 09, 12 | optics |

## REQ-01 — Integrated visual display system

**Status:** Demonstrated in software (POC)

**Evidence**

- One mission engine and sync host drive every view
- Independent display clients (in-page wall and separate windows)
- Operator display control: profile, identify, resync, close
- Physical hardware digital twins A–I with a connectivity model

**Software modules:** `engine/engine.ts`, `sync/host.ts`, `sync/client.ts`, `hardware/registry.ts`, `hardware/connectivity.ts`

**Scenario:** Nominal orbit with six wall clients and a launched display window

**Verification procedure:** Launch two display windows, change orbit and attitude from Mission Control, confirm every client follows; inject a fault and confirm only the affected display degrades.

**Automated tests:** Engine, recording, synchronisation protocol; Hardware registry and connectivity

**Limitations:** Browser clients only; no physical displays, projectors or render nodes were driven.

**RFP dependencies:** Display, projector, render-node and network hardware; facility drawings.

## REQ-02 — Synchronised orbital Earth views

**Status:** Demonstrated in software (POC)

**Evidence**

- Authoritative mission state with sequence numbers
- Common mission clock; NTP-style offset estimate per client
- Nadir, zenith, forward, aft, custom, EVA and overview perspectives
- Per client: clock-offset estimate and its uncertainty (±RTT/2), state age, update rate and ΔMET (zero in steady state by construction; shows held or out-of-date state)

**Software modules:** `sync/protocol.ts`, `sync/client.ts`, `engine/viewports.ts`, `runtime.ts`

**Scenario:** Independent viewport perspectives; multi-display synchronisation

**Verification procedure:** Open the wall in quad layout; compare the MET each client reports with the host; read state age, ΔMET and clock uncertainty in the client table; seek or add emulated delay and watch ΔMET and state age respond.

**Automated tests:** Engine, recording, synchronisation protocol

**Limitations:** Synchronisation is of mission time over the browser channel or a LAN relay; frame-level (genlock/frame-lock) synchronisation is not implemented or claimed.

**RFP dependencies:** Frame-lock hardware and a PTP-disciplined render cluster for display-level synchronisation.

## REQ-03 — Space backgrounds

**Status:** Demonstrated in software (POC)

**Evidence**

- Earth from NASA imagery with ray-marched atmosphere and night lights
- Brightest stars at catalogue (J2000) positions in the inertial frame, plus a labelled synthetic faint-star field
- Sun direction from a solar ephemeris
- Exposure adaptation that hides stars in daylight, as a camera or eye would

**Software modules:** `engine/ephemeris.ts`, `three/env/earthShader.ts`, `three/env/stars.ts`, `three/SpaceStage.ts`

**Scenario:** Earth from orbit; viewport orientations

**Verification procedure:** View the zenith profile in eclipse and in daylight; confirm stars appear only when the exposure allows; compare the subsolar point with the ephemeris test.

**Automated tests:** Orbital physics, ephemeris, eclipse, frames

**Limitations:** Clouds are a static snapshot; no moon, planets or aurora; star magnitudes are approximate.

**RFP dependencies:** Imagery licensing for operational use; display colour and luminance targets.

## REQ-04 — Day/night transitions

**Status:** Demonstrated in software (POC)

**Evidence**

- Cylindrical and conical eclipse models
- Illumination state: sunlit, penumbra, umbra
- Computed sunrise and sunset with event logging
- All displays change illumination at the same mission second

**Software modules:** `engine/illumination.ts`, `engine/mission.ts`, `engine/engine.ts`

**Scenario:** Orbital sunrise, sunset, eclipse passage, high beta

**Verification procedure:** Run the eclipse scenario at 30×; confirm the logged entry and exit match the reference duration for the current β.

**Automated tests:** Orbital physics, ephemeris, eclipse, frames; Engine, recording, synchronisation protocol

**Limitations:** Spherical Earth, no atmospheric refraction of the Sun's position; penumbra from disc overlap.

**RFP dependencies:** Photometric targets for the physical displays during transitions.

## REQ-05 — Module viewports

**Status:** Demonstrated in software (POC)

**Evidence**

- Representative window geometry (clear aperture, eye point)
- Independent camera per viewport profile
- Fullscreen display client per profile

**Software modules:** `engine/station.ts`, `engine/viewports.ts`, `operate/DisplayClient.tsx`

**Scenario:** Observe Earth through the viewport; attitude experiment

**Verification procedure:** Launch the nadir display fullscreen; pitch the spacecraft 90° and confirm the forward view turns to nadir (also an automated test).

**Automated tests:** Orbital physics, ephemeris, eclipse, frames

**Limitations:** Window positions are representative, not HSFC module drawings; head-tracked parallax is not implemented on the displays.

**RFP dependencies:** Module drawings, window positions and crew eye points from HSFC.

## REQ-06 — EVA simulation activities

**Status:** Partially demonstrated

**Evidence**

- External station structure with handrails, arrays and hatch
- Three external observer positions
- Orbital lighting with hard shadows, earthshine and floodlights
- Cylindrical three-projector screen model with edge blending

**Software modules:** `three/station/exterior.ts`, `engine/station.ts`, `optics/optics.ts`, `three/facility/FacilityStage.ts`

**Scenario:** EVA visual environment; EVA orbital lighting

**Verification procedure:** Step through the three EVA positions in day and eclipse; check the blend uniformity on the facility screen.

**Automated tests:** Projection optics and blending

**Limitations:** Visual environment only — no EVA physics, suit, tether or VR (SsET 15 is out of scope); projector warping is modelled, not driven on hardware.

**RFP dependencies:** Screen and projector procurement; calibration camera system.

## Documented limitations

- Circular two-body orbit: no J2, drag or third bodies; suitable for visual timing, not flight dynamics.
- Cylindrical eclipse for durations (the POC reference); conical model for the penumbra appearance.
- Low-precision solar ephemeris (≈0.01°) and IAU 1982 GMST; no polar motion or UT1−UTC.
- Representative station and facility geometry; not HSFC-approved and not the BAS design.
- Browser synchronisation of mission time only; no hardware frame-lock was tested.
- Performance figures are measured on the viewing device at the moment shown; they are not facility hardware figures.
