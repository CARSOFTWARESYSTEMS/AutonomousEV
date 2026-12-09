"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { trackDemo } from "@/lib/auth/analytics";
import { demoRequestHref, requestUrlFor } from "@/lib/auth/demoAccess";
import {
  continuedFor,
  markContinued,
  markWhatsAppOpened,
  markWhatsAppReturned,
  openWhatsApp,
  subscribeContinued,
  whatsAppVisitFor,
  type WhatsAppVisit,
} from "@/lib/auth/demoAccessState";
import { useAuth } from "./AuthProvider";

/**
 * Whether the signed-in account has requested demo access and chosen Continue
 * to Website in this browser, which opens the demo pages (`markContinued`).
 * False in the server's HTML and until the session is known.
 */
export function useDemoContinued(): boolean {
  const { status, user } = useAuth();
  const accountId = status === "authenticated" ? user?.id : null;
  return useSyncExternalStore(
    subscribeContinued,
    () => continuedFor(accountId, Date.now()),
    () => false,
  );
}

/** What a demo-access request is for. */
export interface DemoAccessTarget {
  /** A route path or a platform id: names its browser state. */
  key: string;
  /** The page or platform as people know it, and as analytics names it. */
  name: string;
  /** The URL the request names, read when needed (the page's own address can change). */
  getUrl: () => string;
}

export interface DemoRequest {
  /** The URL as the message names it, or null when it can't be named. */
  requestUrl: string | null;
  /** Whether WhatsApp can be opened: signed in with an email, on a permitted URL. */
  ready: boolean;
  /** WhatsApp was opened from this tab for this target (and whether the visitor has come back since). */
  visit: WhatsAppVisit | null;
  /** A "Check access again" is running. */
  checking: boolean;
  /** The last check found no demo access yet. */
  notYet: boolean;
  /** Opens WhatsApp. Call it straight from a click. */
  openRequest: () => void;
  /** Re-reads the session, for an approval made since. */
  checkAgain: () => Promise<void>;
  /** Continue to Website after the request: the demo pages open for this account (`markContinued`). */
  continueToWebsite: () => void;
}

/**
 * A demo-access request for `target` by the signed-in visitor: the WhatsApp
 * link, opening it, and the visitor's return.
 *
 * Coming back (the tab visible or focused again, or restored from the
 * back/forward cache) re-reads the session at once, so an approval made in
 * the meantime opens the target without signing in again. Coming back is
 * never taken as a sent request: Click-to-Chat reports nothing.
 */
export function useDemoRequest(target: DemoAccessTarget): DemoRequest {
  const { site, user, refresh } = useAuth();
  // Browser state, read on the client's first render; nothing reads it into the server's HTML.
  const [visit, setVisit] = useState<WhatsAppVisit | null>(() => (typeof window === "undefined" ? null : whatsAppVisitFor(target.key)));
  const [checking, setChecking] = useState(false);
  const [notYet, setNotYet] = useState(false);
  // Opened from this page load: wait for the visitor to leave and come back. A visit from before (a reload, or
  // this tab navigated to WhatsApp and back without the back/forward cache) has already come back.
  const openedHere = useRef(false);
  const waiting = useRef(false);
  const left = useRef(false);

  const { key, name, getUrl } = target;
  const requestUrl = requestUrlFor(getUrl());
  const ready = Boolean(site && user && requestUrl && demoRequestHref(requestUrl, user.email));

  const cameBack = useCallback(() => {
    markWhatsAppReturned(key);
    setVisit((v) => (v && !v.returned ? { ...v, returned: true } : v));
    if (site) trackDemo("demo_website_returned", site, name, "demo_required");
    setNotYet(false);
    void refresh();
  }, [key, name, site, refresh]);
  const cameBackRef = useRef(cameBack);
  useEffect(() => {
    cameBackRef.current = cameBack;
  }, [cameBack]);

  // A visit from an earlier page load that never came back has come back now.
  useEffect(() => {
    const stored = whatsAppVisitFor(key);
    if (stored && !stored.returned && !openedHere.current) cameBackRef.current();
  }, [key]);

  // Attached for the component's life, so the blur that opening WhatsApp causes is never missed.
  useEffect(() => {
    const leave = () => {
      if (waiting.current) left.current = true;
    };
    const back = () => {
      if (!waiting.current || !left.current || document.visibilityState !== "visible") return;
      waiting.current = false;
      left.current = false;
      cameBackRef.current();
    };
    const onVisibility = () => (document.visibilityState === "hidden" ? leave() : back());
    // Restored from the back/forward cache after WhatsApp opened in this tab.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) back();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", leave);
    window.addEventListener("pagehide", leave);
    window.addEventListener("focus", back);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", leave);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("focus", back);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  const openRequest = useCallback(() => {
    // Read now: the page's address and the session's email as they are at the click.
    const href = user ? demoRequestHref(getUrl(), user.email) : null;
    if (!site || !href) return;
    const now = Date.now();
    trackDemo("demo_whatsapp_clicked", site, name, "demo_required");
    openedHere.current = true;
    waiting.current = true;
    left.current = false;
    markWhatsAppOpened(key, now);
    setVisit({ at: now, returned: false });
    setNotYet(false);
    openWhatsApp(href);
  }, [site, user, getUrl, name, key]);

  const checkAgain = useCallback(async () => {
    setChecking(true);
    setNotYet(false);
    await refresh();
    setChecking(false);
    // Still mounted only if access didn't open the target; the caller decides what a granted answer shows.
    setNotYet(true);
  }, [refresh]);

  const continueToWebsite = useCallback(() => {
    // The request is for a demo, scheduled offline over WhatsApp; it doesn't hold back the pages.
    if (user) markContinued(user.id, Date.now());
  }, [user]);

  return { requestUrl, ready, visit, checking, notYet, openRequest, checkAgain, continueToWebsite };
}
