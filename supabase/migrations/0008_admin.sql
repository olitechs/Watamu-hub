-- 0008: Admin dashboard — audit log for approvals, enquiry follow-up, profiles RLS.
--
-- Runs after 0001–0007. No seed data.
--
-- Security model:
--   - Admin authentication is Supabase Auth (email magic link). Only users
--     whose `profiles.role = 'admin'` may enter /admin. The role is checked
--     server-side in the Data Access Layer and again in every server action
--     before the service-role client is created.
--   - `audit_log` records every approval, rejection, edit and deletion made
--     from /admin. It is readable by admins only; writes go through the
--     service-role client after the explicit admin check (no anon/auth write
--     policy).
--   - `property_enquiries.contacted_at` tracks the inbox "mark as contacted"
--     state. Only admins may read or update enquiries.

-- ---------------------------------------------------------------------------
-- audit_log
-- ---------------------------------------------------------------------------

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text,
  action text not null, -- e.g. 'fundi.approved', 'property.edited'
  entity_type text not null, -- e.g. 'fundi', 'catch_listing', 'property', 'agent', 'status_report', 'enquiry'
  entity_id text not null, -- kept as text so the log survives deletes (no FK)
  details jsonb not null default '{}'::jsonb
);

comment on table public.audit_log is
  'Admin audit trail. actor_email is snapshotted; entity_id is text so entries survive deletion of the entity. Readable by admins only; inserts come from the service-role client after an explicit admin check.';

create index if not exists audit_log_created_at_idx
  on public.audit_log (created_at desc);
create index if not exists audit_log_entity_idx
  on public.audit_log (entity_type, entity_id);
create index if not exists audit_log_actor_idx
  on public.audit_log (actor_id);

alter table public.audit_log enable row level security;

drop policy if exists "Admins can read audit log" on public.audit_log;
create policy "Admins can read audit log"
  on public.audit_log
  for select
  to authenticated
  using (public.is_admin());

-- No insert/update/delete policies: the public and non-admin signed-in users
-- cannot touch the audit trail. The server action uses the service-role client
-- only after verifying profiles.role = 'admin'.

-- ---------------------------------------------------------------------------
-- property_enquiries — follow-up state for the admin inbox
-- ---------------------------------------------------------------------------

alter table public.property_enquiries
  add column if not exists contacted_at timestamptz;

comment on column public.property_enquiries.contacted_at is
  'When an admin marked the enquiry as contacted. Null = new enquiry.';

drop policy if exists "Admins can update property enquiries" on public.property_enquiries;
create policy "Admins can update property enquiries"
  on public.property_enquiries
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- profiles — enable RLS (0001 created the table without it).
-- A signed-in user may read their own profile (used by the admin DAL to
-- check profiles.role); admins may read all profiles. Role changes stay
-- service-role / SQL only (no update policy for normal users).
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid());

drop policy if exists "Admins can read all profiles" on public.profiles;
create policy "Admins can read all profiles"
  on public.profiles
  for select
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- rate_limits — enable RLS as well. Only the security-definer
-- enforce_rate_limit() function touches this table; no client policies.
-- ---------------------------------------------------------------------------

alter table public.rate_limits enable row level security;
