"use client";
// The project catalogue: every EoI system, searchable by name and requirement ID, filterable by
// category. Cards link to the system's page and, where a model runs, to its Engineering Studio.
import { useMemo, useState } from "react";
import Link from "next/link";
import { CATEGORY, type Category, type SystemEntry } from "@/data/mission-antariksh/types";
import { Badge } from "./LabShell";
import { MATURITY_TONE } from "./badges";
import styles from "./lab.module.css";

const ORDER: Category[] = ["CRF", "AIM", "SI", "SsET", "CORE", "OPS"];

export interface CatalogueItem {
  slug: string;
  eoiId: string | null;
  name: string;
  category: Category;
  summary: string;
  spec: string;
  maturity: SystemEntry["maturity"];
  studio: boolean;
  /** Extra search terms: requirement IDs and model IDs. */
  terms: string;
}

export default function Catalogue({ items }: { items: CatalogueItem[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Category | "ALL">("ALL");
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return items.filter((s) => (cat === "ALL" || s.category === cat) && (!t || `${s.eoiId ?? ""} ${s.name} ${s.terms} ${s.summary}`.toLowerCase().includes(t)));
  }, [items, q, cat]);
  return (
    <div>
      <div className={styles.filters}>
        <label className={styles.srOnly} htmlFor="catalogue-search">
          Search systems by name or requirement ID
        </label>
        <input id="catalogue-search" className={styles.search} type="search" placeholder="Search by name or ID — e.g. AIM-08, SsET 07, docking, pump" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className={styles.chips} role="group" aria-label="Category">
          <button type="button" className={styles.chip} aria-pressed={cat === "ALL"} onClick={() => setCat("ALL")}>
            All
          </button>
          {ORDER.map((c) => (
            <button key={c} type="button" className={styles.chip} aria-pressed={cat === c} onClick={() => setCat(c)}>
              {CATEGORY[c].letter} · {c === "CORE" ? "In-house" : c === "OPS" ? "Operations" : c}
            </button>
          ))}
        </div>
        <span className={styles.count} aria-live="polite">
          {shown.length} of {items.length}
        </span>
      </div>
      {ORDER.filter((c) => shown.some((s) => s.category === c)).map((c) => (
        <section key={c} id={`cat-${c.toLowerCase()}`} aria-labelledby={`cat-${c}-title`} style={{ marginTop: 28 }}>
          <h3 id={`cat-${c}-title`} className={`${styles.h3} ${styles.catTitle}`}>
            <span className={styles.id}>{CATEGORY[c].letter}</span> {CATEGORY[c].name}
          </h3>
          <p className={styles.small} style={{ margin: "0 0 14px" }}>
            {CATEGORY[c].text} <span className={styles.mono}>{CATEGORY[c].source}</span>
          </p>
          <div className={styles.grid}>
            {shown
              .filter((s) => s.category === c)
              .map((s) => (
                <article key={s.slug} className={styles.card}>
                  <div className={styles.cardTop}>
                    <span className={styles.id}>{s.eoiId ?? `${CATEGORY[s.category].letter} · grouping`}</span>
                    <Badge tone={MATURITY_TONE[s.maturity]}>{s.maturity}</Badge>
                  </div>
                  <h4 className={styles.cardTitle}>
                    <Link href={`/space/human-spaceflight/projects/${s.slug}`} className={styles.stretch} style={{ textDecoration: "none" }}>
                      {s.name}
                    </Link>
                  </h4>
                  {s.spec && <p className={styles.cardSpec}>{s.spec}</p>}
                  <p className={styles.cardText}>{s.summary}</p>
                  <div className={styles.cardLinks}>
                    <Link href={`/space/human-spaceflight/projects/${s.slug}`}>Project page</Link>
                    {s.studio && <Link href={`/space/human-spaceflight/projects/${s.slug}/studio`}>Engineering Studio</Link>}
                  </div>
                </article>
              ))}
          </div>
        </section>
      ))}
      {shown.length === 0 && <p className={styles.p}>No system matches “{q}”.</p>}
    </div>
  );
}
