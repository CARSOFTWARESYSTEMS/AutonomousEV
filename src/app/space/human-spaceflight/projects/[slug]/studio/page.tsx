import { notFound } from "next/navigation";
import { manrope, inter } from "@/app/space/fonts";
import SpaceHeader from "@/app/space/components/SpaceHeader";
import spaceTheme from "@/app/space/spaceTheme.module.css";
import { hostBrandLinks } from "@/app/space/space-station/data/organisations";
import { renderHostBrand } from "@/lib/host-brand-render";
import Studio from "@/components/mission-antariksh/studio/Studio";
import ResearcherSection from "@/components/mission-antariksh/ResearcherSection";
import SpaceFooter from "@/app/space/components/SpaceFooter";
import styles from "@/components/mission-antariksh/lab/lab.module.css";
import { SYSTEMS, system as findSystem } from "@/data/mission-antariksh/systems";
import { LAB_PATH, labMetadata } from "../../../seo";

export const dynamicParams = false;

/** Every system with a 3D assembly or a model has a Studio. */
export function generateStaticParams() {
  return SYSTEMS.filter((s) => (s.assembly || s.models.length) && s.slug !== "orbital-projection-screen").map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = findSystem(slug);
  if (!s) return {};
  return labMetadata({ title: `Engineering Studio — ${s.eoiId ? `${s.eoiId} ` : ""}${s.name} | Mission ANTARIKSH Lab`, description: `Engineering Studio for ${s.name}: component tree, 3D engineering model, inspector, parameters and tested simulation.`, path: `${LAB_PATH}/projects/${slug}/studio` });
}

export default async function StudioPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = findSystem(slug);
  if (!s || !(s.assembly || s.models.length)) notFound();
  return (
    <div className={`${spaceTheme.theme} ${manrope.variable} ${inter.variable} ${styles.page}`}>
      <SpaceHeader basePath="/space" brandLinks={hostBrandLinks(renderHostBrand() !== null)} />
      <main id="main-content">
        <h1 className={styles.srOnly}>Engineering Studio: {s.name}</h1>
        <Studio slug={slug} mode="full" />
        <ResearcherSection />
      </main>
      <SpaceFooter wide />
    </div>
  );
}
