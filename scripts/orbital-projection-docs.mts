// Regenerates the data-driven documents in docs/orbital-projection/ from the same content the page shows:
// traceability.md (EoI requirements), references-and-provenance.md (reference registry and assets),
// hardware-registry.md (assemblies A–I and connectivity) and experiments.md.
// Run: node --experimental-strip-types scripts/orbital-projection-docs.mts
import { writeFileSync } from "node:fs";
import { register } from "node:module";

register(
  "data:text/javascript," +
    encodeURIComponent(`
import { pathToFileURL } from "node:url";
import { existsSync } from "node:fs";
const root = ${JSON.stringify(new URL("../src/", import.meta.url).pathname)};
export async function resolve(spec, ctx, next) {
  if (spec.startsWith("@/")) {
    const base = root + spec.slice(2);
    for (const ext of [".ts", ".tsx", "/index.ts"]) if (existsSync(base + ext)) return next(pathToFileURL(base + ext).href, ctx);
  }
  if ((spec.startsWith("./") || spec.startsWith("../")) && !/\\.[a-z]+$/.test(spec)) {
    const u = new URL(spec, ctx.parentURL);
    for (const ext of [".ts", ".tsx", "/index.ts"]) if (existsSync(u.pathname + ext)) return next(pathToFileURL(u.pathname + ext).href, ctx);
  }
  return next(spec, ctx);
}`),
  import.meta.url,
);

const { EOI_TEXT, REQUIREMENTS, EXPERIMENTS, VERIFICATION, LIMITATIONS } = await import("../src/lib/orbital-projection/content/assurance.ts");
const { REFERENCES } = await import("../src/lib/orbital-projection/content/references.ts");
const { ASSEMBLIES, COMPONENTS, SPEC_CLASS, PROVENANCE } = await import("../src/lib/orbital-projection/hardware/registry.ts");
const { NODES, EDGES, FAULT_PRESETS } = await import("../src/lib/orbital-projection/hardware/connectivity.ts");

const dir = new URL("../docs/orbital-projection/", import.meta.url).pathname;
const esc = (s: unknown) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
const today = new Date().toISOString().slice(0, 10);
// Findings from reviewing the screenshots of the QA runs (16 Dec 2026) and what was changed.
const REVIEW: string[] = [
  "Scene 1 opened on Earth's night side (globe shots used fixed inertial angles): globe azimuth and elevation are now measured from the subsolar point, so the opening view is lit on any date.",
  "Scenes 15 and 25 showed a blank grey frame: their facility cameras sat outside the hall's east wall. Moved inside.",
  "Scene 28 was black (a forward window during eclipse): now the nadir window in the daylight scenario.",
  "Scene 12's four live viewport previews were black: the panel's own opaque background covered the canvas beneath. The panel is now split around clear windows.",
  "Window views (scene 11 and the forward/aft previews) showed the hull skin, a stray vertical line and a dark band: the director's window camera did not clip the hull between the eye and the pane, and the shadow-cylinder and orbit overlays from earlier teaching scenes stayed visible in every view. Both fixed.",
  "Scene 16's exploded projector was cropped at the frame edges: the camera was pulled back.",
  "At 1440 × 900 the instrument panel could run 12 px under the scene card: on wide screens the card is now centred between the scene list and the instrument column.",
  "Scene 4's nadir window showed flat grey instead of Earth: the window well is an open tube and was drawn one-sided, so from inside the cabin its inner face was culled and the cabin wall beyond showed through. The well is now double-sided, and the camera sits above the 0.6 m-deep well looking down its axis — from the old oblique position the bottom of the well (and Earth) could not be seen at all.",
  "Phone, scene 12: the instrument column (hidden below 960 px) came back because the new clear-panel rule overrode it, covering the scene card and shifting the layout. Fixed by rule order.",
  "Phones narrower than about 390 px: the Guided/Free switch was pushed off the right edge by the 30-scene timeline. The timeline now takes its own row on phones. The audit now also reports any control past the screen edge.",
  "Phones: the closed scene list slid off-screen but its \"Hide\" button stayed in the keyboard tab order inside an aria-hidden panel. The closed list is now inert and hidden after its slide-out, and closing it hands focus to the button that reopens it.",
  "The QA script's panel-overlap audit never compared different panels (it read the CSS-module hash as the panel name), so the first run's \"no overlaps\" was not evidence. Fixed before the recorded run.",
];
// Profiling done interactively before the recorded run; kept for context, not as measurements of this build.
const PROFILING: string[] = [
  "The display client at 2880 × 1800 was slow; disabling parts of the atmosphere shader showed the per-sample sun transmittance in the ray march dominated. It was replaced by a 256 × 96 optical-depth table (checked against the analytic functions within 0.0052) and the march now takes fewer steps on short paths.",
  "Repeated measurements after the change varied widely from run to run on the same machine, so no speed-up figure is claimed.",
];
const head = (title: string, src: string) =>
  `# ${title}\n\nGenerated ${today} from \`${src}\` by \`scripts/orbital-projection-docs.mts\`. ${src.includes("evidence") ? "Re-run the browser QA and this script to refresh it." : "The page shows the same data."}\n\n`;

// ── traceability
{
  let md = head("EoI requirements traceability", "src/lib/orbital-projection/content/assurance.ts");
  md += `SsET 13, HSFC EoI No. 02/2026-27, page 35:\n\n> ${EOI_TEXT}\n\n`;
  md += "Status vocabulary: *Demonstrated in software (POC)* — working in the browser simulator; *Partially demonstrated*; *Not started*. **No requirement is marked validated**: validation needs the facility hardware and HSFC acceptance.\n\n";
  md += "| Id | Requirement | Status | Demonstration | Tests |\n|---|---|---|---|---|\n";
  for (const r of REQUIREMENTS) md += `| ${r.id} | ${esc(r.title)} | ${r.status} | ${esc(r.demo)} | ${esc(r.tests.join(", "))} |\n`;
  for (const r of REQUIREMENTS) {
    md += `\n## ${r.id} — ${r.title}\n\n**Status:** ${r.status}\n\n**Evidence**\n\n${r.evidence.map((e: string) => `- ${e}`).join("\n")}\n\n`;
    md += `**Software modules:** ${r.modules.map((m: string) => `\`${m}\``).join(", ")}\n\n`;
    md += `**Scenario:** ${r.scenario}\n\n**Verification procedure:** ${r.procedure}\n\n`;
    md += `**Automated tests:** ${r.tests.map((t: string) => VERIFICATION.find((v: { id: string }) => v.id === t)?.title ?? t).join("; ")}\n\n`;
    md += `**Limitations:** ${r.limitations}\n\n**RFP dependencies:** ${r.rfp}\n`;
  }
  md += `\n## Documented limitations\n\n${LIMITATIONS.map((l: string) => `- ${l}`).join("\n")}\n`;
  writeFileSync(dir + "traceability.md", md);
}

// ── references and provenance
{
  let md = head("References and asset provenance", "src/lib/orbital-projection/content/references.ts");
  md += "Status records what was actually done with each source: *read*, *search summary* (facts taken from a search result or summary, not the full document), *cited, not read*, or *used as dataset*. No organisation listed has reviewed or endorsed this work.\n\n";
  md += "| Id | Source | Used for | Values taken | Licence | Status |\n|---|---|---|---|---|---|\n";
  for (const r of REFERENCES) md += `| ${r.id} | ${esc(r.title)}${r.url.startsWith("http") ? ` — <${r.url}>` : ` (${esc(r.url)})`} | ${esc(r.subsystem)} | ${esc(r.specs)} | ${esc(r.licence)} | ${r.status} |\n`;
  md += `\n## Assets shipped with the page\n\n| File | Origin | Licence and credit |\n|---|---|---|\n`;
  md += "| `public/space/human-spaceflight/orbital-projection/earth/earth-day-viirs-2k.webp`, `-4k.webp` | NASA GIBS, VIIRS NOAA-20 corrected reflectance (R-BM), reprojected and encoded for this page | NASA imagery, free to use with credit; no endorsement |\n";
  md += "| `…/earth-region-viirs-2k.webp`, `-4k.webp` | Same VIIRS source, regional crop 50–95° E, 5° S–40° N | As above |\n";
  md += "| `…/earth-night-2k.webp`, `…/earth-region-night.webp` | NASA Earth Observatory Black Marble 2016, 3 km (R-BLACK); global and the same regional crop | NASA imagery, credit NASA Earth Observatory |\n";
  md += "\nEverything else — station, interior, facility, hardware assemblies, materials, star field — is procedural geometry and shaders written for this page. No third-party 3D models, textures or fonts beyond the site's existing fonts are used.\n";
  md += `\n## Specification classes\n\n${Object.entries(SPEC_CLASS).map(([k, v]) => `- **${k}** — ${esc(v)}`).join("\n")}\n`;
  writeFileSync(dir + "references-and-provenance.md", md);
}

// ── hardware registry and connectivity
{
  let md = head("Hardware registry and connectivity", "src/lib/orbital-projection/hardware/");
  md += `Representative equipment classes for a terrestrial analogue facility, not selected products. ${PROVENANCE} Every specification carries a class: ${Object.values(SPEC_CLASS).join(", ")}.\n\n`;
  for (const a of ASSEMBLIES) {
    const parts = COMPONENTS.filter((c: { assembly: string }) => c.assembly === a.id);
    md += `## ${a.letter} — ${a.name} (\`${a.id}\`)\n\n${esc(a.summary)}\n\n| Id | Component | Specifications |\n|---|---|---|\n`;
    for (const c of parts) md += `| ${c.id} | ${esc(c.name)} | ${esc((c.specs ?? []).map((s: { label: string; value: string; cls: string }) => `${s.label}: ${s.value} [${s.cls}]`).join("; "))} |\n`;
    md += "\n";
  }
  md += `## Connectivity\n\n${NODES.length} nodes, ${EDGES.length} connections. *Planned* connections (frame lock) are not part of the tested POC.\n\n| Id | From | To | Kind | Connector · medium | Length | Notes |\n|---|---|---|---|---|---|---|\n`;
  for (const e of EDGES) md += `| ${e.id} | ${esc(e.from)}:${esc(e.fromPort)} | ${esc(e.to)}:${esc(e.toPort)} | ${e.kind} | ${esc(e.connector)} · ${esc(e.medium)} | ${e.lengthM} m | ${esc([e.note, e.planned ? "planned" : ""].filter(Boolean).join(" · "))} |\n`;
  md += `\n## Fault presets\n\n${FAULT_PRESETS.map((f: { label: string; detail: string }) => `- **${f.label}** — ${esc(f.detail)}`).join("\n")}\n`;
  writeFileSync(dir + "hardware-registry.md", md);
}

// ── experiments
{
  let md = head("Experiments", "src/lib/orbital-projection/content/assurance.ts");
  md += "Each experiment is a configuration of the working engine, optics and connectivity code (Engineering → Experiments → Run).\n\n| No | Experiment | What | Changes | Logic |\n|---|---|---|---|---|\n";
  for (const x of EXPERIMENTS) md += `| ${x.no} | ${esc(x.title)} | ${esc(x.what)} | ${esc(x.changes)} | ${esc(x.logic)} |\n`;
  writeFileSync(dir + "experiments.md", md);
}

// ── evidence-driven reports: only what the recorded runs contain, nothing typed in by hand
const { readFileSync, existsSync } = await import("node:fs");
const ev = dir + "evidence/";
const unit = existsSync(ev + "test-results.json") ? JSON.parse(readFileSync(ev + "test-results.json", "utf8")) : null;
const e2e = existsSync(ev + "e2e-results.json") ? JSON.parse(readFileSync(ev + "e2e-results.json", "utf8")) : null;
const sceneSrc = readFileSync(new URL("../src/components/orbital-projection/experience/scenes.ts", import.meta.url), "utf8");
const TITLES = new Map([...sceneSrc.matchAll(/id: "([a-z0-9-]+)", act: \d+, chapter: \d+, title: "([^"]+)"/g)].map((m) => [m[1], m[2]]));
const VP: Record<string, string> = { desktop: "Desktop 1440 × 900 (DPR 2)", laptop: "Laptop 1280 × 800 (DPR 2)", phone: "Phone 390 × 844 (DPR 3, touch)" };
const med = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : NaN; };
const runLine = e2e ? `Browser run ${e2e.startedUtc} → ${e2e.finishedUtc}, ${e2e.environment?.userAgent?.match(/HeadlessChrome\/[\d.]+/)?.[0] ?? "Chromium"}, GPU \`${e2e.environment?.gpu}\`, against a production build (\`next start\`).` : "No browser run recorded.";

if (unit && e2e) {
  // verification-and-validation.md
  let md = head("Verification and validation", "docs/orbital-projection/evidence/*.json");
  md += "Verification here means: the software does what the model and the interfaces say, checked by automated tests and recorded browser runs. **Validation** — showing the system is fit for HSFC crew training — has **not** been performed and needs the facility hardware, HSFC acceptance criteria and comparison with flight imagery or trusted simulators.\n\n";
  md += `## Unit and functional tests (Vitest)\n\nRecorded in \`evidence/test-results.json\`: **${unit.numPassedTests} of ${unit.numTotalTests} passed**, ${unit.numFailedTests} failed, in ${unit.testResults.length} files.\n\n`;
  for (const f of unit.testResults) {
    md += `### \`${f.name.replace(/^.*?(src\/)/, "$1")}\`\n\n| Test | Result |\n|---|---|\n`;
    for (const a of f.assertionResults) md += `| ${esc([...a.ancestorTitles, a.title].join(" › "))} | ${a.status} |\n`;
    md += "\n";
  }
  md += `## Browser acceptance (Playwright)\n\n${runLine}\n\n**${e2e.summary.pass} of ${e2e.summary.pass + e2e.summary.fail} checks passed**; ${e2e.summary.pageErrors} page errors.\n\n| Check | Result | Duration |\n|---|---|---|\n`;
  for (const t of e2e.tests) md += `| ${esc(t.name)} | ${t.status}${t.error ? ` — ${esc(String(t.error).slice(0, 160))}` : ""} | ${(t.ms / 1000).toFixed(1)} s |\n`;
  const a = e2e.audits;
  const bad = a.filter((x: { clipped: string[]; overlaps: string[]; overflowX: boolean }) => x.clipped.length || x.overlaps.length || x.overflowX);
  md += `\nLayout audits: ${a.length} screens checked for clipped text, controls past the screen edge, overlapping floating panels and horizontal overflow; ${bad.length} with findings.\n`;
  for (const b of bad) md += `- ${esc(b.where)}: ${esc(JSON.stringify({ clipped: b.clipped, overlaps: b.overlaps, overflowX: b.overflowX }))}\n`;
  const sy = e2e.sync ?? {};
  md += "\n## Synchronisation measurements (this run, one machine)\n\n";
  if (sy.faultNetRn3) md += `- **Fault \"Unplug RN-3 network\"** (in-page wall clients): STALE after ${sy.faultNetRn3.msToStale} ms, LOST after ${sy.faultNetRn3.msToLost} ms (thresholds 1000 / 4000 ms, sampled every 100 ms), recovered ${sy.faultNetRn3.msToRecover} ms after restore; unaffected client stayed \"${sy.faultNetRn3.unaffected}\".\n`;
  const bc = sy.broadcastClient;
  if (bc) {
    const al = bc.alignmentMs;
    md += `- **Display window over BroadcastChannel:** joined ${bc.joinMs} ms after opening; MET difference ${al ? `${al.min} to ${al.max} ms over ${al.samples} heartbeats (zero in steady state by construction: host and client extrapolate the same stamped state)` : "not measured"}; clock offset ${med(bc.offsetMs.filter((x: number | null) => x !== null))} ms and RTT ${med(bc.rttMs.filter((x: number | null) => x !== null))} ms (medians), so the clock is known to ±${(med(bc.rttMs.filter((x: number | null) => x !== null)) / 2).toFixed(2)} ms; state updates ${med(bc.updateHz)} Hz; client frame rate ${med(bc.clientFps)} fps (median, includes start-up); with an emulated 300 ms one-way delay the state age read ${bc.stateAgeWithEmulated300msDelayMs} ms; after an emulated link-down it recovered ${bc.recoverAfterLinkDownMs} ms after the link came back; window close reported to the host: ${bc.closedOnWindowClose}.\n`;
  }
  const rc = sy.relayClient;
  if (rc) {
    const st = (rc.steady ?? []) as { hz: number; rttMs: number | null; offsetMs: number | null; stateAgeMs: number; fps: number; link: string }[];
    const m = (k: "hz" | "rttMs" | "offsetMs" | "stateAgeMs" | "fps") => med(st.map((x) => x[k]).filter((x): x is number => x !== null && x !== undefined));
    md += `- **Display in a separate browser context through the WebSocket relay:** joined ${rc.joinMs} ms after opening; host sees transport ${rc.transport}, link ${rc.link}. Steady state (${st.length} samples 0.5 s apart, after 3 s), medians: ${m("hz")} Hz state updates, RTT ${m("rttMs")} ms, clock offset ${m("offsetMs")} ms, state age ${m("stateAgeMs")} ms, ${m("fps")} fps; links ${[...new Set(st.map((x) => x.link))].join(", ")}. Relay health at the end: ${esc(JSON.stringify(rc.relay))}. ${rc.note}\n`;
  }
  md += "\nAll of these are browser processes on one Apple M1 computer. They say nothing about LAN latency, display latency or frame presentation; hardware frame-lock was not tested.\n";
  md += `\n## Verification map\n\n| Group | File | Covers |\n|---|---|---|\n${VERIFICATION.map((v: { id: string; file: string; covers: string }) => `| ${v.id} | \`${v.file}\` | ${esc(v.covers)} |`).join("\n")}\n`;
  md += "\nAlso: `src/components/orbital-projection/three/env/transmittance.test.ts` (atmosphere optical-depth table against the analytic functions).\n";
  md += `\n## What validation still needs\n\n- HSFC acceptance criteria and the RFP's display, projector, render-node and facility specifications.\n- Measured luminance, contrast, colour and uniformity on the selected displays and EVA screen (calibration camera, photometer).\n- Frame-lock and PTP timing on the selected GPUs and network, measured with photodiodes or a high-speed camera.\n- End-to-end latency from Mission Control to photons on each display.\n- Comparison of rendered views with flight imagery for given times, attitudes and orbits.\n- Crew and instructor evaluation in the mock-up.\n\n## Documented limitations\n\n${LIMITATIONS.map((l: string) => `- ${l}`).join("\n")}\n`;
  writeFileSync(dir + "verification-and-validation.md", md);

  // visual-qa-report.md
  let vq = head("Visual QA report", "docs/orbital-projection/evidence/e2e-results.json");
  vq += `${runLine}\n\nEvery scene was opened in Free mode with **Next scene**, held 2.8 s, checked against its title, audited and photographed. The contact sheets below are made from those screenshots, unedited.\n\n`;
  for (const [vp, rows] of Object.entries(e2e.scenes as Record<string, { scene: number; id: string; fps: number; calls: number }[]>)) {
    vq += `## ${VP[vp] ?? vp}\n\n![${vp} contact sheet](evidence/visual-qa-scenes-${vp}.jpg)\n\n| # | Scene | Layout audit | Frame rate | Draw calls |\n|---|---|---|---|---|\n`;
    for (const r of rows) {
      const au = a.find((x: { where: string }) => x.where === `${vp} scene ${r.scene}`);
      const ok = au ? (au.clipped.length || au.overlaps.length || au.overflowX ? esc(JSON.stringify({ clipped: au.clipped, overlaps: au.overlaps, overflowX: au.overflowX })) : "clean") : "—";
      vq += `| ${r.scene} | ${esc(TITLES.get(r.id) ?? r.id)} | ${ok} | ${r.fps} fps | ${r.calls} |\n`;
    }
    vq += "\n";
  }
  vq += `## Other screens\n\n${["desktop-opening", "desktop-demo-01", "desktop-eng-hardware-tools", "desktop-eng-connectivity", "desktop-eng-optics-lab", "desktop-operate-quad", "desktop-operate-fault-net-rn3", "desktop-display-client-zenith", "phone-opening", "phone-operate", "tablet-opening", "tablet-scene-12", "tablet-engineering", "tablet-operate"].map((f) => `- [${f}](evidence/screens/${f}.jpg)`).join("\n")}\n`;
  vq += `\n## Review findings and fixes\n\n${REVIEW.map((r) => `- ${r}`).join("\n")}\n`;
  writeFileSync(dir + "visual-qa-report.md", vq);

  // performance-report.md
  let pf = head("Measured performance", "docs/orbital-projection/evidence/e2e-results.json");
  pf += `${runLine}\n\nThese are the renderer's own counters read in the page during the visual QA run: **frame rate** is requestAnimationFrame frames drawn in the last second (the headless browser presents at up to 60 Hz); **CPU frame time** is the main-thread time to issue one frame's draw commands, smoothed — not GPU time; **draw calls** are the WebGL calls of the last frame. One device only; they are not facility hardware figures and not a claim for any other machine.\n\n| Size | Pixels drawn | Frame rate min / median / max | CPU frame time median (max) | Draw calls median (max) |\n|---|---|---|---|---|\n`;
  for (const [vp, rows] of Object.entries(e2e.scenes as Record<string, { fps: number; frameMs: number; calls: number; pixels: number }[]>)) {
    const f = rows.map((r) => r.fps), t = rows.map((r) => r.frameMs), c = rows.map((r) => r.calls), px = rows.map((r) => r.pixels);
    pf += `| ${VP[vp] ?? vp} | ${(med(px) / 1e6).toFixed(2)} Mpx | ${Math.min(...f)} / ${med(f)} / ${Math.max(...f)} fps | ${med(t).toFixed(2)} ms (${Math.max(...t).toFixed(2)}) | ${med(c)} (${Math.max(...c)}) |\n`;
  }
  pf += "\n### Per scene (desktop)\n\n| # | Scene | Frame rate | CPU frame time | Draw calls | Views |\n|---|---|---|---|---|---|\n";
  for (const r of e2e.scenes.desktop ?? []) pf += `| ${r.scene} | ${esc(TITLES.get(r.id) ?? r.id)} | ${r.fps} fps | ${r.frameMs} ms | ${r.calls} | ${r.views} |\n`;
  if (e2e.sync?.broadcastClient) pf += `\n### Display client window\n\nA zenith display window at 1440 × 900, DPR 2, beside the console: ${e2e.sync.broadcastClient.clientFps.join(", ")} fps over its first ${e2e.sync.broadcastClient.clientFps.length} half-second samples.\n`;
  pf += `\n### Earlier profiling (not from this run)\n\n${PROFILING.map((r) => `- ${r}`).join("\n")}\n`;
  writeFileSync(dir + "performance-report.md", pf);
  console.log("Wrote verification-and-validation.md, visual-qa-report.md, performance-report.md");
}

console.log("Wrote traceability.md, references-and-provenance.md, hardware-registry.md, experiments.md");
