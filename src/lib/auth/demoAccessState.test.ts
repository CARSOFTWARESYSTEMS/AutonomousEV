import { afterEach, describe, expect, it, vi } from "vitest";
import {
  accountTag,
  clearContinueTo,
  continuedFor,
  markContinued,
  subscribeContinued,
  DEMO_REQUEST_MEMORY_MS,
  DEMO_STORAGE_KEYS,
  dialogShownFor,
  markContinueTo,
  markDialogShown,
  markWhatsAppOpened,
  markWhatsAppReturned,
  openWhatsApp,
  peekContinueTo,
  takeRequestFor,
  whatsAppVisitFor,
} from "./demoAccessState";

const NOW = Date.UTC(2026, 11, 9, 10);
const HREF = "https://wa.me/919108206147?text=Hello";

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("demo-access browser state", () => {
  it("remembers which request dialogs this tab has shown", () => {
    expect(dialogShownFor("/space/cubesat")).toBe(false);
    markDialogShown("/space/cubesat");
    markDialogShown("/space/cubesat");
    expect(dialogShownFor("/space/cubesat")).toBe(true);
    expect(dialogShownFor("/space/space-station")).toBe(false);
    expect(JSON.parse(sessionStorage.getItem(DEMO_STORAGE_KEYS.dialogShown)!)).toEqual(["/space/cubesat"]);
  });

  it("records a WhatsApp visit for one target and its return", () => {
    markWhatsAppOpened("/space/cubesat", NOW);
    expect(whatsAppVisitFor("/space/cubesat")).toEqual({ at: NOW, returned: false });
    expect(whatsAppVisitFor("cubetwin")).toBeNull();
    markWhatsAppReturned("/space/cubesat");
    expect(whatsAppVisitFor("/space/cubesat")).toEqual({ at: NOW, returned: true });
  });

  it("remembers a request for 30 days, once", () => {
    markWhatsAppOpened("/space/cubesat", NOW);
    markWhatsAppOpened("cubetwin", NOW);
    expect(takeRequestFor("/space/cubesat", NOW + 1000)).toBe(true);
    expect(takeRequestFor("/space/cubesat", NOW + 2000)).toBe(false);
    expect(takeRequestFor("cubetwin", NOW + DEMO_REQUEST_MEMORY_MS)).toBe(false);
    expect(localStorage.getItem(DEMO_STORAGE_KEYS.requested)).toBeNull();
  });

  it("keeps a platform to continue to for as long as a sign-in can return", () => {
    markContinueTo("cubetwin", NOW);
    expect(peekContinueTo(NOW + 60_000)).toBe("cubetwin");
    expect(peekContinueTo(NOW + 11 * 60_000)).toBeNull();
    clearContinueTo();
    expect(peekContinueTo(NOW)).toBeNull();
  });

  it("stores no email, message or link", () => {
    markDialogShown("/space/cubesat");
    markWhatsAppOpened("/space/cubesat", NOW);
    markContinueTo("cubetwin", NOW);
    const stored = JSON.stringify({ ...localStorage, ...sessionStorage });
    expect(stored).not.toMatch(/@|wa\.me|text=|Hello/);
  });

  it("survives storage that throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => markWhatsAppOpened("/space/cubesat", NOW)).not.toThrow();
    expect(whatsAppVisitFor("/space/cubesat")).toBeNull();
    expect(dialogShownFor("/space/cubesat")).toBe(false);
  });
});

describe("opening WhatsApp", () => {
  it("opens a new tab and cuts its link back to this page", () => {
    const tab = { opener: {} as unknown };
    const open = vi.fn(() => tab);
    vi.stubGlobal("open", open);
    expect(openWhatsApp(HREF)).toBe("new-tab");
    expect(open).toHaveBeenCalledWith(HREF, "_blank");
    expect(tab.opener).toBeNull();
  });

  it("opens in this tab where a new one is refused", () => {
    vi.stubGlobal("open", vi.fn(() => null));
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    expect(openWhatsApp(HREF)).toBe("this-tab");
    expect(assign).toHaveBeenCalledWith(HREF);
  });
});

describe("requested, then Continue to Website", () => {
  it("remembers the account for 30 days, by a one-way tag only", () => {
    expect(continuedFor("uid-1", NOW)).toBe(false);
    markContinued("uid-1", NOW);
    expect(continuedFor("uid-1", NOW + 1000)).toBe(true);
    expect(continuedFor("uid-2", NOW + 1000)).toBe(false);
    expect(continuedFor(null, NOW)).toBe(false);
    expect(continuedFor("uid-1", NOW + DEMO_REQUEST_MEMORY_MS)).toBe(false);
    const stored = localStorage.getItem(DEMO_STORAGE_KEYS.continued)!;
    expect(stored).not.toContain("uid-1");
    expect(JSON.parse(stored)).toEqual({ [accountTag("uid-1")]: NOW });
  });

  it("tags accounts apart, stably", () => {
    expect(accountTag("uid-1")).toMatch(/^[0-9a-f]{8}$/);
    expect(accountTag("uid-1")).toBe(accountTag("uid-1"));
    expect(accountTag("uid-1")).not.toBe(accountTag("uid-2"));
  });

  it("tells subscribers in this tab and from other tabs", () => {
    const listener = vi.fn();
    const stop = subscribeContinued(listener);
    markContinued("uid-1", NOW);
    expect(listener).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new StorageEvent("storage", { key: DEMO_STORAGE_KEYS.continued }));
    expect(listener).toHaveBeenCalledTimes(2);
    window.dispatchEvent(new StorageEvent("storage", { key: "something_else" }));
    expect(listener).toHaveBeenCalledTimes(2);
    stop();
    markContinued("uid-2", NOW);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("survives unreadable storage", () => {
    localStorage.setItem(DEMO_STORAGE_KEYS.continued, "not json");
    expect(continuedFor("uid-1", NOW)).toBe(false);
    markContinued("uid-1", NOW);
    expect(continuedFor("uid-1", NOW)).toBe(true);
  });
});
