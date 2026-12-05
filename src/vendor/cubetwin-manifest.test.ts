// The vendored CubeTwin snapshot must match its manifest byte for byte: any
// manual edit to src/vendor/cubetwin or public/cubetwin fails this test.
// Regenerate with `node scripts/sync-to-autonomousev.mjs` in CubeSatDigitalTwin.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, test } from "vitest";

const root = join(import.meta.dirname, "..", "..");
const manifest = JSON.parse(readFileSync(join(root, "src/vendor/cubetwin/MANIFEST.json"), "utf8")) as {
  treeDigestSha256: string; workingTree: string; baseCommit: string; files: { path: string; sha256: string }[];
};
const sha = (b: Buffer | string) => createHash("sha256").update(b).digest("hex");

describe("vendored CubeTwin snapshot", () => {
  test("every file matches its recorded SHA-256", () => {
    for (const f of manifest.files) {
      expect(existsSync(join(root, f.path)), f.path).toBe(true);
      expect(sha(readFileSync(join(root, f.path))), f.path).toBe(f.sha256);
    }
  });
  test("no unlisted files were added", () => {
    const listed = new Set(manifest.files.map((f) => f.path));
    const found: string[] = [];
    const walk = (d: string) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else found.push(relative(root, p)); } };
    walk(join(root, "src/vendor/cubetwin"));
    walk(join(root, "public/cubetwin"));
    expect(found.filter((p) => !p.endsWith("MANIFEST.json") && !listed.has(p))).toEqual([]);
  });
  test("the tree digest matches the file list", () => {
    expect(sha(manifest.files.map((f) => `${f.path}\0${f.sha256}\n`).join(""))).toBe(manifest.treeDigestSha256);
  });
  test("an uncommitted snapshot is described as such", () => {
    expect(["clean", "dirty"]).toContain(manifest.workingTree);
    expect(manifest.baseCommit).toMatch(/^[0-9a-f]{40}$/);
  });
});
