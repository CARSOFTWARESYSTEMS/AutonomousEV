// The research workspace hierarchy: every system and part is addressable, deep links resolve, and
// every scene's "Inspect in the Research Lab" subject opens a real node.
import { describe, expect, it } from "vitest";
import { ASSEMBLIES, PLACEMENTS, walk } from "@/data/mission-antariksh/assemblies";
import { SYSTEMS } from "@/data/mission-antariksh/systems";
import { SCENES } from "@/components/mission-antariksh/landing/cinematic";
import { ancestry, buildTree, resolveSelect, searchTree, selectParam } from "./workspaceTree";

const tree = buildTree();

describe("research workspace hierarchy", () => {
  it("puts every system under its category, A to F", () => {
    for (const s of SYSTEMS) {
      const n = tree.byKey.get(`sys:${s.slug}`);
      expect(n, s.slug).toBeDefined();
      expect(n!.parent).toBe(`cat:${s.category}`);
    }
    expect(tree.root.children.map((c) => c.tag)).toEqual(["A", "B", "C", "D", "E", "F"]);
  });

  it("reaches every part of every placed assembly, once", () => {
    for (const p of PLACEMENTS) {
      const a = ASSEMBLIES.find((x) => x.id === p.assembly)!;
      walk(a.root, (node, depth) => {
        if (depth === 0) return;
        expect(tree.keyOfPart.get(node.id), `${a.id} ${node.id}`).toBe(`part:${node.id}`);
      });
    }
    const keys = [...tree.byKey.keys()];
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("resolves ?select= for parts, systems and categories, and writes the same value back", () => {
    for (const v of ["DAH.HATCH.DOOR", "ARM.EE.FTS", "bharat-arm", "SsET", "CRF.FLOOR"]) {
      const key = resolveSelect(tree, v);
      expect(key, v).not.toBeNull();
      expect(selectParam(tree.byKey.get(key!)!)).toBe(v);
    }
    expect(resolveSelect(tree, "no-such-part")).toBeNull();
    expect(resolveSelect(tree, null)).toBeNull();
  });

  it("opens every scene's lab subject as a selectable, placed node", () => {
    for (const s of SCENES) {
      if (!s.callout.subject) continue;
      const key = resolveSelect(tree, s.callout.subject);
      expect(key, s.id).not.toBeNull();
      expect(tree.byKey.get(key!)!.placed, s.id).toBe(true);
    }
  });

  it("gives every node a path from the root and finds parts by name", () => {
    expect(ancestry(tree, "part:DAH.HATCH.DOOR")).toEqual(["root", "cat:SsET", "sys:docking-adaptors-and-hatches", "part:DAH.HATCH", "part:DAH.HATCH.DOOR"]);
    expect(searchTree(tree, "force/torque").some((n) => n.partId === "ARM.EE.FTS")).toBe(true);
  });
});
