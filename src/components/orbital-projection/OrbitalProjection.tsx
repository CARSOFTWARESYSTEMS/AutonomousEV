"use client";
// Client entry: the WebGL application loads in the browser only; the server sends the page around it.
import dynamic from "next/dynamic";
import styles from "./op.module.css";

const App = dynamic(() => import("./App"), {
  ssr: false,
  loading: () => (
    <div className={styles.root}>
      <div className={styles.frame} aria-busy="true">
        <div className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.heroEyebrow}>Bringing space inside</p>
            <p className={styles.heroTitle}>
              Orbital Projection
              <br />
              Engineering
            </p>
            <p className={styles.heroSub}>From orbital physics to human spaceflight simulation</p>
            <p className={styles.heroMeta}>Mission ANTARIKSH · SsET 13 · loading the live simulation…</p>
          </div>
        </div>
      </div>
    </div>
  ),
});

export default function OrbitalProjection() {
  return <App />;
}
