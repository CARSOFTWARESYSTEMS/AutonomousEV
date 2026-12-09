# Premium login on the public sites

How this site asks visitors to sign in, what that does and does not protect,
and how to deploy and check it. Sign-in itself is Intern2026's
(`docs/auth/multi-domain-sso.md` in that repository); this site only starts it
and reads the result from `/api/auth/session`.

## 1. A login gate, not access control

> **Every page on this site is public.** A required-login page decides what the
> browser *shows*; its HTML, React Server Component payload and JavaScript can
> still be fetched without signing in, and any Google account can sign in.
> Use required-login only for content that may be public in principle —
> premium, not confidential.

Anything **genuinely protected** — confidential content, customer or programme
data, admin functions — must be authorized **on the server before the page or
data is delivered**, never by the route table. A server route or proxy calls
`https://<login host>/api/auth/app/<site host>/session` with the visitor's
`Cookie` header and serves only when all four hold:

| Check | From the session answer |
|---|---|
| authenticated | `authenticated === true` |
| active membership | `roles` is not empty |
| correct domain/partner | `domain` equals this site's hostname |
| required role/permission | `roles` contains a role this route allows |

**Authentication alone is never authorization.** A visitor who signed in with
no membership (`roles: []`, shown to Admins as *Authenticated · No
Membership*) may see sign-in-only premium pages and must get no protected
functionality. This site has no such server routes today. Demo-access pages
(§2a) hide their full experience from such visitors too. That is still a
browser-side gate, not access control.

## 2. Which pages ask for a sign-in

One table: [`src/config/premiumAuthRoutes.ts`](../src/config/premiumAuthRoutes.ts).

| `access` | Behaviour |
|---|---|
| `public` | Browse freely; the sign-in prompt never opens. |
| `optional-login` (every page not listed) | Browse freely; after five anonymous minutes the optional prompt offers **Login** or **Continue Browsing**, at most once a day. |
| `required-login` | The full page is for signed-in visitors; signed-out visitors get a login card (Login only) immediately. Login returns to the exact URL, query and `#hash` included. |

Paths match exactly. An address that serves the same page through a rewrite
must be listed too: `/workshop` is `/internships` (`next.config.ts`), so both
are listed — otherwise the second address would be a way round.

## 2a. Demo access (WhatsApp requests)

Ten required-login pages also need **demo access**: `demoAccess: true` in the
route table. These are the Space and Aerospace premium pages: UFlight 3D,
Satellite Engineering and its Interactive 3D page, Everyday Applications,
Model Rocketry, CubeSat, Space Station, Human Spaceflight and both Rocket
Engine Digital Twins. `/internships` and `/workshop` stay sign-in only. The
**Explore CubeTwin Platform** button on `/space` works the same way on the
sites whose Partner CubeTwin signs in under: EV.ENGINEER hosts open
`cubetwin.ev.engineer`, Gamyaa hosts `cubetwin.gamyaa.in`, so the button's answer
is the platform's. On STELLR SPACE, UFlight and iTelematics hosts it is a plain
link to `cubetwin.ev.engineer`, whose own sign-in decides (`bySite` in
`PROTECTED_PLATFORMS`, `src/config/demoAccess.ts`).

**Who sees the demo pages.** A signed-in visitor whose `/api/auth/session`
reports any role for the site's Partner (an Active membership, or Platform
Admin), or `approved: true` (an Admin already approved the email anywhere in
Intern2026: an Active membership in any Partner, or a Pending invitation), or
who has requested demo access on WhatsApp and chosen **Continue to Website**
in this browser within 30 days. The WhatsApp request is only for new people
(owner, 9 Dec 2026). A visitor signed in without either
(*Authenticated · No Membership*, `roles: []`) keeps the page's public preview
and gets the **Request Demo Access** dialog instead. The request is for
scheduling a demo; it doesn't hold back the pages (owner's decision, 9 Dec 2026).

**The journey.** Login (the existing flow, which returns to the exact URL).
Signed in without a role, the dialog opens by itself once per page per tab.
It shows the session's email, the page's name and its URL, and offers
**Request Demo Access via WhatsApp**. That opens WhatsApp Click-to-Chat
(`https://wa.me/919108206147?text=…`) in a new tab with this predefined message:

```
Hello Team,

I would like to request demo access to the following platform.

URL: <the page asked for>

Registered Email: <the signed-in email>

Kindly provide me with demo access.

Thank you.
```

The visitor presses Send in WhatsApp themselves. When they come back to the
tab, the site re-reads the session and shows a neutral status: *If you have
sent your WhatsApp request, our team will review it.* **Continue to Website**
then opens the page, and every demo page on this site, for that account in
this browser for 30 days (a one-way account tag in localStorage,
`demo_access_continued`). Opening WhatsApp alone opens nothing. The card beside
the preview keeps **Request Demo Access** and **Check access again**.

**Approving a request** (optional: the pages already open after the request;
a membership opens them in every browser without asking). In the Intern2026
dashboard (Admin → Users or Invitations) on the **requesting site's Partner**,
give the email an Active membership. EV.ENGINEER hosts use `ev-engineer`, `aerospace.gamyaa.in` uses
`gamyaa`, `aerospace.stellrspace.com` uses `stellr-space`. Roles are read on
every session check, so the visitor's next **Check access again**, tab return
or page load opens the page without signing in again. A browser that made the
request greets the approval once (*Demo access approved…*).

> **Choose the role with care.** Any membership role opens the demo pages,
> but every role also opens that Partner's Engineering Command Center
> (Viewer: read-only dashboards, stories, reports and people). Intern2026 has
> no demo-only role today.

**What the site can't know.** WhatsApp Click-to-Chat reports nothing back.
Opening WhatsApp, closing it or coming back is never treated as a sent
request. There is no "sent" status or event.

**Where things live.** WhatsApp number: `src/config/demoAccess.ts`. Message,
link and URL rules: `src/lib/auth/demoAccess.ts`. The URL in a request must be
https on a host in `AUTH_SITES` or a protected platform's host; credential
parameters (`token`, `code`, `state`, `session_id`…) and ad-click tags (`utm_*`,
`gclid`, `fbclid`…) are removed. Browser state (`demoAccessState.ts`) holds
route paths, platform ids and times only: never an email, message or link.

## 3. Search engines: public previews

A required-login page with `publicPreview: true` stays indexable. Signed-out
visitors and the server render that crawlers read get the page's **preview**
in place of the full experience:

- the page's own SEO title as its `<h1>` and its meta description,
- its JSON-LD, unchanged, plus the topics that JSON-LD `teaches`,
- for `/internships`, every programme track with its link
  (`PROGRAMME_TRACKS`, the same list its JSON-LD carries),
- the section header and breadcrumb, so navigation and internal links remain,
- the login card.

The page wraps its full experience in `<PremiumContent preview={<PremiumPreview …/>}>`;
a test fails if a route claims a preview its page does not render. All twelve
required-login routes have previews. A future page that must stay entirely
non-public can leave `publicPreview` off: the root layout's gate then replaces
the whole page with the login card (nothing indexable).

To add a premium page: list it in the table with `publicPreview: true`, then
in its `page.tsx` rename the default export to an inner component and export a
new default that wraps it — copy any of the twelve existing pages.

## 4. Analytics (Google Analytics)

Events carry `site`, `hostname`, `page_path`, `page_label` and `trigger` —
never a name, email, role, token or session id.

| Event | When | Replaces |
|---|---|---|
| `premium_login_prompt_shown` | Optional prompt opened | `login_prompt_shown` |
| `premium_login_prompt_login` | Login in the optional prompt | `login_prompt_login_click` |
| `premium_login_prompt_continue` | Prompt dismissed; `method` = `continue`, `close`, `escape` or `backdrop` | `login_prompt_dismissed` |
| `premium_route_gate_shown` | Login card shown on a required-login page | — |
| `premium_route_login_started` | Login on a required-login page | — |
| `premium_route_login_success` | Back from that sign-in, signed in | — |
| `login_header_click`, `login_success_return`, `workspace_open` | Unchanged | — |

Demo-access events carry `site`, `hostname`, `page_path`, `platform_name`,
`authentication_provider` (`google`) and `access_status` (`signed_out`,
`demo_required` or `granted`). They never carry the email, the requested URL's
query, the message or the WhatsApp link. GA collects device category itself.
The dialog is `data-track-manual`, and its WhatsApp control is a button, not a
link, so neither the site's click listener nor GA4's automatic outbound-click
measurement sees the `wa.me` URL, which contains the email.

| Event | When |
|---|---|
| `demo_login_started` | Login on a demo-access page or the CubeTwin Platform button |
| `demo_login_success` | Back from that sign-in, signed in (`access_status` says whether access is there) |
| `demo_access_modal_viewed` | Request Demo Access dialog shown |
| `demo_whatsapp_clicked` | Request Demo Access via WhatsApp pressed |
| `demo_website_returned` | Back in the tab after WhatsApp opened (not proof of a sent message) |
| `demo_access_granted` | A target this browser asked for now opens |

`trigger` values changed from `header` / `prompt` / `timer` to
`header_login` / `five_minute_prompt` / `premium_route_required`. GA reports,
explorations, audiences or conversions built on the old names or values must
be updated in GA itself (nothing in this repository references them). The new
names went live with commit `ef2bbec`.

## 5. Before and after deployment

Order: **Firestore rules → Intern2026 → verify → this site.** Intern2026's
checklist (its `docs/auth/multi-domain-sso.md`) covers the first three; then:

- [ ] **Exact return:** in a private window, open
      `https://autonomous.ev.engineer/space/cubesat?mode=advanced#energy`, Login,
      sign in: you land on exactly that URL and the page scrolls to `#energy`.
      Repeat on `aerospace.ev.engineer`, `aerospace.gamyaa.in` (signs in at
      `login.gamyaa.in`), `aerospace.stellrspace.com` (at
      `login.stellrspace.com`) and `cybersecurity.uflight.in` (at
      `login.uflight.in`).
- [ ] **Previews:** signed out, each required-login page shows its title,
      description, topics and Login only (no Continue Browsing). View source
      contains the `<h1>`, description and `application/ld+json`.
- [ ] **`/internships` and `/workshop`:** both show the preview with every
      programme track; signed in, both show the full page.
- [ ] **Optional prompt:** on an ordinary page (e.g. `/space`), stay signed out
      for five minutes: the prompt opens once with Login and Continue Browsing;
      Continue Browsing keeps it away for a day.
- [ ] **No membership:** sign in with a Google account that has no membership:
      `/internships` opens, `/api/auth/session` shows `roles: []`, and the
      dashboard's Users page lists the account as *Authenticated · No Membership*.
- [ ] **Demo access:** with that account, open
      `https://aerospace.ev.engineer/space/satellite-engineering`: the preview
      stays and the Request Demo Access dialog shows the email, the page and
      its URL. **Request Demo Access via WhatsApp** opens WhatsApp with the
      message filled in. Come back: the status is neutral and the page stays
      locked until **Continue to Website**, which opens it (and stays open on
      reload). With another account it asks again. Give an account a
      membership on `ev-engineer` in the dashboard, then press **Check access
      again**: the page opens with no new sign-in, and *Demo access approved*
      shows once. Repeat on a phone, with WhatsApp installed and without it.
- [ ] **CubeTwin Platform:** on `/space`, signed out, **Explore CubeTwin
      Platform** asks for Login and comes back to the CubeTwin row. Without a
      membership, it offers the request for `https://cubetwin.ev.engineer/`
      (`https://cubetwin.gamyaa.in/` on Gamyaa hosts). On STELLR SPACE and
      UFlight hosts the button simply opens `cubetwin.ev.engineer`.
      With one, it opens the platform.
- [ ] **Phones:** repeat the exact-return and prompt checks on iOS Safari and
      Android Chrome (bottom-sheet prompt, Login returning to the page).
- [ ] **Search Console:** URL Inspection → *Test live URL* on `/internships`
      and two Space pages: the rendered HTML shows the preview; request indexing.

## 6. Code

| File | Role |
|---|---|
| `src/config/premiumAuthRoutes.ts` | The route table and the security-boundary note |
| `src/components/auth/PremiumContent.tsx` | A page's boundary: preview while locked, full page once signed in |
| `src/components/auth/PremiumPreview.tsx` | The server-rendered public preview |
| `src/components/auth/PremiumLoginCard.tsx` | The login card in every session state |
| `src/components/auth/PremiumRouteGate.tsx` | Root-layout fallback gate; the shared lock hook |
| `src/components/auth/LoginPrompt.tsx` | The optional five-minute prompt |
| `src/lib/auth/sites.ts`, `loginContext.ts` | Login host per site; trigger and page label sent with Login |
| `src/config/demoAccess.ts` | WhatsApp number; protected platforms (CubeTwin) |
| `src/lib/auth/demoAccess.ts`, `demoAccessState.ts` | Who has demo access; message, link and URL rules; UX state |
| `src/components/auth/DemoAccessDialog.tsx`, `DemoAccessPanel.tsx`, `useDemoRequest.ts` | The request dialog, the card's demo state, opening WhatsApp and the return |
| `src/components/auth/ProtectedPlatformLink.tsx` | The CubeTwin Platform button |
