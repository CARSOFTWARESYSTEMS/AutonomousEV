// The EoI requirements and compliance explorer (brief §28): the eleven principal sections, the
// technical evaluation matrix with its minima, eligibility, response forms, dates and procedure.
// For requirements awareness only: bidder evidence is private and is never assessed here.
import { CLARIFICATIONS } from "@/data/mission-antariksh/clarifications";
import { REQUIREMENTS } from "@/data/mission-antariksh/requirements";
import { ELIGIBILITY, EOI_DATES, EVALUATION, EVAL_PASS, EVAL_SECTION_MINIMA_SUM, EVAL_TOTAL, FORMS, PROCUREMENT_STEPS } from "@/data/mission-antariksh/source";
import { Badge } from "./LabShell";
import styles from "./lab.module.css";

const SECTIONS = [
  { n: 1, title: "Introduction", pages: "9", prefix: "MA-INT-1" },
  { n: 2, title: "Objective", pages: "9–10", prefix: "MA-OBJ" },
  { n: 3, title: "Procedure for Finalizing Contract", pages: "11", prefix: "MA-PROC" },
  { n: 4, title: "Scope of Work", pages: "12–13", prefix: "MA-SOW" },
  { n: 5, title: "Transfer of Technology", pages: "13", prefix: "MA-TOT" },
  { n: 6, title: "Quantum of Work", pages: "13", prefix: "MA-QOW" },
  { n: 7, title: "Resources", pages: "13", prefix: "MA-RES" },
  { n: 8, title: "Responsibility", pages: "14–16", prefix: "MA-V8A|MA-H8B" },
  { n: 9, title: "Technical Evaluation Matrix", pages: "16–20", prefix: "MA-EVAL" },
  { n: 10, title: "Eligibility and Evaluation Criteria", pages: "21–22", prefix: "MA-ELIG|MA-EP" },
  { n: 11, title: "Response Forms", pages: "22–30", prefix: "MA-FORM" },
];

const fmtDate = (iso: string) => new Date(`${iso}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

export default function ComplianceExplorer() {
  const count = (prefix: string) => REQUIREMENTS.filter((r) => prefix.split("|").some((p) => r.id.startsWith(p))).length;
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div className={styles.notice} style={{ marginTop: 0 }}>
        <strong>For requirements awareness and honest readiness assessment only.</strong> This demonstrator does not claim to satisfy bidder eligibility. Experience, infrastructure and financial evidence belong to the bid and are kept private; nothing on this page assesses them.
      </div>

      <details className={styles.details} open>
        <summary>The eleven principal sections ({REQUIREMENTS.length} requirements captured across pages 1–35)</summary>
        <div className={styles.detailsBody}>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">§</th>
                  <th scope="col">Section</th>
                  <th scope="col">Pages</th>
                  <th scope="col">Requirements</th>
                </tr>
              </thead>
              <tbody>
                {SECTIONS.map((s) => (
                  <tr key={s.n}>
                    <td>{s.n}</td>
                    <td>{s.title}</td>
                    <td>{s.pages}</td>
                    <td>{count(s.prefix)}</td>
                  </tr>
                ))}
                <tr>
                  <td>App.</td>
                  <td>Appendix: CRF, AIM, SI, SsET (not listed in the EoI&apos;s contents)</td>
                  <td>31–35</td>
                  <td>{REQUIREMENTS.filter((r) => r.kind === "engineering").length}</td>
                </tr>
                <tr>
                  <td>1–6</td>
                  <td>Cover letter, information to furnish, completion rules, Table 1</td>
                  <td>1–6</td>
                  <td>{REQUIREMENTS.filter((r) => r.pages.some((p) => p <= 6)).length}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </details>

      <details className={styles.details} open>
        <summary>Technical evaluation matrix — {EVAL_TOTAL} marks</summary>
        <div className={styles.detailsBody}>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Criterion</th>
                  <th scope="col">Line</th>
                  <th scope="col">Marks</th>
                  <th scope="col">Scale (as written)</th>
                  <th scope="col">Evidence (bidder, private)</th>
                </tr>
              </thead>
              <tbody>
                {EVALUATION.flatMap((c) =>
                  c.lines.map((l, i) => (
                    <tr key={l.id}>
                      <td>{i === 0 ? `${c.number}. ${c.title} (${c.marks}; minimum ${c.minimum}; ${c.forms}; p${c.pages.join("–")})` : ""}</td>
                      <td style={{ fontFamily: "inherit", whiteSpace: "normal" }}>
                        {l.label}
                        {l.mandatory && <strong style={{ color: "#ffb454" }}> Mandatory.</strong>}
                      </td>
                      <td>{l.marks}</td>
                      <td>{l.scale.join("; ")}</td>
                      <td>{l.evidence}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
          <ul className={styles.list} style={{ marginTop: 12 }}>
            {EVALUATION.flatMap((c) => c.remarks.map((r) => <li key={`${c.id}${r}`}>{`${c.number}. ${r}`}</li>))}
            <li>
              Stated overall threshold: <strong>{EVAL_PASS} of {EVAL_TOTAL}</strong>. The section minima add up to <strong>{EVAL_SECTION_MINIMA_SUM}</strong>, so the effective threshold appears to be {EVAL_SECTION_MINIMA_SUM}. <Badge tone="rfp">Clarification RFP-EVAL-01</Badge>
            </li>
          </ul>
        </div>
      </details>

      <details className={styles.details}>
        <summary>Eligibility criteria (Section 10, page 21)</summary>
        <div className={styles.detailsBody}>
          <ol className={styles.list}>
            {ELIGIBILITY.map((e) => (
              <li key={e.id}>
                {e.text} <Badge tone="private">Bidder evidence · private</Badge>
              </li>
            ))}
          </ol>
        </div>
      </details>

      <details className={styles.details}>
        <summary>Response forms (A, B, C, D, H, I, J, K, L — the EoI defines no E, F or G)</summary>
        <div className={styles.detailsBody}>
          <dl className={styles.kv}>
            {FORMS.map((f) => (
              <div key={f.id} style={{ display: "contents" }}>
                <dt>
                  Form {f.id} · p{f.pages.join("–")}
                </dt>
                <dd>{f.title}</dd>
              </div>
            ))}
          </dl>
          <p className={styles.small} style={{ marginTop: 10 }}>
            An NDA with the issuing agency is to be signed before the Pre-EoI meeting and if a purchase order is awarded (page 30).
          </p>
        </div>
      </details>

      <details className={styles.details}>
        <summary>Dates (Table 1, page 6) and procedure (Section 3, page 11)</summary>
        <div className={styles.detailsBody}>
          <dl className={styles.kv}>
            {EOI_DATES.map((d) => (
              <div key={d.id} style={{ display: "contents" }}>
                <dt>{d.label}</dt>
                <dd>{fmtDate(d.date)}</dd>
              </div>
            ))}
          </dl>
          <p className={styles.small} style={{ marginTop: 10 }}>
            Pre-EoI queries must reach the issuing agency at least five days before the meeting (page 5), which falls earlier than the Table 1 clarification date (RFP-ADM-01). No time of day is given (RFP-ADM-02). Responses are submitted in hard copy; e-mail and fax are not accepted.
          </p>
          <ol className={styles.list} style={{ marginTop: 10 }}>
            {PROCUREMENT_STEPS.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>
      </details>

      <details className={styles.details}>
        <summary>RFP clarification register ({CLARIFICATIONS.length} items)</summary>
        <div className={styles.detailsBody}>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Pages</th>
                  <th scope="col">Topic</th>
                  <th scope="col">Issue</th>
                  <th scope="col">Meanwhile, the demonstrator…</th>
                </tr>
              </thead>
              <tbody>
                {CLARIFICATIONS.map((c) => (
                  <tr key={c.id} id={c.id}>
                    <td>{c.id}</td>
                    <td>{c.pages.join(", ")}</td>
                    <td>{c.topic}</td>
                    <td>{c.issue}</td>
                    <td>{c.interim}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </details>
    </div>
  );
}
