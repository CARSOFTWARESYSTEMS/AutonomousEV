"use client";
// The interactive facility overview on the Research Lab page: the integrated CRF with every placed
// system. Hover names a system; click opens its project page. Normal and blackout lighting (CRF-06).
import { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { system } from "@/data/mission-antariksh/systems";
import { useStageQuality } from "@/app/space/components/showcase/useStage";
import styles from "./lab.module.css";
import viewer from "../studio/viewer.module.css";

const FacilityCanvas = dynamic(() => import("./FacilityCanvas"), { ssr: false });

export default function FacilityExplorer() {
  const router = useRouter();
  const quality = useStageQuality();
  const [blackout, setBlackout] = useState(false);
  const [hover, setHover] = useState<{ slug: string; x: number; y: number } | null>(null);
  const onHover = useCallback((slug: string | null, x = 0, y = 0) => setHover(slug ? { slug, x, y } : null), []);
  const onPick = useCallback((slug: string) => router.push(`/space/human-spaceflight/projects/${slug}`), [router]);
  const h = hover ? system(hover.slug) : null;
  return (
    <div className={styles.viewer}>
      {quality ? <FacilityCanvas quality={quality} blackout={blackout} onHover={onHover} onPick={onPick} /> : <div className={styles.viewerPoster}>Loading the 3D facility…</div>}
      <div className={viewer.overlayTop}>
        <span className={viewer.tag}>Conceptual layout · pending HSFC reference drawing</span>
        <button type="button" className={viewer.toggle} aria-pressed={blackout} onClick={() => setBlackout((b) => !b)}>
          {blackout ? "Normal lighting" : "Blackout (CRF-06)"}
        </button>
      </div>
      {h && hover && (
        <div className={viewer.tooltip} style={{ left: hover.x + 14, top: hover.y + 14 }} role="status">
          <b>{h.eoiId ?? "System"}</b> {h.name}
          <span>Click to open</span>
        </div>
      )}
      <p className={viewer.hint}>Drag to orbit · scroll or pinch to zoom · click a system to open it</p>
    </div>
  );
}
