// The research workspace's component hierarchy: Facility → category (A CRF, B AIM, C SI, D SsET,
// then the groupings E and F) → system → assembly → sub-assembly → part. Pure data, built once from
// the registries; the 3D view, the tree, the inspector and the `?select=` link all address nodes
// through it.
import { ASSEMBLIES, PLACEMENTS, pathTo, type Assembly, type PartNode } from "@/data/mission-antariksh/assemblies";
import { SYSTEMS } from "@/data/mission-antariksh/systems";
import { CATEGORY, type Category } from "@/data/mission-antariksh/types";

export type TreeKind = "root" | "category" | "system" | "part";

export interface TreeNode {
  /** "root", "cat:CRF", "sys:<slug>" or "part:<part ID>". */
  key: string;
  kind: TreeKind;
  label: string;
  /** EoI ID, category letter or an instance count. */
  tag?: string;
  /** The part (or assembly root) the 3D view selects and frames for this node. */
  partId?: string;
  /** Owning system slug (systems and parts). */
  system?: string;
  category?: Category;
  /** The part is drawn in the facility overview (false: shown only on its project page). */
  placed?: boolean;
  internal?: boolean;
  /** For a system whose assembly is owned by another system: that assembly's name. */
  shared?: string;
  parent: string | null;
  children: TreeNode[];
}

export interface WorkspaceTree {
  root: TreeNode;
  byKey: ReadonlyMap<string, TreeNode>;
  /** Part ID → node key. */
  keyOfPart: ReadonlyMap<string, string>;
  /** Number of nodes, and of physical parts counting instances. */
  nodes: number;
}

export const CATEGORY_ORDER: Category[] = ["CRF", "AIM", "SI", "SsET", "CORE", "OPS"];

const placedIds = new Set(PLACEMENTS.map((p) => p.assembly));

export function buildTree(): WorkspaceTree {
  const byKey = new Map<string, TreeNode>();
  const keyOfPart = new Map<string, string>();
  const add = (n: TreeNode) => {
    byKey.set(n.key, n);
    return n;
  };

  const partNode = (p: PartNode, a: Assembly, system: string, parent: string, placed: boolean, inInternal: boolean): TreeNode | null => {
    const key = `part:${p.id}`;
    if (byKey.has(key)) return null; // a part ID appears once in the hierarchy
    const internal = inInternal || !!p.internal;
    const n = add({ key, kind: "part", label: p.name, tag: p.instances && p.instances.length > 1 ? `×${p.instances.length}` : undefined, partId: p.id, system, placed, internal, parent, children: [] });
    keyOfPart.set(p.id, key);
    for (const c of p.children ?? []) {
      const k = partNode(c, a, system, key, placed, internal);
      if (k) n.children.push(k);
    }
    return n;
  };

  const root = add({ key: "root", kind: "root", label: "Mission ANTARIKSH facility", parent: null, children: [] });
  for (const c of CATEGORY_ORDER) {
    const cat = add({ key: `cat:${c}`, kind: "category", label: CATEGORY[c].name, tag: CATEGORY[c].letter, category: c, parent: "root", children: [] });
    root.children.push(cat);
    for (const s of SYSTEMS.filter((x) => x.category === c)) {
      const a = s.assembly ? ASSEMBLIES.find((x) => x.id === s.assembly) : undefined;
      const placed = !!a && (a.id === "facility" || placedIds.has(a.id));
      const owner = !!a && a.system === s.slug;
      const sys = add({
        key: `sys:${s.slug}`,
        kind: "system",
        label: s.name,
        tag: s.eoiId ?? CATEGORY[c].letter,
        system: s.slug,
        category: c,
        // The whole facility is never drawn as "selected": selecting the CRF frames the overview.
        partId: a && a.id !== "facility" ? a.root.id : undefined,
        placed,
        shared: a && !owner ? a.name : undefined,
        parent: cat.key,
        children: [],
      });
      cat.children.push(sys);
      if (a && owner) {
        if (a.id !== "facility") keyOfPart.set(a.root.id, sys.key);
        for (const p of a.root.children ?? []) {
          const k = partNode(p, a, s.slug, sys.key, placed, false);
          if (k) sys.children.push(k);
        }
      }
    }
  }
  return { root, byKey, keyOfPart, nodes: byKey.size };
}

/** Keys from the root down to (and including) `key`. */
export function ancestry(tree: WorkspaceTree, key: string): string[] {
  const out: string[] = [];
  for (let k: string | null = key; k; k = tree.byKey.get(k)?.parent ?? null) out.unshift(k);
  return out;
}

/** Resolves a `?select=` value: a part ID, a system slug, a category code or "root". */
export function resolveSelect(tree: WorkspaceTree, value: string | null | undefined): string | null {
  if (!value) return null;
  const v = value.trim();
  if (tree.keyOfPart.has(v)) return tree.keyOfPart.get(v)!;
  if (tree.byKey.has(`sys:${v}`)) return `sys:${v}`;
  if (tree.byKey.has(`cat:${v}`)) return `cat:${v}`;
  if (tree.byKey.has(v)) return v;
  return null;
}

/** The value written back to `?select=` for a node key. */
export function selectParam(node: TreeNode): string | null {
  if (node.kind === "root") return null;
  if (node.kind === "part") return node.partId ?? null;
  if (node.kind === "system") return node.system ?? null;
  return node.category ?? null;
}

/** Up to `limit` nodes whose name, tag or ID contains the query (case-insensitive). */
export function searchTree(tree: WorkspaceTree, query: string, limit = 60): TreeNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const out: TreeNode[] = [];
  for (const n of tree.byKey.values()) {
    if (n.kind === "root") continue;
    if (n.label.toLowerCase().includes(q) || n.tag?.toLowerCase().includes(q) || n.partId?.toLowerCase().includes(q)) out.push(n);
    if (out.length >= limit) break;
  }
  return out;
}

/** The part path inside its assembly (for breadcrumbs), or null for non-part nodes. */
export function partPath(a: Assembly, id: string): PartNode[] | null {
  return pathTo(a.root, id);
}
