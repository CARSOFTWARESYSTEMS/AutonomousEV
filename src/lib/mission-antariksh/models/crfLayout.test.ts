import { describe, expect, it } from "vitest";
import { AIM_ENVELOPES, LAYOUT, SI_ROOMS, checkLayout, crewQuartersFit } from "./crfLayout";

describe("M-CRF-LAYOUT", () => {
  const checks = checkLayout();
  it("passes every requirement check on the conceptual layout", () => {
    expect(checks.filter((c) => !c.pass)).toEqual([]);
  });
  it("covers CRF-01…05, 07, 08, 09, the six dimensioned SI rooms and AIM-06", () => {
    const ids = checks.map((c) => c.id);
    for (const id of ["CRF-01", "CRF-02", "CRF-03", "CRF-04", "CRF-05", "CRF-07", "CRF-08", "CRF-09", "SI-01", "SI-02", "SI-03", "SI-04", "SI-06", "SI-07", "AIM-06"]) expect(ids).toContain(id);
  });
  it("keeps the EoI values unchanged", () => {
    expect(LAYOUT.width * LAYOUT.depth).toBe(3600);
    expect(SI_ROOMS["mission-control-centre"]).toMatchObject({ w: 7, d: 6.5, statedArea: 45 });
    expect(AIM_ENVELOPES.bcm).toMatchObject({ length: 12.2, width: 2.45, height: 2.9, crew: 4 });
    expect(AIM_ENVELOPES.nbs).toEqual({ x: 10, z: 10, depth: 5 });
  });
  it("fails CRF-02 when the building is too small (boundary)", () => {
    const bad = checkLayout({ ...LAYOUT, width: 71.9 });
    expect(bad.find((c) => c.id === "CRF-02")?.pass).toBe(false);
  });
  it("fails CRF-03 at a 14.9 m fan underside", () => {
    expect(checkLayout({ ...LAYOUT, fanUnderside: 14.9 }).find((c) => c.id === "CRF-03")?.pass).toBe(false);
  });
  it("fails CRF-07 when a room intrudes into the corridor", () => {
    const rooms = LAYOUT.rooms.map((r, i) => (i === 0 ? { ...r, x: 3 } : r));
    expect(checkLayout({ ...LAYOUT, rooms }).find((c) => c.id === "CRF-07")?.pass).toBe(false);
  });
  it("fails CRF-05 with a 5.9 m door", () => {
    const doors = LAYOUT.doors.map((d, i) => (i === 0 ? { ...d, width: 5.9 } : d));
    expect(checkLayout({ ...LAYOUT, doors }).find((c) => c.id === "CRF-05")?.pass).toBe(false);
  });
  it("fails CRF-04 below 850 m²", () => {
    expect(checkLayout({ ...LAYOUT, aimZone: { ...LAYOUT.aimZone, w: 35, d: 24 } }).find((c) => c.id === "CRF-04")?.pass).toBe(false);
  });
  it("fits all six SI-02 elements with circulation space", () => {
    const fit = crewQuartersFit();
    expect(fit.available).toBeCloseTo(50.4, 6);
    expect(fit.pass).toBe(true);
  });
});
