"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Expand, Shrink, X } from "lucide-react";
import styles from "./PhotoLightbox.module.css";

export type LightboxPhoto = {
  src: string;
  label: string;
  width: number;
  height: number;
  /** Tiny blurred copy shown while the photo loads. */
  blurDataURL?: string;
  /** This photo's own heading, in place of the gallery's title. */
  caption?: string;
  /** This photo's own second line, in place of the gallery's subtitle. */
  details?: string;
};

type Props = {
  photos: LightboxPhoto[];
  /** Index of the photo on show. */
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  /** Names the dialog for assistive technology and heads the viewer. */
  title: string;
  /** Second line, e.g. the event date and place. */
  subtitle?: string;
  /**
   * Show the original files rather than resized copies. Right for galleries of
   * modest files (about 1,280px); large camera originals should be resized.
   */
  originals?: boolean;
};

const FOCUSABLE = "button:not([disabled]), a[href]";
/** Horizontal travel, in CSS pixels, that counts as a swipe. */
const SWIPE_DISTANCE = 48;

/**
 * How the viewer fetches a photo: the file itself, or a copy resized to the width
 * it is drawn at (the window's width, or less when its height is the limit;
 * 40px and 170px are the viewer's padding, bar and thumbnail strip).
 */
function delivery(photo: LightboxPhoto, originals: boolean) {
  if (originals) return { unoptimized: true } as const;
  const ratio = (photo.width / photo.height).toFixed(4);
  return { sizes: `min(100vw - 40px, (100vh - 170px) * ${ratio})` } as const;
}

function blurProps(photo: LightboxPhoto) {
  return photo.blurDataURL ? ({ placeholder: "blur", blurDataURL: photo.blurDataURL } as const) : {};
}

/**
 * Full-screen viewer for a set of photos: the photo is drawn as large as the
 * window allows, with previous/next, a thumbnail strip, swipe and keyboard
 * navigation, and a true full-screen mode where the browser offers one.
 */
export default function PhotoLightbox({ photos, index, onIndexChange, onClose, title, subtitle, originals = false }: Props) {
  const dialog = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  // Which way the last move went, so the next photo slides in from that side.
  const [direction, setDirection] = useState<-1 | 0 | 1>(0);
  const [canFullscreen] = useState(() => typeof document !== "undefined" && document.fullscreenEnabled === true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const count = photos.length;
  const hasSiblings = count > 1;

  const go = (target: number, dir: -1 | 1) => {
    setDirection(dir);
    onIndexChange((target + count) % count);
  };
  const step = (delta: -1 | 1) => go(index + delta, delta);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void dialog.current?.requestFullscreen?.().catch(() => {});
  };

  // The key handler is bound once, so it reaches the current props through a ref.
  const actions = useRef({ step, onClose, hasSiblings });
  useEffect(() => {
    actions.current = { step, onClose, hasSiblings };
  });

  // Scroll lock, keyboard handling, focus trap and focus restore.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    const node = dialog.current;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        actions.current.onClose();
      } else if (e.key === "ArrowLeft" && actions.current.hasSiblings) {
        e.preventDefault();
        actions.current.step(-1);
      } else if (e.key === "ArrowRight" && actions.current.hasSiblings) {
        e.preventDefault();
        actions.current.step(1);
      } else if (e.key === "Tab" && dialog.current) {
        const items = Array.from(dialog.current.querySelectorAll<HTMLElement>(FOCUSABLE));
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement;
        if (!dialog.current.contains(active)) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    const onFullscreenChange = () => setIsFullscreen(document.fullscreenElement === node);

    document.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      if (node && document.fullscreenElement === node) void document.exitFullscreen().catch(() => {});
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  // Keep the current thumbnail centred in the strip.
  const firstScroll = useRef(true);
  useEffect(() => {
    const list = strip.current;
    const thumb = list?.children[index] as HTMLElement | undefined;
    if (!list || !thumb) return;
    const left = thumb.offsetLeft - (list.clientWidth - thumb.offsetWidth) / 2;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo?.({ left, behavior: firstScroll.current || reduce ? "auto" : "smooth" });
    firstScroll.current = false;
  }, [index]);

  if (typeof document === "undefined" || count === 0) return null;

  const photo = photos[index];
  const heading = photo.caption ?? title;
  const details = photo.details ?? subtitle;
  // Fetch the neighbours ahead of time so stepping does not wait on the network.
  const neighbours = hasSiblings
    ? Array.from(new Set([(index + 1) % count, (index - 1 + count) % count])).filter((i) => i !== index)
    : [];

  return createPortal(
    <div
      ref={dialog}
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label={`${title} — photo viewer`}
      onClick={onClose}
    >
      <div className={styles.bar} onClick={(e) => e.stopPropagation()}>
        <div className={styles.heading}>
          <p className={styles.title} title={heading}>
            {heading}
          </p>
          <p className={styles.meta}>
            <span className={styles.counter} aria-live="polite" aria-atomic="true">
              Photo {index + 1} of {count}
            </span>
            {details && (
              <>
                <span className={styles.dot} aria-hidden="true" />
                <span className={styles.details} title={details}>
                  {details}
                </span>
              </>
            )}
          </p>
        </div>
        <div className={styles.actions}>
          {canFullscreen && (
            <button
              type="button"
              className={styles.control}
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Exit full screen" : "Full screen"}
              aria-pressed={isFullscreen}
              data-track-event="gallery_lightbox_fullscreen"
            >
              {isFullscreen ? <Shrink size={18} aria-hidden="true" /> : <Expand size={18} aria-hidden="true" />}
            </button>
          )}
          <button
            ref={closeButton}
            type="button"
            className={styles.control}
            onClick={onClose}
            aria-label="Close photo viewer"
            data-track-event="gallery_lightbox_close"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Swipe left or right to step through the photos on a touch screen. */}
      <div
        className={styles.stage}
        onPointerDown={(e) => {
          swipeStart.current = e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const start = swipeStart.current;
          swipeStart.current = null;
          if (!start || !hasSiblings) return;
          const dx = e.clientX - start.x;
          const dy = e.clientY - start.y;
          if (Math.abs(dx) >= SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
        }}
        onPointerCancel={() => {
          swipeStart.current = null;
        }}
      >
        {/* Drawn as large as the stage allows, at the photo's own shape. */}
        <Image
          key={photo.src}
          src={photo.src}
          alt={photo.label}
          width={photo.width}
          height={photo.height}
          {...delivery(photo, originals)}
          loading="eager"
          draggable={false}
          {...blurProps(photo)}
          className={styles.image}
          data-direction={direction}
          style={{ "--ratio": `${photo.width / photo.height}` } as CSSProperties}
          onClick={(e) => e.stopPropagation()}
        />
      </div>

      {hasSiblings && (
        <>
          <button
            type="button"
            className={`${styles.control} ${styles.step} ${styles.prev}`}
            onClick={(e) => {
              e.stopPropagation();
              step(-1);
            }}
            aria-label="Previous photo"
          >
            <ChevronLeft size={24} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${styles.control} ${styles.step} ${styles.next}`}
            onClick={(e) => {
              e.stopPropagation();
              step(1);
            }}
            aria-label="Next photo"
          >
            <ChevronRight size={24} aria-hidden="true" />
          </button>

          <ul ref={strip} className={styles.strip} role="list" aria-label="All photos" onClick={(e) => e.stopPropagation()}>
            {photos.map((thumb, i) => (
              <li key={thumb.src}>
                <button
                  type="button"
                  className={styles.thumb}
                  onClick={() => i !== index && go(i, i > index ? 1 : -1)}
                  aria-label={`Show photo ${i + 1}`}
                  aria-current={i === index ? "true" : undefined}
                >
                  <Image src={thumb.src} alt="" fill sizes="72px" {...blurProps(thumb)} className={styles.thumbImage} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {neighbours.map((i) => (
        <Image
          key={photos[i].src}
          src={photos[i].src}
          alt=""
          aria-hidden="true"
          width={photos[i].width}
          height={photos[i].height}
          {...delivery(photos[i], originals)}
          loading="eager"
          className={styles.preload}
        />
      ))}
    </div>,
    document.body,
  );
}
