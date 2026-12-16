// Engineering assurance content: EoI requirement traceability (§33), the experiment catalogue (§25) and the
// verification map (§34). Statuses are deliberately conservative: a requirement demonstrated in software is
// "Demonstrated in software (POC)", never "validated"; validation needs the facility hardware and HSFC.

export type ReqStatus = "Demonstrated in software (POC)" | "Partially demonstrated" | "Not started";

export interface Requirement {
  id: string;
  title: string;
  evidence: string[];
  status: ReqStatus;
  modules: string[];
  scenario: string;
  /** Experience scene number(s) or experiment ids that demonstrate it. */
  demo: string;
  procedure: string;
  /** Automated test groups that exercise it (see VERIFICATION). */
  tests: string[];
  limitations: string;
  rfp: string;
}

export const EOI_TEXT =
  "Provide an integrated visual display system presenting synchronised orbital Earth views, space backgrounds and day/night transitions for module viewports and EVA simulation activities.";

export const REQUIREMENTS: Requirement[] = [
  {
    id: "REQ-01",
    title: "Integrated visual display system",
    evidence: ["One mission engine and sync host drive every view", "Independent display clients (in-page wall and separate windows)", "Operator display control: profile, identify, resync, close", "Physical hardware digital twins A–I with a connectivity model"],
    status: "Demonstrated in software (POC)",
    modules: ["engine/engine.ts", "sync/host.ts", "sync/client.ts", "hardware/registry.ts", "hardware/connectivity.ts"],
    scenario: "Nominal orbit with six wall clients and a launched display window",
    demo: "Scenes 19–20, 24, 29; Experiment 13",
    procedure: "Launch two display windows, change orbit and attitude from Mission Control, confirm every client follows; inject a fault and confirm only the affected display degrades.",
    tests: ["sync", "hardware"],
    limitations: "Browser clients only; no physical displays, projectors or render nodes were driven.",
    rfp: "Display, projector, render-node and network hardware; facility drawings.",
  },
  {
    id: "REQ-02",
    title: "Synchronised orbital Earth views",
    evidence: ["Authoritative mission state with sequence numbers", "Common mission clock; NTP-style offset estimate per client", "Nadir, zenith, forward, aft, custom, EVA and overview perspectives", "Per client: clock-offset estimate and its uncertainty (±RTT/2), state age, update rate and ΔMET (zero in steady state by construction; shows held or out-of-date state)"],
    status: "Demonstrated in software (POC)",
    modules: ["sync/protocol.ts", "sync/client.ts", "engine/viewports.ts", "runtime.ts"],
    scenario: "Independent viewport perspectives; multi-display synchronisation",
    demo: "Scenes 11, 20; Experiments 08, 13",
    procedure: "Open the wall in quad layout; compare the MET each client reports with the host; read state age, ΔMET and clock uncertainty in the client table; seek or add emulated delay and watch ΔMET and state age respond.",
    tests: ["sync"],
    limitations: "Synchronisation is of mission time over the browser channel or a LAN relay; frame-level (genlock/frame-lock) synchronisation is not implemented or claimed.",
    rfp: "Frame-lock hardware and a PTP-disciplined render cluster for display-level synchronisation.",
  },
  {
    id: "REQ-03",
    title: "Space backgrounds",
    evidence: ["Earth from NASA imagery with ray-marched atmosphere and night lights", "Brightest stars at catalogue (J2000) positions in the inertial frame, plus a labelled synthetic faint-star field", "Sun direction from a solar ephemeris", "Exposure adaptation that hides stars in daylight, as a camera or eye would"],
    status: "Demonstrated in software (POC)",
    modules: ["engine/ephemeris.ts", "three/env/earthShader.ts", "three/env/stars.ts", "three/SpaceStage.ts"],
    scenario: "Earth from orbit; viewport orientations",
    demo: "Scenes 1, 4, 11",
    procedure: "View the zenith profile in eclipse and in daylight; confirm stars appear only when the exposure allows; compare the subsolar point with the ephemeris test.",
    tests: ["physics"],
    limitations: "Clouds are a static snapshot; no moon, planets or aurora; star magnitudes are approximate.",
    rfp: "Imagery licensing for operational use; display colour and luminance targets.",
  },
  {
    id: "REQ-04",
    title: "Day/night transitions",
    evidence: ["Cylindrical and conical eclipse models", "Illumination state: sunlit, penumbra, umbra", "Computed sunrise and sunset with event logging", "All displays change illumination at the same mission second"],
    status: "Demonstrated in software (POC)",
    modules: ["engine/illumination.ts", "engine/mission.ts", "engine/engine.ts"],
    scenario: "Orbital sunrise, sunset, eclipse passage, high beta",
    demo: "Scenes 5, 6, 9, 10, 22, 24; Experiments 02–05",
    procedure: "Run the eclipse scenario at 30×; confirm the logged entry and exit match the reference duration for the current β.",
    tests: ["physics", "sync"],
    limitations: "Spherical Earth, no atmospheric refraction of the Sun's position; penumbra from disc overlap.",
    rfp: "Photometric targets for the physical displays during transitions.",
  },
  {
    id: "REQ-05",
    title: "Module viewports",
    evidence: ["Representative window geometry (clear aperture, eye point)", "Independent camera per viewport profile", "Fullscreen display client per profile"],
    status: "Demonstrated in software (POC)",
    modules: ["engine/station.ts", "engine/viewports.ts", "operate/DisplayClient.tsx"],
    scenario: "Observe Earth through the viewport; attitude experiment",
    demo: "Scenes 3, 4, 11, 12",
    procedure: "Launch the nadir display fullscreen; pitch the spacecraft 90° and confirm the forward view turns to nadir (also an automated test).",
    tests: ["physics"],
    limitations: "Window positions are representative, not HSFC module drawings; head-tracked parallax is not implemented on the displays.",
    rfp: "Module drawings, window positions and crew eye points from HSFC.",
  },
  {
    id: "REQ-06",
    title: "EVA simulation activities",
    evidence: ["External station structure with handrails, arrays and hatch", "Three external observer positions", "Orbital lighting with hard shadows, earthshine and floodlights", "Cylindrical three-projector screen model with edge blending"],
    status: "Partially demonstrated",
    modules: ["three/station/exterior.ts", "engine/station.ts", "optics/optics.ts", "three/facility/FacilityStage.ts"],
    scenario: "EVA visual environment; EVA orbital lighting",
    demo: "Scenes 21, 22; Experiments 09, 12",
    procedure: "Step through the three EVA positions in day and eclipse; check the blend uniformity on the facility screen.",
    tests: ["optics"],
    limitations: "Visual environment only — no EVA physics, suit, tether or VR (SsET 15 is out of scope); projector warping is modelled, not driven on hardware.",
    rfp: "Screen and projector procurement; calibration camera system.",
  },
];

export interface Experiment {
  no: number;
  id: string;
  title: string;
  what: string;
  /** What the experiment changes in the engine or facility. */
  changes: string;
  /** Where it runs. */
  run: { kind: "scene"; scene: number } | { kind: "scenario"; scenario: string; then: "operate" | "experience"; scene?: number } | { kind: "eng"; tab: string } | { kind: "fault"; preset: string };
  logic: string;
}

export const EXPERIMENTS: Experiment[] = [
  { no: 1, id: "nominal", title: "Nominal orbit", what: "One representative 400 km orbital mission.", changes: "Scenario: India daylight pass, real time.", run: { kind: "scenario", scenario: "nominal", then: "operate" }, logic: "engine/orbit.ts, engine/mission.ts" },
  { no: 2, id: "sunrise", title: "Orbital sunrise", what: "Calculated eclipse exit across several viewports.", changes: "Clock placed 75 s before the computed exit.", run: { kind: "scenario", scenario: "sunrise", then: "operate" }, logic: "EclipseSchedule (engine/mission.ts)" },
  { no: 3, id: "sunset", title: "Orbital sunset", what: "Calculated eclipse entry.", changes: "Clock placed 110 s before the computed entry.", run: { kind: "scenario", scenario: "sunset", then: "operate" }, logic: "EclipseSchedule (engine/mission.ts)" },
  { no: 4, id: "eclipse", title: "Eclipse passage", what: "The complete orbital night.", changes: "30× time through the shadow.", run: { kind: "scene", scene: 9 }, logic: "engine/illumination.ts" },
  { no: 5, id: "high-beta", title: "High beta angle", what: "A geometry with continuous sunlight.", changes: "Experiment mode β = 75°.", run: { kind: "scenario", scenario: "highBeta", then: "operate" }, logic: "betaAngle, eclipseFraction" },
  { no: 6, id: "altitude", title: "Altitude comparison", what: "Period, velocity and Earth viewing geometry against altitude.", changes: "Orbit altitude slider (200–1200 km).", run: { kind: "scene", scene: 8 }, logic: "engine/orbit.ts" },
  { no: 7, id: "attitude", title: "Spacecraft attitude", what: "Pitch, roll and yaw with every viewport responding.", changes: "3-2-1 Euler angles → quaternion.", run: { kind: "scene", scene: 12 }, logic: "engine/attitude.ts" },
  { no: 8, id: "viewports", title: "Independent viewport perspectives", what: "Nadir, zenith, forward and aft compared.", changes: "Wall in quad layout.", run: { kind: "scene", scene: 11 }, logic: "engine/viewports.ts" },
  { no: 9, id: "eva", title: "EVA visual environment", what: "Structures and orbital illumination from external positions.", changes: "Three EVA eye points; floodlights.", run: { kind: "scene", scene: 21 }, logic: "engine/station.ts EVA_POINTS" },
  { no: 10, id: "projection", title: "Projection geometry", what: "Screen dimensions and projector distance.", changes: "Optics lab: throw, chord, luminance.", run: { kind: "eng", tab: "optics" }, logic: "optics/optics.ts segmentThrow, screenLuminance" },
  { no: 11, id: "calibration", title: "Optical calibration", what: "Alignment, keystone distortion and its correction.", changes: "Projector pitch and lens shift; homography correction.", run: { kind: "eng", tab: "optics" }, logic: "optics/optics.ts homography, keystoneCorrection" },
  { no: 12, id: "blending", title: "Multi-projector edge blending", what: "Overlapping projection regions.", changes: "Blend mode; projector 2 misalignment.", run: { kind: "scene", scene: 18 }, logic: "optics/optics.ts blendWeight, blendSum" },
  { no: 13, id: "sync", title: "Multi-display synchronisation", what: "Independent displays from one mission clock.", changes: "Wall clients plus launched windows.", run: { kind: "scenario", scenario: "nominal", then: "operate" }, logic: "sync/host.ts, sync/client.ts" },
  { no: 14, id: "delay", title: "Network delay", what: "Controlled simulated communication latency.", changes: "Per-client delay and jitter emulation.", run: { kind: "scenario", scenario: "nominal", then: "operate" }, logic: "ImpairedTransport (sync/transport.ts)" },
  { no: 15, id: "recovery", title: "Client disconnection and recovery", what: "Fault detection and resynchronisation.", changes: "Network fault on RN-3, then restore.", run: { kind: "fault", preset: "net-rn3" }, logic: "SyncClient link states; connectivity evaluate()" },
];

export interface TestGroup {
  id: string;
  file: string;
  title: string;
  covers: string;
}

export const VERIFICATION: TestGroup[] = [
  { id: "physics", file: "src/lib/orbital-projection/engine/physics.test.ts", title: "Orbital physics, ephemeris, eclipse, frames", covers: "Period and velocity, RK4 cross-check, GMST, solar declination, eclipse duration and β*, penumbra, Euler/quaternion round trip, LVLH and viewport cameras." },
  { id: "sync", file: "src/lib/orbital-projection/sync/sync.test.ts", title: "Engine, recording, synchronisation protocol", covers: "Clock behaviour, command log, eclipse events, replay, protocol validation, clock-offset estimate, stale/lost/recovery, emulated delay, multi-client consistency." },
  { id: "hardware", file: "src/lib/orbital-projection/hardware/hardware.test.ts", title: "Hardware registry and connectivity", covers: "Registry integrity, cable terminations, continuous video chains, redundant power, fault behaviour for every preset." },
  { id: "optics", file: "src/lib/orbital-projection/optics/optics.test.ts", title: "Projection optics and blending", covers: "Throw ratio, keystone and lens shift, homography, off-axis frustum, luminance and acuity, cylindrical blend uniformity and gamma mismatch." },
];

export const LIMITATIONS = [
  "Circular two-body orbit: no J2, drag or third bodies; suitable for visual timing, not flight dynamics.",
  "Cylindrical eclipse for durations (the POC reference); conical model for the penumbra appearance.",
  "Low-precision solar ephemeris (≈0.01°) and IAU 1982 GMST; no polar motion or UT1−UTC.",
  "Representative station and facility geometry; not HSFC-approved and not the BAS design.",
  "Browser synchronisation of mission time only; no hardware frame-lock was tested.",
  "Performance figures are measured on the viewing device at the moment shown; they are not facility hardware figures.",
];
