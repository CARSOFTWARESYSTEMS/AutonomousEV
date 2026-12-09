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
  /** Where its button goes. Its host must be one demo-access requests may name. */
  url: string;
}

/**
 * Platforms on other hosts whose buttons on this site ask for sign-in and
 * demo access before they open. The button decides only whether to open the
 * link: the platform itself stays reachable at its address until it checks
 * sign-in itself.
 */
export const PROTECTED_PLATFORMS = {
  cubetwin: { id: "cubetwin", name: "CubeTwin Platform", url: "https://cubetwin.ev.engineer/" },
} as const satisfies Record<string, ProtectedPlatform>;
