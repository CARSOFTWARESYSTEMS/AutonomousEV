import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { DEMO_ACCESS_WHATSAPP, PROTECTED_PLATFORMS } from "@/config/demoAccess";
import {
  demoRequestHref,
  demoRequestMessage,
  gatedPlatformUrl,
  hasDemoAccess,
  permittedRequestHosts,
  requestUrlFor,
  requestUrlForPage,
  whatsAppHref,
} from "./demoAccess";

const EXPECTED_MESSAGE = `Hello Team,

I would like to request demo access to the following platform.

URL: https://aerospace.ev.engineer/space/satellite-engineering

Registered Email: asha.rao@example.com

Kindly provide me with demo access.

Thank you.`;

/** The message a Click-to-Chat link carries. */
const messageOf = (href: string) => new URL(href).searchParams.get("text");

describe("demo access", () => {
  it("is any role for the site's Partner, or approved anywhere in Intern2026; signed in without either is not", () => {
    expect(hasDemoAccess([], false)).toBe(false);
    expect(hasDemoAccess(["Viewer"], true)).toBe(true);
    expect(hasDemoAccess(["Platform Admin"], true)).toBe(true);
    expect(hasDemoAccess([], true)).toBe(true);
  });
});

describe("WhatsApp configuration", () => {
  it("is the requested number, in both forms", () => {
    expect(DEMO_ACCESS_WHATSAPP.displayNumber).toBe("+91 9108206147");
    expect(DEMO_ACCESS_WHATSAPP.clickToChatNumber).toBe("919108206147");
    expect(DEMO_ACCESS_WHATSAPP.displayNumber.replace(/\D/g, "")).toBe(DEMO_ACCESS_WHATSAPP.clickToChatNumber);
  });

  it("is written in one place in the sign-in and demo-access code", () => {
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(ts|tsx|css)$/.test(name) && !/\.test\.tsx?$/.test(name)) {
          const text = readFileSync(path, "utf8");
          if (/9108\s?206147/.test(text) || text.includes("wa.me")) hits.push(relative(process.cwd(), path));
        }
      }
    };
    for (const dir of ["src/config", "src/lib/auth", "src/components/auth"]) walk(join(process.cwd(), dir));
    // demoAccess.ts builds the wa.me link from the configured number; nothing else names either.
    expect(hits.sort()).toEqual(["src/config/demoAccess.ts", "src/lib/auth/demoAccess.ts"]);
    expect(readFileSync(join(process.cwd(), "src/lib/auth/demoAccess.ts"), "utf8")).not.toMatch(/9108\s?206147/);
  });
});

describe("the request message", () => {
  it("is the predefined text, word for word, with the URL and email filled in", () => {
    expect(demoRequestMessage({ url: "https://aerospace.ev.engineer/space/satellite-engineering", email: "asha.rao@example.com" })).toBe(
      EXPECTED_MESSAGE,
    );
  });

  it("goes to the configured number through Click-to-Chat, the whole message encoded", () => {
    const href = whatsAppHref(EXPECTED_MESSAGE);
    expect(href.startsWith("https://wa.me/919108206147?text=")).toBe(true);
    expect(href).toBe(`https://wa.me/919108206147?text=${encodeURIComponent(EXPECTED_MESSAGE)}`);
    expect(href.slice("https://wa.me/919108206147?text=".length)).not.toMatch(/[ \n@&=?#]/);
    expect(messageOf(href)).toBe(EXPECTED_MESSAGE);
  });

  it("keeps characters that would break a URL intact through encoding", () => {
    const href = demoRequestHref("https://aerospace.ev.engineer/space/cubesat?mode=advanced&view=a%26b#energy", "o'neil+demo@example.co.in")!;
    expect(messageOf(href)).toContain("URL: https://aerospace.ev.engineer/space/cubesat?mode=advanced&view=a%26b#energy");
    expect(messageOf(href)).toContain("Registered Email: o'neil+demo@example.co.in");
  });

  it("is never built with a placeholder: no email, a malformed one, or an unacceptable URL gives no link", () => {
    expect(demoRequestHref("https://aerospace.ev.engineer/space/cubesat", "")).toBeNull();
    expect(demoRequestHref("https://aerospace.ev.engineer/space/cubesat", "   ")).toBeNull();
    expect(demoRequestHref("https://aerospace.ev.engineer/space/cubesat", "not-an-email")).toBeNull();
    expect(demoRequestHref("https://evil.example/space/cubesat", "asha@example.com")).toBeNull();
    expect(demoRequestHref("https://aerospace.ev.engineer/space/cubesat", "asha@example.com")).not.toBeNull();
  });

  it("trims the email it is given", () => {
    expect(messageOf(demoRequestHref("https://aerospace.ev.engineer/space", "  asha@example.com ")!)).toContain("Registered Email: asha@example.com\n");
  });
});

describe("the requested URL", () => {
  it("names the page on its own host", () => {
    expect(requestUrlFor("https://aerospace.ev.engineer/space/satellite-engineering")).toBe("https://aerospace.ev.engineer/space/satellite-engineering");
    expect(requestUrlFor("https://aerospace.gamyaa.in/space/cubesat#energy")).toBe("https://aerospace.gamyaa.in/space/cubesat#energy");
    expect(requestUrlFor("https://AEROSPACE.EV.ENGINEER/space")).toBe("https://aerospace.ev.engineer/space");
  });

  it("drops credentials, session ids and ad-click parameters, keeping the page's own query", () => {
    expect(
      requestUrlFor(
        "https://aerospace.ev.engineer/space/cubesat?mode=advanced&token=abc&code=xyz&state=s1&session_id=9&id_token=t&utm_source=mail&gclid=g&fbclid=f#energy",
      ),
    ).toBe("https://aerospace.ev.engineer/space/cubesat?mode=advanced#energy");
  });

  it("refuses anything that is not https on a host this deployment serves or a protected platform", () => {
    for (const raw of [
      "http://aerospace.ev.engineer/space",
      "https://aerospace.ev.engineer:8443/space",
      "https://user:pass@aerospace.ev.engineer/space",
      "https://evil.example/space",
      "https://aerospace.ev.engineer.evil.example/space",
      "javascript:alert(1)",
      "data:text/html,hi",
      "//aerospace.ev.engineer/space",
      "/space",
      "",
      // The sign-in service is never the page asked for.
      "https://login.autonomous.ev.engineer/sso?state=abc",
      "https://localhost:3000/space",
    ]) {
      expect(requestUrlFor(raw), raw).toBeNull();
    }
  });

  it("permits every sign-in site host and every protected platform, and no login host", () => {
    const hosts = permittedRequestHosts();
    expect(hosts.has("aerospace.ev.engineer")).toBe(true);
    expect(hosts.has("aerospace.stellrspace.com")).toBe(true);
    expect(hosts.has("cubetwin.ev.engineer")).toBe(true);
    expect(hosts.has("cubetwin.gamyaa.in")).toBe(true);
    expect([...hosts].some((h) => h.startsWith("login."))).toBe(false);
  });

  it("reads the page from a location, on https", () => {
    expect(
      requestUrlForPage({ hostname: "aerospace.ev.engineer", pathname: "/space/satellite-engineering", search: "?code=1", hash: "" }),
    ).toBe("https://aerospace.ev.engineer/space/satellite-engineering");
    expect(requestUrlForPage({ hostname: "localhost", pathname: "/space", search: "", hash: "" })).toBeNull();
  });

  it("accepts every protected platform's own URLs", () => {
    for (const platform of Object.values(PROTECTED_PLATFORMS)) {
      for (const url of [platform.url, ...Object.values(platform.bySite)]) expect(requestUrlFor(url), platform.id).toBe(url);
    }
  });

  it("checks CubeTwin access only on sites whose Partner CubeTwin signs in under", () => {
    const cubetwin = PROTECTED_PLATFORMS.cubetwin;
    expect(gatedPlatformUrl(cubetwin, "ev_engineer")).toBe("https://cubetwin.ev.engineer/");
    expect(gatedPlatformUrl(cubetwin, "gamyaa")).toBe("https://cubetwin.gamyaa.in/");
    for (const id of ["stellr_space", "uflight", "itelematics"] as const) expect(gatedPlatformUrl(cubetwin, id), id).toBeNull();
    expect(gatedPlatformUrl(cubetwin, null)).toBeNull();
  });
});
