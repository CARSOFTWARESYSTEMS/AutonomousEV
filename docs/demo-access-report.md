# Demo access over WhatsApp: implementation report

Brief: `~/Downloads/writing-block (8).md` (9 Dec 2026), plus the owner's request
the same day to require login for **Explore CubeTwin Platform** in the CubeTwin
section. Nothing is committed. How the feature works for admins and reviewers
is in [`premium-login.md` §2a](premium-login.md#2a-demo-access-whatsapp-requests).

## 1. Existing architecture (what the brief assumed vs what exists)

| Brief assumption | In this codebase |
|---|---|
| Firebase Authentication on the site | AutonomousEV has **no Firebase SDK**. Sign-in runs on Intern2026's login hosts (`login.autonomous.ev.engineer`, `login.gamyaa.in`, `login.uflight.in`, `login.stellrspace.com`, `login.itelematics.com`), which use Firebase Authentication with **Google only**. The site starts sign-in at `/api/auth/login` and reads `/api/auth/session` (`{ authenticated, user: { id, name, email }, roles, domain }`). Both are rewritten to Intern2026 (`src/lib/auth/sites.ts`). |
| Original URL preserved through login | Already done. `/api/auth/login?return=<path>` carries the path, query and hash. Intern2026 keeps it in its signed server-side state and returns to the **same host only**. Both sides sanitise it (`sanitizeReturnPath`), and credential parameters are dropped. No token ever appears in a URL. |
| Cross-domain return allow-list | Already exists: the site host must be in `AUTH_SITES` (here) and in `AUTH_PROVIDERS.allowedHosts` (Intern2026). The return is a path, never a full URL, so an open redirect isn't possible. Nothing is restored from localStorage across origins. |
| "Existing demo access" | There was none. Required-login pages opened for **any** signed-in Google account. The only authorization data is `roles`: per Partner, read live on every session check (Active membership role, or Platform Admin). I used that as demo access: **any role on the site's Partner**. |
| GA / GTM | gtag (`G-92YG6JVS2E`) plus a site-wide click listener (`GoogleAnalytics.tsx`) that skips `[data-track-manual]` areas. GA4 enhanced measurement may also record outbound **link** clicks with their URL. |

## 2. What changed

**Scope (owner's decision):** demo access is required on the 10 Space and
Aerospace required-login pages. `/internships` and `/workshop` stay sign-in
only. The CubeTwin Platform button on `/space` follows the same flow.

**Workflow on a demo-access page:**

1. Signed out: the existing preview and login card. Login also records `demo_login_started`.
2. Back from sign-in (the existing exact-URL return), the session's roles decide:
   - **Has a role, or `approved: true`** (an Admin already approved the email anywhere in Intern2026: an Active membership in any Partner, or a Pending invitation): the full page, with no WhatsApp request. The request is only for new people (owner, 9 Dec).
   - **No role:** the preview stays. The **Request Demo Access** dialog opens by itself, once per page per tab. It shows *Authentication successful*, the email, the platform name and the requested URL.
3. **Request Demo Access via WhatsApp** opens `https://wa.me/919108206147?text=<encoded predefined message>` in a new tab. The WhatsApp app takes over where installed; WhatsApp Web or its fallback page shows otherwise. The original tab and session stay. If a browser refuses new tabs (some in-app browsers), the link opens in the same tab, and Back or a reload restores the page.
4. Coming back (visibility, focus, or a `pageshow` from the back/forward cache, or a reload) re-reads the session. The status stays neutral: *If you have sent your WhatsApp request, our team will review it.* and *Our team will reply on WhatsApp to schedule your demo.* The dialog offers **Continue to Website**.
5. **Continue to Website opens the page** (owner's decision, 9 Dec: the request is to schedule a demo over WhatsApp, not a gate; it supersedes the brief's "Opening WhatsApp must not automatically unlock protected functionality"). It opens every demo-access page on this site, and the CubeTwin button, for that signed-in account in this browser for 30 days. The WhatsApp click alone opens nothing; before it, the dialog offers only **Return to website**. The browser keeps a one-way tag of the account (`demo_access_continued`), never the email or the account id.
6. Optionally, an Admin gives the email a membership in Intern2026. That opens the pages in every browser without a request, and the browser that asked shows *Demo access approved* once.

**CubeTwin Platform button:** it stays a real `<a href="https://cubetwin.ev.engineer/">`, so crawlers, previews and hosts without sign-in behave as before.
- With access, a click opens the platform.
- Signed out, a click opens **Login to continue**. Login returns to `/space#tutorial-cubetwin` and carries on.
- Without access, a click offers the WhatsApp request naming `https://cubetwin.ev.engineer/`.
- With access after that sign-in, the dialog offers **Continue to CubeTwin Platform**.

**Analytics:** `demo_login_started`, `demo_login_success`, `demo_access_modal_viewed`, `demo_whatsapp_clicked`, `demo_website_returned`, `demo_access_granted`.
- Parameters: `site`, `hostname`, `page_path`, `platform_name`, `authentication_provider` (`google`) and `access_status`.
- Never sent: the email, the requested URL's query, the message or the `wa.me` link.
- The WhatsApp control is a `<button>` inside a `data-track-manual` dialog, so neither the click listener nor GA4 outbound-link measurement can see the link.
- There is no `demo_whatsapp_sent` event.

## 3. Files

New:
- `src/config/demoAccess.ts`: the WhatsApp number (the one place) and the protected platforms (CubeTwin).
- `src/lib/auth/demoAccess.ts`: who has demo access, the message, the Click-to-Chat link, and request URL validation (https, permitted hosts only, credential and ad-click parameters removed).
- `src/lib/auth/demoAccessState.ts`: UX-only browser state (paths, platform ids, times; never an email or link) and `openWhatsApp`.
- `src/components/auth/useDemoRequest.ts`: opening WhatsApp, detecting the return, re-checking.
- `src/components/auth/DemoAccessDialog.tsx`: the reusable dialog (request, signed out, granted, checking, unavailable).
- `src/components/auth/DemoAccessPanel.tsx`: the login card's demo state.
- `src/components/auth/ProtectedPlatformLink.tsx`: the CubeTwin Platform button.
- Tests: `src/lib/auth/demoAccess.test.ts`, `src/lib/auth/demoAccessState.test.ts`, `src/components/auth/demoAccess.test.tsx`.

Changed:
- `src/config/premiumAuthRoutes.ts`: the `demoAccess` flag on 10 routes.
- `src/components/auth/AuthProvider.tsx`: keeps `roles`; adds `justSignedIn`, `announce`, Login label and hash options, and `demo_login_success`.
- `src/components/auth/PremiumRouteGate.tsx`: the demo lock and the approval greeting.
- `src/components/auth/PremiumLoginCard.tsx`: switches to the demo panel; adds `demo_login_started`.
- `src/components/auth/auth.module.css`: the request styles, using the existing tokens.
- `src/lib/auth/analytics.ts`: `trackDemo`.
- `src/app/space/components/showcase/TutorialShowcase.tsx`: the CubeTwin button.
- Tests: `src/components/auth/premiumGate.test.tsx`, `src/config/premiumAuthRoutes.test.ts`.
- Docs: `docs/premium-login.md`.

Intern2026 and CubeSatDigitalTwin are unchanged.

## 4. Checks run (9 Dec 2026)

| Check | Result |
|---|---|
| `tsc --noEmit` | Pass |
| ESLint, changed files | Pass. Repo-wide: 408 findings, all in unrelated pages, none in these files. |
| New and updated tests (auth, routes, `/space`, CubeTwin routes) | 58 auth tests pass, plus 64 `/space` and CubeTwin tests |
| Full `vitest run` | 2,744 pass, 6 fail. 5 are load timeouts that pass alone (toolkit ×2, marketing-sales ×2, evAutoRickshaw drawing). 1 is the known satellite-explorer EXPLODE failure on `main`. |
| `next build` | Pass |

**Browser runs** used a local production build served as
`https://aerospace.ev.engineer`, with `/api/auth/session` mocked and GA,
`wa.me` and `cubetwin.ev.engineer` stubbed. Engines: Chromium, WebKit (Safari's
engine) and Firefox, each at desktop 1280×800 and phone 390×844 (Firefox 400×844),
51 checks per engine. All pass in all three:

- The dialog fits the viewport, with no overflow or clipped text and buttons ≥ 44 px.
- Focus starts inside, Tab stays inside, Escape closes, and focus returns, WebKit included after a fix.
- The new tab opens `wa.me/919108206147` with the exact message, URL (token removed) and email. The original tab stays.
- The status stays neutral. Continue to Website opens the page; another account still gets the request. Approval opens the page without a new sign-in, and the greeting shows once.
- A reload doesn't reopen the dialog.
- dataLayer and storage hold no email, link or message. No console errors.
- CubeTwin: signed out gets Login; a member's click opens the platform.

Headless browsers don't move focus when a popup opens, so a real "left and came
back" can't happen there. The built bundle's return handling was driven by
dispatched blur and focus events, and the unit tests cover visibility,
pagehide and back/forward cache.

**Not tested:** real iPhone Safari or Chrome, Android Chrome, Samsung
Internet, Windows Chrome or Edge, the real WhatsApp app or WhatsApp Web, and
a real Intern2026 sign-in. The post-deployment checklist in
`premium-login.md` §5 covers these.

## 5. Acceptance scenarios (brief §12)

| # | Scenario | Covered by |
|---|---|---|
| 1, 2, 3 | First sign-in; signed in without access; with access | Integration tests and browser runs |
| 4, 5 | Sign-in cancelled or failed | The existing notice (*Sign-in wasn't completed*); the CubeTwin test (*cancelled sign-in leaves the page as it was*) |
| 6, 7 | Correct email and URL in WhatsApp | Unit, integration and browser runs (exact message) |
| 8 | Cross-domain return | The existing Intern2026 return (path only, same host); not re-tested against the live service |
| 9, 10, 11 | WhatsApp installed, not installed, Web | Not testable here; handled by Click-to-Chat's own fallback in a new tab |
| 12, 13 | Opened but not sent; sent and returned | Neutral status either way; no "sent" state or event |
| 14 | Refresh during the flow | Test: a reload counts the return and shows the status, without reopening the dialog |
| 15 | Separate tabs | Test: each tab names its own page (per-tab sessionStorage) |
| 16 | Expired session | The session is re-read on return and on Check access again; signed out, the Login card shows |
| 17 | Malicious return or request URL | `requestUrlFor` refuses http, ports, credentials, other hosts, login hosts, `javascript:` and `data:` (unit tests); returns stay path-only |
| 18 | Approval received | Tests and browser runs: Check access again opens the page, and the greeting shows once |
| 19 | No PII in analytics | Integration test plus a dataLayer check in all three engines |
| 20 | Existing sign-in unaffected | All existing auth tests pass; `/internships` unchanged for `roles: []` |

## 6. Known limitations

- **No sent confirmation.** Click-to-Chat reports nothing. The site can't know whether a message was sent.
- **It is still a browser-side gate.** The demo pages' HTML and JavaScript stay publicly fetchable, exactly as with the existing login gate (`premium-login.md` §1).
- **Approving gives more than the demo pages.** Approval is a Partner membership, and every Intern2026 role, Viewer included, also opens that Partner's Engineering Command Center. A demo-only role would need an Intern2026 change.
- **Approval is per Partner.** A membership on `ev-engineer` doesn't cover `aerospace.gamyaa.in` (`gamyaa`) or `aerospace.stellrspace.com` (`stellr-space`).
- **CubeTwin gates itself now** (9 Dec): both CubeTwin hosts sign in through their own login host and show the same Request Demo Access dialog (CubeSatDigitalTwin `documentation/SIGN-IN-AND-DEMO-ACCESS.md`). The button here checks first only where CubeTwin signs in under the same Partner: EV.ENGINEER hosts → `cubetwin.ev.engineer`, Gamyaa hosts → `cubetwin.gamyaa.in`. On STELLR SPACE, UFlight and iTelematics hosts it is a plain link to `cubetwin.ev.engineer`, because their roles say nothing about EV.ENGINEER's.
- **The number is still hard-coded elsewhere.** Older WhatsApp links on unrelated pages (internships, careers, contact, footer) still name `919108206147` themselves. The demo-access code reads only `src/config/demoAccess.ts`.
- **The greeting is per browser.** The approval greeting shows only in the browser that opened the request, within 30 days.
- **Continue to Website is per browser and per site.** It opens the pages for that account in that browser for 30 days. Another browser, another site (`aerospace.gamyaa.in`, CubeTwin's own hosts) or day 31 asks again. Nothing checks that the message was sent.
