"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, CircleCheck, KeyRound, X } from "lucide-react";
import { DEMO_ACCESS_WHATSAPP } from "@/config/demoAccess";
import { trackDemo } from "@/lib/auth/analytics";
import { markContinued } from "@/lib/auth/demoAccessState";
import { useAuth } from "./AuthProvider";
import type { DemoAccessTarget, DemoRequest } from "./useDemoRequest";
import styles from "./auth.module.css";

/**
 * What the dialog offers:
 * - request: signed in without demo access — the WhatsApp request
 * - signedOut: Login first (a protected platform's button)
 * - granted: has access — continue to the platform
 * - checking / unavailable: the session isn't known yet, or sign-in isn't answering
 */
export type DemoDialogMode = "request" | "signedOut" | "granted" | "checking" | "unavailable";

export type DemoDialogCloseMethod = "close" | "escape" | "backdrop" | "return" | "continue";

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

const noSubscription = () => () => {};
/** True once rendering in the browser: the dialog is portalled to <body>, which the server doesn't have. */
const useInBrowser = () =>
  useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );

/** The WhatsApp glyph, drawn in the button's own colour. */
export function WhatsAppIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.885 9.888-9.885 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}

/**
 * The Request Demo Access dialog: a modal on wider screens, a bottom sheet on
 * phones. Focus starts on the panel, Tab stays inside, Escape and the
 * backdrop close it, and focus returns to where it was.
 */
export default function DemoAccessDialog({
  open,
  mode,
  target,
  request,
  family,
  onClose,
  onLogin,
  onContinue,
}: {
  open: boolean;
  mode: DemoDialogMode;
  target: DemoAccessTarget;
  request: DemoRequest;
  family: "space" | "core";
  onClose: (method: DemoDialogCloseMethod) => void;
  onLogin?: () => void;
  onContinue?: () => void;
}) {
  const { site, user, justSignedIn, refresh } = useAuth();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const descriptionId = useId();
  const mounted = useInBrowser();
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;
    returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    if (!dialog.open) dialog.showModal();
    // Focus starts on the panel, not a button, so a key already on its way can't open WhatsApp by accident.
    panelRef.current?.focus({ preventScroll: true });
    return () => {
      root.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();
      const back = returnFocusRef.current;
      if (back?.isConnected) back.focus({ preventScroll: true });
    };
  }, [open, mounted]);

  // Viewed: each time it opens offering the request, or comes to offer it while open (after a sign-in).
  const requestShown = open && mode === "request";
  useEffect(() => {
    if (requestShown && site) trackDemo("demo_access_modal_viewed", site, target.name, "demo_required");
  }, [requestShown, site, target.name]);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== "Tab" || !panelRef.current) return;
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    const current = document.activeElement;
    if (event.shiftKey && (current === first || current === panelRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (current === last || !panelRef.current.contains(current))) {
      event.preventDefault();
      first.focus();
    }
  };

  if (!mounted) return null;

  const { requestUrl, ready, visit, checking, notYet, openRequest } = request;

  const body = (() => {
    switch (mode) {
      case "checking":
        return (
          <div className={styles.gateChecking} role="status">
            <span className={styles.gateSpinner} aria-hidden="true" />
            <span id={titleId}>Checking your sign-in…</span>
          </div>
        );

      case "unavailable":
        return (
          <>
            <BrandRow brand={site?.brand} />
            <h2 id={titleId} className={styles.title}>
              Sign-in is temporarily unavailable
            </h2>
            <p id={descriptionId} className={styles.text}>
              {target.name} needs a sign-in, and the sign-in service isn’t answering right now.
            </p>
            <div className={`${styles.actions} ${styles.actionsStack}`}>
              <button
                type="button"
                className={styles.primary}
                disabled={retrying}
                onClick={async () => {
                  setRetrying(true);
                  await refresh();
                  setRetrying(false);
                }}
              >
                {retrying ? "Trying again…" : "Try again"}
              </button>
            </div>
          </>
        );

      case "signedOut":
        return (
          <>
            <BrandRow brand={site?.brand} />
            <p className={styles.gateEyebrow}>{target.name}</p>
            <h2 id={titleId} className={styles.title}>
              Login to continue
            </h2>
            <div id={descriptionId}>
              <p className={styles.text}>Sign in to open this engineering platform. Demo access is requested after sign-in if your account needs it.</p>
              <p className={styles.note}>You’ll return directly to this page after login.</p>
            </div>
            <div className={`${styles.actions} ${styles.actionsStack}`}>
              <button type="button" className={styles.primary} onClick={onLogin}>
                Login
              </button>
              <button type="button" className={styles.secondary} onClick={() => onClose("return")}>
                Return to website
              </button>
            </div>
          </>
        );

      case "granted":
        return (
          <>
            <BrandRow brand={site?.brand} />
            <p className={styles.signedIn}>
              <CircleCheck size={16} aria-hidden="true" />
              <span>{justSignedIn ? "Authentication successful" : "Signed in"}</span>
            </p>
            <h2 id={titleId} className={styles.title}>
              You have access to {target.name}
            </h2>
            <p id={descriptionId} className={styles.text}>
              It opens in a new tab. This page stays here.
            </p>
            <div className={`${styles.actions} ${styles.actionsStack}`}>
              <button type="button" className={styles.primary} onClick={onContinue}>
                Continue to {target.name}
                <ArrowUpRight size={18} aria-hidden="true" />
              </button>
              <button type="button" className={styles.secondary} onClick={() => onClose("return")}>
                Return to website
              </button>
            </div>
          </>
        );

      case "request":
        return visit ? (
          <>
            <BrandRow brand={site?.brand} />
            <p className={styles.gateEyebrow}>{target.name}</p>
            <h2 id={titleId} className={styles.title}>
              Request Demo Access
            </h2>
            <div id={descriptionId}>
              <p className={styles.demoStatus} role="status">
                {checking
                  ? "Checking your access…"
                  : notYet
                    ? "Demo access hasn’t been approved yet. If you have sent your WhatsApp request, our team will review it."
                    : "If you have sent your WhatsApp request, our team will review it."}
              </p>
              <p className={styles.text}>
                Our team will reply on WhatsApp to schedule your demo. Meanwhile, continue to the website. Your login session remains active.
              </p>
            </div>
            <div className={`${styles.actions} ${styles.actionsStack}`}>
              <button
                type="button"
                className={styles.primary}
                onClick={() => {
                  // The request is for a demo, not a gate: the demo pages open for this account from here on.
                  if (user) markContinued(user.id, Date.now());
                  onClose("continue");
                }}
              >
                Continue to Website
              </button>
            </div>
            <p className={styles.note}>
              WhatsApp didn’t open, or the message wasn’t sent?{" "}
              <button type="button" className={styles.linkButton} disabled={!ready} onClick={openRequest}>
                Open WhatsApp again
              </button>
            </p>
          </>
        ) : (
          <>
            <BrandRow brand={site?.brand} />
            <p className={styles.signedIn}>
              <CircleCheck size={16} aria-hidden="true" />
              <span>{justSignedIn ? "Authentication successful" : "Signed in"}</span>
            </p>
            <h2 id={titleId} className={styles.title}>
              Request Demo Access
            </h2>
            <p id={descriptionId} className={styles.text}>
              You are one step away from requesting access to our engineering platform.
            </p>
            <dl className={styles.demoDetails}>
              <div>
                <dt>Email</dt>
                <dd>{user?.email || "—"}</dd>
              </div>
              <div>
                <dt>Platform</dt>
                <dd>{target.name}</dd>
              </div>
              <div>
                <dt>URL</dt>
                <dd>{requestUrl ?? "—"}</dd>
              </div>
            </dl>
            <div className={`${styles.actions} ${styles.actionsStack}`}>
              <button type="button" className={`${styles.primary} ${styles.whatsApp}`} disabled={!ready} onClick={openRequest}>
                <WhatsAppIcon />
                Request Demo Access via WhatsApp
              </button>
            </div>
            <p className={styles.note}>
              Send the predefined message in WhatsApp and return to this page. Your login session will remain active.
            </p>
            <p className={styles.note}>
              {ready
                ? `Your registered email and this URL will be shared with our team on WhatsApp (${DEMO_ACCESS_WHATSAPP.displayNumber}). Nothing is sent until you press Send in WhatsApp.`
                : "This request can’t be prepared for your account. Please sign out and sign in again."}
            </p>
            <div className={`${styles.actions} ${styles.actionsStack} ${styles.actionsTight}`}>
              <button type="button" className={styles.secondary} onClick={() => onClose("return")}>
                Return to website
              </button>
            </div>
          </>
        );
    }
  })();

  return createPortal(
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      data-family={family}
      data-demo-dialog=""
      aria-labelledby={titleId}
      aria-describedby={mode === "checking" ? undefined : descriptionId}
      aria-busy={mode === "checking" || undefined}
      // The site-wide click listener must not record these buttons (and never a WhatsApp link).
      data-track-manual=""
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        // Escape: close through state, so focus and scroll are restored in one place.
        event.preventDefault();
        onClose("escape");
      }}
      onClick={(event) => {
        // The dialog box is the panel; a click on the dialog element itself is on the backdrop.
        if (event.target === event.currentTarget) onClose("backdrop");
      }}
    >
      {open && (
        <div ref={panelRef} className={styles.panel} tabIndex={-1}>
          <button type="button" className={styles.close} aria-label="Close" onClick={() => onClose("close")}>
            <X size={18} aria-hidden="true" />
          </button>
          {body}
        </div>
      )}
    </dialog>,
    document.body,
  );
}

function BrandRow({ brand }: { brand: string | undefined }) {
  return (
    <div className={styles.brandRow} aria-hidden="true">
      <span className={styles.brandIcon}>
        <KeyRound size={17} />
      </span>
      <span className={styles.brandName}>{brand}</span>
    </div>
  );
}
