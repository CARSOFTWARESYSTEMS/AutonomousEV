// The Experience: 5 acts, 15 chapters, 30 scenes (brief §10). A scene is a camera shot, an optional engine
// setup (scenario, environment, attitude, rate — the same commands Mission Control sends) and an
// instrument panel the visitor can use. No scene scripts a result: every number on screen is computed by
// the engine or measured by the page at that moment.
import type { Command } from "@/lib/orbital-projection/engine/engine";
import { SCENARIOS } from "@/lib/orbital-projection/engine/scenarios";
import { CABIN_EYE, lookToward, type Shot } from "../director";

export type Instrument =
  | "none"
  | "time" // orbit time scrub / rate
  | "orbit" // altitude, inclination, phase
  | "beta" // beta angle, sun azimuth
  | "views" // viewport profile switch
  | "attitude" // yaw/pitch/roll and quaternion
  | "facility" // facility zones
  | "hardware" // assembly picker
  | "optics" // throw ratio etc.
  | "calibration" // blend / alignment
  | "sync" // clients and timing
  | "eva" // EVA positions
  | "fault" // fault injection / recovery
  | "verify" // reference calculations
  | "launch"; // go to Operate

export type Fact = "altitude" | "speed" | "period" | "subpoint" | "light" | "next" | "beta" | "eclipse" | "sunlit" | "met" | "attitude" | "quat" | "clients" | "alignment" | "fps" | "rate";

export interface Scene {
  id: string;
  act: number;
  chapter: number;
  title: string;
  text: string;
  shot: Shot;
  /** Engine commands applied when the scene opens (omitted: the mission carries on as it is). */
  setup?: Command[];
  facts: Fact[];
  instrument: Instrument;
  /** Guided mode: seconds before moving on (paused while the visitor is interacting). */
  seconds: number;
  /** Shown as a small caveat under the text. */
  caveat?: string;
}

export const ACTS = ["Experience Space", "Understand the Science", "Build Space on Earth", "Operate the Mission", "Engineering Assurance"];
export const CHAPTERS = [
  "Above Our World",
  "A Window to Earth",
  "A Day Every 93 Minutes",
  "Mathematics of Orbit",
  "Sunlight and Shadow",
  "Every Window Sees a Different Universe",
  "Bringing Orbit Inside",
  "Inside the Projection System",
  "Engineering Immersion",
  "One Mission, Multiple Screens",
  "Beyond the Airlock",
  "Integrated Mission Rehearsal",
  "When a Screen Loses Synchronisation",
  "Verify the Science",
  "Mission Ready",
];

const scenario = (s: keyof typeof SCENARIOS): Command => ({ type: "scenario", scenario: SCENARIOS[s] });
// The nadir window sits 0.6 m down a 0.65 m well in the deck racks, so Earth is only seen from above it:
// this eye floats 0.9 m above the well mouth, slightly aft, looking down along its axis.
const NADIR_EYE: [number, number, number] = [1.08, 0.04, 0.32];
const nadir = lookToward(NADIR_EYE, [1.2, 0, 2.08]);
const rack = lookToward(CABIN_EYE, [2.6, 1.2, 0.3]);

export const SCENES: Scene[] = [
  // ───────────── Act I — Experience Space
  {
    id: "earth-from-orbit", act: 0, chapter: 0, title: "Earth from orbit",
    text: "Four hundred kilometres up, the Earth fills half the sky. The view is computed for this instant: the Sun from a solar ephemeris, the station from its orbit, the atmosphere and clouds from NASA imagery.",
    shot: { kind: "globe", az: 34, el: 14, dist: 21000, fov: 30, drift: 0.6 },
    setup: [scenario("nominal")], facts: ["altitude", "speed", "subpoint", "light"], instrument: "none", seconds: 16,
  },
  {
    id: "reveal-station", act: 0, chapter: 0, title: "Reveal the station",
    text: "A representative low-Earth-orbit station: a habitation module, a forward node with an airlock, and a power and propulsion module whose arrays track the Sun. Drag to look around; the camera waits for you.",
    shot: { kind: "chase", az: 222, el: 12, dist: 48, fov: 36, drift: 1.4 },
    facts: ["altitude", "speed", "period", "next"], instrument: "none", seconds: 16,
    caveat: "Representative geometry, inspired by the BAS public configuration; not HSFC-approved.",
  },
  {
    id: "enter-spacecraft", act: 0, chapter: 1, title: "Enter the spacecraft",
    text: "Inside the habitation module: equipment racks either side, ring frames, handrails, cable runs, ventilation ducts and LED panels. Sunlight enters only through the windows; the cabin lights do the rest.",
    shot: { kind: "interior", eye: CABIN_EYE, az: rack.az, el: rack.el, fov: 72 },
    facts: ["light", "met"], instrument: "none", seconds: 16,
  },
  {
    id: "observe-viewport", act: 0, chapter: 1, title: "Observe Earth through the viewport",
    text: "The nadir window: two panes in a machined frame, 508 mm clear. From 40 cm away it spans about 65° of view, and the scene shifts as your head moves — the parallax a flat display has to reproduce.",
    shot: { kind: "interior", eye: NADIR_EYE, az: nadir.az, el: nadir.el, fov: 64 },
    facts: ["subpoint", "light", "next"], instrument: "views", seconds: 18,
  },
  {
    id: "daylight-sunset", act: 0, chapter: 2, title: "Orbital daylight and sunset",
    text: "The station moves at 7.7 km/s, so a sunset lasts seconds, not minutes. Watch the terminator approach and the light redden as the Sun's rays cross more atmosphere.",
    shot: { kind: "chase", az: 300, el: 6, dist: 40, fov: 40 },
    setup: [scenario("sunset")], facts: ["light", "next", "met"], instrument: "time", seconds: 22,
  },
  {
    id: "eclipse-sunrise", act: 0, chapter: 2, title: "Eclipse and sunrise",
    text: "On the night side the station falls into Earth's shadow — for up to about 36 minutes of each 93-minute orbit. City lights below, then the thin blue line of sunrise. Use the time control to move through it.",
    shot: { kind: "chase", az: 140, el: 4, dist: 42, fov: 40 },
    setup: [scenario("sunrise")], facts: ["light", "next", "eclipse"], instrument: "time", seconds: 22,
  },
  // ───────────── Act II — Understand the Science
  {
    id: "orbital-geometry", act: 1, chapter: 3, title: "Orbital geometry",
    text: "A circular Keplerian orbit in the Earth-centred inertial frame. The ring is the orbit, the line on the ground is the track it traces as the Earth turns underneath, and the station sits where the equations put it now.",
    shot: { kind: "globe", az: 60, el: 30, dist: 26000, fov: 32, drift: 0.8, overlays: { orbit: true, track: true, normal: true, marker: true } },
    setup: [scenario("nominal"), { type: "rate", rate: 60 }], facts: ["altitude", "speed", "period", "subpoint"], instrument: "none", seconds: 18,
  },
  {
    id: "orbital-experiments", act: 1, chapter: 3, title: "Orbital experiments",
    text: "Change the altitude, inclination or phase and the period and velocity follow from T = 2π√(a³/μ) and v = √(μ/a). Raise the orbit to 800 km and it slows to 7.45 km/s with a 101-minute period.",
    shot: { kind: "globe", az: 60, el: 30, dist: 28000, fov: 32, overlays: { orbit: true, track: true, marker: true } },
    facts: ["altitude", "speed", "period"], instrument: "orbit", seconds: 26,
  },
  {
    id: "earth-sun-geometry", act: 1, chapter: 4, title: "Earth, Sun and spacecraft",
    text: "Sunlight arrives in parallel rays. The Earth casts a shadow cylinder behind it; the station is in eclipse whenever its orbit passes through that cylinder. Entry and exit come from the geometry, not a timetable.",
    shot: { kind: "globe", az: 120, el: 14, dist: 30000, fov: 34, drift: 0.5, overlays: { orbit: true, sun: true, shadow: true, marker: true } },
    setup: [scenario("eclipse")], facts: ["light", "eclipse", "next"], instrument: "time", seconds: 20,
  },
  {
    id: "beta-angle", act: 1, chapter: 4, title: "Beta angle",
    text: "Beta is the angle between the Sun and the orbit plane. At 0° the orbit cuts straight through the shadow and the eclipse is longest; above about 70° at 400 km the station stays in sunlight for the whole orbit.",
    shot: { kind: "globe", az: 90, el: 22, dist: 30000, fov: 34, overlays: { orbit: true, sun: true, shadow: true, normal: true, marker: true } },
    setup: [scenario("betaZero")], facts: ["beta", "eclipse", "sunlit"], instrument: "beta", seconds: 26,
  },
  {
    id: "viewport-orientations", act: 1, chapter: 5, title: "Viewport orientations",
    text: "Each window looks somewhere different. Nadir sees the Earth, zenith sees the stars, forward and aft see the horizon ahead and behind. Switch views — all of them read the same mission state.",
    shot: { kind: "window", profile: "nadir" },
    setup: [scenario("nominal")], facts: ["subpoint", "light"], instrument: "views", seconds: 22,
  },
  {
    id: "attitude-experiment", act: 1, chapter: 5, title: "Attitude experiment",
    text: "Turn the spacecraft. Pitch, roll and yaw are applied as a quaternion relative to the local orbital frame; every window and display recomputes its camera from it at the same instant.",
    shot: { kind: "chase", az: 210, el: 22, dist: 44, fov: 38 },
    facts: ["attitude", "quat"], instrument: "attitude", seconds: 26,
  },
  // ───────────── Act III — Build Space on Earth
  {
    id: "to-facility", act: 2, chapter: 6, title: "Transition to the analogue facility",
    text: "Everything so far was the simulated spacecraft. Here is how it is brought into a building on Earth: a full-size habitat mockup, displays behind its windows, an EVA projection bay, the render rack and Mission Control.",
    shot: { kind: "facility", az: 28, el: 32, dist: 30, target: [2, 1.5, 0], fov: 40, drift: 0.8, cutaway: false, hall: 1 },
    facts: ["met"], instrument: "none", seconds: 16,
    caveat: "Representative facility layout until HSFC provides facility drawings.",
  },
  {
    id: "explore-facility", act: 2, chapter: 6, title: "Explore the facility",
    text: "The mockup is cut away to show the displays seated behind each window. Every screen in this hall is live: it shows the mission state its own display client is rendering right now.",
    shot: { kind: "facility", az: 12, el: 22, dist: 17, target: [-4, 2.4, -1.5], fov: 40, cutaway: true, hall: 0.7 },
    facts: ["clients", "met"], instrument: "facility", seconds: 22,
  },
  {
    id: "hardware-architecture", act: 2, chapter: 7, title: "Hardware architecture",
    text: "Four render nodes, a PTP-timed 10 GbE network, fibre video links, displays, three projectors and a UPS-backed electrical system. Select an assembly to see where it sits and what it connects to.",
    shot: { kind: "facility", az: 330, el: 38, dist: 18, target: [8, 1.2, 3], fov: 40, cutaway: true, hall: 0.8, highlight: "RN" },
    facts: ["clients"], instrument: "hardware", seconds: 22,
  },
  {
    id: "internal-construction", act: 2, chapter: 7, title: "Internal construction",
    text: "Each assembly is modelled part by part. Here the projector opens up: laser banks, phosphor and colour wheels, the integrator rod, relay optics, the DMD and the lens — with the light path drawn through it.",
    shot: { kind: "hardware", assembly: "PJ", az: 32, el: 26, dist: 3.0, explode: 0.85, optical: true },
    facts: [], instrument: "hardware", seconds: 24,
  },
  {
    id: "optical-projection", act: 2, chapter: 8, title: "Optical projection engineering",
    text: "A projector forms an image of its DMD on the screen. Throw ratio sets how far away it must sit for a given image width; lumens over area set the brightness. On a curved screen each projector covers one segment.",
    shot: { kind: "facility", az: 2, el: 14, dist: 9, target: [9.5, 1.6, -2.5], fov: 44, hall: 0.35, highlight: "PJ" },
    facts: [], instrument: "optics", seconds: 24,
  },
  {
    id: "calibration", act: 2, chapter: 8, title: "Calibration",
    text: "Three projectors overlap by 9°. In each overlap the images are cross-faded so the summed light stays constant, after correcting for display gamma. Knock a projector out of alignment and the seams appear.",
    shot: { kind: "facility", az: 0, el: 6, dist: 3.2, target: [9.5, 1.5, -2.5], fov: 70, hall: 0.25 },
    facts: [], instrument: "calibration", seconds: 26,
  },
  // ───────────── Act IV — Operate the Mission
  {
    id: "initialise", act: 3, chapter: 9, title: "Initialise the integrated system",
    text: "One host owns the mission clock and state. Display clients join, measure their clock offset to the host, and start rendering. The wall shows each client's state as it reports it.",
    shot: { kind: "facility", az: 300, el: 26, dist: 8, target: [1.5, 1.2, 7.6], fov: 40, hall: 0.6, highlight: "MCW" },
    setup: [scenario("nominal")], facts: ["clients", "alignment", "met"], instrument: "sync", seconds: 20,
  },
  {
    id: "synchronised-viewports", act: 3, chapter: 9, title: "Operate synchronised viewports",
    text: "Four viewports, four independent clients, one mission. Open a real display window from here: it is a separate page that receives the same state over the browser channel and renders on its own.",
    shot: { kind: "facility", az: 18, el: 18, dist: 13, target: [-5, 2.6, -1.5], fov: 40, cutaway: true, hall: 0.5 },
    facts: ["clients", "alignment"], instrument: "sync", seconds: 24,
  },
  {
    id: "eva-environment", act: 3, chapter: 10, title: "EVA environment",
    text: "Outside the airlock hatch: handrails, the hull, the arrays and the Earth below. This is the visual environment the projection bay presents to a suited crew member — not EVA physics, not VR.",
    shot: { kind: "eva", point: "eva-hatch", fov: 75 },
    setup: [scenario("nominal")], facts: ["light", "subpoint"], instrument: "eva", seconds: 22,
  },
  {
    id: "eva-lighting", act: 3, chapter: 10, title: "EVA orbital lighting",
    text: "Day, eclipse and sunrise as an EVA crew member sees them: hard shadows across the hull in sunlight, earthshine filling them, then darkness broken only by the floodlights.",
    shot: { kind: "eva", point: "eva-zenith", fov: 80, floods: 1 },
    setup: [scenario("sunset")], facts: ["light", "next"], instrument: "time", seconds: 24,
  },
  {
    id: "approaching-spacecraft", act: 3, chapter: 11, title: "Approaching spacecraft",
    text: "A visiting vehicle closes on the forward port. Its path is a simple straight-line approach for visual rehearsal only — not a rendezvous trajectory.",
    shot: { kind: "chase", az: 120, el: 14, dist: 38, target: [4, 0, 0], fov: 40, visitor: { range: 90, closingMs: 30000 } },
    facts: ["light"], instrument: "none", seconds: 24,
    caveat: "Illustrative vehicle and approach; not a real spacecraft or trajectory.",
  },
  {
    id: "integrated-environment", act: 3, chapter: 11, title: "Integrated visual environment",
    text: "Module viewports, the EVA screen and Mission Control share one illumination model: when the station enters eclipse, every display in the hall goes dark at the same mission second.",
    shot: { kind: "facility", az: 40, el: 34, dist: 26, target: [3, 1.5, 0], fov: 40, cutaway: true, hall: 0.3 },
    setup: [scenario("sunset")], facts: ["light", "clients", "next"], instrument: "sync", seconds: 24,
  },
  // ───────────── Act V — Engineering Assurance
  {
    id: "display-fault", act: 4, chapter: 12, title: "Simulated display fault",
    text: "Inject a fault: unplug a network cable, cut a video link or remove power. The affected client stops receiving state, goes stale after a second and is declared lost after four; the display shows what a real one would.",
    shot: { kind: "facility", az: 340, el: 24, dist: 12, target: [9, 1.8, 3], fov: 40, cutaway: true, hall: 0.5, highlight: "NET" },
    facts: ["clients"], instrument: "fault", seconds: 28,
  },
  {
    id: "diagnose-recover", act: 4, chapter: 12, title: "Diagnose and recover",
    text: "Find the display, read its timing — state age, update rate, clock offset — and restore it. On reconnection the client resynchronises from the host's current state; nothing is replayed or invented.",
    shot: { kind: "facility", az: 300, el: 22, dist: 7, target: [1.5, 1.2, 7.6], fov: 40, hall: 0.6, highlight: "MCW" },
    facts: ["clients", "alignment"], instrument: "fault", seconds: 26,
  },
  {
    id: "verify-orbital", act: 4, chapter: 13, title: "Orbital physics verification",
    text: "The engine's period, velocity and eclipse duration, checked against closed-form references at 400 km. The same checks run as automated tests with every build.",
    shot: { kind: "globe", az: 80, el: 20, dist: 24000, fov: 32, overlays: { orbit: true, shadow: true, sun: true } },
    setup: [scenario("betaZero")], facts: ["period", "speed", "eclipse"], instrument: "verify", seconds: 26,
  },
  {
    id: "verify-projection", act: 4, chapter: 13, title: "Projection engineering verification",
    text: "Viewport field of view, blend uniformity and client alignment — and this page's own rendering performance, measured now on this device.",
    shot: { kind: "window", profile: "nadir" },
    setup: [scenario("nominal")], facts: ["fps", "alignment", "clients"], instrument: "verify", seconds: 24,
    caveat: "Browser-level synchronisation only; hardware frame-lock is not claimed or tested in this proof of concept.",
  },
  {
    id: "complete-facility", act: 4, chapter: 14, title: "The complete integrated facility",
    text: "Spacecraft, mockup, projection, simulation and control — one mission state driving every surface in the hall.",
    shot: { kind: "facility", az: 32, el: 40, dist: 34, target: [3, 1.5, 0], fov: 40, drift: 1, cutaway: true, hall: 0.8 },
    setup: [scenario("nominal")], facts: ["clients", "met", "light"], instrument: "none", seconds: 18,
  },
  {
    id: "launch-mission", act: 4, chapter: 14, title: "Launch a complete operational mission",
    text: "Take the controls. Mission Control keeps the state you have now — orbit, attitude, scenario and any faults — and opens the display wall.",
    shot: { kind: "chase", az: 236, el: 12, dist: 50, fov: 36, drift: 1.1 },
    facts: ["altitude", "light", "clients"], instrument: "launch", seconds: 30,
  },
];
