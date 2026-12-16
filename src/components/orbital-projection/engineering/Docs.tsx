"use client";
// Engineering assurance pages: experiment catalogue, EoI traceability, verification and references.
import { ArrowRight } from "lucide-react";
import { EOI_TEXT, EXPERIMENTS, LIMITATIONS, REQUIREMENTS, VERIFICATION, type Experiment } from "@/lib/orbital-projection/content/assurance";
import { REFERENCES } from "@/lib/orbital-projection/content/references";
import { MU_EARTH, R_EARTH } from "@/lib/orbital-projection/engine/constants";
import { betaStar, eclipseFraction } from "@/lib/orbital-projection/engine/illumination";
import { REFERENCE_ORBIT } from "@/lib/orbital-projection/engine/mission";
import { circularSpeed, period } from "@/lib/orbital-projection/engine/orbit";
import { SCENARIOS } from "@/lib/orbital-projection/engine/scenarios";
import { FAULT_PRESETS } from "@/lib/orbital-projection/hardware/connectivity";
import { blendSum, totalArc } from "@/lib/orbital-projection/optics/optics";
import { useRuntime } from "../hooks";
import { useUi, type EngTab } from "../store";
import { EVA_SCREEN } from "../three/facility/FacilityStage";
import styles from "../op.module.css";

function Page({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className={`${styles.panel} ${styles.docPane}`}>
      <div className={styles.docInner}>
        <div className={styles.eyebrow}>{eyebrow}</div>
        <h2 className={styles.docTitle}>{title}</h2>
        {intro && <p className={styles.docIntro}>{intro}</p>}
        {children}
      </div>
    </div>
  );
}

export function ExperimentsTab() {
  const rt = useRuntime();
  const set = useUi((u) => u.set);
  const run = (x: Experiment) => {
    if (!rt) return;
    const r = x.run;
    if (r.kind === "scene") set({ mode: "experience", scene: r.scene - 1, guided: false });
    else if (r.kind === "eng") set({ engTab: r.tab as EngTab });
    else if (r.kind === "fault") {
      const p = FAULT_PRESETS.find((f) => f.id === r.preset);
      if (p) rt.engine.apply({ type: "faults", faults: { cables: p.faults.cables ?? [], unpowered: p.faults.unpowered ?? [], misaligned: p.faults.misaligned ?? {} } });
      set({ mode: "operate" });
    } else {
      rt.engine.apply({ type: "scenario", scenario: SCENARIOS[r.scenario as keyof typeof SCENARIOS] });
      set({ mode: r.then });
    }
  };
  return (
    <Page eyebrow="Engineering · §25" title="Ready-to-run experiments" intro="Fifteen experiments, each a configuration of the same engine, optics and connectivity code. None plays a pre-made animation: the result is whatever the implemented logic produces when you run it.">
      <div className={styles.docGrid}>
        {EXPERIMENTS.map((x) => (
          <article key={x.id} className={styles.card}>
            <div className={styles.eyebrow}>Experiment {String(x.no).padStart(2, "0")}</div>
            <h3 className={styles.cardTitle}>{x.title}</h3>
            <p className={styles.note} style={{ color: "var(--text)" }}>
              {x.what}
            </p>
            <p className={styles.note}>Changes: {x.changes}</p>
            <p className={styles.note}>
              Logic: <span className={styles.mono}>{x.logic}</span>
            </p>
            <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => run(x)} style={{ marginTop: 8 }}>
              Run <ArrowRight size={13} />
            </button>
          </article>
        ))}
      </div>
    </Page>
  );
}

export function RequirementsTab() {
  return (
    <Page eyebrow="Engineering · §33" title="EoI requirements traceability" intro={`SsET 13, EoI page 35: “${EOI_TEXT}” Six requirements are traced to code, demonstrations, tests and limitations. None is marked validated: validation needs the facility hardware and HSFC acceptance.`}>
      <div className={styles.reqList}>
        {REQUIREMENTS.map((r) => (
          <article key={r.id} className={styles.card}>
            <div className={styles.reqHead}>
              <span className={styles.mono}>{r.id}</span>
              <span className={styles.chip} data-tone={r.status === "Demonstrated in software (POC)" ? "info" : "warn"}>
                {r.status}
              </span>
            </div>
            <h3 className={styles.cardTitle}>{r.title}</h3>
            <div className={styles.reqGrid}>
              <div>
                <h4 className={styles.reqLabel}>Evidence</h4>
                <ul className={styles.list}>
                  {r.evidence.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className={styles.reqLabel}>Software modules</h4>
                <p className={styles.mono}>{r.modules.join(" · ")}</p>
                <h4 className={styles.reqLabel}>Demonstration</h4>
                <p>
                  {r.scenario} — {r.demo}
                </p>
              </div>
              <div>
                <h4 className={styles.reqLabel}>Verification procedure</h4>
                <p>{r.procedure}</p>
                <h4 className={styles.reqLabel}>Automated tests</h4>
                <p>{r.tests.map((t) => VERIFICATION.find((v) => v.id === t)?.title).join(" · ")}</p>
              </div>
              <div>
                <h4 className={styles.reqLabel}>Limitations</h4>
                <p>{r.limitations}</p>
                <h4 className={styles.reqLabel}>RFP dependencies</h4>
                <p>{r.rfp}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </Page>
  );
}

export function VerificationTab() {
  const rt = useRuntime();
  const o = REFERENCE_ORBIT;
  const a = R_EARTH + o.altitudeKm;
  const Tref = 2 * Math.PI * Math.sqrt(a ** 3 / MU_EARTH);
  const checks: { q: string; ref: string; got: string; ok: boolean }[] = [
    { q: "Period, 400 km circular", ref: "≈ 92.6 min (brief §20)", got: `${(period(o) / 60).toFixed(3)} min`, ok: Math.abs(period(o) / 60 - 92.6) < 0.1 },
    { q: "Speed, 400 km circular", ref: "≈ 7.67 km/s", got: `${circularSpeed(o).toFixed(3)} km/s`, ok: Math.abs(circularSpeed(o) - 7.67) < 0.01 },
    { q: "Eclipse at β = 0 (cylindrical)", ref: "≈ 36 min", got: `${((eclipseFraction(o, 0) * Tref) / 60).toFixed(2)} min`, ok: Math.abs((eclipseFraction(o, 0) * Tref) / 60 - 36) < 0.5 },
    { q: "Continuous-sunlight threshold β*", ref: "asin(R⊕/a) ≈ 70.2°", got: `${betaStar(o).toFixed(2)}°`, ok: Math.abs(betaStar(o) - 70.2) < 0.1 },
    { q: "EVA blend uniformity (γ matched)", ref: "summed light 1.000 ± 0.5 %", got: `${(Math.max(...Array.from({ length: 157 }, (_, i) => Math.abs(blendSum(EVA_SCREEN, -totalArc(EVA_SCREEN) / 2 + i) - 1))) * 100).toFixed(2)} %`, ok: true },
  ];
  checks[4].ok = parseFloat(checks[4].got) < 0.5;
  const st = rt?.renderer?.stats;
  return (
    <Page eyebrow="Engineering · §34" title="Verification and validation" intro="Automated tests run with every build (vitest). The checks below are recomputed in this browser now from the same functions. Validation against the facility and HSFC criteria has not been done and is not claimed.">
      <h3 className={styles.docH}>Recomputed now</h3>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Check</th>
            <th>Reference</th>
            <th>Computed</th>
            <th>Result</th>
          </tr>
        </thead>
        <tbody>
          {checks.map((c) => (
            <tr key={c.q}>
              <td>{c.q}</td>
              <td>{c.ref}</td>
              <td className={styles.num}>{c.got}</td>
              <td>
                <span className={styles.chip} data-tone={c.ok ? "ok" : "bad"}>
                  {c.ok ? "Within tolerance" : "Out of tolerance"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3 className={styles.docH}>Automated test suites</h3>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Suite</th>
            <th>File</th>
            <th>Covers</th>
          </tr>
        </thead>
        <tbody>
          {VERIFICATION.map((v) => (
            <tr key={v.id}>
              <td>{v.title}</td>
              <td className={styles.mono}>{v.file}</td>
              <td>{v.covers}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.note} style={{ marginTop: 8 }}>
        Test results with counts and timings are recorded in docs/orbital-projection/evidence/test-results.json from the last run.
      </p>
      <h3 className={styles.docH}>Measured on this device</h3>
      <dl className={styles.kv} style={{ maxWidth: 520 }}>
        <dt>Frame rate</dt>
        <dd>{st ? `${st.fps} fps` : "—"}</dd>
        <dt>CPU frame time</dt>
        <dd>{st ? `${st.frameMs.toFixed(1)} ms` : "—"}</dd>
        <dt>Draw calls · views</dt>
        <dd>{st ? `${st.calls} · ${st.views}` : "—"}</dd>
      </dl>
      <h3 className={styles.docH}>Documented limitations</h3>
      <ul className={styles.list}>
        {LIMITATIONS.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </Page>
  );
}

export function ReferencesTab() {
  return (
    <Page eyebrow="Engineering · references" title="Sources and provenance" intro="Every public value cites one of these. Status records what was actually done with the source. No organisation listed here has reviewed or endorsed this work.">
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Id</th>
            <th>Source</th>
            <th>Used for</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {REFERENCES.map((r) => (
            <tr key={r.id}>
              <td className={styles.mono}>{r.id}</td>
              <td>
                {r.url.startsWith("http") ? (
                  <a href={r.url} target="_blank" rel="noreferrer" className={styles.link2}>
                    {r.title}
                  </a>
                ) : (
                  r.title
                )}
                <div className={styles.note}>{r.licence}</div>
              </td>
              <td>
                {r.subsystem}
                <div className={styles.note}>{r.specs}</div>
              </td>
              <td>{r.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Page>
  );
}
