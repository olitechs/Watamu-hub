-- 0003: status reports for the Status Board.
--
-- Runs after 0001 (profiles + is_admin) and 0002 (property_enquiries pattern).
-- Public reads go through `status_reports_public`, a view that excludes
-- `phone` and filters to non-expired rows. Admins read everything and delete.

create table if not exists public.status_reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  utility text not null check (utility in ('power', 'water', 'gas')),
  status text not null check (status in ('active', 'restored')),
  area text not null,
  note text,
  phone text,
  source text not null default 'status-page',
  expires_at timestamptz not null default now() + interval '12 hours'
);

comment on table public.status_reports is
  'Public outage / restored-supply reports for Watamu, Malindi and Marafa. phone is used only for follow-up and is never exposed in the public view.';

create index if not exists status_reports_created_at_idx
  on public.status_reports (created_at desc);
create index if not exists status_reports_expires_at_idx
  on public.status_reports (expires_at);
create index if not exists status_reports_utility_idx
  on public.status_reports (utility);

alter table public.status_reports enable row level security;

-- ---------------------------------------------------------------------------
-- Public view: phone-free, non-expired rows only.
-- Security-definer (default) so the anon role can read it without direct
-- table privileges; `phone` is simply not projected.
-- ---------------------------------------------------------------------------

create or replace view public.status_reports_public as
  select
    id,
    created_at,
    utility,
    status,
    area,
    note,
    source,
    expires_at
  from public.status_reports
  where expires_at > now();

grant select on public.status_reports_public to anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS on the base table.
-- ---------------------------------------------------------------------------

-- Anyone may submit a report (rate limiting is enforced in the application layer).
create policy "Anyone can insert status reports"
  on public.status_reports
  for insert
  to anon, authenticated
  with check (true);

-- Admins may read every row (including phone).
create policy "Admins can select all status reports"
  on public.status_reports
  for select
  to authenticated
  using (public.is_admin());

-- Admins may delete reports.
create policy "Admins can delete status reports"
  on public.status_reports
  for delete
  to authenticated
  using (public.is_admin());

-- Admins may update reports (e.g. correct a status or area).
create policy "Admins can update status reports"
  on public.status_reports
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
