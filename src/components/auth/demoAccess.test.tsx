// @vitest-environment-options {"url": "https://aerospace.ev.engineer/space/satellite-engineering?mode=advanced&token=abc123&utm_source=mail#overview"}
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { trackEvent } from "@/utils/analytics";
import { STORAGE_KEYS } from "@/lib/auth/promptState";
import { DEMO_STORAGE_KEYS, accountTag } from "@/lib/auth/demoAccessState";
import AuthProvider from "./AuthProvider";
import PremiumContent from "./PremiumContent";
import PremiumPreview from "./PremiumPreview";
import PremiumRouteGate from "./PremiumRouteGate";
import ProtectedPlatformLink from "./ProtectedPlatformLink";

let pathname = "/space/satellite-engineering";
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
}));

vi.mock("@/utils/analytics", () => ({
  trackEvent: vi.fn(),
}));

const HOST = "aerospace.ev.engineer";
const EMAIL = "asha.rao@example.com";
const ANONYMOUS = { authenticated: false };
const MEMBER = { authenticated: true, user: { id: "u1", name: "Asha Rao", email: EMAIL }, roles: ["Viewer"], domain: HOST };
const NO_MEMBERSHIP = { ...MEMBER, roles: [] };
/** No role for this site's Partner, but an Admin approved this email elsewhere in Intern2026. */
const APPROVED_ELSEWHERE = { ...MEMBER, roles: [], approved: true };
const PAGE_URL = "https://aerospace.ev.engineer/space/satellite-engineering?mode=advanced#overview";
const CUBETWIN_URL = "https://cubetwin.ev.engineer/";

const message = (url: string) =>
  `Hello Team,\n\nI would like to request demo access to the following platform.\n\nURL: ${url}\n\nRegistered Email: ${EMAIL}\n\nKindly provide me with demo access.\n\nThank you.`;

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });

function serveSessions(...bodies: unknown[]) {
  let call = 0;
  const fetchMock = vi.fn(async () => json(bodies[Math.min(call++, bodies.length - 1)]));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const events = () => (trackEvent as Mock).mock.calls.map(([name, params]) => ({ name: name as string, params: params as Record<string, string> }));
const demoEvents = () => events().filter((e) => e.name.startsWith("demo_"));

async function settle(ms = 0) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

const openDialog = () => document.querySelector<HTMLDialogElement>("dialog[open]");
const dialog = () => {
  const d = openDialog();
  if (!d) throw new Error("No open dialog");
  return within(d);
};
const content = () => screen.queryByTestId("premium-content");

const page = () => (
  <AuthProvider>
    <PremiumRouteGate>
      <PremiumContent
        preview={
          <PremiumPreview
            path="/space/satellite-engineering"
            title="Satellite Engineering | EV.ENGINEER™"
            description="Systems architecture and engineering leadership for spacecraft."
          />
        }
      >
        <article data-testid="premium-content">
          <h1>Satellite Engineering</h1>
        </article>
      </PremiumContent>
    </PremiumRouteGate>
  </AuthProvider>
);

/** A WhatsApp tab the browser allows. */
function allowNewTabs() {
  const tab = { opener: {} as unknown };
  const open = vi.fn(() => tab);
  vi.stubGlobal("open", open);
  return open;
}

/** Leaving for WhatsApp and coming back to this tab. */
async function leaveAndComeBack() {
  await act(async () => {
    window.dispatchEvent(new Event("blur"));
  });
  await act(async () => {
    window.dispatchEvent(new Event("focus"));
  });
  await settle();
}

beforeAll(() => {
  const proto = HTMLDialogElement.prototype as HTMLDialogElement & { showModal: () => void; close: () => void };
  proto.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  proto.close = function close(this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

beforeEach(() => {
  pathname = "/space/satellite-engineering";
  document.title = "Satellite Engineering | EV.ENGINEER™";
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date", "requestAnimationFrame"] });
  vi.setSystemTime(new Date("2026-12-09T10:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  (trackEvent as Mock).mockClear();
  localStorage.clear();
  sessionStorage.clear();
  document.documentElement.style.overflow = "";
});

// ── A demo-access page ──────────────────────────────────────────────────────

describe("demo-access page, signed in", () => {
  it("opens straight away for a visitor with a role: no dialog, no request", async () => {
    serveSessions(MEMBER);
    render(page());
    await settle();
    expect(content()).not.toBeNull();
    expect(openDialog()).toBeNull();
    expect(screen.queryByText("Request Demo Access")).toBeNull();
    expect(demoEvents()).toEqual([]);
  });

  it("opens straight away for an email approved anywhere in Intern2026: no WhatsApp request, no greeting", async () => {
    serveSessions(APPROVED_ELSEWHERE);
    render(page());
    await settle();
    expect(content()).not.toBeNull();
    expect(openDialog()).toBeNull();
    expect(screen.queryByText("Request Demo Access")).toBeNull();
    expect(screen.queryByText(/Demo access approved/)).toBeNull();
    expect(demoEvents()).toEqual([]);
  });

  it("only `approved: true` counts: any other value keeps the request", async () => {
    serveSessions({ ...NO_MEMBERSHIP, approved: "true" });
    render(page());
    await settle();
    expect(content()).toBeNull();
    expect(openDialog()).not.toBeNull();
  });

  it("keeps the preview for a visitor without one and offers the request, once, with who, what and where", async () => {
    serveSessions(NO_MEMBERSHIP);
    render(page());
    await settle();
    expect(content()).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Satellite Engineering");

    const d = dialog();
    expect(d.getByRole("heading", { level: 2, name: "Request Demo Access" })).toBeInTheDocument();
    expect(d.getByText("Signed in")).toBeInTheDocument();
    expect(d.getByText("You are one step away from requesting access to our engineering platform.")).toBeInTheDocument();
    expect(d.getByText(EMAIL)).toBeInTheDocument();
    expect(d.getByText("Satellite Engineering")).toBeInTheDocument();
    // The page asked for, without its token or campaign tag.
    expect(d.getByText(PAGE_URL)).toBeInTheDocument();
    expect(d.getByRole("button", { name: "Request Demo Access via WhatsApp" })).toBeEnabled();
    expect(d.getByText(/Send the predefined message in WhatsApp and return to this page\. Your login session will remain active\./)).toBeInTheDocument();
    expect(d.getByText(/Your registered email and this URL will be shared with our team on WhatsApp \(\+91 9108206147\)/)).toBeInTheDocument();
    expect(d.getByRole("button", { name: "Return to website" })).toBeInTheDocument();
    expect(openDialog()).toHaveAttribute("data-track-manual");

    expect(demoEvents()).toEqual([
      {
        name: "demo_access_modal_viewed",
        params: {
          site: "ev_engineer",
          hostname: HOST,
          page_path: "/space/satellite-engineering",
          platform_name: "Satellite Engineering",
          authentication_provider: "google",
          access_status: "demo_required",
        },
      },
    ]);
  });

  it("says Authentication successful right after a sign-in, and reports it", async () => {
    sessionStorage.setItem(STORAGE_KEYS.loginPending, JSON.stringify({ trigger: "premium_route_required", at: Date.now() - 20_000 }));
    serveSessions(NO_MEMBERSHIP);
    render(page());
    await settle();
    expect(dialog().getByText("Authentication successful")).toBeInTheDocument();
    const success = demoEvents().find((e) => e.name === "demo_login_success");
    expect(success?.params).toMatchObject({ platform_name: "Satellite Engineering", access_status: "demo_required", authentication_provider: "google" });
  });

  it("opens WhatsApp in a new tab with the predefined message, the page's URL and the session's email", async () => {
    serveSessions(NO_MEMBERSHIP);
    const open = allowNewTabs();
    render(page());
    await settle();
    fireEvent.click(dialog().getByRole("button", { name: "Request Demo Access via WhatsApp" }));
    expect(open).toHaveBeenCalledTimes(1);
    const [href, target] = open.mock.calls[0] as unknown as [string, string];
    expect(target).toBe("_blank");
    expect(href).toBe(`https://wa.me/919108206147?text=${encodeURIComponent(message(PAGE_URL))}`);
    expect(new URL(href).searchParams.get("text")).toBe(message(PAGE_URL));
    expect(demoEvents().map((e) => e.name)).toContain("demo_whatsapp_clicked");
    // Neutral from here on: never "sent".
    expect(dialog().getByRole("status")).toHaveTextContent("If you have sent your WhatsApp request, our team will review it.");
    expect(dialog().getByRole("button", { name: "Continue to Website" })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/request (was )?sent|request received|submitted/i);
    // Browser state holds no email, message or link.
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toMatch(/@|wa\.me|text=/);
  });

  it("opens WhatsApp in this tab when the browser refuses a new one", async () => {
    serveSessions(NO_MEMBERSHIP);
    vi.stubGlobal("open", vi.fn(() => null));
    render(page());
    await settle();
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    fireEvent.click(dialog().getByRole("button", { name: "Request Demo Access via WhatsApp" }));
    expect(assign).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\/wa\.me\/919108206147\?text=/));
  });

  it("coming back re-reads the session, reports the return and keeps the status neutral", async () => {
    const fetchMock = serveSessions(NO_MEMBERSHIP);
    allowNewTabs();
    render(page());
    await settle();
    fireEvent.click(dialog().getByRole("button", { name: "Request Demo Access via WhatsApp" }));
    const checksBefore = fetchMock.mock.calls.length;
    await leaveAndComeBack();
    expect(fetchMock.mock.calls.length).toBe(checksBefore + 1);
    expect(demoEvents().filter((e) => e.name === "demo_website_returned")).toHaveLength(1);
    expect(content()).toBeNull();
    expect(dialog().getByRole("status")).toHaveTextContent("If you have sent your WhatsApp request, our team will review it.");
    // Focus coming back again without leaving is not another return.
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
    });
    expect(demoEvents().filter((e) => e.name === "demo_website_returned")).toHaveLength(1);
    expect(events().some((e) => e.name === "demo_whatsapp_sent")).toBe(false);
  });

  it("opens the page without a new sign-in once access is approved, and says so once", async () => {
    serveSessions(NO_MEMBERSHIP, NO_MEMBERSHIP, MEMBER);
    allowNewTabs();
    render(page());
    await settle();
    fireEvent.click(dialog().getByRole("button", { name: "Request Demo Access via WhatsApp" }));
    await leaveAndComeBack();
    expect(content()).toBeNull();
    // The Admin approves; the visitor checks again.
    fireEvent.click(screen.getAllByRole("button", { name: "Check access again" })[0]);
    await settle();
    expect(content()).not.toBeNull();
    expect(openDialog()).toBeNull();
    expect(screen.getByText("Demo access approved. Welcome to Satellite Engineering.")).toBeInTheDocument();
    expect(demoEvents().filter((e) => e.name === "demo_access_granted")).toEqual([
      { name: "demo_access_granted", params: expect.objectContaining({ platform_name: "Satellite Engineering", access_status: "granted" }) },
    ]);
  });

  it("Continue to Website after the WhatsApp request shows the page: a demo request, not a gate", async () => {
    serveSessions(NO_MEMBERSHIP);
    allowNewTabs();
    render(page());
    await settle();
    fireEvent.click(dialog().getByRole("button", { name: "Request Demo Access via WhatsApp" }));
    await leaveAndComeBack();
    expect(content()).toBeNull();
    expect(dialog().getByText(/Our team will reply on WhatsApp to schedule your demo/)).toBeInTheDocument();
    expect(dialog().queryByRole("button", { name: "Check access again" })).toBeNull();
    fireEvent.click(dialog().getByRole("button", { name: "Continue to Website" }));
    await settle();
    expect(content()).not.toBeNull();
    expect(openDialog()).toBeNull();
    // Not an approval: no greeting and no demo_access_granted.
    expect(screen.queryByText(/Demo access approved/)).toBeNull();
    expect(demoEvents().some((e) => e.name === "demo_access_granted")).toBe(false);
    // The browser keeps a one-way tag of the account, never the email or the id.
    const stored = localStorage.getItem(DEMO_STORAGE_KEYS.continued) ?? "";
    expect(stored).toMatch(/^\{"[0-9a-f]{8}":\d+\}$/);
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toMatch(/@|wa\.me|text=|"u1"/);
  });

  it("once continued, the account's demo pages open on later visits; another account and day 31 still get the request", async () => {
    localStorage.setItem(DEMO_STORAGE_KEYS.continued, JSON.stringify({ [accountTag("u1")]: Date.now() - 60_000 }));
    serveSessions(NO_MEMBERSHIP);
    const first = render(page());
    await settle();
    expect(content()).not.toBeNull();
    expect(openDialog()).toBeNull();
    first.unmount();

    serveSessions({ ...NO_MEMBERSHIP, user: { id: "u2", name: "Ravi K", email: "ravi.k@example.com" } });
    const second = render(page());
    await settle();
    expect(content()).toBeNull();
    expect(screen.getAllByText("Request Demo Access").length).toBeGreaterThan(0);
    second.unmount();

    vi.setSystemTime(Date.now() + 31 * 24 * 60 * 60_000);
    serveSessions(NO_MEMBERSHIP);
    render(page());
    await settle();
    expect(content()).toBeNull();
  });

  it("Return to website before any request keeps the page locked", async () => {
    serveSessions(NO_MEMBERSHIP);
    render(page());
    await settle();
    fireEvent.click(dialog().getByRole("button", { name: "Return to website" }));
    await settle();
    expect(content()).toBeNull();
    expect(localStorage.getItem(DEMO_STORAGE_KEYS.continued)).toBeNull();
  });

  it("an approval after Continue to Website is still greeted once", async () => {
    localStorage.setItem(DEMO_STORAGE_KEYS.continued, JSON.stringify({ [accountTag("u1")]: Date.now() - 60_000 }));
    localStorage.setItem(DEMO_STORAGE_KEYS.requested, JSON.stringify({ "/space/satellite-engineering": Date.now() - 60_000 }));
    serveSessions(NO_MEMBERSHIP);
    const first = render(page());
    await settle();
    expect(content()).not.toBeNull();
    expect(screen.queryByText(/Demo access approved/)).toBeNull();
    first.unmount();
    serveSessions(MEMBER);
    render(page());
    await settle();
    expect(screen.getByText("Demo access approved. Welcome to Satellite Engineering.")).toBeInTheDocument();
    expect(demoEvents().filter((e) => e.name === "demo_access_granted")).toHaveLength(1);
  });

  it("Check access again says when there is no approval yet", async () => {
    serveSessions(NO_MEMBERSHIP);
    render(page());
    await settle();
    fireEvent.click(dialog().getByRole("button", { name: "Return to website" }));
    fireEvent.click(screen.getByRole("button", { name: "Check access again" }));
    await settle();
    expect(screen.getByText(/Demo access hasn’t been approved yet/)).toBeInTheDocument();
  });

  it("closes with Escape, and doesn't open by itself again in this tab", async () => {
    serveSessions(NO_MEMBERSHIP);
    const first = render(page());
    await settle();
    expect(document.activeElement?.closest("dialog")).not.toBeNull();
    await act(async () => {
      openDialog()!.dispatchEvent(new Event("cancel", { cancelable: true }));
    });
    expect(openDialog()).toBeNull();
    expect(document.documentElement.style.overflow).toBe("");
    first.unmount();

    // A refresh, or the page again later in this tab: the card, not the dialog.
    render(page());
    await settle();
    expect(openDialog()).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Request Demo Access" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Request Demo Access" }));
    expect(openDialog()).not.toBeNull();
  });

  it("after a refresh while away in WhatsApp (phones), the dialog reopens with Continue to Website, which shows the page", async () => {
    sessionStorage.setItem(DEMO_STORAGE_KEYS.whatsApp, JSON.stringify({ key: "/space/satellite-engineering", at: Date.now() - 60_000, returned: false }));
    sessionStorage.setItem(DEMO_STORAGE_KEYS.dialogShown, JSON.stringify(["/space/satellite-engineering"]));
    serveSessions(NO_MEMBERSHIP);
    render(page());
    await settle();
    expect(demoEvents().filter((e) => e.name === "demo_website_returned")).toHaveLength(1);
    // The status after WhatsApp, not the request again: no second "viewed".
    expect(demoEvents().some((e) => e.name === "demo_access_modal_viewed")).toBe(false);
    expect(dialog().getByRole("status")).toHaveTextContent("If you have sent your WhatsApp request, our team will review it.");
    fireEvent.click(dialog().getByRole("button", { name: "Continue to Website" }));
    await settle();
    expect(content()).not.toBeNull();
  });

  it("closing the dialog after WhatsApp leaves Continue to Website on the card", async () => {
    serveSessions(NO_MEMBERSHIP);
    allowNewTabs();
    render(page());
    await settle();
    expect(screen.queryByRole("button", { name: "Continue to Website" })).toBeNull();
    fireEvent.click(dialog().getByRole("button", { name: "Request Demo Access via WhatsApp" }));
    await leaveAndComeBack();
    fireEvent.click(dialog().getByRole("button", { name: "Close" }));
    await settle();
    expect(openDialog()).toBeNull();
    expect(content()).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Continue to Website" }));
    await settle();
    expect(content()).not.toBeNull();
  });

  it("a later page load after the visitor already came back doesn't reopen the dialog", async () => {
    sessionStorage.setItem(DEMO_STORAGE_KEYS.whatsApp, JSON.stringify({ key: "/space/satellite-engineering", at: Date.now() - 60_000, returned: true }));
    sessionStorage.setItem(DEMO_STORAGE_KEYS.dialogShown, JSON.stringify(["/space/satellite-engineering"]));
    serveSessions(NO_MEMBERSHIP);
    render(page());
    await settle();
    expect(openDialog()).toBeNull();
    expect(screen.getByRole("button", { name: "Continue to Website" })).toBeInTheDocument();
  });

  it("each tab names its own page", async () => {
    pathname = "/space/space-station";
    document.title = "Space Station | EV.ENGINEER™";
    serveSessions(NO_MEMBERSHIP);
    const open = allowNewTabs();
    vi.stubGlobal("location", { ...window.location, pathname: "/space/space-station", search: "", hash: "", href: "https://aerospace.ev.engineer/space/space-station" });
    render(
      <AuthProvider>
        <PremiumRouteGate>
          <PremiumContent preview={<PremiumPreview path="/space/space-station" title="Space Station" description="Stations." />}>
            <article data-testid="premium-content" />
          </PremiumContent>
        </PremiumRouteGate>
      </AuthProvider>,
    );
    await settle();
    expect(dialog().getByText("Space Station")).toBeInTheDocument();
    fireEvent.click(dialog().getByRole("button", { name: "Request Demo Access via WhatsApp" }));
    expect(new URL((open.mock.calls[0] as unknown as [string])[0]).searchParams.get("text")).toBe(message("https://aerospace.ev.engineer/space/space-station"));
  });
});

describe("demo-access page, signed out", () => {
  it("Login reports a demo sign-in start as well as the premium one", async () => {
    serveSessions(ANONYMOUS);
    render(page());
    await settle();
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    fireEvent.click(screen.getByRole("button", { name: "Login" }));
    expect(assign).toHaveBeenCalledWith(expect.stringMatching(/^\/api\/auth\/login\?return=%2Fspace%2Fsatellite-engineering%3Fmode%3Dadvanced%26utm_source%3Dmail%23overview&/));
    expect(events().map((e) => e.name)).toEqual(expect.arrayContaining(["premium_route_login_started", "demo_login_started"]));
    expect(demoEvents().find((e) => e.name === "demo_login_started")?.params.access_status).toBe("signed_out");
  });

  it("a sign-in for a visitor who has access goes straight to the page", async () => {
    sessionStorage.setItem(STORAGE_KEYS.loginPending, JSON.stringify({ trigger: "premium_route_required", at: Date.now() - 20_000 }));
    serveSessions(MEMBER);
    render(page());
    await settle();
    expect(content()).not.toBeNull();
    expect(openDialog()).toBeNull();
    expect(demoEvents()).toEqual([{ name: "demo_login_success", params: expect.objectContaining({ access_status: "granted" }) }]);
  });
});

// ── The CubeTwin Platform button ────────────────────────────────────────────

describe("CubeTwin Platform button", () => {
  const SPACE = { pathname: "/space", search: "", hash: "", href: "https://aerospace.ev.engineer/space" };
  const button = () => (
    <AuthProvider>
      <ProtectedPlatformLink platform="cubetwin" returnHash="#tutorial-cubetwin" className="cta" data-track-event="space_project_card_click">
        Explore CubeTwin Platform
      </ProtectedPlatformLink>
    </AuthProvider>
  );
  const link = () => screen.getByRole("link", { name: "Explore CubeTwin Platform" });

  beforeEach(() => {
    pathname = "/space";
    document.title = "Space | EV.ENGINEER™";
  });

  it("stays a plain link to the platform", async () => {
    serveSessions(ANONYMOUS);
    render(button());
    expect(link()).toHaveAttribute("href", CUBETWIN_URL);
    expect(link()).toHaveAttribute("target", "_blank");
    expect(link()).toHaveAttribute("rel", "noopener noreferrer");
    expect(link()).toHaveAttribute("data-track-event", "space_project_card_click");
  });

  it("after a request and Continue to Website, the button opens the platform", async () => {
    vi.stubGlobal("location", { ...window.location, ...SPACE });
    serveSessions(NO_MEMBERSHIP);
    allowNewTabs();
    render(button());
    await settle();
    fireEvent.click(link());
    fireEvent.click(dialog().getByRole("button", { name: "Request Demo Access via WhatsApp" }));
    await leaveAndComeBack();
    fireEvent.click(dialog().getByRole("button", { name: "Continue to Website" }));
    await settle();
    expect(openDialog()).toBeNull();
    // The link now opens CubeTwin as a plain link (not prevented), with no approval greeting.
    expect(fireEvent.click(link())).toBe(true);
    expect(openDialog()).toBeNull();
    expect(demoEvents().some((e) => e.name === "demo_access_granted")).toBe(false);
  });

  it("opens the platform as before for a visitor with demo access", async () => {
    serveSessions(MEMBER);
    render(button());
    await settle();
    expect(fireEvent.click(link())).toBe(true);
    expect(openDialog()).toBeNull();
  });

  it("opens the platform for an email approved elsewhere in Intern2026, with no request", async () => {
    vi.stubGlobal("location", { ...window.location, ...SPACE });
    serveSessions(APPROVED_ELSEWHERE);
    render(button());
    await settle();
    expect(fireEvent.click(link())).toBe(true);
    expect(openDialog()).toBeNull();
    expect(demoEvents()).toEqual([]);
  });

  it("opens as before on a host without sign-in", async () => {
    vi.stubGlobal("location", { ...window.location, ...SPACE, hostname: "localhost" });
    const fetchMock = serveSessions(ANONYMOUS);
    render(button());
    await settle();
    expect(fireEvent.click(link())).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("asks a signed-out visitor to log in, returning to the CubeTwin row", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, ...SPACE, assign });
    serveSessions(ANONYMOUS);
    render(button());
    await settle();
    expect(fireEvent.click(link())).toBe(false);
    expect(dialog().getByRole("heading", { name: "Login to continue" })).toBeInTheDocument();
    fireEvent.click(dialog().getByRole("button", { name: "Login" }));
    expect(assign).toHaveBeenCalledWith("/api/auth/login?return=%2Fspace%23tutorial-cubetwin&trigger=premium_route_required&label=CubeTwin%20Platform");
    expect(JSON.parse(sessionStorage.getItem(DEMO_STORAGE_KEYS.continueTo)!)).toMatchObject({ key: "cubetwin" });
    expect(demoEvents().find((e) => e.name === "demo_login_started")?.params).toMatchObject({ platform_name: "CubeTwin Platform", access_status: "signed_out" });
  });

  it("back from that sign-in without demo access: the request, for the platform's URL", async () => {
    vi.stubGlobal("location", { ...window.location, ...SPACE, hash: "#tutorial-cubetwin" });
    sessionStorage.setItem(STORAGE_KEYS.loginPending, JSON.stringify({ trigger: "premium_route_required", at: Date.now() - 20_000 }));
    sessionStorage.setItem(DEMO_STORAGE_KEYS.continueTo, JSON.stringify({ key: "cubetwin", at: Date.now() - 20_000 }));
    serveSessions(NO_MEMBERSHIP);
    const open = allowNewTabs();
    render(button());
    await settle();
    const d = dialog();
    expect(d.getByText("Authentication successful")).toBeInTheDocument();
    expect(d.getByText(CUBETWIN_URL)).toBeInTheDocument();
    expect(d.getByText("CubeTwin Platform")).toBeInTheDocument();
    fireEvent.click(d.getByRole("button", { name: "Request Demo Access via WhatsApp" }));
    expect(new URL((open.mock.calls[0] as unknown as [string])[0]).searchParams.get("text")).toBe(message(CUBETWIN_URL));
    expect(sessionStorage.getItem(DEMO_STORAGE_KEYS.continueTo)).toBeNull();
    expect(demoEvents().find((e) => e.name === "demo_login_success")?.params).toMatchObject({ platform_name: "CubeTwin Platform", access_status: "demo_required" });
  });

  it("back from that sign-in with access: Continue opens the platform in a new tab", async () => {
    vi.stubGlobal("location", { ...window.location, ...SPACE });
    sessionStorage.setItem(STORAGE_KEYS.loginPending, JSON.stringify({ trigger: "premium_route_required", at: Date.now() - 20_000 }));
    sessionStorage.setItem(DEMO_STORAGE_KEYS.continueTo, JSON.stringify({ key: "cubetwin", at: Date.now() - 20_000 }));
    serveSessions(MEMBER);
    const open = allowNewTabs();
    render(button());
    await settle();
    expect(dialog().getByRole("heading", { name: "You have access to CubeTwin Platform" })).toBeInTheDocument();
    fireEvent.click(dialog().getByRole("button", { name: "Continue to CubeTwin Platform" }));
    expect(open).toHaveBeenCalledWith(CUBETWIN_URL, "_blank", "noopener,noreferrer");
    expect(openDialog()).toBeNull();
  });

  it("on a Gamyaa host: points at CubeTwin's Gamyaa address, and asks for Gamyaa demo access", async () => {
    const GAMYAA = "aerospace.gamyaa.in";
    vi.stubGlobal("location", { ...window.location, ...SPACE, hostname: GAMYAA, href: `https://${GAMYAA}/space` });
    serveSessions({ ...NO_MEMBERSHIP, domain: GAMYAA });
    const open = allowNewTabs();
    render(button());
    expect(link()).toHaveAttribute("href", CUBETWIN_URL);
    await settle();
    expect(link()).toHaveAttribute("href", "https://cubetwin.gamyaa.in/");
    expect(fireEvent.click(link())).toBe(false);
    const d = dialog();
    expect(d.getByText("https://cubetwin.gamyaa.in/")).toBeInTheDocument();
    fireEvent.click(d.getByRole("button", { name: "Request Demo Access via WhatsApp" }));
    expect(new URL((open.mock.calls[0] as unknown as [string])[0]).searchParams.get("text")).toBe(message("https://cubetwin.gamyaa.in/"));
  });

  it("on a Gamyaa host with Gamyaa access: opens CubeTwin's Gamyaa address", async () => {
    const GAMYAA = "aerospace.gamyaa.in";
    vi.stubGlobal("location", { ...window.location, ...SPACE, hostname: GAMYAA, href: `https://${GAMYAA}/space` });
    serveSessions({ ...MEMBER, domain: GAMYAA });
    render(button());
    await settle();
    expect(link()).toHaveAttribute("href", "https://cubetwin.gamyaa.in/");
    expect(fireEvent.click(link())).toBe(true);
    expect(openDialog()).toBeNull();
  });

  for (const host of ["aerospace.stellrspace.com", "cybersecurity.uflight.in"]) {
    it(`on ${host}: a plain link, whatever the session, since CubeTwin decides there`, async () => {
      vi.stubGlobal("location", { ...window.location, ...SPACE, hostname: host, href: `https://${host}/space` });
      serveSessions({ ...NO_MEMBERSHIP, domain: host });
      render(button());
      // Before the session answers, too.
      expect(fireEvent.click(link())).toBe(true);
      await settle();
      expect(link()).toHaveAttribute("href", CUBETWIN_URL);
      expect(fireEvent.click(link())).toBe(true);
      expect(openDialog()).toBeNull();
      expect(demoEvents()).toEqual([]);
    });
  }

  it("a cancelled sign-in leaves the page as it was", async () => {
    vi.stubGlobal("location", { ...window.location, ...SPACE });
    sessionStorage.setItem(STORAGE_KEYS.loginPending, JSON.stringify({ trigger: "premium_route_required", at: Date.now() - 20_000 }));
    sessionStorage.setItem(DEMO_STORAGE_KEYS.continueTo, JSON.stringify({ key: "cubetwin", at: Date.now() - 20_000 }));
    serveSessions(ANONYMOUS);
    render(button());
    await settle();
    expect(openDialog()).toBeNull();
    expect(sessionStorage.getItem(DEMO_STORAGE_KEYS.continueTo)).toBeNull();
  });
});

// ── Analytics never carries personal data ───────────────────────────────────

describe("analytics", () => {
  it("no event carries the email, the requested URL's query, the message or the WhatsApp link", async () => {
    serveSessions(NO_MEMBERSHIP, NO_MEMBERSHIP, MEMBER);
    allowNewTabs();
    render(page());
    await settle();
    fireEvent.click(dialog().getByRole("button", { name: "Request Demo Access via WhatsApp" }));
    await leaveAndComeBack();
    fireEvent.click(screen.getAllByRole("button", { name: "Check access again" })[0]);
    await settle();
    expect(demoEvents().map((e) => e.name)).toEqual(["demo_access_modal_viewed", "demo_whatsapp_clicked", "demo_website_returned", "demo_access_granted"]);
    const sent = JSON.stringify(events());
    expect(sent).not.toContain("asha");
    expect(sent).not.toContain("@");
    expect(sent).not.toContain("wa.me");
    expect(sent).not.toContain("text=");
    expect(sent).not.toContain("mode=advanced");
    expect(sent).not.toContain("Hello Team");
  });
});
