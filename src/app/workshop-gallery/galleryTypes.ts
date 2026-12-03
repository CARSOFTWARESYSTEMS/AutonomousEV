// Shapes of the sections in src/data/workshop-gallery.json. Kept out of the
// client components so the (server) page can tell the layouts apart.

export type FeaturedPhoto = {
  src: string;
  label: string;
  /** Pixel size of the file, used to reserve the right shape before it loads. */
  width: number;
  height: number;
  /** Tiny blurred copy shown while the photo loads. */
  blurDataURL?: string;
  /** Shown as a large tile. */
  featured?: boolean;
};

export type FeaturedGallery = {
  sectionName: string;
  layout: string;
  /** ISO date, e.g. "2026-10-07". */
  date: string;
  description: string;
  items: FeaturedPhoto[];
};

/** A section of workshop-gallery.json opts into this layout with `"layout": "featured"`. */
export function isFeaturedGallery(section: { sectionName: string; layout?: string }): section is FeaturedGallery {
  return section.layout === "featured";
}
