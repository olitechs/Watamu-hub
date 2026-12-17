-- 0009: Villa Sync — villas, iCal sources, merged bookings, owner RLS, public availability.
--
-- Runs after 0001–0008. No seed data.
--
-- Security model:
--   - Owners are signed-in users whose `profiles.role` is 'owner' (admins may
--     also manage their own villa for support). Role changes happen only via
--     SQL/service role — there is no self-promotion policy on profiles.
--   - Row Level Security on villas / villa_ical_sources / villa_bookings lets
--     an owner touch only their own villa's rows. There is no public SELECT
--     policy on these tables, so iCal URLs, guest summaries, UIDs and export
--     tokens are never readable by anon or other users.
--   - The only public read is `public.villa_availability(slug)`, a
--     security-definer function that returns merged unavailable date ranges
--     (start_date, end_date) and nothing else — no guest details, no source,
--     no booking ids.
--   - `export_token` is a 192-bit random hex token. It is only handed to the
--     signed-in owner (and used server-side by /api/ical/[token].ics). Owners
--     rotate it via `rotate_villa_export_token()` to revoke the old link.
--   - iCal sync runs server-side: from the owner's session (RLS-scoped client)
--     or from the protected cron endpoint using the service-role client.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- is_owner() / owns_villa() helpers
-- ---------------------------------------------------------------------------

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('owner', 'admin')
  );
$$;

revoke all on function public.is_owner() from public;
grant execute on function public.is_owner() to authenticated;

-- ---------------------------------------------------------------------------
-- villas — one row per owner-managed property
-- ---------------------------------------------------------------------------

create table if not exists public.villas (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) <= 80),
  name text not null
    check (char_length(name) between 2 and 120),
  -- 24 random bytes = 48 hex chars. Rotated by rotate_villa_export_token().
  export_token text not null unique
    default encode(extensions.gen_random_bytes(24), 'hex')
    check (export_token ~ '^[a-f0-9]{48}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.villas is
  'Villa Sync properties. Readable/creatable only by their owner (or admin); export_token is the revocable secret for /api/ical/[token].ics.';

comment on column public.villas.export_token is
  '192-bit hex secret for the owner''s private iCal export link. Rotate via rotate_villa_export_token() to revoke the old URL.';

create index if not exists villas_owner_idx
  on public.villas (owner_id);

create or replace function public.owns_villa(p_villa_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.villas v
    where v.id = p_villa_id
      and (v.owner_id = auth.uid() or public.is_admin())
  );
$$;

revoke all on function public.owns_villa(uuid) from public;
grant execute on function public.owns_villa(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- villa_ical_sources — imported iCal feeds (Airbnb, Booking.com, other)
-- ---------------------------------------------------------------------------

create table if not exists public.villa_ical_sources (
  id uuid primary key default gen_random_uuid(),
  villa_id uuid not null references public.villas(id) on delete cascade,
  source text not null check (source in ('airbnb', 'booking', 'other')),
  label text check (label is null or char_length(label) <= 80),
  url text not null check (
    char_length(url) between 8 and 2048
    and url like 'https://%'
  ),
  last_synced_at timestamptz,
  last_attempted_at timestamptz,
  last_error text check (last_error is null or char_length(last_error) <= 500),
  created_at timestamptz not null default now(),
  unique (villa_id, url)
);

comment on table public.villa_ical_sources is
  'Read-only iCal feeds connected by the villa owner. URLs often contain secrets, so RLS restricts every row to the villa owner.';

create index if not exists villa_ical_sources_villa_idx
  on public.villa_ical_sources (villa_id);

-- ---------------------------------------------------------------------------
-- villa_bookings — merged availability from iCal feeds + manual blocks
--   start_date is the first night (inclusive), end_date is check-out
--   (exclusive), matching iCal DTSTART/DTEND all-day semantics.
-- ---------------------------------------------------------------------------

create table if not exists public.villa_bookings (
  id uuid primary key default gen_random_uuid(),
  villa_id uuid not null references public.villas(id) on delete cascade,
  source_id uuid references public.villa_ical_sources(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  source text not null check (source in ('airbnb', 'booking', 'other', 'manual')),
  summary text check (summary is null or char_length(summary) <= 200),
  external_uid text check (external_uid is null or char_length(external_uid) <= 400),
  manual boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint villa_bookings_dates_valid check (end_date > start_date),
  constraint villa_bookings_manual_consistent check (
    (manual and source = 'manual' and source_id is null and external_uid is null)
    or
    (not manual and source <> 'manual' and source_id is not null and external_uid is not null)
  ),
  -- ON CONFLICT (source_id, external_uid) target for iCal sync upserts.
  -- Manual rows have NULL in both columns; PostgreSQL allows any number of
  -- NULLs in a unique constraint.
  unique (source_id, external_uid)
);

comment on table public.villa_bookings is
  'Merged booking/block dates for a villa. Only the villa owner can read or write rows; the public sees merged date ranges via villa_availability(slug).';

create index if not exists villa_bookings_villa_start_idx
  on public.villa_bookings (villa_id, start_date);
create index if not exists villa_bookings_villa_end_idx
  on public.villa_bookings (villa_id, end_date);
create index if not exists villa_bookings_source_idx
  on public.villa_bookings (source_id);

-- Keep updated_at fresh on villas / bookings.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists villas_touch_updated_at on public.villas;
create trigger villas_touch_updated_at
  before update on public.villas
  for each row
  execute procedure public.touch_updated_at();

drop trigger if exists villa_bookings_touch_updated_at on public.villa_bookings;
create trigger villa_bookings_touch_updated_at
  before update on public.villa_bookings
  for each row
  execute procedure public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.villas enable row level security;

drop policy if exists "Owners can read own villas" on public.villas;
create policy "Owners can read own villas"
  on public.villas
  for select
  to authenticated
  using (owner_id = auth.uid() or public.is_admin());

drop policy if exists "Owners can create own villa" on public.villas;
create policy "Owners can create own villa"
  on public.villas
  for insert
  to authenticated
  with check (owner_id = auth.uid() and public.is_owner());

drop policy if exists "Owners can delete own villa" on public.villas;
create policy "Owners can delete own villa"
  on public.villas
  for delete
  to authenticated
  using (owner_id = auth.uid() and public.is_owner());

-- No owner UPDATE policy: export_token changes go through the checked
-- rotate_villa_export_token() RPC below, so a client can never write a
-- chosen token directly.

alter table public.villa_ical_sources enable row level security;

drop policy if exists "Owners manage own iCal sources" on public.villa_ical_sources;
create policy "Owners manage own iCal sources"
  on public.villa_ical_sources
  for all
  to authenticated
  using (public.owns_villa(villa_id))
  with check (public.owns_villa(villa_id));

alter table public.villa_bookings enable row level security;

drop policy if exists "Owners manage own bookings" on public.villa_bookings;
create policy "Owners manage own bookings"
  on public.villa_bookings
  for all
  to authenticated
  using (public.owns_villa(villa_id))
  with check (public.owns_villa(villa_id));

-- ---------------------------------------------------------------------------
-- rotate_villa_export_token(villa_id) — revoke old export URL, return new token
-- ---------------------------------------------------------------------------

create or replace function public.rotate_villa_export_token(p_villa_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_token text;
begin
  if not public.owns_villa(p_villa_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  update public.villas
    set export_token = v_token
    where id = p_villa_id;
  return v_token;
end;
$$;

revoke all on function public.rotate_villa_export_token(uuid) from public;
grant execute on function public.rotate_villa_export_token(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Public availability: merged date ranges only (no guest details).
-- Returns non-overlapping [start_date, end_date) ranges for future/current
-- bookings. Security definer so it can read bookings without exposing rows.
-- ---------------------------------------------------------------------------

create or replace function public.villa_availability(p_slug text)
returns table (start_date date, end_date date)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_villa_id uuid;
  r record;
  cur_start date;
  cur_end date;
begin
  select v.id into v_villa_id
  from public.villas v
  where v.slug = p_slug;

  if v_villa_id is null then
    return;
  end if;

  cur_start := null;
  cur_end := null;

  for r in
    select b.start_date, b.end_date
    from public.villa_bookings b
    where b.villa_id = v_villa_id
      and b.end_date >= current_date
    order by b.start_date, b.end_date
  loop
    if cur_start is null then
      cur_start := r.start_date;
      cur_end := r.end_date;
    elsif r.start_date <= cur_end then
      if r.end_date > cur_end then
        cur_end := r.end_date;
      end if;
    else
      start_date := cur_start;
      end_date := cur_end;
      return next;
      cur_start := r.start_date;
      cur_end := r.end_date;
    end if;
  end loop;

  if cur_start is not null then
    start_date := cur_start;
    end_date := cur_end;
    return next;
  end if;

  return;
end;
$$;

comment on function public.villa_availability(text) is
  'Public read: merged unavailable date ranges for a villa slug. Dates only — never guest names, summaries, sources or booking ids.';

revoke all on function public.villa_availability(text) from public;
grant execute on function public.villa_availability(text) to anon, authenticated;
