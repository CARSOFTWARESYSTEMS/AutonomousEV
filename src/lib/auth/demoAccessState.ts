import { LOGIN_PENDING_MS } from "./promptState";

// ── Browser state for demo-access requests: UX state only ──────────────────
//
// Which request dialogs this tab has shown, whether this tab opened WhatsApp
// and came back, which targets this browser asked for (so an approval can be
// greeted once), which accounts asked and continued to the website, and which
// platform a sign-in should continue to. Keys are route paths, platform ids
// and a one-way tag of the account id. Never an email, a message, a WhatsApp
// link or anything else from the session.
//
// None of it is evidence that a request was sent: Click-to-Chat reports
// nothing back. Storage can be missing or throw; every access is guarded.

/** A request this browser made is greeted on approval for this long. */
export const DEMO_REQUEST_MEMORY_MS = 30 * 24 * 60 * 60_000;

export const DEMO_STORAGE_KEYS = {
  /** sessionStorage: targets whose request dialog opened in this tab (it opens by itself once). */
  dialogShown: "demo_access_dialog_shown",
  /** sessionStorage: this tab opened WhatsApp for a target ({ key, at, returned }). */
  whatsApp: "demo_access_whatsapp",
  /** localStorage: targets this browser opened a request for ({ [key]: at }). */
  requested: "demo_access_requested",
  /** sessionStorage: the platform a Login click should continue to on its return ({ key, at }). */
  continueTo: "demo_access_continue",
  /** localStorage: accounts that requested demo access and chose Continue to Website ({ [accountTag]: at }). */
  continued: "demo_access_continued",
} as const;

type Area = "local" | "session";

function area(kind: Area): Storage | null {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function readJson(kind: Area, key: string): unknown {
  try {
    const raw = area(kind)?.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(kind: Area, key: string, value: unknown): void {
  try {
    area(kind)?.setItem(key, JSON.stringify(value));
  } catch {
    // UX state only: losing it is harmless.
  }
}

function remove(kind: Area, key: string): void {
  try {
    area(kind)?.removeItem(key);
  } catch {
    // As above.
  }
}

const isTime = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value > 0;

// ── The request dialog opens by itself once per target per tab ─────────────

function shownKeys(): string[] {
  const value = readJson("session", DEMO_STORAGE_KEYS.dialogShown);
  return Array.isArray(value) ? value.filter((k): k is string => typeof k === "string") : [];
}

export function dialogShownFor(key: string): boolean {
  return shownKeys().includes(key);
}

export function markDialogShown(key: string): void {
  const keys = shownKeys();
  if (!keys.includes(key)) writeJson("session", DEMO_STORAGE_KEYS.dialogShown, [...keys, key].slice(-50));
}

// ── WhatsApp opened from this tab ──────────────────────────────────────────

export interface WhatsAppVisit {
  at: number;
  /** The visitor has come back to this tab since. */
  returned: boolean;
}

export function whatsAppVisitFor(key: string): WhatsAppVisit | null {
  const value = readJson("session", DEMO_STORAGE_KEYS.whatsApp) as { key?: unknown; at?: unknown; returned?: unknown } | null;
  if (!value || value.key !== key || !isTime(value.at)) return null;
  return { at: value.at, returned: value.returned === true };
}

export function markWhatsAppOpened(key: string, now: number): void {
  writeJson("session", DEMO_STORAGE_KEYS.whatsApp, { key, at: now, returned: false });
  const requested = requestedTargets();
  requested[key] = now;
  writeJson("local", DEMO_STORAGE_KEYS.requested, requested);
}

export function markWhatsAppReturned(key: string): void {
  const visit = whatsAppVisitFor(key);
  if (visit && !visit.returned) writeJson("session", DEMO_STORAGE_KEYS.whatsApp, { key, at: visit.at, returned: true });
}

// ── Requests this browser made, for greeting an approval once ──────────────

function requestedTargets(): Record<string, number> {
  const value = readJson("local", DEMO_STORAGE_KEYS.requested);
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([, at]) => isTime(at))) as Record<string, number>;
}

/** Whether this browser opened a request for `key` in the last 30 days; forgets it either way. */
export function takeRequestFor(key: string, now: number): boolean {
  const requested = requestedTargets();
  const at = requested[key];
  if (at === undefined) return false;
  delete requested[key];
  if (Object.keys(requested).length > 0) writeJson("local", DEMO_STORAGE_KEYS.requested, requested);
  else remove("local", DEMO_STORAGE_KEYS.requested);
  return at <= now && now - at < DEMO_REQUEST_MEMORY_MS;
}

// ── Requested, then Continue to Website: the demo pages open ───────────────
//
// The request asks the team for a demo, scheduled over WhatsApp; it doesn't
// hold back the pages. A signed-in account that opened the request and chose
// Continue to Website sees every demo page on this site in this browser for
// 30 days. An approval in Intern2026 is still what "Demo access approved"
// and demo_access_granted mean.

/** A one-way tag of the account id (FNV-1a), so the browser keeps no session data and accounts stay apart. */
export function accountTag(accountId: string): string {
  let hash = 0x811c9dc5;
  for (const char of `demo-access:${accountId}`) {
    hash ^= char.codePointAt(0)!;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

function continuedAccounts(): Record<string, number> {
  const value = readJson("local", DEMO_STORAGE_KEYS.continued);
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([, at]) => isTime(at))) as Record<string, number>;
}

const continuedListeners = new Set<() => void>();

export function markContinued(accountId: string, now: number): void {
  const accounts = continuedAccounts();
  accounts[accountTag(accountId)] = now;
  writeJson("local", DEMO_STORAGE_KEYS.continued, accounts);
  continuedListeners.forEach((listener) => listener());
}

/** Whether this account requested demo access and continued to the website in this browser, within 30 days. */
export function continuedFor(accountId: string | null | undefined, now: number): boolean {
  if (!accountId) return false;
  const at = continuedAccounts()[accountTag(accountId)];
  return at !== undefined && at <= now && now - at < DEMO_REQUEST_MEMORY_MS;
}

/** For useSyncExternalStore: this tab's Continue clicks, and other tabs' through the storage event. */
export function subscribeContinued(listener: () => void): () => void {
  continuedListeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === DEMO_STORAGE_KEYS.continued) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    continuedListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

// ── A platform to continue to once a Login click returns ───────────────────

export function markContinueTo(key: string, now: number): void {
  writeJson("session", DEMO_STORAGE_KEYS.continueTo, { key, at: now });
}

/** The platform this tab's Login click was for, while that sign-in can still return. */
export function peekContinueTo(now: number): string | null {
  const value = readJson("session", DEMO_STORAGE_KEYS.continueTo) as { key?: unknown; at?: unknown } | null;
  if (!value || typeof value.key !== "string" || !isTime(value.at)) return null;
  return value.at <= now && now - value.at < LOGIN_PENDING_MS ? value.key : null;
}

export function clearContinueTo(): void {
  remove("session", DEMO_STORAGE_KEYS.continueTo);
}

// ── Opening WhatsApp ───────────────────────────────────────────────────────

/**
 * Opens a Click-to-Chat link in a new tab, which hands over to the WhatsApp
 * app where one is installed and otherwise shows WhatsApp Web or its
 * download page, so this page and its session stay as they are. Where the
 * browser refuses a new tab (some in-app browsers), the link opens here and
 * Back returns to the page.
 *
 * Call it straight from a click handler, before any await, or the new tab is
 * blocked as a pop-up.
 */
export function openWhatsApp(href: string): "new-tab" | "this-tab" {
  // Not "noopener" in the features: with it, window.open returns null and a blocked tab can't be told apart.
  const opened = window.open(href, "_blank");
  if (opened) {
    try {
      opened.opener = null;
    } catch {
      // Cross-origin already: nothing to sever.
    }
    return "new-tab";
  }
  window.location.assign(href);
  return "this-tab";
}
