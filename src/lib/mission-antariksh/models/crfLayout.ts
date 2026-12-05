// M-CRF-LAYOUT · Closed Roof Facility conceptual layout and its requirement checks.
// Plan coordinates in metres: x along the 72 m front wall, z into the building, origin at the
// inside face of the front-left corner; y is height above finished floor. The layout is a
// representative engineering arrangement pending HSFC's reference drawing (RFP-CRF-02).

export interface Rect {
  id: string;
  name: string;
  /** Minimum corner. */
  x: number;
  z: number;
  /** Size along x and z. */
  w: number;
  d: number;
  /** Height of the item above the floor, for the clear-height check. */
  h?: number;
  /** Registry slug of the system it represents. */
  system?: string;
}

export interface Door {
  id: string;
  wall: "front" | "back" | "left" | "right";
  /** Centre along the wall, m. */
  at: number;
  width: number;
  height: number;
  kind: "heavy-vehicle" | "personnel-exit";
}

export interface CrfLayout {
  width: number;
  depth: number;
  corridor: number;
  trussUnderside: number;
  fanUnderside: number;
  aimZone: Rect;
  /** AIM module footprints (plan), inside the AIM zone. Support structures are listed separately. */
  modules: Rect[];
  supports: Rect[];
  rooms: Rect[];
  sset: Rect[];
  staging: Rect;
  doors: Door[];
  parking: { cars: number; twoWheelers: number; carBay: [number, number]; twoWheelerBay: [number, number]; apron: Rect; walkToEntrance: number };
  /** Representative minimum travel aisle for a counterbalance forklift (assumption). */
  forkliftAisle: number;
}

/** SI room sizes exactly as the EoI gives them (Appendix C, page 33). */
export const SI_ROOMS = {
  "mission-control-centre": { id: "SI-01", w: 7, d: 6.5, statedArea: 45 },
  "astronaut-isolation-crew-quarters": { id: "SI-02", w: 7, d: 7.2, statedArea: 50 },
  "ground-crew-accommodation": { id: "SI-03", w: 10, d: 10, statedArea: 100 },
  "medical-room": { id: "SI-04", w: 7, d: 7.2, statedArea: 50 },
  "mechanical-machine-room": { id: "SI-06", w: 10, d: 10, statedArea: 100 },
  "pump-room": { id: "SI-07", w: 5, d: 10, statedArea: 50 },
} as const;

/** AIM envelopes exactly as the EoI gives them (Appendix B, page 32). */
export const AIM_ENVELOPES = {
  cm: { diameter: 3, height: 3 },
  sm: { diameter: 2.75, height: 1.8 },
  bam: { x: 4, y: 4, z: 4 },
  blm: { diameter: 4, length: 8.6 },
  bum: { diameter: 4, length: 8 },
  bcm: { length: 12.2, width: 2.45, height: 2.9, crew: 4 },
  bnm: { diameter: 2.5, length: 3.4 },
  nbs: { x: 10, z: 10, depth: 5 },
  /** Assumption (RFP-AIM-04): 3:4 of the BAS Lab Module. */
  staticModule: { diameter: 3, length: 6.45 },
} as const;

/** Height of the BAS module centreline above the floor, on the SSTS (representative). */
export const BAS_AXIS_Y = 3.2;
export const BAS_AXIS_Z = 12;

export const LAYOUT: CrfLayout = {
  width: 72,
  depth: 50,
  corridor: 4,
  trussUnderside: 18,
  fanUnderside: 15.5,
  aimZone: { id: "AIM-ZONE", name: "Analog Infrastructure clearance area", x: 6, z: 6, w: 36, d: 24 },
  modules: [
    { id: "AIM-03", name: "BAS Airlock Module (BAM)", x: 7, z: 10, w: 4, d: 4, h: 4 + BAS_AXIS_Y - 2, system: "bas-airlock-module" },
    { id: "AIM-04", name: "BAS Lab Module (BLM)", x: 11, z: 10, w: 8.6, d: 4, h: BAS_AXIS_Y + 2, system: "bas-lab-module" },
    { id: "AIM-07", name: "BAS Node / Connector Module (BNM)", x: 19.6, z: 10.75, w: 3.4, d: 2.5, h: BAS_AXIS_Y + 1.25, system: "bas-node-module" },
    { id: "AIM-05", name: "BAS Utility Module (BUM)", x: 23, z: 10, w: 8, d: 4, h: BAS_AXIS_Y + 2, system: "bas-utility-module" },
    { id: "AIM-06", name: "BAS Crew Support Module (BCM)", x: 20.075, z: 13.25, w: 2.45, d: 12.2, h: BAS_AXIS_Y - 1.45 + 2.9, system: "bas-crew-support-module" },
    { id: "AIM-01", name: "Gaganyaan Crew Module (CM)", x: 34.5, z: 8.5, w: 3, d: 3, h: 1.8 + 3, system: "gaganyaan-crew-module" },
    { id: "AIM-08", name: "Neutral Buoyancy Simulator (NBL/NBS)", x: 30.7, z: 17.7, w: 10.6, d: 10.6, h: 5.4, system: "neutral-buoyancy-simulator" },
  ],
  supports: [
    { id: "AIM-10", name: "Supporting Structural Truss System (SSTS)", x: 7, z: 9.5, w: 24, d: 5, h: BAS_AXIS_Y - 2, system: "supporting-structural-truss-system" },
    { id: "AIM-02", name: "Gaganyaan Service Module (SM)", x: 34.625, z: 8.625, w: 2.75, d: 2.75, h: 1.8, system: "gaganyaan-service-module" },
    { id: "CM-LADDER", name: "CM ingress ladder platform", x: 37.6, z: 9, w: 2, d: 2, h: 3.6, system: "gaganyaan-crew-module" },
  ],
  rooms: [
    { id: "SI-03", name: "Ground Crew Accommodation", x: 4, z: 36, w: 10, d: 10, h: 3.5, system: "ground-crew-accommodation" },
    { id: "SI-06", name: "Mechanical / Machine Room", x: 14, z: 36, w: 10, d: 10, h: 4.5, system: "mechanical-machine-room" },
    { id: "SI-07", name: "Pump Room", x: 24, z: 36, w: 5, d: 10, h: 4, system: "pump-room" },
    { id: "SI-02", name: "Astronaut Isolation / Crew Quarters", x: 29, z: 38.8, w: 7, d: 7.2, h: 3.5, system: "astronaut-isolation-crew-quarters" },
    { id: "SI-04", name: "Medical Room", x: 36, z: 38.8, w: 7, d: 7.2, h: 3.5, system: "medical-room" },
    { id: "SI-01", name: "Mission Control Centre (MCC)", x: 43, z: 39.5, w: 7, d: 6.5, h: 3.8, system: "mission-control-centre" },
    { id: "SI-05", name: "Visitor & Media Area (representative gallery)", x: 50, z: 40, w: 12, d: 6, h: 7, system: "visitor-media-area" },
  ],
  sset: [
    { id: "SsET 05.1", name: "Mechanical Docking Platform (with SsET 04/05)", x: 45, z: 7, w: 12, d: 3.5, h: 3.5, system: "mechanical-docking-platform" },
    { id: "SsET 07", name: "Bharat Arm (representative)", x: 58, z: 6, w: 7, d: 6, h: 6.5, system: "bharat-arm" },
    { id: "SsET 08", name: "Planar Air Bearing Floor", x: 45, z: 13, w: 6, d: 4, h: 1.2, system: "planar-air-bearing-floor" },
    { id: "SsET 09", name: "Space Motion Sickness Induction Chair", x: 52.5, z: 13, w: 3, d: 3, h: 2.2, system: "space-motion-sickness-induction-chair" },
    { id: "SsET 02/03", name: "Crew seat with compression and vibro-acoustic base", x: 56.5, z: 13, w: 3, d: 3, h: 2.4, system: "vibro-acoustic-simulation-system" },
    { id: "SsET 10/11", name: "EVA mobility gantry over static BAS solar arrays", x: 60.5, z: 13, w: 7, d: 8, h: 8.5, system: "eva-mobility-simulation-systems" },
    { id: "SsET 14", name: "Health and Fitness System", x: 45, z: 18.5, w: 5, d: 4, h: 2.5, system: "health-and-fitness-system" },
    { id: "SsET 15", name: "Virtual Reality Systems", x: 51, z: 18.5, w: 4, d: 4, h: 2.5, system: "virtual-reality-systems" },
  ],
  staging: { id: "CRF-09-STAGING", name: "Equipment staging area", x: 44, z: 24, w: 10, d: 8, h: 0 },
  doors: [
    { id: "D1", wall: "front", at: 12, width: 6, height: 6, kind: "heavy-vehicle" },
    { id: "D2", wall: "front", at: 36, width: 6, height: 6, kind: "heavy-vehicle" },
    { id: "D3", wall: "front", at: 60, width: 6, height: 6, kind: "heavy-vehicle" },
    { id: "E1", wall: "left", at: 25, width: 1.2, height: 2.4, kind: "personnel-exit" },
    { id: "E2", wall: "right", at: 25, width: 1.2, height: 2.4, kind: "personnel-exit" },
    { id: "E3", wall: "back", at: 66, width: 1.2, height: 2.4, kind: "personnel-exit" },
  ],
  parking: { cars: 10, twoWheelers: 20, carBay: [2.5, 5], twoWheelerBay: [1, 2], apron: { id: "PARK", name: "Parking apron (on site)", x: 0, z: -30, w: 40, d: 14 }, walkToEntrance: 45 },
  forkliftAisle: 3.5,
};

export interface Check {
  id: string;
  requirement: string;
  value: string;
  limit: string;
  pass: boolean;
}

const area = (r: Rect) => r.w * r.d;
const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w - 1e-9 && b.x < a.x + a.w - 1e-9 && a.z < b.z + b.d - 1e-9 && b.z < a.z + a.d - 1e-9;
const inside = (inner: Rect, outer: { x: number; z: number; w: number; d: number }) =>
  inner.x >= outer.x - 1e-9 && inner.z >= outer.z - 1e-9 && inner.x + inner.w <= outer.x + outer.w + 1e-9 && inner.z + inner.d <= outer.z + outer.d + 1e-9;
const fmt = (v: number, d = 1) => v.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });

/** Every requirement check of the layout, in EoI order. */
export function checkLayout(L: CrfLayout = LAYOUT): Check[] {
  const inner = { x: L.corridor, z: L.corridor, w: L.width - 2 * L.corridor, d: L.depth - 2 * L.corridor };
  const occupants = [L.aimZone, ...L.rooms, ...L.sset, L.staging];
  const tallest = Math.max(...[...L.modules, ...L.supports, ...L.rooms, ...L.sset].map((r) => r.h ?? 0));
  const heavy = L.doors.filter((d) => d.kind === "heavy-vehicle");
  const pairs: [Rect, Rect][] = [];
  for (let i = 0; i < occupants.length; i++) for (let j = i + 1; j < occupants.length; j++) pairs.push([occupants[i], occupants[j]]);
  const modulePairs: [Rect, Rect][] = [];
  for (let i = 0; i < L.modules.length; i++) for (let j = i + 1; j < L.modules.length; j++) modulePairs.push([L.modules[i], L.modules[j]]);
  const { cars, twoWheelers, carBay, twoWheelerBay, apron } = L.parking;
  const parkingArea = cars * carBay[0] * carBay[1] + twoWheelers * twoWheelerBay[0] * twoWheelerBay[1];
  const bcm = AIM_ENVELOPES.bcm;
  const checks: Check[] = [
    { id: "CRF-01", requirement: "Rectangular hangar", value: `${fmt(L.width)} m × ${fmt(L.depth)} m rectangle`, limit: "Rectangular", pass: L.width > 0 && L.depth > 0 },
    { id: "CRF-02", requirement: "Built-up area ≥ 3,600 m²", value: `${fmt(L.width * L.depth, 0)} m²`, limit: "≥ 3,600 m²", pass: L.width * L.depth >= 3600 },
    { id: "CRF-03", requirement: "Clear height ≥ 15 m to underside of ventilation fans", value: `${fmt(L.fanUnderside)} m`, limit: "≥ 15.0 m", pass: L.fanUnderside >= 15 && L.fanUnderside < L.trussUnderside },
    { id: "CRF-03b", requirement: "Tallest installed item stays below the fans", value: `${fmt(tallest)} m`, limit: `< ${fmt(L.fanUnderside)} m`, pass: tallest < L.fanUnderside },
    { id: "CRF-04", requirement: "AIM clearance area ≥ 850 m²", value: `${fmt(area(L.aimZone), 0)} m²`, limit: "≥ 850 m²", pass: area(L.aimZone) >= 850 },
    { id: "CRF-04b", requirement: "Every AIM module inside the clearance area", value: `${L.modules.filter((m) => inside(m, L.aimZone)).length} of ${L.modules.length}`, limit: "All", pass: L.modules.every((m) => inside(m, L.aimZone)) },
    { id: "CRF-04c", requirement: "No two AIM modules overlap in plan", value: `${modulePairs.filter(([a, b]) => overlaps(a, b)).length} overlaps`, limit: "0", pass: modulePairs.every(([a, b]) => !overlaps(a, b)) },
    { id: "CRF-05", requirement: "3 main heavy-vehicle entry/exits, ≥ 6 m × 6 m", value: `${heavy.length} doors, smallest ${fmt(Math.min(...heavy.map((d) => d.width)))} × ${fmt(Math.min(...heavy.map((d) => d.height)))} m`, limit: "3 × (≥ 6 × 6 m)", pass: heavy.length === 3 && heavy.every((d) => d.width >= 6 && d.height >= 6) },
    { id: "CRF-07", requirement: "4 m peripheral corridor kept clear", value: `${occupants.filter((r) => inside(r, inner)).length} of ${occupants.length} areas inside the corridor line`, limit: `Corridor ≥ 4 m, all areas inside`, pass: L.corridor >= 4 && occupants.every((r) => inside(r, inner)) },
    { id: "CRF-07b", requirement: "Rooms, zones and bays do not overlap", value: `${pairs.filter(([a, b]) => overlaps(a, b)).length} overlaps`, limit: "0", pass: pairs.every(([a, b]) => !overlaps(a, b)) },
    { id: "CRF-08", requirement: "Parking for 10 cars and 20 two-wheelers within 200 m", value: `${cars} cars + ${twoWheelers} two-wheelers, ${fmt(parkingArea, 0)} m² of bays in a ${fmt(area(apron), 0)} m² apron, ${fmt(L.parking.walkToEntrance, 0)} m walk`, limit: "≥ 10 + 20, ≤ 200 m", pass: cars >= 10 && twoWheelers >= 20 && parkingArea <= area(apron) && L.parking.walkToEntrance <= 200 },
    { id: "CRF-09", requirement: "Forklift travel along the corridor and a staging area beside the AIM zone", value: `corridor ${fmt(L.corridor)} m vs aisle ${fmt(L.forkliftAisle)} m; staging ${fmt(area(L.staging), 0)} m²`, limit: "Corridor ≥ aisle; staging adjacent", pass: L.corridor >= L.forkliftAisle && area(L.staging) > 0 && Math.abs(L.staging.x - (L.aimZone.x + L.aimZone.w)) <= 3 },
  ];
  for (const [slug, r] of Object.entries(SI_ROOMS)) {
    const room = L.rooms.find((x) => x.system === slug);
    const dims = room ? (Math.abs(room.w - r.w) < 1e-9 && Math.abs(room.d - r.d) < 1e-9) || (Math.abs(room.w - r.d) < 1e-9 && Math.abs(room.d - r.w) < 1e-9) : false;
    checks.push({ id: r.id, requirement: `${r.id} placed at its EoI dimensions ${r.w} m × ${r.d} m`, value: room ? `${fmt(room.w)} × ${fmt(room.d)} m = ${fmt(area(room), 1)} m² (stated ${r.statedArea} m²)` : "missing", limit: `${r.w} × ${r.d} m`, pass: dims });
  }
  checks.push({ id: "AIM-06", requirement: "BCM accommodates four astronauts", value: `${fmt(bcm.length * bcm.width, 1)} m² floor, ${fmt((bcm.length * bcm.width) / bcm.crew, 2)} m² per crew member`, limit: "4 crew", pass: bcm.crew === 4 });
  return checks;
}

/** SI-02: the six listed elements and their representative zone areas must fit the 7 × 7.2 m room. */
export const CREW_QUARTERS_ZONES = [
  { name: "Sleeping pods (4)", area: 4 * 2.2 * 1.1 },
  { name: "Toilets (2)", area: 2 * 1.6 * 1.2 },
  { name: "Showers (2)", area: 2 * 1.2 * 1.2 },
  { name: "Galley", area: 2.4 * 1.8 },
  { name: "Lounge", area: 3.6 * 3.0 },
  { name: "Tabletop trainer", area: 1.8 * 1.2 },
] as const;

export function crewQuartersFit(roomW = 7, roomD = 7.2) {
  const used = CREW_QUARTERS_ZONES.reduce((s, z) => s + z.area, 0);
  return { used, available: roomW * roomD, circulation: roomW * roomD - used, pass: used <= 0.7 * roomW * roomD };
}
