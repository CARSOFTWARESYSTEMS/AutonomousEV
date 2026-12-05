import Link from "next/link";
import LabShell from "@/components/mission-antariksh/lab/LabShell";
import MissionSimulator from "@/components/mission-antariksh/simulator/MissionSimulator";
import styles from "@/components/mission-antariksh/lab/lab.module.css";
import { LAB_PATH, labMetadata } from "../seo";

export const metadata = labMetadata({
  title: "Integrated Mission Simulator | Mission ANTARIKSH Lab",
  description: "A representative human spaceflight rehearsal on one mission clock: every phase mapped to the EoI systems that act in it, with model-driven telemetry, provenance, fault injection and an event log.",
  path: `${LAB_PATH}/mission-simulator`,
});

export default function MissionSimulatorPage() {
  return (
    <LabShell researcherIndex="02">
      <header className={styles.hero} style={{ paddingBottom: 20 }}>
        <div className={styles.wrap}>
          <ol className={styles.crumbs} aria-label="Breadcrumb">
            <li>
              <Link href="/space">Space</Link>
            </li>
            <li>
              <Link href={LAB_PATH}>Human Spaceflight Lab</Link>
            </li>
            <li aria-current="page">Mission simulator</li>
          </ol>
          <p className={styles.eyebrow}>Mission control software · M-SCENARIO</p>
          <h1 className={styles.h1}>Integrated Mission Simulator</h1>
          <p className={styles.lede}>
            Crew ingress to splashdown on one mission clock. Each phase names the EoI systems that act in it; the camera goes to them; joints and telemetry come from the engineering models. Inject a fault and watch it reach the event log and the telemetry quality flags.
          </p>
        </div>
      </header>
      <section className={styles.section} style={{ paddingTop: 0, borderTop: 0 }} aria-label="Simulator">
        <div className={styles.wrap}>
          <MissionSimulator />
        </div>
      </section>
    </LabShell>
  );
}
