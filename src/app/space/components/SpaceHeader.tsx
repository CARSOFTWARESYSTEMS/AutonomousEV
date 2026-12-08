"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { Orbit, Menu, X } from "lucide-react";
import AuthNavControl, { AuthMenuEntry } from "@/components/auth/AuthNavControl";
import { useMobileMenuLock } from "@/hooks/useMobileMenuLock";
import { EOI_FORM_URL } from "@/lib/eoi";
import { FONT_MANROPE } from "../fonts";
import styles from "../space.module.css";
import { SPACE_INITIATIVE } from "@/data/space-initiative";
import { GAMYAA_SPACE, STELLR_SPACE } from "@/data/space-host-brands";
import { useHostBrand } from "@/components/HostBrandContext";
import { ITELEMATICS } from "@/data/public-entities";

/** EV.ENGINEER's own address. Not "/": this header is also served on aerospace.ishavasyam.org, where "/" is that host's root. */
const EV_ENGINEER_URL = "https://ev.engineer/";

const navItems = [
  { label: "Home", href: "#home" },
  { label: "Mission Path", href: "#pathway" },
  { label: "Research", href: "#research" },
  { label: "Labs", href: "#labs" },
  { label: "Research Themes", href: "#projects" },
  { label: "Vision & References", href: "#vision" },
  { label: "Community", href: "#community" },
  { label: "iTelematics", href: ITELEMATICS.canonicalUrl },
  { label: "EV.ENGINEER", href: EV_ENGINEER_URL },
];

export type BrandLink = { label: string; href: string };

const brandNameStyle: React.CSSProperties = { fontFamily: FONT_MANROPE, fontWeight: 800, letterSpacing: "-0.02em", color: "#fff", whiteSpace: "nowrap" };

/** The orbit badge beside the brand name. */
function BrandMark() {
  return (
    <span
      aria-hidden="true"
      style={{
        width: 34,
        height: 34,
        flexShrink: 0,
        borderRadius: 10,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #7C3AED, #06B6D4)",
      }}
    >
      <Orbit size={18} color="#fff" />
    </span>
  );
}

/**
 * Widest viewport (px) that still uses the compact header + menu. The full
 * single-line desktop header needs about 1,410px of layout width with Login
 * (measured with the "ISHAVASYAM.ORG /space" brand); 1440px leaves room for a
 * classic Windows scrollbar, which takes 17px. Must match the header media
 * query in ../space.module.css.
 */
export const SPACE_HEADER_COMPACT_MAX = 1439;

export default function SpaceHeader({
  basePath = "",
  brandLinks,
  brandName: brandNameProp,
}: {
  basePath?: string;
  /** Replaces the default brand links (iTelematics, EV.ENGINEER) for pages with their own attribution. */
  brandLinks?: BrandLink[];
  /**
   * A host's own name as the only brand, leading to the top of Space, in place
   * of "ISHAVASYAM.ORG /space" and the hidden host swap below. For a page built
   * for one host (aerospace.stellrspace.com's own copies), whose HTML names only
   * it. Without it, the host brand of the page, if any (HostBrandContext).
   */
  brandName?: string;
}) {
  const hostBrand = useHostBrand();
  const brandName = brandNameProp ?? hostBrand?.name;
  // The brand is the link to the organisation, so a page's own list never repeats it as a menu item.
  const items = (brandLinks ? [...navItems.filter((item) => item.href.startsWith("#")), ...brandLinks] : navItems).filter((item) => item.href !== SPACE_INITIATIVE.url);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  useMobileMenuLock(mobileOpen, setMobileOpen, mobileToggleRef, SPACE_HEADER_COMPACT_MAX);
  return (
    <>
      {/* ── Header ── */}
      <header
        className={styles.headerBar}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          background: "rgba(9,11,29,0.85)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(255,255,255,0.05)",
          height: 60,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexShrink: 0,
          }}
        >
          {brandName ? (
            <a href={`${basePath}#home`} style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, textDecoration: "none" }}>
              <BrandMark />
              <span className={styles.headerBrandName} style={brandNameStyle}>
                {brandName}
              </span>
            </a>
          ) : (
            <>
              {/* The brand: the organisation, which leads to its own site, and the section, which leads to the top of Space. */}
              <div className={styles.brandDefault}>
                <a
                  href={SPACE_INITIATIVE.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, textDecoration: "none" }}
                >
                  <BrandMark />
                  <span className={styles.headerBrandName} style={brandNameStyle}>
                    {SPACE_INITIATIVE.brand}
                  </span>
                </a>
                <a
                  href={`${basePath}#home`}
                  aria-label="/space: the top of the Space page"
                  className={styles.headerBrandName}
                  style={{ fontFamily: FONT_MANROPE, fontWeight: 700, letterSpacing: "-0.01em", color: "#B39DDB", whiteSpace: "nowrap", textDecoration: "none", marginLeft: -4 }}
                >
                  /space
                </a>
              </div>
              {/* On aerospace.stellrspace.com the brand is STELLR SPACE, leading to the top of Space.
                  Hidden until <html data-space-brand="stellr"> (SpaceBrandHostFlag) shows it in place of the brand above. */}
              <a href={`${basePath}#home`} hidden className={styles.brandStellr} style={{ minWidth: 0, textDecoration: "none" }}>
                <BrandMark />
                <span className={styles.headerBrandName} style={brandNameStyle}>
                  {STELLR_SPACE.name}
                </span>
              </a>
              {/* On aerospace.gamyaa.in the brand is GAMYAA (its mark and wordmark), leading to the top of Space.
                  Hidden until <html data-space-brand="gamyaa">; lazy, so no other host downloads the artwork. */}
              <a href={`${basePath}#home`} hidden className={styles.brandGamyaa} style={{ minWidth: 0, textDecoration: "none" }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- small vector brand artwork at its own ratio */}
                <img src={GAMYAA_SPACE.mark} alt="" width={39} height={32} loading="lazy" decoding="async" className={styles.brandGamyaaMark} />
                {/* eslint-disable-next-line @next/next/no-img-element -- small vector brand artwork at its own ratio */}
                <img src={GAMYAA_SPACE.wordmark} alt={GAMYAA_SPACE.name} width={145} height={15} loading="lazy" decoding="async" className={styles.brandGamyaaWordmark} />
              </a>
            </>
          )}
        </div>

        <nav
          aria-label="Space section navigation"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 2,
            flex: 1,
            justifyContent: "center",
          }}
          className={styles.headerNavDesktop}
        >
          {items.map((item) => {
            const isInternalRoute = item.href === "/";
            const isExternal = item.href.startsWith("http");
            const borderedStyle: React.CSSProperties = {
              padding: "6px 10px",
              borderRadius: 8,
              fontWeight: 600,
              fontSize: 13,
              background:
                "linear-gradient(135deg, rgba(124,58,237,0.3), rgba(59,130,246,0.2))",
              border: "1px solid rgba(124,58,237,0.4)",
              color: "#B39DDB",
              textDecoration: "none",
              display: "block",
              marginLeft: 8,
              whiteSpace: "nowrap",
            };
            if (isInternalRoute) {
              return (
                <Link
                  key={item.label}
                  href={
                    item.href.startsWith("#")
                      ? `${basePath}${item.href}`
                      : item.href
                  }
                  style={borderedStyle}
                >
                  {item.label}
                </Link>
              );
            }
            if (isExternal) {
              return (
                <a
                  key={item.label}
                  href={
                    item.href.startsWith("#")
                      ? `${basePath}${item.href}`
                      : item.href
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  style={borderedStyle}
                >
                  {item.label}
                </a>
              );
            }
            const linkStyle: React.CSSProperties = {
              padding: "6px 7px",
              borderRadius: 8,
              color: "#B5B8C9",
              fontSize: 13,
              fontWeight: 500,
              textDecoration: "none",
              transition: "color 0.2s, background 0.2s",
              display: "block",
              whiteSpace: "nowrap",
            };
            return (
              <a
                key={item.label}
                href={
                  item.href.startsWith("#")
                    ? `${basePath}${item.href}`
                    : item.href
                }
                style={linkStyle}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = "#fff";
                  e.currentTarget.style.background = "rgba(255,255,255,0.05)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = "#B5B8C9";
                  e.currentTarget.style.background = "transparent";
                }}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexShrink: 0,
          }}
        >
          {/* On phones Login moves into the opened menu, like Express Interest. */}
          <div className={styles.headerAuthBar}>
            <AuthNavControl variant="space" />
          </div>
          <a
            href={EOI_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Express Interest (opens the iTelematics contact page in a new tab)"
            className={styles.headerCtaDesktop}
            style={{
              alignItems: "center",
              minHeight: 40,
              padding: "0 16px",
              borderRadius: 10,
              background: "linear-gradient(135deg, #7C3AED, #06B6D4)",
              border: "none",
              color: "#fff",
              fontWeight: 600,
              fontSize: 13,
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            Express Interest
          </a>
          <button
            type="button"
            ref={mobileToggleRef}
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="space-mobile-menu"
            style={{
              alignItems: "center",
              justifyContent: "center",
              width: 44,
              height: 44,
              marginRight: -10,
              background: "none",
              border: "none",
              borderRadius: 10,
              color: "#fff",
              cursor: "pointer",
              padding: 0,
            }}
            className={styles.headerToggle}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {/* Mobile menu */}
      {mobileOpen && (
        <div
          id="space-mobile-menu"
          className={styles.mobileMenu}
          style={{
            position: "fixed",
            top: 60,
            left: 0,
            right: 0,
            zIndex: 99,
            background: "rgba(9,11,29,0.98)",
            borderBottom: "1px solid rgba(255,255,255,0.07)",
            padding: "20px 24px",
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <div className={styles.headerAuthMenu}>
            <AuthMenuEntry variant="space" onNavigate={() => setMobileOpen(false)} />
          </div>
          {items.map((item) => {
            const isInternalRoute = item.href === "/";
            const isExternal = item.href.startsWith("http");
            const borderedStyle: React.CSSProperties = {
              marginTop: 4,
              padding: "10px 16px",
              borderRadius: 10,
              fontWeight: 600,
              background:
                "linear-gradient(135deg, rgba(124,58,237,0.3), rgba(59,130,246,0.2))",
              border: "1px solid rgba(124,58,237,0.4)",
              color: "#B39DDB",
              fontSize: 15,
              textDecoration: "none",
              textAlign: "center",
            };
            if (isInternalRoute) {
              return (
                <Link
                  key={item.label}
                  href={
                    item.href.startsWith("#")
                      ? `${basePath}${item.href}`
                      : item.href
                  }
                  onClick={() => setMobileOpen(false)}
                  style={borderedStyle}
                >
                  {item.label}
                </Link>
              );
            }
            if (isExternal) {
              return (
                <a
                  key={item.label}
                  href={
                    item.href.startsWith("#")
                      ? `${basePath}${item.href}`
                      : item.href
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  style={borderedStyle}
                >
                  {item.label}
                </a>
              );
            }
            const linkStyle: React.CSSProperties = {
              padding: "10px 0",
              color: "#B5B8C9",
              fontSize: 15,
              textDecoration: "none",
              borderBottom: "1px solid rgba(255,255,255,0.05)",
            };
            return (
              <a
                key={item.label}
                href={
                  item.href.startsWith("#")
                    ? `${basePath}${item.href}`
                    : item.href
                }
                onClick={() => setMobileOpen(false)}
                style={linkStyle}
              >
                {item.label}
              </a>
            );
          })}
          <a
            href={EOI_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Express Interest (opens the iTelematics contact page in a new tab)"
            onClick={() => setMobileOpen(false)}
            style={{
              marginTop: 12,
              padding: "12px",
              borderRadius: 10,
              textAlign: "center",
              background: "linear-gradient(135deg, #7C3AED, #06B6D4)",
              color: "#fff",
              fontWeight: 600,
              fontSize: 14,
              textDecoration: "none",
            }}
          >
            Express Interest
          </a>
        </div>
      )}
    </>
  );
}
