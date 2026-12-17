<h1 align="center">Watamu Hub</h1>
<p align="center"><b>Watamu, sorted.</b><br/>One free, WhatsApp-first app that takes the daily stress out of life in Watamu.</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-App_Router-0B2A3C?logo=nextdotjs">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-0E7C86?logo=typescript&logoColor=white">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres-2E9E6B?logo=supabase&logoColor=white">
  <img alt="Vercel" src="https://img.shields.io/badge/Deploy-Vercel-0B2A3C?logo=vercel">
  <img alt="Cost" src="https://img.shields.io/badge/running_cost-$0-FF6B4A">
</p>

---

## Overview

Watamu Hub is a mobile-first web platform for residents, villa owners, workers and visitors in Watamu, Kenya. It replaces scattered WhatsApp groups and word of mouth with seven simple tools, each built to **run itself** with minimal admin:

| Module | Route | Problem solved |
|--------|-------|----------------|
| **Activities** | `/activities` | Finding things to do in Watamu, Malindi and Marafa — booked on WhatsApp |
| **Fundi Finder** | `/fundis` | Finding a plumber, electrician or cleaner who shows up |
| **Status Board** | `/status` | Knowing about water, power and gas outages, and who delivers |
| **Transport Guide** | `/transport` | Fair, fixed prices for tuk-tuks, bodas, taxis and boat trips |
| **Catch Board** | `/catch` | Today's fresh fish and market prices, auto-deleted after 24h |
| **Villa Sync** | `/villas` | One live calendar merging Airbnb, Booking.com and manual bookings |
| **Properties** | `/properties` | Premium real-estate landing page: villas, beachfront homes & land |

## Design principles

- **$0 to run.** Free tiers only (Vercel, Supabase, WhatsApp click-to-chat).
- **WhatsApp is the interface.** Every listing links to a prefilled chat. No paid API.
- **Self-running.** Users add their own listings, entries expire automatically, admins only approve.
- **Light and fast.** Built for mid-range phones and weak mobile data.
- **Bilingual-ready.** English first, Swahili planned.

## Tech stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js (App Router), React, TypeScript (strict) |
| Styling | Tailwind CSS with brand tokens (see [docs/BRAND.md](docs/BRAND.md)) |
| Database and auth | Supabase (Postgres + Row Level Security) |
| Storage | Supabase Storage |
| Hosting and cron | Vercel |
| Validation | Zod |
| Quality | ESLint, Prettier, GitHub Actions CI |

## Getting started

**Prerequisites:** Node.js 20+, a free [Supabase](https://supabase.com) project, a free [Vercel](https://vercel.com) account.

```bash
git clone https://github.com/<your-username>/watamu-hub.git
cd watamu-hub
npm install
cp .env.example .env.local   # fill in the values
npm run dev
```

Open http://localhost:3000.

### Database

1. Create a Supabase project.
2. Run the SQL files in `supabase/migrations/` in order (SQL editor or Supabase CLI).
3. Optional: run `supabase/seed.sql` for sample data.

### Environment variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key. Never expose to the client |
| `CRON_SECRET` | Shared secret protecting cron endpoints (`/api/cron/purge`, `/api/cron/sync-ical`). Vercel Cron sends it as `Authorization: Bearer` when set in project env vars |
| `NEXT_PUBLIC_SITE_URL` | Public site origin (fallback `https://watamuhub.co.ke`). Drives sitemap, robots, OG metadata and auth redirects |
| `IP_HASH_SALT` | Random salt for hashing identifiers (IPs, rate limits) before storage. Change before going live |

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Run the production build |
| `npm run lint` | Lint the code |
| `npm run typecheck` | TypeScript check |

## Project structure

```
watamu-hub/
├── .github/                 # CI workflow
├── docs/                    # Brand guide and project docs (PROPERTIES.md, TODO-VERIFY.md)
├── public/                  # Static assets (images/, videos/)
├── supabase/
│   ├── migrations/          # Versioned SQL schema (0001 … 0009)
│   └── seed.sql             # Optional sample data
├── vercel.json              # Vercel Cron schedules (purge + iCal sync)
└── src/
    ├── app/
    │   ├── (root)           # layout.tsx, page.tsx (home), globals.css, favicon.ico
    │   ├── sitemap.ts       # sitemap.xml
    │   ├── robots.ts        # robots.txt
    │   ├── not-found.tsx    # branded 404
    │   ├── error.tsx        # branded error boundary + retry
    │   ├── loading.tsx      # root loading skeleton
    │   ├── api/
    │   │   ├── cron/purge/    # cron: purge expired rows + orphaned photos
    │   │   ├── cron/sync-ical/# cron: refresh every villa's iCal sources
    │   │   └── ical/[token]/  # public dates-only export feed (/{token}.ics)
    │   ├── activities/      # tourist activities index + [slug] detail
    │   ├── properties/      # real-estate landing page + [slug] detail + actions
    │   ├── fundis/          # Fundi Finder directory, [slug] profile, join form + actions
    │   ├── status/          # outage reports + submit action
    │   ├── transport/       # price table and drivers
    │   ├── catch/           # Catch Board: today's fish board + post-catch form + action
    │   ├── admin/           # Admin dashboard: /admin/*, magic-link login + server actions
    │   ├── auth/confirm/    # Supabase magic-link callback (admin + owner, route handler)
    │   └── villas/          # Villa Sync: marketing page, /login, /dashboard + server actions
    ├── components/
    │   ├── activities/      # activity card, filter tabs, lightbox, gallery
    │   ├── properties/      # property card, hero video, enquiry form, agents…
    │   ├── fundis/          # fundi card, vote widget, join form
    │   ├── status/          # report form, report list
    │   ├── catch/           # catch card, post-catch form
    │   ├── villas/          # owner forms, month calendar, conflict list, copy button, auto-sync
    │   ├── admin/           # admin nav, action forms, login + edit forms
    │   ├── reveal.tsx       # scroll-reveal
    │   ├── site-footer.tsx
    │   ├── site-header.tsx
    │   └── whatsapp-button.tsx
    ├── lib/
    │   ├── admin/           # dal.ts (admin role check), data.ts, schemas.ts, format.ts, next.ts (re-export)
    │   ├── auth/            # next.ts — safe post-login redirects for /admin and /villas/dashboard
    │   ├── villas/          # dal.ts (owner check), data.ts, schemas.ts, format.ts, calendar.ts, conflicts.ts, types.ts, url.ts + fetch-ical.ts (SSRF-safe), sync.ts
    │   ├── supabase/        # server.ts (anon), admin.ts (service role), browser.ts, ssr.ts (auth cookies), proxy.ts (session refresh)
    │   ├── activities.ts    # mock activity data + query helpers
    │   ├── agents.ts        # mock agent data
    │   ├── catch-schema.ts  # Catch listing validation + photo limits
    │   ├── catch.ts         # Catch Board queries, grouping, freshness + mock fallback
    │   ├── enquiry-schema.ts
    │   ├── fundi-schema.ts  # Fundi join validation + photo limits
    │   ├── fundis.ts        # Fundi queries, filters and mock fallback
    │   ├── ical.ts          # dependency-light iCal (RFC 5545 subset) parser + generator + date helpers
    │   ├── jsonld.ts
    │   ├── lqip.ts          # generated blur-up placeholders
    │   ├── phone.ts         # Kenyan +254 normalisation
    │   ├── properties.ts    # mock property data + query helpers
    │   ├── api.ts           # shared API error envelope + Zod-validated cron auth (timing-safe)
    │   ├── ratelimit.ts     # hashed-IP rate limiting via Supabase
    │   ├── rate-limits.ts   # central policy for every rate-limited action
    │   ├── request.ts       # client IP + public origin helpers
    │   ├── report-schema.ts
    │   ├── site.ts          # SITE_URL, contact details, social placeholders
    │   ├── status.ts        # mock outage reports + query helpers
    │   ├── transport.ts     # mock fares/drivers + query helpers
    │   ├── utils.ts
    │   └── whatsapp.ts      # wa.me click-to-chat links
    ├── proxy.ts             # Next.js 16 Proxy: refreshes auth cookies + optimistic /admin and /villas/dashboard guard
    └── types/
└── scripts/                 # generate-lqip.mjs, gen-activity-placeholders.mjs
```

## Activities page

The `/activities` route is a tourist-activities landing page for Watamu,
Malindi and Marafa. The header, home page hero and footer already link into
it (the `Activities` nav item is wired in `src/components/site-header.tsx`).

**What's on it**

1. Calm hero with the headline “Things to do in Watamu, Malindi and Marafa”
   and a one-line subtext (server component, no video).
2. **Area filter tabs** — All / Watamu / Malindi / Marafa — implemented as
   real `<Link>` buttons to `/activities?area=...`. The filter is
   server-rendered via the `?area=` query param, so filtered views are
   shareable and work without client JS.
3. **Responsive grid of activity cards** — cover photo, area tag, category
   chip, title, location, short intro, duration/best-time line and a
   “Read the story” affordance. The whole card is a link to the detail page.
4. **`/activities/[slug]` detail page** — `generateStaticParams` + per-page
   `generateMetadata` with Open Graph image from the activity's first photo.
   Layout: title · area · location · category, then a 4-photo gallery,
   “The history”, “The story” (pull-quote intro), “Highlights”, a small
   “Good to know” info panel (best time + duration, **no price**), a
   “More in {area}” row of related cards, and an “Ask on WhatsApp” CTA with
   a prefilled message built by `lib/whatsapp.ts`. A keyboard-accessible
   lightbox covers the gallery (arrow keys, Esc, focus management).
5. **JSON-LD** — `TouristAttraction` from `lib/jsonld.ts` on every detail
   page (no offers/price fields).

**Glass card style** — the activity card reuses the same frosted panel,
hover zoom and shadow language as the property cards in
`src/components/properties/`. Scroll-reveal and hover treatment come from
`src/components/reveal.tsx` and respect `prefers-reduced-motion`.

**Photos**

Each activity has exactly 4 photos in
`public/images/activities/{slug}/1.jpg` … `4.jpg`. Blur-up placeholders are
auto-generated into `src/lib/lqip.ts` by:

```bash
node scripts/generate-lqip.mjs
```

Run that after adding or replacing any activity photo. The placeholder
generator for missing photos is `scripts/gen-activity-placeholders.mjs`.

**Adding a new activity**

1. Add a new entry to the `activities` array in `src/lib/activities.ts`.
   Give it a unique `slug`, `title`, `area` (`"watamu" | "malindi" |
   "marafa"`), `location`, `category`, `intro`, `history` (string array),
   `story` (string array), `highlights` (3–5 short bullets), optional
   `bestTime` / `duration`, and exactly 4 `photos`.
2. Drop 4 JPGs into `public/images/activities/{slug}/1.jpg` … `4.jpg`.
   Edit widths/heights/alt text in the data entry to match.
3. Regenerate blur placeholders: `node scripts/generate-lqip.mjs`.
4. Add a `// TODO verify` comment for anything factual you are unsure of,
   then list that item here for review.

**No prices on activities.** The activities data model and pages do **not**
carry any price, “from KES”, rate or budget. The CTA is “Ask on WhatsApp”
with a prefilled enquiry message instead of “Book now”.

**Content sourcing.** Activity copy is written from the demo descriptions
and general knowledge of the Watamu / Malindi / Marafa area. Anything
uncertain is marked with a `// TODO verify` comment in
`src/lib/activities.ts`.

## Properties page

The `/properties` route is a boutique-coastal-agency landing page for villas,
beachfront homes and land in Watamu. Home (`/`) and the Villa Sync module
(`/villas`) both link into it.

**What's on it**

1. Cinematic **video hero** (autoplay, muted, loop, `playsInline`,
   `preload="metadata"`, poster fallback, dark-teal gradient overlay,
   `prefers-reduced-motion` shows the poster instead) with a **glass search
   bar** (location · type · budget) and a trust strip.
2. **Featured listings** — glassmorphism property cards (frosted panel,
   hover zoom, price badge, status tag, specs, feature chips, save heart,
   WhatsApp button) with staggered scroll-reveal entrance. Filters are
   server-rendered via `?area=&type=&budget=` (linkable/shareable).
3. **Virtual tour preview** — framed poster + play button opening an
   accessible modal (focus trap, Esc to close, scroll lock). Placeholder
   clip until a real Matterport/YouTube URL is added; cards with a tour show
   a 360° badge.
4. **Why trust us** — proof points, stats, verified badges.
5. **Agent profiles** — monogram avatar, role, languages, areas, prefilled
   "Chat on WhatsApp".
6. **Contact form** — Zod-validated, +254 normalisation, accessible errors,
   success state; saves to Supabase `property_enquiries` **and** offers a
   "Continue on WhatsApp" link with the details prefilled.
7. Footer with contact, socials and a licence/legal line.

Plus `/properties/[slug]` detail pages with per-listing `RealEstateListing`
JSON-LD, and an `ItemList` on the index page.

**Swapping the mock data for Supabase** — `src/lib/properties.ts` and
`src/lib/agents.ts` are typed mock data; see `docs/PROPERTIES.md` for the
step-by-step swap (queries, types, and the enquiry table migration
`supabase/migrations/0002_property_enquiries.sql`).

## Fundi Finder

The `/fundis` route is a neighbour-vetted directory of Watamu tradespeople
(plumbers, electricians, cleaners, …), and it is linked from the header,
footer and home page module grid.

**What's on it**

1. **`/fundis` directory** — approved profiles from the phone-free
   `fundis_public` view with server-rendered `?trade=&area=` filters (linkable
   and shareable) and a mock fallback when Supabase is not configured.
2. **`/fundis/[slug]` profile** — bio, areas, languages, cached score,
   `LocalBusiness` JSON-LD (no phone), "Showed up" / "Didn't show up" voting
   and a prefilled "Chat on WhatsApp" button. The phone number is fetched
   server-side with the service-role client only to build the wa.me link and
   is never rendered as text or exposed through any public view or RPC.
3. **`/fundis/join` application form** — Zod-validated, +254 phone
   normalisation, optional photo upload (JPG/PNG/WebP, 5 MB max) to the public
   `fundi-photos` Storage bucket, rate-limited per IP, and a WhatsApp fallback
   if Supabase is unreachable. New profiles start `pending` until an admin
   approves them.
4. **Voting** — `voteFundi` server action identifies voters by a salted
   SHA-256 hash of their IP (never raw), rate-limits per IP (20 votes / 10 min)
   and calls the `cast_fundi_vote` RPC, which upserts one vote per
   `(fundi_id, voter_hash)` and recomputes the cached `fundis.score`.

Migration: `supabase/migrations/0006_fundis.sql`. Sample profiles live at the
end of `supabase/seed.sql` (`// TODO verify` — illustrative content).

## Catch Board

The `/catch` route is today's fresh fish and market-price board for Watamu,
linked from the header, footer, home page module grid and sitemap.

**What's on it**

1. **Today's board** — approved, non-expired listings from the phone-free
   `catch_listings_public` view, grouped by landing site (default) or species
   via the shareable `?group=species` query param. Each card shows the species,
   price per kg, quantity available, seller name, landing site, a **freshness
   label** derived from `created_at` ("45 min ago", "3 hrs ago", …) and a
   prefilled "Chat on WhatsApp" button. Phone numbers are never rendered as
   text — the server reads them with the service-role client only to build the
   wa.me link; if the service-role key is unavailable the card shows "WhatsApp
   contact unavailable right now". Mock fallback listings keep `npm run dev`
   working with an empty `.env.local`; an empty configured database stays
   empty (no mock leak onto a real board).
2. **Reads filter `expires_at > now()`** — the view filters to non-expired
   rows and the query adds `.gt("expires_at", nowIso)` plus an app-side
   expiry check, so the board is correct even if the purge job has not run
   yet. The cached read (`unstable_cache`, tag `catch-listings`, 60 s) is
   revalidated on new posts and after the purge.
3. **"Post today's catch" form** (`#post-catch`) — Zod-validated (seller
   name, +254 phone, species, price per kg in whole KES, quantity in kg,
   landing site), optional photo upload (JPG/PNG/WebP, 5 MB max) to the public
   `catch-photos` Storage bucket (`catches/<uuid>.<ext>`), rate-limited per
   hashed IP (5 posts / 10 min), and a prefilled WhatsApp fallback when
   Supabase is unavailable. There is no account or approval step: submissions
   are **auto-approved** and expire 24 hours after posting
   (`expires_at default now() + interval '24 hours'`).
4. **`GET /api/cron/purge`** — scheduled once a day by `vercel.json`
   (`15 2 * * *` UTC; Vercel sends `Authorization: Bearer ${CRON_SECRET}`,
   checked by `authorizeCron` with a Zod-parsed header and timing-safe
   compare). Returns `401` `{ ok: false, error: { code: "unauthorized", … } }`
   when the bearer token is missing/wrong and `503` when `CRON_SECRET` or the
   service-role key is not configured. It physically deletes expired
   `catch_listings` (returning `photo_path`) and expired `status_reports`,
   removes the purged photos plus orphaned files in `catch-photos/catches`
   older than a 1-hour grace period (paginated Storage list + DB reference
   check), revalidates the `catch-listings` tag, and returns JSON counts
   (`deletedCatches`, `deletedStatusReports`, `deletedPhotos`,
   `purgedOrphanPhotos`). A daily run is enough because every public read
   already filters on `expires_at` — the job only reclaims rows and storage.

Migration: `supabase/migrations/0007_catch_listings.sql` (table, phone-free
`catch_listings_public` view, RLS: anon/authenticated INSERT forced to
`status = 'approved'` with a maximum 24-hour window, admin select/update/delete,
public `catch-photos` bucket with 5 MB / JPEG-PNG-WebP limits). Sample listings
live at the end of `supabase/seed.sql` (`// TODO verify` — illustrative
content; mock listings/suggestions in `src/lib/catch.ts` are likewise marked).

## Admin dashboard

The `/admin` area is where moderators run Watamu Hub. It is protected by
Supabase Auth (free email magic links) and a server-side role check — only
users whose `profiles.role = 'admin'` can enter or call any admin action.

**Screens**

- **`/admin`** — overview counts (pending fundis, pending properties, new
  enquiries, live catch listings, live status reports, active agents) plus the
  latest audit entries.
- **`/admin/fundis`** — pending / approved / rejected / all tabs. Approve,
  reject or edit (`/admin/fundis/[id]`) a fundi profile, including the
  admin-only phone number.
- **`/admin/catch`** — approved / pending / rejected / all catch listings,
  with expired badges. Approve, reject or edit (`/admin/catch/[id]`) a listing;
  the edit form can renew it for 24 hours.
- **`/admin/properties`** — pending / approved / all listings. Approve, reject
  or edit (`/admin/properties/[id]`) every field (including slug, price,
  features, agent and approval state).
- **`/admin/agents`** — activate, deactivate or edit (`/admin/agents/[id]`)
  listing agents.
- **`/admin/status`** — every outage / restored-supply report, with expiry and
  a delete action (with confirmation).
- **`/admin/enquiries`** — property enquiries inbox, newest first, filterable
  by All / New / Contacted. Each card has a prefilled **WhatsApp reply** link
  and a **Mark as contacted** action (`contacted_at`).
- **`/admin/audit`** — audit trail of every approval, rejection, edit and
  deletion made from `/admin`.

**Authentication and route protection (Next.js 16 pattern)**

- `/admin/login` emails a Supabase Auth magic link (rate-limited per hashed
  IP). `/auth/confirm` exchanges the code / token hash for a session and
  redirects to `/admin`.
- `src/proxy.ts` (the Next.js 16 replacement for `middleware.ts`) runs only on
  `/admin` routes. It refreshes the Supabase session cookies and
  **optimistically** redirects anonymous visitors to `/admin/login` — it is
  not the security boundary.
- The secure check lives in the Data Access Layer
  (`src/lib/admin/dal.ts`): `getAdminAuthState()` calls
  `supabase.auth.getUser()` and reads the user's `profiles.role`, and
  `requireAdminPage()` runs in the dashboard layout **and every admin page**.
  `requireAdminAction()` runs at the top of **every server action**; the
  service-role client is only created after that check succeeds.
- Repeated reads from `profiles.role` are per-request cached (`React.cache`),
  but every action re-verifies.

**One-time Supabase setup**

1. Run migrations `0001`–`0009` (see `supabase/migrations/`), including
   `0008_admin.sql` (audit log, `property_enquiries.contacted_at`, RLS on
   `profiles` and `rate_limits`, admin update policy on enquiries) and
   `0009_villas.sql` (Villa Sync).
2. In Supabase Auth → URL Configuration, add your site URL and the redirect
   URL `https://<your-domain>/auth/confirm` (and
   `http://localhost:3000/auth/confirm` for local development) to the allowed
   redirect URLs. Set `NEXT_PUBLIC_SITE_URL` to your public origin.
3. Sign in once on `/admin/login` with the email that should be admin. The
   auth trigger creates a `profiles` row with role `user`; promote it in the
   Supabase SQL editor:
   ```sql
   update public.profiles
   set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```
4. Sign in again and open `/admin`.

**Audit log**

`public.audit_log` (migration `0008_admin.sql`) stores `actor_id`,
`actor_email`, `action` (e.g. `fundi.approved`, `property.edited`),
`entity_type`, `entity_id` (text, no foreign key, so entries survive deletes)
and a JSONB `details` snapshot. It is readable by admins only via RLS; writes
come from the service-role client inside the checked server actions.

Without Supabase env vars the site still runs: `/admin*` redirects to
`/admin/login?error=unconfigured`, which shows a setup notice instead of the
dashboard.

## Villa Sync

The `/villas` route is Villa Sync: one live calendar for a Watamu villa that
merges Airbnb, Booking.com, other iCal feeds and manual bookings so the
property is never double booked. The marketing page links owners to sign in
(`/villas/login`) or join the waitlist on WhatsApp (shown to non-owners);
signed-in owners get a shortcut into `/villas/dashboard`.

**What's on it**

1. **Owner dashboard (`/villas/dashboard`)** — protected by Supabase Auth
   (email magic link via `/villas/login`) and `profiles.role in ('owner',
   'admin')`. Owners create their villa, add/remove iCal sources (Airbnb,
   Booking.com, other), add manual bookings (check-in, check-out, private
   note) and remove manual entries.
2. **Month calendar** — server-rendered Monday-first month grid with
   `?month=YYYY-MM` navigation, colour-coded by source (Airbnb coral,
   Booking.com lagoon, other iCal sun, manual mangrove). Days with overlapping
   bookings get a coral ring, and each overlapping pair is listed above the
   calendar with the shared nights. Manual adds also warn when the new stay
   overlaps an existing booking.
3. **iCal sync** — a dependency-light RFC 5545 subset parser/generator in
   `src/lib/ical.ts` handles all-day events, timed events (`Z`, `TZID`,
   floating), `STATUS:CANCELLED` and duplicate UIDs (last wins). Active events
   are upserted on `(source_id, external_uid)`; events that disappear from a
   feed or become cancelled are deleted, while manual bookings are never
   touched. Sync runs when the dashboard opens (throttled to once per 10
   minutes per source), on demand via **Sync now** (rate-limited), and by cron
   (`GET /api/cron/sync-ical`, 30-minute per-source interval, protected by
   `Authorization: Bearer ${CRON_SECRET}` through the same `authorizeCron`
   check as `/api/cron/purge`; renamed from `/api/cron/ical` in Phase 6).
4. **SSRF-safe feed fetching (`src/lib/villas/fetch-ical.ts`,
   `src/lib/villas/url.ts`)** — only `https://` URLs on the standard port with
   no embedded credentials. Obvious local hostnames (`localhost`, `*.local`,
   `*.internal`, …) and IPv4/IPv6 private, loopback, link-local, CGNAT,
   multicast, documentation and reserved ranges are rejected. DNS is resolved
   with a timeout and every resolved address is checked, then the validated
   address is pinned for the request (blocking DNS rebinding). Requests use a
   10 s timeout, manual redirects (max 3, each re-validated), `Accept-Encoding:
   identity` and a 1 MB response cap. Error messages stored in
   `villa_ical_sources.last_error` never echo the (secret) feed URL.
5. **Export calendar (`GET /api/ical/[token].ics`)** — the owner's private
   subscription feed: all-day “Unavailable” `VEVENT`s only (no guest names,
   notes, sources or booking ids), so it is safe to paste into Airbnb and
   Booking.com. The token is a random 192-bit hex secret (`villas.export_token`);
   **Rotate link** calls `rotate_villa_export_token()` and immediately revokes
   the old URL. The response is `text/calendar`, `no-store` and `noindex`.

**Tables, RLS and public availability (migration `0009_villas.sql`)**

- `villas` (`owner_id`, `slug`, `name`, `export_token`), `villa_ical_sources`
  (`villa_id`, `source`, `url`, `last_synced_at`, `last_attempted_at`,
  `last_error`) and `villa_bookings` (`villa_id`, `source_id`, `source`,
  `start_date`, `end_date`, `summary`, `external_uid`, `manual`).
- RLS on all three tables restricts every row to the villa's owner
  (`owner_id = auth.uid()` / `public.owns_villa(villa_id)`; admins for
  support). There is no public SELECT policy, so feed URLs, guest notes, UIDs
  and export tokens are never readable by anon or other users. Owners have no
  direct UPDATE policy on `villas` — token changes go through the checked
  `rotate_villa_export_token(villa_id)` RPC.
- The only public read is `public.villa_availability(p_slug)`, a
  security-definer function that returns merged, non-overlapping current/future
  `(start_date, end_date)` date ranges only — no guest details, source or
  booking ids.
- `villa_bookings` enforces `end_date > start_date` and a consistency check:
  manual rows have `source = 'manual'`, `source_id = null`, `external_uid =
  null`; synced rows always belong to a source and carry an `external_uid`
  (deleting a source cascades to its synced bookings).

**One-time Supabase setup for villa owners**

1. Run migrations `0001`–`0009`, including `0009_villas.sql`.
2. Make sure `https://<your-domain>/auth/confirm` (and
   `http://localhost:3000/auth/confirm` for local development) is an allowed
   auth redirect URL — owner magic links reuse the same callback with
   `next=/villas/dashboard`.
3. The owner signs in once on `/villas/login`; the auth trigger creates a
   `profiles` row with role `user`. Promote the owner in the Supabase SQL
   editor:
   ```sql
   update public.profiles
   set role = 'owner'
   where id = (select id from auth.users where email = 'owner@example.com');
   ```
4. Sign in again and open `/villas/dashboard`.

**Cron**

`GET /api/cron/sync-ical` uses the same `CRON_SECRET` bearer token as
`/api/cron/purge` (`authorizeCron` in `src/lib/api.ts`) and the service-role
client (no user session exists on a cron call). It refreshes sources not
attempted in the last 30 minutes and returns JSON counts only. `vercel.json`
schedules it once a day (`45 2 * * *` UTC); dashboard-open and **Sync now**
cover freshness during the day, so a daily cron is enough. Any external
scheduler can call the same endpoint with `Authorization: Bearer ${CRON_SECRET}`.

Without Supabase env vars the site still runs: `/villas` explains the product
and keeps the waitlist link, `/villas/dashboard` redirects to
`/villas/login?error=unconfigured` with a setup notice, and `/api/ical/...`
returns `503`.

## Cron, hardening and accessibility (Phase 6)

### Vercel Cron (`vercel.json`)

```json
{
  "crons": [
    { "path": "/api/cron/purge", "schedule": "15 2 * * *" },
    { "path": "/api/cron/sync-ical", "schedule": "45 2 * * *" }
  ]
}
```

- **Current Vercel Hobby limits** (checked against Vercel docs): up to 100
  cron jobs per project, minimum interval **once per day**, timing precision
  ±59 minutes (a `0 2 * * *` job can fire anywhere from 02:00 to 02:59 UTC).
  More frequent schedules fail deployment on Hobby. Two daily jobs therefore
  fit comfortably.
- **Why daily is enough:** every public read already filters on `expires_at`
  (`catch_listings_public`, `catch_listings`, `status_reports_public`,
  `status_reports`, iCal export), so expired content disappears on its own;
  the purge cron only reclaims rows and storage objects. Villa Sync also runs
  whenever an owner opens the dashboard (10-minute throttle) and via **Sync
  now**, so the daily `sync-ical` run is a safety net, not the only refresh.
- Both routes verify `Authorization: Bearer ${CRON_SECRET}`. Vercel Cron sends
  that header automatically once `CRON_SECRET` is set in the project's
  environment variables. Missing/malformed/wrong header → `401`; unset secret
  or Supabase service-role client → `503`.

### API parsing and error shape

- `src/lib/api.ts` centralises the contract:
  - Success responses keep `{ ok: true, …counts }`.
  - Errors return `{ ok: false, error: { code, message } }` with a stable
    `code` (`unauthorized`, `cron_unconfigured`, `supabase_unconfigured`,
    `purge_failed`, `sync_failed`, `not_found`, `calendar_failed`).
  - `authorizeCron` parses the `Authorization` header with Zod before a
    timing-safe compare; `/api/ical/[token]` parses the export token with Zod.
  - Error responses from `/api/ical/[token]` carry `Cache-Control: no-store`
    and `X-Robots-Tag: noindex` so revoked/mistyped tokens are never cached.
- All server actions keep the same result contract:
  `{ ok, saved, errors?, score? }` / `{ ok, message, … }` for owner actions;
  field errors are keyed by field name, form-level errors by `_rate` (or the
  action's own key) and rendered with `role="alert"`.

### Rate limits on every public write

Defined once in `src/lib/rate-limits.ts`, enforced by hashed IP through
`checkRateLimit` (SQL `enforce_rate_limit`; fails open only when Supabase is
not configured):

| Action bucket | Where | Limit |
|---------------|-------|-------|
| `property-enquiry` | `submitEnquiry` (`/properties`) — **added in Phase 6** | 5 / 10 min |
| `catch-listing` | `submitCatch` (`/catch`) | 5 / 10 min |
| `fundi-join` | `submitFundi` (`/fundis/join`) | 3 / 10 min |
| `fundi-vote` | `voteFundi` (`/fundis/[slug]`) | 20 / 10 min |
| `status-report` | `submitReport` (`/status`) | 5 / 1 min |
| `villa-sync-force` | `syncNowAction` (**Sync now**, authenticated owner) | 12 / 10 min |
| `admin-magic-link` | `sendMagicLink` (`/admin/login`) | 5 / 10 min |
| `owner-magic-link` | `sendOwnerMagicLink` (`/villas/login`) | 5 / 10 min |

Property enquiries previously had Zod validation but no throttle; it now
matches the other public forms and returns the same `_rate` error key.

### Accessibility pass

- **Contrast:** muted body text was too faint (`text-night/50–60` on sand and
  `text-white/35–45` on night scored 3.0–4.2:1). Raised to `text-night/70` /
  `text-white/70` across public and admin components, and the virtual-tour
  “coming soon” pill now uses `text-lagoon-deep` on its tinted background.
  Placeholders use `placeholder:text-night/70`.
- **Forms:** error messages stay linked with `aria-describedby` and
  `role="alert"`; the Status Board report radios now reference their error
  text, the score pill uses `aria-live="polite"`, and the success copy now
  matches real behaviour (reports appear on the board immediately).
- **Focus and motion:** global `:focus-visible` outline (light/dark aware),
  skip-to-content link in the layout, and `prefers-reduced-motion` disables
  smooth scroll, reveals, shimmer, spinners and the hero video.
- **Footer / site identity:** `src/lib/site.ts` is the single source for the
  site URL (defaults to `https://watamuhub.co.ke`), contact email/WhatsApp
  and social links. Unknown social handles render as “— coming soon”
  placeholders; no links to platform homepages.

**Lighthouse mobile check** (local production build, Chrome headless, mobile
form factor, runs after the contrast pass):

| Route | Accessibility | Best practices | SEO | Performance |
|-------|---------------|----------------|-----|-------------|
| `/` | 100 | 100 | 100 | 91 |
| `/properties` | 100 | 100 | 100 | 67 |
| `/fundis` | 100 | 100 | 100 | 79 |
| `/catch` | 100 | 100 | 100 | 85 |

The earlier run (before the contrast pass) scored accessibility 96–97 on all
four routes with only `color-contrast` failing. Performance is measured on a
throttled mobile profile against a local server: the main costs are the hero
poster/video, large remote-style images and font/JS payloads; no
blocking/CLS issues remain (CLS 0 on all four, FCP ~0.8–1.2 s). Re-run
Lighthouse against the deployed HTTPS URL (Vercel CDN + image cache) before
launch; see “Manual verification” below.

### `// TODO verify` inventory

Every remaining marker is listed in
[`docs/TODO-VERIFY.md`](docs/TODO-VERIFY.md) — site domain/socials, mock seed
content (activities, status/vendors, transport fares/drivers, fundis, catch
prices, `seed.sql`).

## Data and security

- Row Level Security on every table. The public reads approved rows only.
- New listings start as `pending` until approved.
- Votes and reports are rate-limited and tied to a hashed identifier.
- Time-limited data (`expires_at`) is purged by Vercel Cron.
- Phone numbers are normalised to `+254` format and used only for click-to-chat links.
- Admin routes require Supabase Auth **and** `profiles.role = 'admin'`; the DAL
  checks the role in every page and server action, and the service-role client
  is only created after that check passes.
- Admin mutations are recorded in `audit_log`, which is readable by admins only.
- Villa Sync data (`villas`, `villa_ical_sources`, `villa_bookings`) is
  owner-only under RLS; the only public read is `villa_availability(slug)`,
  which returns date ranges without guest details. Villa owner routes and
  server actions re-check `profiles.role in ('owner', 'admin')` and use the
  cookie-bound client so RLS scopes every query to the owner's own villa.
- User-supplied iCal feed URLs are fetched server-side with SSRF protection:
  https only, private/loopback/link-local addresses rejected before and after
  DNS, pinned DNS lookups, redirect re-validation, timeouts and a 1 MB cap.
- The export calendar link is a random 192-bit token that can be rotated
  (revoked) from the dashboard; the feed exposes unavailable dates only and is
  served `no-store` and `noindex`.
- `src/proxy.ts` also covers `/villas/dashboard` with an optimistic session
  redirect; it remains only a convenience layer, never the security boundary.
- API errors share one envelope; cron routes parse `Authorization` with Zod
  and compare timing-safely; public writes and sign-in are rate-limited per
  hashed IP via `public.rate_limits` (raw IPs are never stored).

## Deploying for free (exact manual steps)

Everything below is one-time setup on a fresh Supabase project + Vercel
account. With no env vars the app still runs in mock mode.

### 1. Supabase project

1. Create a project at [supabase.com](https://supabase.com) (free tier).
2. **Run migrations in order** — open SQL Editor → New query and run each
   file from `supabase/migrations/` in this exact order:
   `0001_init.sql`, `0002_property_enquiries.sql`, `0003_status_reports.sql`,
   `0004_properties_agents.sql`, `0005_transport.sql`, `0006_fundis.sql`,
   `0007_catch_listings.sql`, `0008_admin.sql`, `0009_villas.sql`.
   (Or with the Supabase CLI linked to the project: `supabase db push`.)
3. **Storage buckets** — created by the migrations themselves
   (`0007_catch_listings.sql` creates the public `catch-photos` bucket,
   5 MB max, JPEG/PNG/WebP; `0006_fundis.sql` creates the public
   `fundi-photos` bucket, 5 MB max, JPEG/PNG/WebP, with the RLS policies).
   Check Storage → Buckets after migrating; create them manually with those
   limits only if the migration could not write to `storage.buckets`.
4. *(Optional)* Run `supabase/seed.sql` for sample content (marked with
   `// TODO verify`).
5. **Auth → URL Configuration:** set Site URL to `https://<your-domain>` and
   add redirect URLs `https://<your-domain>/auth/confirm` and
   `http://localhost:3000/auth/confirm`.
6. **Auth → Providers → Email:** keep Email enabled (magic links are free);
   adjust the magic-link email template if you want the `token_hash` flow,
   the default `?code=` PKCE flow already works via `/auth/confirm`.

### 2. Supabase keys

Copy from Project Settings → API:
- Project URL → `NEXT_PUBLIC_SUPABASE_URL`
- `anon` public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `service_role` secret → `SUPABASE_SERVICE_ROLE_KEY` (**server-only**, never
  prefix with `NEXT_PUBLIC_` and never commit it)

### 3. First admin (and a villa owner)

1. Deploy first or run locally, then sign in once with the admin's email at
   `/admin/login` (a magic link is emailed; the auth trigger creates a
   `profiles` row with role `user`).
2. Promote that user in the Supabase SQL Editor:

   ```sql
   update public.profiles
   set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```

3. Sign out and back in at `/admin/login` to open `/admin`.
4. For a villa owner, have them sign in once at `/villas/login`, then run:

   ```sql
   update public.profiles
   set role = 'owner'
   where id = (select id from auth.users where email = 'owner@example.com');
   ```

5. **Verify RLS quickly:** with the anon key, selecting from any table other
   than the public views returns nothing; `fundis_public`,
   `catch_listings_public`, `status_reports_public` and
   `villa_availability(slug)` contain no phone numbers or guest details.

### 4. Vercel project

1. Push the repo to GitHub and import it at [vercel.com/new](https://vercel.com/new)
   (framework preset: Next.js; no build overrides needed).
2. **Environment Variables** (Project → Settings → Environment Variables,
   add for Production and Preview):

   | Variable | Value |
   |----------|-------|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key |
   | `SUPABASE_SERVICE_ROLE_KEY` | service-role key (sensitive) |
   | `CRON_SECRET` | long random string, e.g. `openssl rand -hex 32` |
   | `NEXT_PUBLIC_SITE_URL` | `https://watamuhub.co.ke` (your real origin) |
   | `IP_HASH_SALT` | random string, different from local |

3. Redeploy after adding env vars (they are read at build/runtime).
4. **Cron:** `vercel.json` already defines the two daily jobs
   (`/api/cron/purge` at 02:15 UTC, `/api/cron/sync-ical` at 02:45 UTC). No
   dashboard click needed — Vercel registers them on deploy and sends
   `Authorization: Bearer ${CRON_SECRET}`. Confirm under Project → Settings →
   Cron Jobs, and check a manual run with
   `curl -H "Authorization: Bearer $CRON_SECRET" https://<domain>/api/cron/purge`.
5. **Domain:** add `watamuhub.co.ke` in Project → Settings → Domains and
   point DNS at Vercel (or change `NEXT_PUBLIC_SITE_URL` to your actual
   origin).
6. **Manual verification after deploy:**
   - `/admin/login` and `/villas/login` magic links arrive and land on the
     right dashboard after role promotion.
   - `GET /robots.txt` and `GET /sitemap.xml` use your real domain.
   - Submit each public form once; check the row appears in Supabase and the
     phone is visible only to admins / server-side click-to-chat.
   - Run Lighthouse mobile against the live URLs for `/`, `/properties`,
     `/fundis`, `/catch`.
   - Rotate a villa export token in the dashboard and confirm the old
     `/api/ical/<token>.ics` returns `404`.

## Roadmap

- [x] **Phase 1:** Foundation, auth, Fundi Finder
- [x] **Phase 2:** Status Board and Transport Guide
- [x] **Phase 3:** Catch Board
- [x] **Phase 4:** Admin dashboard (magic-link auth, moderation, enquiries inbox, audit log)
- [x] **Phase 5:** Villa Sync (iCal merge, owner dashboard, overlap warnings, export feed, cron sync)
- [x] **Phase 6:** Cron schedules, API hardening, accessibility pass, site identity polish
- [ ] **Later:** Swahili toggle, PWA install, featured/verified listings, M-Pesa payments

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for branch naming, commit style and the PR checklist.

## Licence

Copyright (c) Watamu Hub. All rights reserved. See [LICENSE](LICENSE).

## Contact

Built by **Shadrack**. WhatsApp: [+254 745 043 121](https://wa.me/254745043121)
