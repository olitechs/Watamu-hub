# Remaining `// TODO verify` items

Everything here is demo or assumed content that must be confirmed with a real,
local source before Watamu Hub goes live. Codes use the same `// TODO verify`
marker as the source comments so `grep -rn "TODO verify" src supabase docs`
finds the live list.

> None of these block the site from running: with Supabase unconfigured the
> mock data renders, and with Supabase configured the database rows (not these
> mocks) are shown. They block **claiming the content is verified fact**.

## Site identity and contact

| Where | What to confirm |
|-------|-----------------|
| `src/lib/site.ts` → `SITE_URL`, `.env.example` → `NEXT_PUBLIC_SITE_URL` | That `https://watamuhub.co.ke` is the live domain (the footer contact email suggests it). Set `NEXT_PUBLIC_SITE_URL` in Vercel and point the domain's DNS at Vercel. Used by `metadataBase`, sitemap, robots and auth redirect origin. |
| `src/lib/site.ts` → `SOCIAL_LINKS` | Official Instagram, Facebook and LinkedIn profile URLs. Entries with `href: null` render in the footer as clearly marked "— coming soon" placeholders (no fake links). Set each `href` once the account exists. |
| `src/lib/site.ts` → `CONTACT_EMAIL`, `CONTACT_WHATSAPP` | That `hello@watamuhub.co.ke` receives mail and `+254 745 043 121` is the agency WhatsApp line (carried over from the pre-Phase-6 footer). |
| `src/components/site-footer.tsx` | Legal line ("Property listings are illustrative demo content…"). Replace with the agency's real licence/registration wording before launch. |

## Activities (`src/lib/activities.ts`)

| Where | What to confirm |
|-------|-----------------|
| Header comment (line 10) | Says uncertain content is marked inline. There are currently **no inline markers in the activity entries** — verify durations / best-time notes / historical claims for all 12 activities with local operators or guides. Photos in `public/images/activities/` include clearly-marked placeholders where no Commons image was available. |

## Status Board (`src/lib/status.ts`)

| Where | What to confirm |
|-------|-----------------|
| Seed reports (`outageReports`, line 71) | Every sample outage/restoration report with the local utility / area before treating the mock board as factual. With Supabase configured, these mocks are not shown. |
| Vendors (`vendors`, line 123) | Confirm each vendor (Kilifi Gas Express, Mida Water Tankers, Watamu Ice Works) is real and willing to be listed, plus the services and delivery areas claimed. Contacts route through the agency WhatsApp line — no personal numbers are exposed. |

## Transport Guide (`src/lib/transport.ts`, `supabase/migrations/0005_transport.sql`)

| Where | What to confirm |
|-------|-----------------|
| `RoadRoute.fares` (line 21), `roadRoutes` (line 55), `ModeCard` ranges | Every road fare (tuk-tuk / boda / taxi) with the Watamu drivers' association at the ranks. Indicative KES demo figures only. |
| `BoatRoute.price` (line 32), boat route prices (line 104) | Every boat trip price and "private hire unless noted" assumption with local captains. |
| `drivers` (line 185) | Confirm each named driver / vehicle / base with the local association before listing them. Contacts route through the agency line. |
| `supabase/migrations/0005_transport.sql` (line 3) | Migration comment only — no data ships in this migration. Seeded transport rows in `supabase/seed.sql` follow the same verification. |

## Fundi Finder (`src/lib/fundis.ts`)

| Where | What to confirm |
|-------|-----------------|
| `mockFundis` (line 58) | All profile names are fictional demo entries; confirm real fundis, trades, areas, languages, bios and phone numbers before presenting them as real recommendations. Contacts route through the agency line in mock mode. Real profiles are admin-reviewed (`pending` → approved) before appearing. |

## Catch Board (`src/lib/catch.ts`)

| Where | What to confirm |
|-------|-----------------|
| `catchSpeciesSuggestions` / `catchLandingSiteSuggestions` (line 59) | Species and landing-site names with local fishermen / fish market traders. |
| Seed catch listings (line 81) | Seller names, species, prices per kg, quantities and landing sites are illustrative placeholders — confirm real market prices before launch. |

## Places and map (`src/lib/places.ts`, `src/lib/map/regions.ts`)

| Where | What to confirm |
|-------|-----------------|
| `src/lib/places.ts` → `featured: true` entries | The "Local favourites" selection is an owner-curated list. There are no visitor statistics — never label it "most visited" or "most popular". Confirm the curation with the owner. |
| `src/lib/places.ts` → `turtle-bay` | OpenStreetMap maps the Turtle Bay hotel (`node/780985640`), not a separate bay/beach point. Confirm the public beach access marker. |
| `src/lib/places.ts` → `kite-point` | "Kite Point" is not named in OpenStreetMap; coordinates are the centroid of the northern mapped beach (`way/612977843`). Confirm the exact kite-school spot before routing. |
| `src/lib/places.ts` → `arabuko-sokoke-forest` | Coordinates are the centre of the mapped reserve (`way/169268896`); confirm the public entry gate used by guides before adding driving routes. |
| `src/lib/places.ts` → `malindi-old-town` | Coordinates anchor on Malindi Museum (`way/453136121`); confirm the preferred old-town walking meeting point. |
| `src/lib/places.ts` → `malindi-night-market` | OpenStreetMap has no feature named "night market"; coordinates use the mapped Malindi Curio Market (`way/279428136`). Confirm the exact evening market location with local traders. |
| `src/lib/places.ts` → `marafa-stone-forest` | The Stone Forest / Hell's Kitchen formation is not mapped in OpenStreetMap; coordinates are the Marafa village node (`node/44929645`). Replace with the confirmed visitor entrance before routing. |
| `src/lib/places.ts` → `bestTime` | Seasonal guidance is general local knowledge reused from the activities data; confirm with local operators. |
| `src/lib/map/regions.ts` → `watamuCoastBounds`, `cameraPresets` | Bounding box is an approximate visual frame (not a survey boundary); tune camera presets on a real phone once the custom map style lands. |

## Database seed (`supabase/seed.sql`)

| Where | What to confirm |
|-------|-----------------|
| Properties + agents (line 6) | Prices, agent contact numbers and property details. All property content is illustrative demo data. |
| Fundis (line 77) | Names, trades, areas, bios and phone numbers are placeholder content. |
| Catch listings (line 148) | Seller names, species, prices, quantities and landing sites are placeholder content. |

## Reference comments (not separate tasks)

- `src/app/transport/page.tsx:63` and `src/lib/catch.ts:14`, `src/lib/fundis.ts:13`, `src/lib/status.ts:13` simply point at the markers above.

## To do before launch

1. Work through the tables above, then delete or update each marker as it is
   confirmed.
2. Run `grep -rn "TODO verify" src supabase docs` and confirm only genuinely
   open items remain.
3. Follow the manual setup steps in the [README](../README.md) (migrations,
   storage buckets, Vercel env vars + cron, first admin SQL).
