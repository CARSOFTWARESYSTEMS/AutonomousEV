"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { MouseEvent, ReactNode } from "react";
import { PROTECTED_PLATFORMS } from "@/config/demoAccess";
import { trackDemo } from "@/lib/auth/analytics";
import { gatedPlatformUrl, hasDemoAccess, requestUrlFor } from "@/lib/auth/demoAccess";
import { clearContinueTo, markContinueTo, peekContinueTo, takeRequestFor } from "@/lib/auth/demoAccessState";
import { authSiteForHost } from "@/lib/auth/sites";
import { useAuth } from "./AuthProvider";
import DemoAccessDialog, { type DemoDialogMode } from "./DemoAccessDialog";
import { useDemoContinued, useDemoRequest, type DemoAccessTarget } from "./useDemoRequest";

type PlatformId = keyof typeof PROTECTED_PLATFORMS;

/**
 * A button to a protected platform on another host (CubeTwin Platform). It
 * stays a real link — crawlers, previews and hosts without sign-in follow it
 * as before. On a sign-in site whose Partner the platform also signs in
 * under (`bySite` in src/config/demoAccess.ts), it points at the platform's
 * address for that site, and a click opens the platform only for a visitor
 * with demo access. Anyone else there gets the dialog: Login first
 * (returning to `returnHash` on this page and carrying on), then the
 * WhatsApp request, or Continue once access is there.
 *
 * On any other site the button stays a plain link: this site's roles say
 * nothing about another Partner's, so the platform's own sign-in decides.
 */
export default function ProtectedPlatformLink({
  platform: platformId,
  returnHash,
  className,
  children,
  ...attributes
}: {
  platform: PlatformId;
  /** Where on this page a Login started here comes back to, e.g. "#tutorial-cubetwin". */
  returnHash?: string;
  className?: string;
  children: ReactNode;
} & Record<`data-${string}`, string>) {
  const platform = PROTECTED_PLATFORMS[platformId];
  const { status, site, roles, approved: known, justSignedIn, startLogin, announce } = useAuth();
  const [open, setOpen] = useState(false);
  // A Login started from this button, back in this tab (read on the client's first render; the server has no storage).
  const [continuing, setContinuing] = useState(() => typeof window !== "undefined" && peekContinueTo(Date.now()) === platform.id);
  // The site is known once the session has answered; until then (and in the server's HTML) the link is the default one.
  const gatedUrl = gatedPlatformUrl(platform, site?.id);
  const href = gatedUrl ?? platform.url;
  const getUrl = useCallback(() => href, [href]);
  const target = useMemo<DemoAccessTarget>(() => ({ key: platform.id, name: platform.name, getUrl }), [platform.id, platform.name, getUrl]);
  const request = useDemoRequest(target);
  const approved = status === "authenticated" && hasDemoAccess(roles, known);
  // Requested and continued to the website: the platform opens too (the request is for a demo, not a gate).
  const continued = useDemoContinued();
  const access = approved || continued;

  const mode: DemoDialogMode =
    status === "loading" ? "checking" : status === "unavailable" ? "unavailable" : status !== "authenticated" ? "signedOut" : access ? "granted" : "request";

  // Back from a Login started here: once the session is known, the marker has done its work.
  const settled = status !== "loading";
  useEffect(() => {
    if (continuing && settled) clearContinueTo();
  }, [continuing, settled]);
  // Signed in by that Login: carry on where it left off. A cancelled sign-in just leaves the page as it was.
  const dialogOpen = open || (continuing && justSignedIn && status === "authenticated");

  // A request this browser made has been approved: say so once.
  useEffect(() => {
    if (!gatedUrl || !approved || !site || !takeRequestFor(platform.id, Date.now())) return;
    trackDemo("demo_access_granted", site, platform.name, "granted");
    announce(`Demo access approved. You can now open ${platform.name}.`);
  }, [gatedUrl, approved, site, platform.id, platform.name, announce]);

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    // No sign-in on this host (local development, previews), a site whose Partner the platform doesn't sign in
    // under, or access already: the link opens as it always has. Read from the host, not the session: it may not
    // have answered yet.
    if (!gatedPlatformUrl(platform, authSiteForHost(window.location.hostname)?.id) || status === "none" || access) return;
    event.preventDefault();
    // Safari doesn't focus a clicked link; the dialog gives focus back to whatever had it.
    event.currentTarget.focus({ preventScroll: true });
    setOpen(true);
  };

  const login = () => {
    if (site) trackDemo("demo_login_started", site, platform.name, "signed_out");
    markContinueTo(platform.id, Date.now());
    startLogin("premium_route_required", { label: platform.name, hash: returnHash });
  };

  const continueToPlatform = () => {
    const url = requestUrlFor(href);
    if (url) window.open(url, "_blank", "noopener,noreferrer");
    setOpen(false);
    setContinuing(false);
  };

  return (
    <>
      <a href={href} className={className} target="_blank" rel="noopener noreferrer" onClick={onClick} {...attributes}>
        {children}
      </a>
      <DemoAccessDialog
        open={dialogOpen}
        mode={mode}
        target={target}
        request={request}
        family="space"
        onClose={() => {
          setOpen(false);
          setContinuing(false);
        }}
        onLogin={login}
        onContinue={continueToPlatform}
      />
    </>
  );
}
