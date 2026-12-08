// Human-readable model dimensions of a part's shape, for inspectors ("(model)": the drawn size,
// not an official dimension).
import type { PartNode } from "./types";

export function shapeDims(p: PartNode): string | null {
  const s = p.shape;
  if (!s) return null;
  const m = (v: number) => (v >= 1 ? `${v.toFixed(2)} m` : `${(v * 1000).toFixed(0)} mm`);
  switch (s.kind) {
    case "box":
      return `${m(s.size[0])} × ${m(s.size[1])} × ${m(s.size[2])} (model)`;
    case "cyl":
      return `Ø ${m(2 * s.r)}${s.rTop !== undefined && s.rTop !== s.r ? ` → Ø ${m(2 * s.rTop)}` : ""} × ${m(s.h)} (model)`;
    case "sphere":
      return `Ø ${m(2 * s.r)} (model)`;
    case "torus":
      return `Ø ${m(2 * s.R)}, section Ø ${m(2 * s.r)} (model)`;
    case "rbox":
      return `${m(s.size[0])} × ${m(s.size[1])} × ${m(s.size[2])}, edge radius ${m(s.r)} (model)`;
    case "extrude": {
      const xs = s.profile.map(([x]) => x);
      const ys = s.profile.map(([, y]) => y);
      return `Section ${m(Math.max(...xs) - Math.min(...xs))} × ${m(Math.max(...ys) - Math.min(...ys))}, length ${m(s.depth)} (model)`;
    }
    case "lathe": {
      const rs = s.profile.map(([r]) => r);
      const ys = s.profile.map(([, y]) => y);
      return `Ø ${m(2 * Math.max(...rs))} × ${m(Math.max(...ys) - Math.min(...ys))} (model)`;
    }
    default:
      return "Modelled shape";
  }
}
