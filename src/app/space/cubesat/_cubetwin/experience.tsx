"use client";
// Client entry points for the vendored CubeTwin experience (src/vendor/cubetwin,
// a checksummed snapshot of CubeSatDigitalTwin). Styles are scoped with ctk- classes.
import "katex/dist/katex.min.css";
import "@/vendor/cubetwin/packages/experience/src/experience.css";
import { CurriculumMap, Keynote, OrientationLesson, type KeynoteLinks } from "@cubetwin/experience";
import type { ReactNode } from "react";

export const EARTH = { day: "/cubetwin/earth/earth-day-4k.jpg", night: "/cubetwin/earth/earth-night-2k.jpg", clouds: "/cubetwin/earth/earth-clouds-2k.jpg" };

export function CubeTwinKeynote({ brand }: { brand: ReactNode }) {
  // No repository link in the UI (product owner, 4 Dec 2026).
  const links: KeynoteLinks = { tutorial: "/space/cubesat/tutorial", exit: "/space#simulations" };
  return <Keynote earth={EARTH} links={links} brand={brand} />;
}

export function CubeTwinCurriculum() {
  return <CurriculumMap hrefFor={(slug) => `/space/cubesat/tutorial/${slug}`} />;
}

export function CubeTwinLesson() {
  return <OrientationLesson earth={EARTH} tutorialHref="/space/cubesat/tutorial" keynoteHref="/space/cubesat/keynote" />;
}
