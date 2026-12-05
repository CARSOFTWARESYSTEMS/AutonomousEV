import type { MetadataRoute } from "next";
import { APEX_ROUTES, apexUrl } from "@/data/apex/site";
import { TRACKS } from "./space/academy/data/curriculum";
import { MISSIONS, missionHref } from "./space/academy/data/missions";
import { ACADEMY_PATH, ORIGIN as ACADEMY_ORIGIN, LAST_REVIEWED as ACADEMY_REVIEWED } from "./space/academy/seo";
import { LAB_PATH, ORIGIN as LAB_ORIGIN, PUBLISHED as LAB_PUBLISHED } from "./space/human-spaceflight/seo";
import { SYSTEMS } from "@/data/mission-antariksh/systems";

const BASE_URL = "https://autonomous.ev.engineer";

const ROUTES = [
  "/",
  "/about",
  "/about/sudarshana-karkala",
  "/trust-center",
  "/av-concepts",
  "/challenges",
  "/consulting",
  "/contact",
  "/corporate-training",
  "/cybersecurity",
  "/design-development",
  "/design-development/airport-cargo",
  "/design-development/passenger-taxi",
  "/design-development/passenger-taxi/battery-cybersecurity",
  "/developer-portal",
  "/ecosystem",
  "/ecosystem/singapore",
  "/ev-battery-talent-network",
  "/ev-career",
  "/insights/customer-discovery-toolkit",
  "/internships",
  "/internships/AegisCAN",
  "/internships/aerospace-quality-intelligence-platform",
  "/internships/battery-aadhaar",
  "/internships/battery-circular-economy",
  "/internships/battery-cybersecurity",
  "/internships/battery-diagnostics-12-week-plan",
  "/internships/battery-fire-prevention",
  "/internships/battery-pack-design",
  "/internships/cybersecurity-engineers",
  "/internships/ev-battery-health-diagnostics-toolkit",
  "/internships/ev-battery-health-diagnostics-toolkit/vehicles/eveium",
  "/internships/ev-help-agent",
  "/internships/ev-help-agent/usecases",
  "/internships/evAutoRickshaw",
  "/internships/marketing-sales",
  "/internships/marketing-sales/case-study",
  "/internships/marketing-sales/close",
  "/internships/marketing-sales/customer",
  "/internships/marketing-sales/marketing",
  "/internships/marketing-sales/pilot",
  "/internships/marketing-sales/revenue",
  "/internships/marketing-sales/sales",
  "/internships/marketing-sales/today",
  "/internships/miscellaneous/startup",
  "/internships/roadmap",
  "/internships/training-internship",
  "/internships/wireless-ev-charging-digital-twin",
  "/si-ems",
  "/space",
  "/space/2026-INSPACe-ROCKETRY-059",
  "/technical-concepts",
  "/workshop-gallery",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const existing: MetadataRoute.Sitemap = ROUTES.map((path) => ({
    url: `${BASE_URL}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "/trust-center" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : path === "/trust-center" ? 0.8 : 0.6,
  }));
  return [
    ...existing,
    { url: "https://aerospace.ev.engineer/space/cubesat", lastModified: "2026-09-12", changeFrequency: "monthly", priority: 0.8 },
    { url: "https://aerospace.ev.engineer/space/satellite-energy-academy", lastModified: "2026-11-16", changeFrequency: "monthly", priority: 0.8 },
    { url: "https://aerospace.ev.engineer/space/model-rocketry", lastModified: "2026-09-14", changeFrequency: "monthly", priority: 0.8 },
    { url: "https://aerospace.ev.engineer/space/everyday-applications", lastModified: "2026-09-14", changeFrequency: "monthly", priority: 0.8 },
    { url: "https://aerospace.ev.engineer/space/space-station", lastModified: "2026-09-25", changeFrequency: "monthly", priority: 0.8 },
    { url: "https://aerospace.ev.engineer/space/satellite-engineering", lastModified: "2026-09-29", changeFrequency: "monthly", priority: 0.8 },
    { url: "https://aerospace.ev.engineer/space/satellite-engineering/interactive-3d", lastModified: "2026-10-01", changeFrequency: "monthly", priority: 0.8 },
    { url: "https://aerospace.ev.engineer/aerospace/uflight-3d", lastModified: "2026-10-01", changeFrequency: "monthly", priority: 0.8 },
    { url: "https://aerospace.ev.engineer/space/rocket-engine-digital-twin", lastModified: "2026-10-03", changeFrequency: "monthly", priority: 0.8 },
    { url: "https://aerospace.ev.engineer/space/rocket-engine-digital-twin-advanced", lastModified: "2026-10-12", changeFrequency: "monthly", priority: 0.8 },
    // Space Academy: landing, seven track pages and three interactive missions.
    ...[ACADEMY_PATH, ...TRACKS.map((t) => `${ACADEMY_PATH}/${t.slug}`), ...MISSIONS.map((m) => missionHref(m.slug))].map((path) => ({
      url: `${ACADEMY_ORIGIN}${path}`,
      lastModified: ACADEMY_REVIEWED,
      changeFrequency: "monthly" as const,
      priority: path === ACADEMY_PATH ? 0.8 : 0.7,
    })),
    // Human Spaceflight Engineering & Digital Twin Research Lab (Mission ANTARIKSH): the lab, the mission
    // simulator and one page per EoI system. Studios are workspaces of the project pages and are not listed.
    ...[LAB_PATH, `${LAB_PATH}/mission-simulator`, ...SYSTEMS.map((s) => `${LAB_PATH}/projects/${s.slug}`)].map((path) => ({
      url: `${LAB_ORIGIN}${path}`,
      lastModified: LAB_PUBLISHED,
      changeFrequency: "monthly" as const,
      priority: path === LAB_PATH ? 0.9 : 0.7,
    })),
    // The APEX Rocket Systems microsite, at its own canonical host (src/data/apex/site.ts).
    ...APEX_ROUTES.map((path) => ({
      url: apexUrl(path),
      lastModified: "2026-10-19",
      changeFrequency: "monthly" as const,
      priority: path === "/" ? 0.8 : 0.7,
    })),
  ];
}
