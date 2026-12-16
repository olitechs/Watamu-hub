-- 0004: properties and agents for the /properties module.
--
-- Runs after 0001 (profiles + is_admin) and 0003 (status_reports).
-- Seed data lives in supabase/seed.sql.
--
-- Security:
--   - Public reads only `approved`, non-expired properties (and active agents).
--   - New listings start `pending` (approved = false) until an admin approves.
--   - Admins read/approve everything.

create table if not exists public.agents (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  initials text not null,
  role text not null,
  languages text[] not null default '{}',
  areas text[] not null default '{}',
  blurb text,
  whatsapp_number text not null, -- digits only, +254 country code, no '+'
  is_active boolean not null default true
);

comment on table public.agents is
  'Listing agents. Public reads active agents only; phone used for wa.me links only.';

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  slug text not null unique,
  title text not null,
  area text not null,
  type text not null check (type in ('villa', 'house', 'apartment', 'land')),
  status text not null check (status in ('for-sale', 'for-rent', 'just-listed')),
  price_kes bigint not null,
  is_monthly boolean not null default false,
  beds integer,
  baths integer,
  size_sqm integer not null,
  features text[] not null default '{}',
  description text not null,
  has_virtual_tour boolean not null default false,
  agent_id uuid not null references public.agents(id),
  image_src text not null,
  image_alt text not null,
  image_width integer not null,
  image_height integer not null,
  image_blur text, -- tiny base64 JPEG blur-up placeholder
  approved boolean not null default false,
  expires_at timestamptz null,
  source text not null default 'owner'
);

comment on table public.properties is
  'Premium real-estate listings in Watamu. Public reads approved, non-expired rows only. New listings start pending (approved=false).';

create index if not exists properties_slug_idx on public.properties (slug);
create index if not exists properties_approved_idx on public.properties (approved, created_at desc);
create index if not exists properties_agent_idx on public.properties (agent_id);
create index if not exists properties_expires_at_idx on public.properties (expires_at);

alter table public.agents enable row level security;
alter table public.properties enable row level security;

-- ---------------------------------------------------------------------------
-- Public reads
-- ---------------------------------------------------------------------------

create policy "Public can read approved properties"
  on public.properties
  for select
  to anon, authenticated
  using (approved = true and (expires_at is null or expires_at > now()));

create policy "Public can read active agents"
  on public.agents
  for select
  to anon, authenticated
  using (is_active = true);

-- ---------------------------------------------------------------------------
-- Writes (signed-in users); admins moderate
-- ---------------------------------------------------------------------------

-- Any signed-in user can list a property. It starts pending (approved=false
-- via the column default) until an admin approves it.
create policy "Signed-in users can insert properties"
  on public.properties
  for insert
  to authenticated
  with check (true);

-- Admins read every property (including pending) to approve/reject.
create policy "Admins can select all properties"
  on public.properties
  for select
  to authenticated
  using (public.is_admin());

-- Admins approve/reject and edit any property.
create policy "Admins can update properties"
  on public.properties
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete properties"
  on public.properties
  for delete
  to authenticated
  using (public.is_admin());

-- Admins manage agents.
create policy "Admins can manage agents"
  on public.agents
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
