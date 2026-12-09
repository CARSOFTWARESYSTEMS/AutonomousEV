// ── Demo access requests over WhatsApp ─────────────────────────────────────
//
// The one place that holds where demo-access requests go and which external
// platforms open only with demo access. Which of this site's own pages need
// demo access is in src/config/premiumAuthRoutes.ts (`demoAccess`).
//
// A request is a WhatsApp Click-to-Chat link with a predefined message
// (src/lib/auth/demoAccess.ts). The visitor sends it themselves; nothing here
// can tell whether they did. Approval is a membership on the site's Partner,
// granted by an Admin in Intern2026, and reaches the site through the roles
// /api/auth/session reports: opening WhatsApp unlocks nothing.

import type { AuthSiteId } from "@/lib/auth/sites";

export const DEMO_ACCESS_WHATSAPP = {
  /** The number as people read it. */
  displayNumber: "+91 9108206147",
  /** The same number for wa.me: country code and number, no "+", spaces or leading zero. */
  clickToChatNumber: "919108206147",
} as const;

export interface ProtectedPlatform {
  /** Stable id, used for browser state and analytics; never shown. */
  id: string;
  /** The platform as the request dialog and analytics name it. */
  name: string;
  /** Where its button goes in the page's HTML, and on every site `bySite` doesn't list. */
  url: string;
  /**
   * The platform's own address for each sign-in site whose Partner it signs
   * in under too. Only there does the button ask for sign-in and demo access
   * first, because only there is the site's answer the platform's answer.
   * Every host must be one demo-access requests may name.
   */
  bySite: Partial<Record<AuthSiteId, string>>;
}

/**
 * Platforms on other hosts whose buttons on this site ask for sign-in and
 * demo access before they open, on the sites `bySite` lists. Anywhere else
 * the button is a plain link to `url`, and the platform's own sign-in decides
 * (CubeTwin checks sign-in and demo access on its own hosts).
 */
export const PROTECTED_PLATFORMS = {
  cubetwin: {
    id: "cubetwin",
    name: "CubeTwin Platform",
    url: "https://cubetwin.ev.engineer/",
    // One CubeTwin deployment, signed in under each brand's own Partner (Intern2026 AUTH_PROVIDERS).
    bySite: { ev_engineer: "https://cubetwin.ev.engineer/", gamyaa: "https://cubetwin.gamyaa.in/" },
  },
} as const satisfies Record<string, ProtectedPlatform>;
