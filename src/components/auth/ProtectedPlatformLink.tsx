"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { MouseEvent, ReactNode } from "react";
import { PROTECTED_PLATFORMS } from "@/config/demoAccess";
import { trackDemo } from "@/lib/auth/analytics";
import { hasDemoAccess, requestUrlFor } from "@/lib/auth/demoAccess";
import { clearContinueTo, markContinueTo, peekContinueTo, takeRequestFor } from "@/lib/auth/demoAccessState";
import { useAuth } from "./AuthProvider";
import DemoAccessDialog, { type DemoDialogMode } from "./DemoAccessDialog";
import { useDemoRequest, type DemoAccessTarget } from "./useDemoRequest";

type PlatformId = keyof typeof PROTECTED_PLATFORMS;

/**
 * A button to a protected platform on another host (CubeTwin Platform). It
 * stays a real link — crawlers, previews and hosts without sign-in follow it
 * as before — but on a host with sign-in a click opens the platform only for
 * a visitor with demo access. Anyone else gets the dialog: Login first
 * (returning to `returnHash` on this page and carrying on), then the
 * WhatsApp request, or Continue once access is there.
 *
 * This decides only whether the button opens the platform. The platform
 * itself is public at its address until it checks sign-in on its own host.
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
  const { status, site, roles, justSignedIn, startLogin, announce } = useAuth();
  const [open, setOpen] = useState(false);
  // A Login started from this button, back in this tab (read on the client's first render; the server has no storage).
  const [continuing, setContinuing] = useState(() => typeof window !== "undefined" && peekContinueTo(Date.now()) === platform.id);
  const getUrl = useCallback(() => platform.url, [platform.url]);
  const target = useMemo<DemoAccessTarget>(() => ({ key: platform.id, name: platform.name, getUrl }), [platform.id, platform.name, getUrl]);
  const request = useDemoRequest(target);
  const access = status === "authenticated" && hasDemoAccess(roles);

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
    if (!access || !site || !takeRequestFor(platform.id, Date.now())) return;
    trackDemo("demo_access_granted", site, platform.name, "granted");
    announce(`Demo access approved. You can now open ${platform.name}.`);
  }, [access, site, platform.id, platform.name, announce]);

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    // No sign-in on this host (local development, previews), or access already: the link opens as it always has.
    if (status === "none" || access) return;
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
    const url = requestUrlFor(platform.url);
    if (url) window.open(url, "_blank", "noopener,noreferrer");
    setOpen(false);
    setContinuing(false);
  };

  return (
    <>
      <a href={platform.url} className={className} target="_blank" rel="noopener noreferrer" onClick={onClick} {...attributes}>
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
