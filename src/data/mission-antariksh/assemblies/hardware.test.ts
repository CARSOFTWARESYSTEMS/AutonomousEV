// Hardware registry integrity (H1/H6): hierarchy, references, classifications, transforms,
// joints and drawn connections. These checks run over every assembly, so each H2–H4 upgrade is
// held to them automatically.
import { describe, expect, it } from "vitest";
import { ASSEMBLIES, REFERENCES, walk, type PartNode } from "./index";
import { CLASSIFICATIONS } from "../types";
import { MODELS } from "../models";
import { SYSTEMS } from "../systems";
import { FASTENER, PN16, motor, motorShaftHeight } from "./hardware";
import { distanceToBox, poses, routes, shapeBounds, subtreeBounds } from "@/lib/mission-antariksh/hardware/geometry";
import { SCENES, driversAt } from "@/components/mission-antariksh/landing/cinematic";

const nodes = (fn: (n: PartNode, assembly: string) => void) => {
  for (const a of ASSEMBLIES) walk(a.root, (n) => fn(n, a.id));
};

describe("Hardware registry: hierarchy", () => {
  it("has unique part IDs across every assembly", () => {
    // The same node object may appear twice on purpose (the static BAS module's parts are drawn
    // inside the pool, AIM-08, and documented as their own assembly, AIM-09); two different nodes
    // may never share an ID.
    const seen = new Map<string, { a: string; n: PartNode }>();
    const dupes: string[] = [];
    nodes((n, a) => {
      const first = seen.get(n.id);
      if (first && first.n !== n) dupes.push(`${n.id} (${first.a} and ${a})`);
      if (!first) seen.set(n.id, { a, n });
    });
    expect(dupes).toEqual([]);
  });

  it("gives every part a name and a function", () => {
    const bad: string[] = [];
    nodes((n) => {
      if (!n.name?.trim() || !n.fn?.trim()) bad.push(n.id);
    });
    expect(bad).toEqual([]);
  });

  it("uses only the defined detail levels, and marks construction features with a kind", () => {
    const bad: string[] = [];
    nodes((n) => {
      if (n.detail !== undefined && ![1, 2, 3].includes(n.detail)) bad.push(`${n.id} detail ${n.detail}`);
      if (n.feature && !n.kind) bad.push(`${n.id} feature without kind`);
    });
    expect(bad).toEqual([]);
  });
});

describe("Hardware registry: provenance and references", () => {
  it("classifies every part and spec with a known classification", () => {
    const bad: string[] = [];
    nodes((n) => {
      if (n.source && !(n.source in CLASSIFICATIONS)) bad.push(`${n.id} ${n.source}`);
      for (const s of n.specs ?? []) if (!(s.source in CLASSIFICATIONS)) bad.push(`${n.id} spec ${s.label}`);
    });
    expect(bad).toEqual([]);
  });

  it("never classes hardware as physically validated", () => {
    const bad: string[] = [];
    nodes((n) => {
      if (n.source === "validated" || n.specs?.some((s) => s.source === "validated")) bad.push(n.id);
    });
    expect(bad).toEqual([]);
  });

  it("gives every assembly reference records that exist, starting with the EoI", () => {
    for (const a of ASSEMBLIES) {
      expect(a.refs, a.id).toBeDefined();
      expect(a.refs![0], a.id).toBe("REF-EOI");
      for (const r of a.refs!) expect(REFERENCES.some((x) => x.id === r), `${a.id} → ${r}`).toBe(true);
    }
  });

  it("uses only procedural assets", () => {
    for (const r of REFERENCES) expect(r.licence).toMatch(/^Procedural geometry/);
  });

  it("links parts only to models and systems that exist", () => {
    const models = new Set(MODELS.map((m) => m.id));
    const systems = new Set(SYSTEMS.map((s) => s.slug));
    const bad: string[] = [];
    nodes((n) => {
      if (n.model && !models.has(n.model)) bad.push(`${n.id} model ${n.model}`);
      for (const i of n.interfaces ?? []) if (!systems.has(i.to)) bad.push(`${n.id} interface → ${i.to}`);
    });
    expect(bad).toEqual([]);
  });

  it("states no manufacturer part numbers or ratings in names, specs or dimensions", () => {
    const rating = /\b\d+(\.\d+)?\s?(kW|hp|rpm|bar|psi|A|V|Nm)\b/;
    const bad: string[] = [];
    nodes((n) => {
      for (const text of [n.name, n.dims ?? "", ...(n.specs ?? []).map((s) => s.value)]) if (rating.test(text)) bad.push(`${n.id}: ${text}`);
    });
    expect(bad).toEqual([]);
  });
});

describe("Hardware registry: geometry and transforms", () => {
  it("has finite, positive shape sizes and finite transforms", () => {
    const bad: string[] = [];
    for (const a of ASSEMBLIES) {
      for (const p of poses(a).values()) {
        if (p.matrix.elements.some((e) => !Number.isFinite(e))) bad.push(`${p.node.id} matrix`);
        if (p.node.shape) {
          const b = shapeBounds(p.node.shape);
          const size = b.getSize(new (b.min.constructor as typeof import("three").Vector3)());
          if (![size.x, size.y, size.z].every((v) => Number.isFinite(v) && v >= 0)) bad.push(`${p.node.id} shape`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it("uses unit joint axes and drivers that the assembly or the cinematic supplies", () => {
    const supplied = new Map<string, Set<string>>();
    for (const s of SCENES) {
      for (const t of [0, s.duration / 2, s.duration]) {
        const out = driversAt(s.id, t, s.duration);
        for (const [asm, values] of Object.entries(out)) {
          const set = supplied.get(asm) ?? new Set<string>();
          for (const k of Object.keys(values)) set.add(k);
          supplied.set(asm, set);
        }
      }
    }
    const bad: string[] = [];
    for (const a of ASSEMBLIES)
      walk(a.root, (n) => {
        if (!n.joint) return;
        const [x, y, z] = n.joint.axis;
        if (Math.abs(Math.hypot(x, y, z) - 1) > 1e-9) bad.push(`${n.id} axis`);
        const known = a.drivers?.[n.joint.driver] !== undefined || supplied.get(a.id)?.has(n.joint.driver);
        if (!known) bad.push(`${a.id} ${n.id} driver ${n.joint.driver}`);
      });
    expect(bad).toEqual([]);
  });
});

describe("Hardware registry: connectivity", () => {
  const all = ASSEMBLIES.flatMap((a) => routes(a).map((r) => ({ a, r })));

  it("joins every drawn route to two parts of its own assembly", () => {
    const bad: string[] = [];
    for (const { a, r } of all) {
      const ps = poses(a);
      if (!ps.has(r.from)) bad.push(`${r.id}: from ${r.from} missing`);
      if (!ps.has(r.to)) bad.push(`${r.id}: to ${r.to} missing`);
      if (r.from === r.to) bad.push(`${r.id}: joins a part to itself`);
    }
    expect(bad).toEqual([]);
  });

  it("ends every cable, hose and pipe on the parts it joins (no wire ends in space)", () => {
    const tol = 0.03;
    const bad: string[] = [];
    for (const { a, r } of all) {
      expect(r.ends, r.id).not.toBeNull();
      const ps = poses(a);
      const [start, end] = r.ends!;
      const df = distanceToBox(start, subtreeBounds(ps, r.from));
      const dt = distanceToBox(end, subtreeBounds(ps, r.to));
      if (df > tol) bad.push(`${r.id}: start ${df.toFixed(3)} m from ${r.from}`);
      if (dt > tol) bad.push(`${r.id}: end ${dt.toFixed(3)} m from ${r.to}`);
    }
    expect(bad).toEqual([]);
  });
});

describe("Hardware library", () => {
  it("keeps standard series monotonic (bigger thread, bigger head; bigger DN, bigger flange)", () => {
    const t = Object.values(FASTENER);
    for (let i = 1; i < t.length; i++) expect(t[i].s).toBeGreaterThan(t[i - 1].s);
    const f = Object.entries(PN16).sort((x, y) => +x[0] - +y[0]).map(([, v]) => v);
    for (let i = 1; i < f.length; i++) {
      expect(f[i].D).toBeGreaterThan(f[i - 1].D);
      expect(f[i].K).toBeLessThan(f[i].D);
      expect(f[i].od).toBeLessThan(f[i].K);
    }
  });

  it("stands a foot-mounted motor on its mounting face", () => {
    const m = motor("T.M", "Test motor", 0.3, 0.5);
    const ps = poses({ id: "t", system: "t", name: "t", root: m, view: { target: [0, 0, 0], distance: 1, az: 0, el: 0 }, notes: [] });
    const feet = subtreeBounds(ps, "T.M.FEET");
    expect(feet.min.y).toBeCloseTo(-motorShaftHeight(0.3), 6);
    // The webs reach into the frame: the feet are attached, not floating.
    const frame = subtreeBounds(ps, "T.M.FRAME");
    expect(subtreeBounds(ps, "T.M.WEBS").max.y).toBeGreaterThan(frame.min.y);
  });
});
