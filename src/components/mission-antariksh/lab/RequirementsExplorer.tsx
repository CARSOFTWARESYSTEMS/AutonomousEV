"use client";
// The EoI requirements explorer: every requirement from pages 1–35 with its page, section, kind,
// systems, verification method and demonstrator status. Engineering items and bid-process items
// are filtered separately; bidder evidence is never shown as satisfied.
import { useMemo, useState } from "react";
import Link from "next/link";
import { KIND_LABEL, STATUS_LABEL, type Requirement, type RequirementKind, type ImplStatus } from "@/data/mission-antariksh/types";
import { Badge } from "./LabShell";
import { STATUS_TONE } from "./badges";
import styles from "./lab.module.css";

const GROUPS: { id: string; label: string; kinds: RequirementKind[] | null }[] = [
  { id: "all", label: "All", kinds: null },
  { id: "eng", label: "Engineering (Appendix)", kinds: ["engineering"] },
  { id: "work", label: "Scope, contract & responsibilities", kinds: ["objective", "scope", "contract", "responsibility-vendor", "responsibility-hsfc", "resources", "technology-transfer"] },
  { id: "bid", label: "Evaluation & eligibility", kinds: ["evaluation", "eligibility"] },
  { id: "admin", label: "Bid process, dates & forms", kinds: ["administrative", "date", "process", "form"] },
];

export default function RequirementsExplorer({ requirements, systemNames }: { requirements: Requirement[]; systemNames: Record<string, string> }) {
  const [group, setGroup] = useState("eng");
  const [status, setStatus] = useState<ImplStatus | "all">("all");
  const [page, setPage] = useState<number | 0>(0);
  const [q, setQ] = useState("");
  const rows = useMemo(() => {
    const kinds = GROUPS.find((g) => g.id === group)?.kinds;
    const t = q.trim().toLowerCase();
    return requirements.filter(
      (r) =>
        (!kinds || kinds.includes(r.kind)) &&
        (status === "all" || r.status === status) &&
        (page === 0 || r.pages.includes(page)) &&
        (!t || `${r.id} ${r.eoiId ?? ""} ${r.section} ${r.text}`.toLowerCase().includes(t)),
    );
  }, [requirements, group, status, page, q]);
  return (
    <div>
      <div className={styles.filters}>
        <div className={styles.chips} role="group" aria-label="Requirement group">
          {GROUPS.map((g) => (
            <button key={g.id} type="button" className={styles.chip} aria-pressed={group === g.id} onClick={() => setGroup(g.id)}>
              {g.label}
            </button>
          ))}
        </div>
      </div>
      <div className={styles.filters}>
        <label className={styles.srOnly} htmlFor="req-search">
          Search requirements
        </label>
        <input id="req-search" className={styles.search} type="search" placeholder="Search text or ID — e.g. CRF-07, FAT, 8a(q)" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className={styles.srOnly} htmlFor="req-status">
          Status
        </label>
        <select id="req-status" className={styles.select} value={status} onChange={(e) => setStatus(e.target.value as ImplStatus | "all")}>
          <option value="all">Any status</option>
          {(Object.keys(STATUS_LABEL) as ImplStatus[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <label className={styles.srOnly} htmlFor="req-page">
          EoI page
        </label>
        <select id="req-page" className={styles.select} value={page} onChange={(e) => setPage(Number(e.target.value))}>
          <option value={0}>Any page</option>
          {Array.from({ length: 35 }, (_, i) => i + 1).map((p) => (
            <option key={p} value={p}>
              Page {p}
            </option>
          ))}
        </select>
        <span className={styles.count} aria-live="polite">
          {rows.length} of {requirements.length}
        </span>
      </div>
      <div className={styles.tableWrap} style={{ maxHeight: 620 }}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">ID</th>
              <th scope="col">Page · §</th>
              <th scope="col">Requirement</th>
              <th scope="col">Kind</th>
              <th scope="col">Systems</th>
              <th scope="col">Verification</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  {r.id}
                  {r.eoiId && (
                    <>
                      <br />
                      <span style={{ color: "#22d3ee" }}>{r.eoiId}</span>
                    </>
                  )}
                </td>
                <td style={{ whiteSpace: "nowrap" }}>
                  p{r.pages.join(", ")} · {r.section}
                </td>
                <td style={{ minWidth: 320 }}>
                  {r.text}
                  {r.mandatory && <strong style={{ color: "#fcd34d" }}> Mandatory.</strong>}
                  {r.interpretation && <div className={styles.small}>Reading: {r.interpretation}</div>}
                  {r.clarifications && r.clarifications.length > 0 && <div className={styles.small}>Clarification: {r.clarifications.join(", ")}</div>}
                </td>
                <td>{KIND_LABEL[r.kind]}</td>
                <td>
                  {r.systems.map((s, i) => (
                    <span key={s}>
                      {i > 0 && ", "}
                      <Link href={`/space/human-spaceflight/projects/${s}`}>{systemNames[s] ?? s}</Link>
                    </span>
                  ))}
                </td>
                <td>{r.verification}</td>
                <td>
                  <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                  {r.evidence && r.evidence.length > 0 && <div className={styles.small} style={{ marginTop: 6, wordBreak: "break-all" }}>{r.evidence.map((e) => e.split("/").pop()).join(", ")}</div>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
