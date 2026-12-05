// "Meet the Researcher", the closing section of every Human Spaceflight Lab page, after
// cubetwin.ev.engineer/#researcher: the same portrait, name, identity, designation and profile
// link as the product owner gave them for CubeTwin (5 Dec 2026).
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import styles from "./researcher.module.css";

export const RESEARCHER = {
  name: "Sudarshana Karkala",
  identity: { label: "EV.ENGINEER™", url: "https://EV.ENGINEER" },
  designation: ["Satellite & Space Systems", "Digital Twins", "Cybersecurity"],
  /** The profile on this site (shared by every host). */
  profileHref: "/about/sudarshana-karkala",
  photo: "/space/human-spaceflight/researcher/sudarshana-karkala.webp",
} as const;

export default function ResearcherSection({ index }: { index?: string }) {
  return (
    <section id="researcher" className={styles.section} aria-labelledby="researcher-title">
      <div className={styles.grid}>
        <div className={styles.portrait}>
          {/* eslint-disable-next-line @next/next/no-img-element -- the same 960×1200 WebP CubeTwin serves, at its intrinsic ratio */}
          <img src={RESEARCHER.photo} alt={`Portrait of ${RESEARCHER.name}`} width={960} height={1200} loading="lazy" decoding="async" />
        </div>
        <div className={styles.copy}>
          <p className={styles.index}>
            {index && <b>{index}</b>}
            <span id="researcher-title">Meet the Researcher</span>
          </p>
          <h2 className={styles.name}>{RESEARCHER.name}</h2>
          <p className={styles.designation}>
            <span>
              <a href={RESEARCHER.identity.url} target="_blank" rel="noopener noreferrer" className={styles.identity}>
                {RESEARCHER.identity.label}
              </a>
            </span>
            {RESEARCHER.designation.map((d) => (
              <span key={d}>
                <i aria-hidden="true">|</i>
                {d}
              </span>
            ))}
          </p>
          <Link href={RESEARCHER.profileHref} className={styles.link} data-track-event="antariksh_researcher_profile">
            View Researcher Profile <ArrowUpRight size={14} aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
