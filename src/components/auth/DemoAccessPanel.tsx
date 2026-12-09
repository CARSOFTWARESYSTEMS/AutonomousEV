"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CircleCheck, KeyRound } from "lucide-react";
import { CATEGORY_HOME, type PremiumAuthRoute } from "@/config/premiumAuthRoutes";
import { dialogShownFor, markDialogShown, whatsAppVisitFor } from "@/lib/auth/demoAccessState";
import { useAuth } from "./AuthProvider";
import DemoAccessDialog from "./DemoAccessDialog";
import { useDemoRequest, type DemoAccessTarget } from "./useDemoRequest";
import styles from "./auth.module.css";

/**
 * The login card's content on a demoAccess page for a signed-in visitor
 * without demo access: who they are, the request's status, and the Request
 * Demo Access dialog, which opens by itself once per page per tab (right
 * after sign-in, usually) and from here after that.
 */
export default function DemoAccessPanel({
  route,
  heading,
  titleId,
  showLabel,
  showBack,
}: {
  route: PremiumAuthRoute;
  heading: "h1" | "h2";
  titleId?: string;
  showLabel: boolean;
  showBack: boolean;
}) {
  const { site, user, justSignedIn } = useAuth();
  const Heading = heading;
  const home = CATEGORY_HOME[route.category];
  // The page as its public https address names it: host, path, query and #hash, read at the click.
  const getUrl = useCallback(() => {
    const { hostname, pathname, search, hash } = window.location;
    return `https://${hostname}${pathname}${search}${hash}`;
  }, []);
  const target = useMemo<DemoAccessTarget>(() => ({ key: route.path, name: route.label, getUrl }), [route.path, route.label, getUrl]);
  const request = useDemoRequest(target);
  // Rendered only in the browser, once the session is known, so storage can be read here. Opens by itself once per
  // tab, and again when this tab comes back from WhatsApp through a reload (phones often reload a background tab,
  // and some in-app browsers open WhatsApp in this tab), so Continue to Website is in front of the visitor.
  const [open, setOpen] = useState(() => {
    const visit = whatsAppVisitFor(route.path);
    return !dialogShownFor(route.path) || Boolean(visit && !visit.returned);
  });
  useEffect(() => {
    if (open) markDialogShown(route.path);
  }, [open, route.path]);

  const { visit, checking, notYet, checkAgain, continueToWebsite } = request;
  const status = checking
    ? "Checking your access…"
    : notYet
      ? "Demo access hasn’t been approved yet. If you have sent your WhatsApp request, our team will review it."
      : visit
        ? "If you have sent your WhatsApp request, our team will review it."
        : null;

  return (
    <>
      <div className={styles.brandRow} aria-hidden="true">
        <span className={styles.brandIcon}>
          <KeyRound size={17} />
        </span>
        <span className={styles.brandName}>{site?.brand}</span>
      </div>
      {showLabel && <p className={styles.gateEyebrow}>{route.label}</p>}
      <p className={styles.signedIn}>
        <CircleCheck size={16} aria-hidden="true" />
        <span>
          {justSignedIn ? "Authentication successful" : "Signed in"}
          {user?.email && (
            <>
              {" · "}
              <span className={styles.signedInEmail}>{user.email}</span>
            </>
          )}
        </span>
      </p>
      <Heading id={titleId} className={styles.title}>
        Request Demo Access
      </Heading>
      <p className={styles.text}>
        This engineering experience opens once you have requested demo access on WhatsApp. Our team schedules your demo with you there.
      </p>
      {/* Always present, so a status that appears is announced. */}
      <div role="status">{status && <p className={styles.demoStatus}>{status}</p>}</div>
      <div className={`${styles.actions} ${styles.actionsStack}`}>
        {/* Once WhatsApp has been opened, the pages are the visitor's: the demo itself is arranged on WhatsApp. */}
        {visit && (
          <button type="button" className={styles.primary} onClick={continueToWebsite}>
            Continue to Website
          </button>
        )}
        <button
          type="button"
          className={visit ? styles.secondary : styles.primary}
          aria-haspopup="dialog"
          onClick={(event) => {
            // Safari doesn't focus a clicked button; the dialog gives focus back to whatever had it.
            event.currentTarget.focus({ preventScroll: true });
            setOpen(true);
          }}
        >
          Request Demo Access
        </button>
        <button type="button" className={styles.secondary} disabled={checking} onClick={() => void checkAgain()}>
          {checking ? "Checking…" : "Check access again"}
        </button>
      </div>
      {showBack && (
        <Link href={home.href} className={styles.gateBack}>
          <ArrowLeft size={15} aria-hidden="true" />
          Back to {home.label}
        </Link>
      )}
      <DemoAccessDialog
        open={open}
        mode="request"
        target={target}
        request={request}
        family={home.family}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
