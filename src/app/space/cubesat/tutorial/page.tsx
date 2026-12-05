import type { Metadata } from "next";
import SpaceHeader from "../../components/SpaceHeader";
import SpaceFooter from "../../components/SpaceFooter";
import spaceTheme from "../../spaceTheme.module.css";
import { inter, manrope } from "../../fonts";
import { CubeTwinCurriculum } from "../_cubetwin/experience";

const CANONICAL = "https://aerospace.ev.engineer/space/cubesat/tutorial";
const TITLE = "CubeTwin Tutorial | Spacecraft Engineering from First Principles";
const DESCRIPTION = "The CubeTwin curriculum: 12 chapters and 36 lessons from first principles to Digital Twins. Available lessons are marked; the rest are planned.";

export const metadata: Metadata = {
  metadataBase: new URL("https://aerospace.ev.engineer"),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  robots: { index: true, follow: true },
  openGraph: { title: TITLE, description: DESCRIPTION, url: CANONICAL, type: "website", siteName: "EV.ENGINEER" },
};

export default function CubeTwinTutorialPage() {
  return (
    <div className={`${spaceTheme.theme} ${manrope.variable} ${inter.variable}`} style={{ ["--ctk-sans" as string]: "var(--font-space-inter), Inter, system-ui, sans-serif", background: "#050a10" }}>
      <SpaceHeader basePath="/space" />
      <main id="main-content">
        <CubeTwinCurriculum />
      </main>
      <SpaceFooter basePath="/space" />
    </div>
  );
}
