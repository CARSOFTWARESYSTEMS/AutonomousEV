import type { Metadata } from "next";
import { SPACE_INITIATIVE } from "@/data/space-initiative";

export const ORIGIN = "https://aerospace.ev.engineer";
export const LAB_PATH = "/space/human-spaceflight";
export const LAB_TITLE = "Human Spaceflight Engineering & Digital Twin Research Lab";
export const LAB_DESCRIPTION =
  "Mission ANTARIKSH engineering digital twin: an independent demonstrator of the terrestrial human spaceflight simulation facility in EoI No. 02/2026-27, India — every CRF, AIM, SI and SsET system with tested engineering models.";
export const PUBLISHED = "2026-12-05";

/** Metadata for a lab page; every authorship field inherited from /space is overridden. */
export function labMetadata(o: { title: string; description: string; path: string }): Metadata {
  const url = `${ORIGIN}${o.path}`;
  return {
    metadataBase: new URL(ORIGIN),
    title: o.title,
    description: o.description,
    alternates: { canonical: url },
    authors: [{ name: "Sudarshana Karkala" }],
    creator: SPACE_INITIATIVE.brand,
    publisher: SPACE_INITIATIVE.brand,
    keywords: ["Mission ANTARIKSH", "human spaceflight simulation facility", "analog mission", "digital twin", "Bharatiya Antariksh Station analog", "Gaganyaan crew module simulator", "neutral buoyancy simulator", "space station docking simulator", "Bharat Arm", "Mission ANTARIKSH EoI"],
    openGraph: { title: o.title, description: o.description, url, type: "website", siteName: "EV.ENGINEER" },
    twitter: { card: "summary_large_image", title: o.title, description: o.description },
    robots: { index: true, follow: true },
  };
}
