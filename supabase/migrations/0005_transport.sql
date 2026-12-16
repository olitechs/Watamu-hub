-- 0005: transport fares and drivers for the Transport Guide.
--
-- Public reads active rows only. Fares/contacts carry `// TODO verify` in
-- supabase/seed.sql — walk the rank and confirm before going live.

create table if not exists public.transport_fares (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  route_id text not null unique,
  from_place text not null,
  to_place text not null,
  time text not null,
  tuk_tuk text,
  boda text,
  taxi text,
  note text,
  active boolean not null default true
);

comment on table public.transport_fares is
  'Indicative road fares around Watamu, Malindi and Marafa in Kenyan Shillings. Public reads active rows only.';

create table if not exists public.transport_drivers (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  vehicle text not null,
  base text not null,
  languages text,
  note text,
  active boolean not null default true
);

comment on table public.transport_drivers is
  'Named drivers people ask for at the rank. Contacts route through the hub; personal numbers are never published.';

create index if not exists transport_fares_route_id_idx on public.transport_fares (route_id);
create index if not exists transport_fares_active_idx on public.transport_fares (active);
create index if not exists transport_drivers_active_idx on public.transport_drivers (active);

alter table public.transport_fares enable row level security;
alter table public.transport_drivers enable row level security;

-- ---------------------------------------------------------------------------
-- Public reads (active rows only)
-- ---------------------------------------------------------------------------

create policy "Public can read active transport fares"
  on public.transport_fares
  for select
  to anon, authenticated
  using (active = true);

create policy "Public can read active transport drivers"
  on public.transport_drivers
  for select
  to anon, authenticated
  using (active = true);

-- ---------------------------------------------------------------------------
-- Writes (admins only)
-- ---------------------------------------------------------------------------

create policy "Admins can manage transport fares"
  on public.transport_fares
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can manage transport drivers"
  on public.transport_drivers
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
