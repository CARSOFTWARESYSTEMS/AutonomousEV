import { describe, expect, it } from "vitest";
import { advance, advanceDock, airlockPermissive, command, dock, dockPermissive, hatch, onContact, undock, type Hatch } from "./hatchMechanism";

const run = (h: Hatch, s: number) => {
  let x = h;
  for (let t = 0; t < s; t += 0.1) x = advance(x, 0.1);
  return x;
};
describe("M-HATCH", () => {
  it("runs unlatch → open → close → latch", () => {
    let h = hatch("inner");
    h = run(command(h, "unlatch").hatch, 5);
    expect(h.state).toBe("closed-unlatched");
    h = run(command(h, "open").hatch, 7);
    expect(h).toMatchObject({ state: "open", open: 1 });
    h = run(command(h, "close").hatch, 7);
    h = run(command(h, "latch").hatch, 5);
    expect(h).toMatchObject({ state: "closed-latched", latch: 1, open: 0 });
  });
  it("rejects an out-of-order command", () => {
    expect(command(hatch("x"), "open")).toMatchObject({ accepted: false });
  });
  it("airlock interlock: the outer hatch cannot unlatch while the inner one is open", () => {
    let inner = run(command(hatch("inner"), "unlatch").hatch, 5);
    inner = run(command(inner, "open").hatch, 7);
    const r = command(hatch("outer"), "unlatch", airlockPermissive(inner));
    expect(r.accepted).toBe(false);
    expect(r.reason).toMatch(/interlock/);
    expect(command(hatch("outer"), "unlatch", airlockPermissive(hatch("inner"))).accepted).toBe(true);
  });
  it("a latch jam stops half-way and needs a reset", () => {
    let h = hatch("x", "unlatching");
    h = run(command(h, "unlatch").hatch, 5);
    expect(h.state).toBe("jammed");
    expect(command(h, "open").accepted).toBe(false);
    expect(command(h, "reset").accepted).toBe(true);
  });
  it("docking: contact → soft capture → retract → hard latch, then hatches permitted", () => {
    let d = onContact(dock(), true);
    for (let t = 0; t < 15; t += 0.1) d = advanceDock(d, 0.1);
    expect(d).toMatchObject({ state: "hard-latched", hooks: 1 });
    expect(dockPermissive(d).ok).toBe(true);
    d = undock(d);
    for (let t = 0; t < 7; t += 0.1) d = advanceDock(d, 0.1);
    expect(d.state).toBe("free");
  });
  it("a failed contact check aborts the capture", () => {
    const d = onContact(dock(), false);
    expect(d.state).toBe("aborted");
    expect(dockPermissive(d).ok).toBe(false);
  });
});
