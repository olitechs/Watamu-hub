-- 0007: Catch Board — today's fresh fish and market prices, auto-deleted after 24h.
--
-- Runs after 0001 (profiles + is_admin + rate_limits) and 0006 (fundis).
-- Seed data lives in supabase/seed.sql.
--
-- Security model:
--   - Public reads go through `catch_listings_public`, a view that excludes
--     `phone`, only exposes approved (auto-approved) rows, and filters to
--     `expires_at > now()` so the board stays correct even if the purge job
--     has not run yet.
--   - Anyone may INSERT a listing; RLS forces every submission to land
--     approved with an expiry no longer than 24 hours from now. Rate limiting
--     is enforced in the `submitCatch` server action (hashed IP).
--   - Phone numbers are never projected in the public view. The server reads
--     them with the service-role client only to build wa.me click-to-chat
--     links; no public view or RPC exposes the column.
--   - Expired rows and orphaned photos are physically deleted by
--     `/api/cron/purge` (protected by CRON_SECRET).
--   - Photos live in the public `catch-photos` Storage bucket with
--     bucket-enforced 5 MB / JPEG-PNG-WebP limits.

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------

create table if not exists public.catch_listings (
  id uuid primary key default gen_random_uuid(),
  seller_name text not null,
  phone text not null, -- normalised to +254… before insert; never exposed publicly
  species text not null,
  price_per_kg integer not null check (price_per_kg > 0), -- KES per kg
  quantity_kg numeric(10, 2) not null check (quantity_kg > 0),
  landing_site text not null,
  photo_path text, -- object path inside the `catch-photos` Storage bucket
  status text not null default 'approved' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);

comment on table public.catch_listings is
  'Today''s fresh catch listings for Watamu. Submissions are auto-approved and expire 24 hours after posting; public reads go through catch_listings_public (phone excluded).';
comment on column public.catch_listings.status is
  'Submissions land approved (auto-approved) via RLS; admins may reject a listing. Only approved, non-expired rows are public.';

create index if not exists catch_listings_created_at_idx
  on public.catch_listings (created_at desc);
create index if not exists catch_listings_expires_at_idx
  on public.catch_listings (expires_at);
create index if not exists catch_listings_status_idx
  on public.catch_listings (status);
create index if not exists catch_listings_landing_site_idx
  on public.catch_listings (landing_site);
create index if not exists catch_listings_species_idx
  on public.catch_listings (species);

-- ---------------------------------------------------------------------------
-- Public view: phone-free, approved, non-expired rows only.
-- Filtering on `expires_at > now()` here means the board is correct even if
-- the cron purge has not run yet.
-- ---------------------------------------------------------------------------

create or replace view public.catch_listings_public as
  select
    id,
    created_at,
    seller_name,
    species,
    price_per_kg,
    quantity_kg,
    landing_site,
    photo_path,
    expires_at
  from public.catch_listings
  where status = 'approved'
    and expires_at > now();

grant select on public.catch_listings_public to anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS — catch_listings
-- ---------------------------------------------------------------------------

alter table public.catch_listings enable row level security;

-- Anyone may post a catch. Listings are auto-approved on insert, but anon
-- cannot extend the 24-hour window or skip straight to another status.
-- (Rate limiting happens in the server action via the hashed-IP limiter.)
create policy "Anyone can post a catch listing"
  on public.catch_listings
  for insert
  to anon, authenticated
  with check (
    status = 'approved'
    and expires_at > now()
    and expires_at <= now() + interval '24 hours'
  );

-- Admins read everything (including phone) to moderate.
create policy "Admins can select all catch listings"
  on public.catch_listings
  for select
  to authenticated
  using (public.is_admin());

-- Admins may reject or correct a listing.
create policy "Admins can update catch listings"
  on public.catch_listings
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete catch listings"
  on public.catch_listings
  for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Storage — catch photos (public bucket, size + MIME limits at the bucket)
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'catch-photos',
  'catch-photos',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can upload catch photos" on storage.objects;
create policy "Public can upload catch photos"
  on storage.objects
  for insert
  to anon, authenticated
  with check (bucket_id = 'catch-photos');

drop policy if exists "Public can read catch photos" on storage.objects;
create policy "Public can read catch photos"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'catch-photos');

drop policy if exists "Admins can manage catch photos" on storage.objects;
create policy "Admins can manage catch photos"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'catch-photos' and public.is_admin())
  with check (bucket_id = 'catch-photos' and public.is_admin());
