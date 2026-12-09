import { DEMO_ACCESS_WHATSAPP, PROTECTED_PLATFORMS } from "@/config/demoAccess";
import type { ProtectedPlatform } from "@/config/demoAccess";
import { AUTH_SITES, normalizeHostname, returnPathFor, type AuthSiteId, type PageLocation } from "./sites";

// ── Demo access: who has it, and the WhatsApp request ──────────────────────
//
// Authentication says who the visitor is; demo access is authorization, and
// it stays Intern2026's: a visitor has it when /api/auth/session reports a
// role for this site's Partner (an active membership, or Platform Admin).
// "Authenticated · No Membership" visitors (roles: []) do not.
//
// The request names the visitor's email from that same session (Firebase
// Authentication, verified on the login host) and the URL they asked for:
// https on a host this deployment serves or a protected platform's host,
// never a login, callback or sign-in service address, and without
// credential-like or ad-click parameters.

/**
 * Whether the session opens demo-access pages without a request: any role for this site's Partner, or
 * someone an Admin has already approved anywhere in Intern2026 (`approved`). The WhatsApp request is only
 * for people the team doesn't know yet.
 */
export function hasDemoAccess(roles: readonly string[], approved: boolean): boolean {
  return roles.length > 0 || approved;
}

/** Hosts a request may name: every site host with sign-in, and every protected platform. */
export function permittedRequestHosts(): ReadonlySet<string> {
  const hosts = new Set<string>(AUTH_SITES.flatMap((site) => site.hosts));
  for (const platform of Object.values(PROTECTED_PLATFORMS) as ProtectedPlatform[]) {
    for (const url of [platform.url, ...Object.values(platform.bySite)]) {
      const host = url ? normalizeHostname(new URL(url).hostname) : null;
      if (host) hosts.add(host);
    }
  }
  return hosts;
}

/**
 * The platform's address on this sign-in site when the button there checks
 * demo access first (the platform signs in under the same Partner), or null:
 * no sign-in on this host, or a site whose Partner the platform doesn't use.
 */
export function gatedPlatformUrl(platform: ProtectedPlatform, siteId: AuthSiteId | null | undefined): string | null {
  return (siteId && platform.bySite[siteId]) || null;
}

/** Ad-click and campaign parameters: they identify a click, not the page. */
const TRACKING_PARAM = /^(utm_[a-z_]+|gclid|gbraid|wbraid|dclid|fbclid|msclkid|mc_eid|_ga|_gl)$/i;

function withoutTrackingParams(search: string): string {
  const pairs = search
    .replace(/^\?/, "")
    .split("&")
    .filter((pair) => pair !== "" && !TRACKING_PARAM.test(pair.split("=")[0]));
  return pairs.length > 0 ? `?${pairs.join("&")}` : "";
}

/**
 * `raw` as a request names it, or null when it is not an https URL on a
 * permitted host (anything else — another host, a port, credentials in the
 * URL, javascript: — is refused, never rewritten).
 */
export function requestUrlFor(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username !== "" || url.password !== "" || url.port !== "") return null;
  const host = normalizeHostname(url.hostname);
  if (!host || !permittedRequestHosts().has(host)) return null;
  // The same rules as a sign-in's return: no credential parameters, nothing that leaves the host.
  const path = returnPathFor({ hostname: host, pathname: url.pathname, search: withoutTrackingParams(url.search), hash: url.hash });
  return `https://${host}${path}`;
}

/** The page the visitor is on, as a request names it (null on a host without sign-in). */
export function requestUrlForPage(page: PageLocation): string | null {
  return requestUrlFor(`https://${page.hostname}${page.pathname}${page.search}${page.hash}`);
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface DemoRequest {
  /** From requestUrlFor. */
  url: string;
  /** The signed-in visitor's email, from the session. */
  email: string;
}

/** The predefined message, word for word. */
export function demoRequestMessage({ url, email }: DemoRequest): string {
  return [
    "Hello Team,",
    "",
    "I would like to request demo access to the following platform.",
    "",
    `URL: ${url}`,
    "",
    `Registered Email: ${email}`,
    "",
    "Kindly provide me with demo access.",
    "",
    "Thank you.",
  ].join("\n");
}

/** WhatsApp Click-to-Chat with `message` filled in. */
export function whatsAppHref(message: string): string {
  return `https://wa.me/${DEMO_ACCESS_WHATSAPP.clickToChatNumber}?text=${encodeURIComponent(message)}`;
}

/**
 * The request link for this URL and email, or null when either is missing or
 * not acceptable: a request never goes out with a placeholder.
 */
export function demoRequestHref(rawUrl: string, rawEmail: string): string | null {
  const url = requestUrlFor(rawUrl);
  const email = rawEmail.trim();
  if (!url || email.length > 254 || !EMAIL.test(email)) return null;
  return whatsAppHref(demoRequestMessage({ url, email }));
}
