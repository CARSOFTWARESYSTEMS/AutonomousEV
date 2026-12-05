import type { Metadata } from "next";
import SpaceHeader from "../../../components/SpaceHeader";
import SpaceFooter from "../../../components/SpaceFooter";
import spaceTheme from "../../../spaceTheme.module.css";
import { inter, manrope } from "../../../fonts";
import { CubeTwinLesson } from "../../_cubetwin/experience";

const CANONICAL = "https://aerospace.ev.engineer/space/cubesat/tutorial/orientation-energy-autonomy";
const TITLE = "Why does spacecraft orientation determine energy autonomy? | CubeTwin";
const DESCRIPTION =
  "Solar incidence, face geometry, orbit averages and fifty-orbit energy balance for a 3U CubeSat, with live equations, TypeScript and Python source and verification. Simulated data.";

export const metadata: Metadata = {
  metadataBase: new URL("https://aerospace.ev.engineer"),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  robots: { index: true, follow: true },
  openGraph: { title: TITLE, description: DESCRIPTION, url: CANONICAL, type: "article", siteName: "EV.ENGINEER" },
};

export default function OrientationLessonPage() {
  return (
    <div className={`${spaceTheme.theme} ${manrope.variable} ${inter.variable}`} style={{ ["--ctk-sans" as string]: "var(--font-space-inter), Inter, system-ui, sans-serif", background: "#050a10" }}>
      <SpaceHeader basePath="/space" />
      <main id="main-content">
        <CubeTwinLesson />
      </main>
      <SpaceFooter basePath="/space" />
    </div>
  );
}
