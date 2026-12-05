// The chrome of every Human Spaceflight Lab page: the /space header and footer, fonts, a skip
// link, and the researcher section at the end.
import type { ReactNode } from "react";
import { manrope, inter } from "@/app/space/fonts";
import SpaceHeader from "@/app/space/components/SpaceHeader";
import SpaceFooter from "@/app/space/components/SpaceFooter";
import spaceTheme from "@/app/space/spaceTheme.module.css";
import { hostBrandLinks } from "@/app/space/space-station/data/organisations";
import { renderHostBrand } from "@/lib/host-brand-render";
import ResearcherSection from "../ResearcherSection";
import styles from "./lab.module.css";

export default function LabShell({ children, researcherIndex }: { children: ReactNode; researcherIndex?: string }) {
  const brandLinks = hostBrandLinks(renderHostBrand() !== null);
  return (
    <div className={`${spaceTheme.theme} ${manrope.variable} ${inter.variable} ${styles.page}`}>
      <a href="#main-content" className={styles.skip}>
        Skip to content
      </a>
      <SpaceHeader basePath="/space" brandLinks={brandLinks} />
      <main id="main-content">
        {children}
        <ResearcherSection index={researcherIndex} />
      </main>
      <SpaceFooter wide />
    </div>
  );
}

export function Badge({ tone, children }: { tone: "tested" | "visual" | "spec" | "planned" | "assumption" | "rfp" | "private" | "na" | "eoi" | "documented"; children: ReactNode }) {
  return (
    <span className={styles.badge} data-tone={tone}>
      {children}
    </span>
  );
}
