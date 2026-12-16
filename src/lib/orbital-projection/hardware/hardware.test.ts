// Engineering verification: registry integrity, physical connection integrity, and the behaviour the
// connectivity graph produces under faults.
import { describe, expect, it } from "vitest";
import { ASSEMBLIES, COMPONENTS, componentById, descendants, searchComponents } from "./registry";
import { EDGES, evaluate, FAULT_PRESETS, NODES, PROFILE_CHAIN, edge, node } from "./connectivity";
import { REFERENCES } from "../content/references";

const none = { cables: [], unpowered: [], misaligned: {} };

describe("hardware registry", () => {
  it("ids are unique, every parent exists and every assembly has its root", () => {
    const ids = COMPONENTS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of COMPONENTS) if (c.parent) expect(componentById(c.parent), c.id).toBeTruthy();
    for (const a of ASSEMBLIES) {
      expect(componentById(a.root)?.parent).toBeNull();
      expect(descendants(a.root).length).toBeGreaterThan(3);
    }
  });
  it("every graph node, reference and spec reference resolves", () => {
    const refs = new Set(REFERENCES.map((r) => r.id));
    for (const c of COMPONENTS) {
      for (const g of c.graph ?? []) expect(node(g), `${c.id} → ${g}`).toBeTruthy();
      for (const r of c.refs ?? []) expect(refs.has(r), `${c.id} → ${r}`).toBe(true);
      for (const s of c.specs ?? []) if (s.ref) expect(refs.has(s.ref), `${c.id} spec → ${s.ref}`).toBe(true);
    }
  });
  it("every part removed in a teardown has an assembly direction", () => {
    for (const c of COMPONENTS.filter((x) => x.parent)) expect(c.explode, c.id).toBeTruthy();
  });
  it("search finds components by name and id", () => {
    expect(searchComponents("dmd").map((c) => c.id)).toContain("PJ-DMD");
    expect(searchComponents("ups").map((c) => c.id)).toContain("PWR-UPS");
  });
});

describe("physical connection integrity", () => {
  it("every cable terminates at two existing nodes on named ports", () => {
    for (const e of EDGES) {
      expect(node(e.from), `${e.id} from`).toBeTruthy();
      expect(node(e.to), `${e.id} to`).toBeTruthy();
      expect(e.fromPort.length).toBeGreaterThan(0);
      expect(e.toPort.length).toBeGreaterThan(0);
    }
    expect(new Set(EDGES.map((e) => e.id)).size).toBe(EDGES.length);
  });
  it("every video chain is continuous: render node → transmitter → receiver → display", () => {
    for (const chain of Object.values(PROFILE_CHAIN)) {
      for (const o of chain!.outputs) {
        let at = chain!.renderNode;
        for (const id of o.path) {
          const e = edge(id)!;
          expect(e.from, `${id} starts where the previous ended`).toBe(at);
          at = e.to;
        }
        expect(at).toBe(o.display);
      }
    }
  });
  it("every load and active device has a power input; every render node has two", () => {
    for (const n of NODES.filter((x) => x.power === "load" || x.power === "ups")) {
      const ins = EDGES.filter((e) => e.kind === "power" && e.to === n.id);
      expect(ins.length, n.id).toBeGreaterThan(0);
      if (n.id.startsWith("RN-") || n.id === "SW-1") expect(ins.length, n.id).toBe(2);
    }
  });
});

describe("hardware behaviour under faults", () => {
  it("nominal: everything powered, reachable and showing video", () => {
    const s = evaluate(none);
    for (const p of ["nadir", "zenith", "forward", "aft", "eva"] as const) {
      expect(s.profile.get(p)!.video).toBe("ok");
      expect(s.profile.get(p)!.state).toBe("receiving");
    }
    expect(s.onBattery).toBe(false);
  });
  it("a disconnected video cable: that display loses signal, the console can name the cable", () => {
    const s = evaluate({ ...none, cables: ["V-11"] });
    expect(s.video.get("VPD-N")).toBe("no-signal");
    expect(s.profile.get("nadir")!.reasons.join()).toMatch(/V-11/);
    expect(s.profile.get("zenith")!.video).toBe("ok");
    expect(s.live.has("V-11")).toBe(false);
    expect(s.live.has("F-01")).toBe(false); // no signal flow is drawn through a broken chain
  });
  it("network interruption: the render node stays powered but stops receiving state", () => {
    const s = evaluate({ ...none, cables: ["N-04"] });
    expect(s.powered.has("RN-3")).toBe(true);
    expect(s.reachable.has("RN-3")).toBe(false);
    expect(s.profile.get("forward")!.state).toBe("no-state");
    expect(s.profile.get("aft")!.state).toBe("no-state");
    expect(s.profile.get("nadir")!.state).toBe("receiving");
  });
  it("PDU-A off: redundant supplies keep the nodes and switch up; single-fed GM-1 stops", () => {
    const s = evaluate({ ...none, unpowered: ["PDU-A"] });
    for (const n of ["RN-1", "RN-2", "RN-3", "RN-4", "SW-1"]) expect(s.powered.has(n), n).toBe(true);
    expect(s.powered.has("GM-1")).toBe(false);
    expect(s.live.has("P-10A")).toBe(false);
  });
  it("mains failure: UPS on battery carries the rack; mockup displays and projectors go dark", () => {
    const s = evaluate({ ...none, unpowered: ["GRID"] });
    expect(s.onBattery).toBe(true);
    expect(s.powered.has("RN-1")).toBe(true);
    expect(s.powered.has("MCW-1")).toBe(true);
    expect(s.profile.get("nadir")!.video).toBe("off");
    expect(s.profile.get("eva")!.video).toBe("off");
  });
  it("every preset is accepted by the evaluator", () => {
    for (const p of FAULT_PRESETS) expect(() => evaluate({ ...none, ...p.faults })).not.toThrow();
  });
});
