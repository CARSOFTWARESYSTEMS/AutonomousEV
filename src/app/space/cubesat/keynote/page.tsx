import type { Metadata } from "next";
import { hostOrganisation } from "@/lib/host-brand-render";
import { inter, manrope } from "../../fonts";
import { CubeTwinKeynote } from "../_cubetwin/experience";

const CANONICAL = "https://aerospace.ev.engineer/space/cubesat/keynote";
const TITLE = "CubeTwin Keynote | From First Principles to Digital Twins";
const DESCRIPTION =
  "Ten slides on understanding, modelling and validating spacecraft systems, with live values from the CubeTwin engine. Educational and research software; simulated data.";

export const metadata: Metadata = {
  metadataBase: new URL("https://aerospace.ev.engineer"),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  robots: { index: true, follow: true },
  openGraph: { title: TITLE, description: DESCRIPTION, url: CANONICAL, type: "website", siteName: "EV.ENGINEER" },
};

export default function CubeTwinKeynotePage() {
  const org = hostOrganisation();
  return (
    <div className={`${manrope.variable} ${inter.variable}`} style={{ ["--ctk-sans" as string]: "var(--font-space-inter), Inter, system-ui, sans-serif" }}>
      <CubeTwinKeynote brand={<><b>CubeTwin</b> {org.brand} · Digital Twin Research Platform</>} />
    </div>
  );
}
