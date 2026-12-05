import { describe, expect, it } from "vitest";
import { SEAT, peakFrequency, respond, transmissibility } from "./seatVibration";

describe("M-VIB-SDOF", () => {
  it("T = 1 at r = √2 for any damping", () => expect(transmissibility(SEAT.fn * Math.SQRT2)).toBeCloseTo(1, 12));
  it("T at resonance equals √(1 + 4ζ²)/(2ζ)", () => expect(transmissibility(SEAT.fn)).toBeCloseTo(Math.sqrt(1 + 4 * SEAT.zeta ** 2) / (2 * SEAT.zeta), 12));
  it("isolates above √2·fn", () => expect(transmissibility(20)).toBeLessThan(1));
  it("peak frequency is slightly below fn", () => {
    const fp = peakFrequency();
    expect(fp).toBeLessThan(SEAT.fn);
    expect(transmissibility(fp)).toBeGreaterThan(transmissibility(SEAT.fn));
  });
  it("time response settles to T·Y", () => {
    const Y = 0.002;
    const f = 3;
    const out = respond(f, Y, SEAT, 8);
    const tail = out.filter((s) => s.t > 5);
    const amp = Math.max(...tail.map((s) => Math.abs(s.seat)));
    expect(amp / Y).toBeCloseTo(transmissibility(f), 2);
  });
  it("rejects an excessive amplitude", () => expect(() => respond(3, 1)).toThrow(RangeError));
});
