"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { PROTECTED_PLATFORMS } from "@/config/demoAccess";
import { routeConfigFor } from "@/config/premiumAuthRoutes";
import { trackAuth, trackDemo, type AuthEventName } from "@/lib/auth/analytics";
import { hasDemoAccess } from "@/lib/auth/demoAccess";
import { peekContinueTo } from "@/lib/auth/demoAccessState";
import { currentLoginContext, type SiteLoginTrigger } from "@/lib/auth/loginContext";
import {
  announceSessionChange,
  markLoginPending,
  quietPromptForSession,
  STORAGE_KEYS,
  takeLoginPending,
} from "@/lib/auth/promptState";
import { checkSession, endSession, type AuthUser } from "@/lib/auth/session";
import { authSiteForHost, loginHref, normalizeHostname, workspaceUrlFor, type AuthSite } from "@/lib/auth/sites";
import AuthNotice from "./AuthNotice";
import LoginPrompt from "./LoginPrompt";

/**
 * - loading: not known yet (always the state on the server and at hydration)
 * - none: this host has no sign-in service
 * - unavailable: the service gave no usable answer; Login stays hidden
 */
export type AuthStatus = "loading" | "none" | "unavailable" | "anonymous" | "authenticated";

export interface AuthNoticeMessage {
  id: number;
  text: string;
  tone: "info" | "error";
}

interface AuthState {
  status: AuthStatus;
  site: AuthSite | null;
  user: AuthUser | null;
  /** The session's roles for this site's Partner; empty unless signed in. Demo access reads them. */
  roles: readonly string[];
  /** An Admin has already approved this person somewhere in Intern2026: no demo-access request for them. */
  approved: boolean;
}

export interface StartLoginOptions {
  /** What the sign-in is for, when it is not the page itself ("CubeTwin Platform"). */
  label?: string;
  /** Where on the page to return to, when it is not the current #hash. */
  hash?: string;
}

interface AuthContextValue extends AuthState {
  workspaceUrl: string | null;
  /** A Login click in this tab has just come back signed in (this page load). */
  justSignedIn: boolean;
  /** Re-reads the session and resolves with the status it leaves. */
  refresh: () => Promise<AuthStatus>;
  /** Sends the browser to this site's sign-in, returning to the current page. */
  startLogin: (trigger: SiteLoginTrigger, options?: StartLoginOptions) => void;
  signOut: () => Promise<void>;
  /** A short message in the sign-in notice. */
  announce: (text: string, tone?: AuthNoticeMessage["tone"]) => void;
}

const AuthContext = createContext<AuthContextValue>({
  status: "none",
  site: null,
  user: null,
  roles: [],
  approved: false,
  workspaceUrl: null,
  justSignedIn: false,
  refresh: async () => "none",
  startLogin: () => {},
  signOut: async () => {},
  announce: () => {},
});

export const useAuth = () => useContext(AuthContext);

/** The analytics event for a Login click, by what offered it. */
const LOGIN_START_EVENTS: Record<SiteLoginTrigger, AuthEventName> = {
  header_login: "login_header_click",
  five_minute_prompt: "premium_login_prompt_login",
  premium_route_required: "premium_route_login_started",
};

/** A tab coming back to the front re-checks at most this often; other tabs' sign-ins arrive by storage event. */
const VISIBILITY_RECHECK_MS = 15_000;

const sameUser = (a: AuthUser | null, b: AuthUser | null) =>
  a === b || (a !== null && b !== null && a.id === b.id && a.name === b.name && a.email === b.email);

const sameRoles = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((role, i) => role === b[i]);

const NO_ROLES: readonly string[] = [];

const INITIAL_STATE: AuthState = { status: "loading", site: null, user: null, roles: NO_ROLES, approved: false };

/**
 * A demo-access sign-in that has just come back: the page's own (a
 * demoAccess route) or the platform its Login was for.
 */
function demoSignInTarget(): string | null {
  const route = routeConfigFor(window.location.pathname);
  if (route?.demoAccess) return route.label;
  const key = peekContinueTo(Date.now());
  const platform = Object.values(PROTECTED_PLATFORMS).find((p) => p.id === key);
  return platform?.name ?? null;
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(INITIAL_STATE);
  const [notice, setNotice] = useState<AuthNoticeMessage | null>(null);
  const [justSignedIn, setJustSignedIn] = useState(false);
  // Mirrors `state` for callbacks; only apply() changes either.
  const stateRef = useRef(INITIAL_STATE);
  const checkSeq = useRef(0);
  const lastCheckAt = useRef(0);

  const announce = useCallback((text: string, tone: AuthNoticeMessage["tone"] = "info") => {
    setNotice({ id: Date.now(), text, tone });
  }, []);
  const dismissNotice = useCallback(() => setNotice(null), []);

  const apply = useCallback((next: AuthState) => {
    const prev = stateRef.current;
    if (prev.status === next.status && prev.site === next.site && sameUser(prev.user, next.user) && sameRoles(prev.roles, next.roles) && prev.approved === next.approved) return;
    stateRef.current = next;
    setState(next);
  }, []);

  const refresh = useCallback(async (): Promise<AuthStatus> => {
    const site = authSiteForHost(window.location.hostname);
    if (!site) {
      apply({ status: "none", site: null, user: null, roles: NO_ROLES, approved: false });
      return "none";
    }
    const seq = ++checkSeq.current;
    lastCheckAt.current = Date.now();
    const result = await checkSession(normalizeHostname(window.location.hostname) ?? "");
    if (seq !== checkSeq.current) return stateRef.current.status;

    const prev = stateRef.current;
    if (result.kind === "unavailable") {
      // Only the first answer decides that sign-in is unavailable; a failed re-check keeps what the visitor sees.
      if (prev.status === "loading") apply({ status: "unavailable", site, user: null, roles: NO_ROLES, approved: false });
      return stateRef.current.status;
    }

    // A Login click in this tab that has now come back: signed in, or not (failed or cancelled).
    const trigger = takeLoginPending(Date.now());
    if (result.kind === "authenticated") {
      apply({ status: "authenticated", site, user: result.user, roles: result.roles, approved: result.approved });
      if (trigger) {
        setJustSignedIn(true);
        trackAuth("login_success_return", site, { trigger });
        if (trigger === "premium_route_required") trackAuth("premium_route_login_success", site, { trigger });
        const demoTarget = demoSignInTarget();
        if (demoTarget) trackDemo("demo_login_success", site, demoTarget, hasDemoAccess(result.roles, result.approved) ? "granted" : "demo_required");
        announceSessionChange(Date.now());
      }
    } else {
      apply({ status: "anonymous", site, user: null, roles: NO_ROLES, approved: false });
      if (trigger) announce("Sign-in wasn’t completed. You can keep browsing, or log in again from the menu.");
    }
    return stateRef.current.status;
  }, [apply, announce]);

  useEffect(() => {
    // The first check, deferred a tick so it never competes with hydration.
    const first = window.setTimeout(() => void refresh(), 0);

    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastCheckAt.current < VISIBILITY_RECHECK_MS) return;
      void refresh();
    };
    // Back/forward cache: the page comes back as it was, possibly from the login host.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) void refresh();
    };
    // Another tab of this site signed in or out.
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEYS.sessionChanged) void refresh();
    };

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("storage", onStorage);
    return () => {
      window.clearTimeout(first);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("storage", onStorage);
    };
  }, [refresh]);

  const startLogin = useCallback((trigger: SiteLoginTrigger, options: StartLoginOptions = {}) => {
    const { site } = stateRef.current;
    // Read at click time, so the return is the page the visitor is on now, after any in-app navigation.
    const { hostname, pathname, search, hash } = window.location;
    const context = currentLoginContext(trigger);
    const href = loginHref(
      { hostname, pathname, search, hash: options.hash ?? hash },
      options.label ? { ...context, label: options.label } : context,
    );
    if (!site || !href) return;
    trackAuth(LOGIN_START_EVENTS[trigger], site, { trigger });
    markLoginPending(trigger, Date.now());
    window.location.assign(href);
  }, []);

  const signOut = useCallback(async () => {
    const { site } = stateRef.current;
    if (!site) return;
    if (!(await endSession())) {
      announce("We couldn’t sign you out. Please try again.", "error");
      return;
    }
    checkSeq.current++;
    apply({ status: "anonymous", site, user: null, roles: NO_ROLES, approved: false });
    setJustSignedIn(false);
    quietPromptForSession();
    announceSessionChange(Date.now());
    announce("You’re signed out of this site.");
  }, [apply, announce]);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      workspaceUrl: state.site ? workspaceUrlFor(state.site) : null,
      justSignedIn,
      refresh,
      startLogin,
      signOut,
      announce,
    }),
    [state, justSignedIn, refresh, startLogin, signOut, announce],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      {state.site && <LoginPrompt />}
      {state.site && <AuthNotice notice={notice} onDismiss={dismissNotice} />}
    </AuthContext.Provider>
  );
}
