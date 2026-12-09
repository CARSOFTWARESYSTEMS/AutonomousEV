import { trackEvent } from "@/utils/analytics";
import { pageLabelFor } from "./loginContext";
import type { AuthSite } from "./sites";

export type AuthEventName =
  | "login_header_click"
  | "login_success_return"
  | "workspace_open"
  // The optional premium prompt (five minutes into an anonymous visit).
  | "premium_login_prompt_shown"
  | "premium_login_prompt_login"
  | "premium_login_prompt_continue"
  // The required-login gate on premium routes.
  | "premium_route_gate_shown"
  | "premium_route_login_started"
  | "premium_route_login_success";

/**
 * Sign-in events through the site's existing analytics. Parameters are the
 * site, host, path (no query, which can carry personal data), the page's
 * label and how the event came about: never a name, email, role, token or
 * session id.
 */
export function trackAuth(name: AuthEventName, site: AuthSite, params: Record<string, string> = {}): void {
  if (typeof window === "undefined") return;
  trackEvent(name, {
    site: site.id,
    hostname: window.location.hostname,
    page_path: window.location.pathname,
    page_label: pageLabelFor(window.location.pathname, document.title),
    ...params,
  });
}

// ── Demo-access requests ────────────────────────────────────────────────────
//
// There is no "sent" event: WhatsApp Click-to-Chat reports nothing back, so
// opening WhatsApp (demo_whatsapp_clicked) and coming back
// (demo_website_returned) are all the site can know.

export type DemoEventName =
  | "demo_login_started"
  | "demo_login_success"
  | "demo_access_modal_viewed"
  | "demo_whatsapp_clicked"
  | "demo_website_returned"
  | "demo_access_granted";

/** signed_out: no session · demo_required: signed in, no role for this site · granted: has a role. */
export type DemoAccessStatus = "signed_out" | "demo_required" | "granted";

/** Intern2026's login hosts sign in with Google through Firebase Authentication, and nothing else. */
export const AUTHENTICATION_PROVIDER = "google";

/**
 * A demo-access event. Its parameters are the site, host, path, the
 * platform's name and the access status: never the email, the requested URL
 * with its query, the WhatsApp message or its link (which carries the email).
 * Device category is GA's own dimension.
 */
export function trackDemo(name: DemoEventName, site: AuthSite, platformName: string, accessStatus: DemoAccessStatus): void {
  if (typeof window === "undefined") return;
  trackEvent(name, {
    site: site.id,
    hostname: window.location.hostname,
    page_path: window.location.pathname,
    platform_name: platformName,
    authentication_provider: AUTHENTICATION_PROVIDER,
    access_status: accessStatus,
  });
}
