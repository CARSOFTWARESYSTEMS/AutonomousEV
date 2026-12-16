// SsET 13 — Orbital Projection Screen. A dedicated page replaces the generic project template at this
// URL (same path, same site chrome, same access policy): a live orbital simulation with three modes —
// Experience, Engineering and Operate — sharing one engine and one authoritative mission state.
import Link from "next/link";
import LabShell from "@/components/mission-antariksh/lab/LabShell";
import styles from "@/components/mission-antariksh/lab/lab.module.css";
import OrbitalProjection from "@/components/orbital-projection/OrbitalProjection";
import { LAB_PATH, labMetadata } from "../../seo";

export const metadata = labMetadata({
  title: "Orbital Projection — Bringing Space Inside | SsET 13 | Mission ANTARIKSH Lab",
  description: "SsET 13 Orbital Projection Screen: a live orbital simulation with synchronised module viewports, EVA views, day/night transitions, the terrestrial facility hardware and a working multi-display Mission Control.",
  path: `${LAB_PATH}/projects/orbital-projection-screen`,
});

export default function OrbitalProjectionPage() {
  return (
    <LabShell researcherIndex="13">
      <h1 className={styles.srOnly}>Orbital Projection — Bringing Space Inside. SsET 13 Orbital Projection Screen, Mission ANTARIKSH.</h1>
      <OrbitalProjection />
      <section className={styles.section} aria-labelledby="op-about" style={{ paddingTop: 48, paddingBottom: 40 }}>
        <div className={styles.wrap}>
          <ol className={styles.crumbs} aria-label="Breadcrumb">
            <li>
              <Link href="/space">Space</Link>
            </li>
            <li>
              <Link href={LAB_PATH}>Human Spaceflight Lab</Link>
            </li>
            <li aria-current="page">SsET 13 Orbital Projection Screen</li>
          </ol>
          <p className={styles.eyebrow}>EoI requirement · SsET 13</p>
          <h2 id="op-about" className={styles.h2}>
            Bringing space inside
          </h2>
          <blockquote className={styles.lede} style={{ margin: "12px 0 20px", maxWidth: 820 }}>
            “Provide an integrated visual display system presenting synchronised orbital Earth views, space backgrounds and day/night transitions for module viewports and EVA simulation activities.”
          </blockquote>
          <p className={styles.small} style={{ maxWidth: 820 }}>
            This proof of concept computes a representative 400 km circular orbit, the Sun, the Earth&apos;s shadow and the spacecraft attitude in real time, renders what each module window and EVA position would see, and keeps independent display clients on one mission clock. <strong>Experience</strong> explains it in 30 interactive scenes; <strong>Engineering</strong> opens the representative facility hardware, optics, connectivity, experiments and verification evidence; <strong>Operate</strong> is the working console with Launch Display, fault injection, recording and replay.
          </p>
          <p className={styles.small} style={{ maxWidth: 820 }}>
            Representative engineering only: station geometry, facility layout and hardware choices are assumptions until HSFC provides drawings and the RFP. Nothing here is HSFC-approved, certified or validated against flight data. Earth imagery: NASA Earth Observatory / GIBS (VIIRS) and NASA Black Marble.
          </p>
        </div>
      </section>
    </LabShell>
  );
}
