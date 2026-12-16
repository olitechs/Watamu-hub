-- 0006: Fundi Finder — tradespeople directory + neighbour votes.
--
-- Runs after 0001 (profiles + is_admin + rate_limits). Seed data lives in
-- supabase/seed.sql.
--
-- Security model:
--   - Public reads go through `fundis_public`, a view that excludes `phone`
--     and only exposes approved profiles.
--   - New submissions start `pending` (enforced by RLS on insert); admins
--     approve/reject.
--   - Votes live in `fundi_votes` (never readable by the public because rows
--     carry `voter_hash`). Voting is done through the `cast_fundi_vote`
--     security-definer function, which upserts one vote per (fundi, voter)
--     and refreshes the cached `fundis.score`.
--   - Phone numbers are never projected in public listings. The profile page
--     reads `phone` only server-side with the service-role client to build
--     the click-to-chat link; no public RPC or view exposes the column.
--   - Fundi photos are stored in the public `fundi-photos` Storage bucket
--     with server-enforced 5 MB / JPEG-PNG-WebP limits.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.fundis (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  slug text not null unique,
  name text not null,
  trade text not null,
  areas text[] not null default '{}',
  languages text[] not null default '{}',
  bio text not null,
  phone text not null, -- normalised to +254… before insert; never exposed publicly
  photo_path text, -- object path inside the `fundi-photos` Storage bucket
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  score integer not null default 0 -- cached sum of fundi_votes.value
);

comment on table public.fundis is
  'Tradespeople in Watamu (plumbers, electricians, cleaners, …). Submissions start pending; public reads approved rows via fundis_public (phone excluded).';

create index if not exists fundis_slug_idx on public.fundis (slug);
create index if not exists fundis_status_idx on public.fundis (status);
create index if not exists fundis_trade_idx on public.fundis (trade);

create table if not exists public.fundi_votes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  fundi_id uuid not null references public.fundis(id) on delete cascade,
  voter_hash text not null, -- salted SHA-256 identifier; never a raw IP
  value smallint not null check (value in (-1, 1)),
  unique (fundi_id, voter_hash)
);

comment on table public.fundi_votes is
  'One vote per (fundi, hashed voter). voter_hash is a salted SHA-256 identifier and is never exposed publicly.';

create index if not exists fundi_votes_fundi_idx on public.fundi_votes (fundi_id);

-- ---------------------------------------------------------------------------
-- Public view: approved profiles only, without `phone`.
-- ---------------------------------------------------------------------------

create or replace view public.fundis_public as
  select
    id,
    created_at,
    slug,
    name,
    trade,
    areas,
    languages,
    bio,
    photo_path,
    score
  from public.fundis
  where status = 'approved';

grant select on public.fundis_public to anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS — fundis
-- ---------------------------------------------------------------------------

alter table public.fundis enable row level security;

-- Anyone may submit a profile. It always lands pending with no score, and an
-- admin must approve it before it appears in the directory.
create policy "Anyone can submit pending fundis"
  on public.fundis
  for insert
  to anon, authenticated
  with check (status = 'pending' and score = 0);

-- Admins read everything (including pending + phone) to moderate.
create policy "Admins can select all fundis"
  on public.fundis
  for select
  to authenticated
  using (public.is_admin());

-- Admins approve/reject/edit any profile.
create policy "Admins can update fundis"
  on public.fundis
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete fundis"
  on public.fundis
  for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- RLS — fundi_votes (no public policies; writes go through the RPC below)
-- ---------------------------------------------------------------------------

alter table public.fundi_votes enable row level security;

create policy "Admins can select fundi votes"
  on public.fundi_votes
  for select
  to authenticated
  using (public.is_admin());

create policy "Admins can delete fundi votes"
  on public.fundi_votes
  for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- cast_fundi_vote(fundi_id, voter_hash, value) → new cached score
--
-- One vote per (fundi, voter_hash): a repeat vote updates the previous value
-- instead of inflating the tally. Recomputes fundis.score from live votes so
-- the cached score always matches the vote rows.
-- ---------------------------------------------------------------------------

create or replace function public.cast_fundi_vote(
  p_fundi_id uuid,
  p_voter_hash text,
  p_value integer
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_score integer;
begin
  if p_value not in (-1, 1) then
    raise exception 'vote value must be 1 or -1';
  end if;

  if p_voter_hash is null or length(p_voter_hash) < 16 then
    raise exception 'invalid voter hash';
  end if;

  if not exists (
    select 1 from public.fundis
    where id = p_fundi_id and status = 'approved'
  ) then
    raise exception 'fundi not found';
  end if;

  insert into public.fundi_votes (fundi_id, voter_hash, value)
  values (p_fundi_id, p_voter_hash, p_value)
  on conflict (fundi_id, voter_hash) do update
    set value = excluded.value,
        updated_at = now();

  update public.fundis
  set score = coalesce(
    (select sum(value)::integer from public.fundi_votes where fundi_id = p_fundi_id),
    0
  )
  where id = p_fundi_id
  returning score into v_score;

  return v_score;
end;
$$;

revoke all on function public.cast_fundi_vote(uuid, text, integer) from public;
grant execute on function public.cast_fundi_vote(uuid, text, integer) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Storage — fundi photos (public bucket, size + MIME limits at the bucket)
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'fundi-photos',
  'fundi-photos',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can upload fundi photos" on storage.objects;
create policy "Public can upload fundi photos"
  on storage.objects
  for insert
  to anon, authenticated
  with check (bucket_id = 'fundi-photos');

drop policy if exists "Public can read fundi photos" on storage.objects;
create policy "Public can read fundi photos"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'fundi-photos');

drop policy if exists "Admins can manage fundi photos" on storage.objects;
create policy "Admins can manage fundi photos"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'fundi-photos' and public.is_admin())
  with check (bucket_id = 'fundi-photos' and public.is_admin());
