# Contributing to Watamu Hub

Thanks for helping keep Watamu sorted. This is a free, mobile-first,
WhatsApp-first platform — keep it light, fast, and $0 to run.

## How we work

- One feature / bug fix per branch.
- Branch names: `type/short-description`, e.g. `fix/og-image-path`,
  `feat/status-supabase`, `chore/readme-structure`.
- Commit style: imperative, lowercase, short subject, e.g.
  `feat: read status reports from Supabase`.
- One commit per phase of work (matching the project roadmap).
- Every PR must pass `npm run lint`, `npm run typecheck` and `npm run build`.

## Getting started

```bash
git clone https://github.com/<your-username>/watamu-hub.git
cd watamu-hub
npm install
cp .env.example .env.local   # fill in the values you have; empty is fine for dev
npm run dev
```

Open http://localhost:3000.

## Database

Migrations live in `supabase/migrations/` and run in order:

```
0001_init.sql
0002_property_enquiries.sql
0003_status_reports.sql
```

Optional sample data: `supabase/seed.sql`.

## Environment variables

See `.env.example`. The service-role key (`SUPABASE_SERVICE_ROLE_KEY`) is
server-only — never commit it, never add it to a `NEXT_PUBLIC_*` variable.

## Before you open a PR

1. `npm run lint` — clean.
2. `npm run typecheck` — clean.
3. `npm run build` — passes.
4. `npm run dev` starts with an empty `.env.local` (mock fallback works).
5. Mobile-first: check the page at ~390px width before requesting review.

## Security notes

- Row Level Security on every table; public reads only approved, non-expired rows.
- New listings start `pending`; admins only approve.
- Phone numbers are never exposed in public API responses beyond the
  click-to-chat WhatsApp link.
- WhatsApp is click-to-chat only (`wa.me`) — no paid API, ever.

## Licence

Copyright (c) Watamu Hub. All rights reserved. See LICENSE.
