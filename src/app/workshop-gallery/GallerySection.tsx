"use client";

import Image from "next/image";
import { useId, useMemo, useState } from "react";
import { Maximize2 } from "lucide-react";
import PhotoLightbox, { type LightboxPhoto } from "./PhotoLightbox";
import styles from "./GallerySection.module.css";

export type GalleryItem = {
  src: string;
  label: string;
  label2?: string;
  /** ISO date ("2026-03-11"), or a free-form year such as "2025-26". */
  date: string;
  /** Pixel size of the file. */
  width: number;
  height: number;
};

export type Gallery = {
  sectionName: string;
  items: GalleryItem[];
};

/**
 * "2026-03-11" -> "11 March 2026". Anything that is not a full date ("2025",
 * "2025-26") shows nothing, rather than being read as 1 January of that year.
 */
function formatDate(dateStr: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return "";
  const d = new Date(dateStr + "T00:00:00");
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

// Drawn width of a card's photo: the grid fills the 1,200px container (24px
// gutters) with columns of at least 240px and 20px gaps, so four columns of
// about 273px on wide screens, down to one full-width column on phones.
const SIZES = "(min-width: 1200px) 280px, (min-width: 1040px) 30vw, (min-width: 560px) 46vw, calc(100vw - 48px)";

/** A titled grid of photo cards that open the full-screen viewer, each with its own caption. */
export default function GallerySection({ gallery }: { gallery: Gallery }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const baseId = useId();
  const headingId = `${baseId}-heading`;

  const photos = useMemo<LightboxPhoto[]>(
    () =>
      gallery.items.map((item) => ({
        src: item.src,
        label: item.label,
        width: item.width,
        height: item.height,
        caption: item.label,
        details: [formatDate(item.date), item.label2].filter(Boolean).join(" · ") || undefined,
      })),
    [gallery.items],
  );

  return (
    <section className={styles.section} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.title}>
        {gallery.sectionName}
      </h2>

      <ul className={styles.grid} role="list">
        {gallery.items.map((item, index) => {
          const date = formatDate(item.date);
          const labelId = `${baseId}-${index}-label`;
          const detailsId = `${baseId}-${index}-details`;
          return (
            <li key={item.src}>
              <button
                type="button"
                className={styles.card}
                onClick={(e) => {
                  // Safari does not focus a button on click; the viewer hands
                  // focus back to whichever element had it when it opened.
                  e.currentTarget.focus();
                  setOpenIndex(index);
                }}
                aria-labelledby={labelId}
                aria-describedby={date || item.label2 ? detailsId : undefined}
                aria-haspopup="dialog"
                data-track-event="gallery_photo_click"
                data-track-label={item.label}
              >
                <span className={styles.frame}>
                  <Image src={item.src} alt={item.label} fill sizes={SIZES} className={styles.image} />
                  <span className={styles.zoom} aria-hidden="true">
                    <Maximize2 size={15} />
                  </span>
                </span>
                <span className={styles.body}>
                  <span id={labelId} className={styles.label}>
                    {item.label}
                  </span>
                  {(date || item.label2) && (
                    <span id={detailsId} className={styles.details}>
                      {date && <span className={styles.date}>{date}</span>}
                      {item.label2 && <span className={styles.label2}>{item.label2}</span>}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {openIndex !== null && (
        <PhotoLightbox
          photos={photos}
          index={openIndex}
          onIndexChange={setOpenIndex}
          onClose={() => setOpenIndex(null)}
          title={gallery.sectionName}
        />
      )}
    </section>
  );
}
