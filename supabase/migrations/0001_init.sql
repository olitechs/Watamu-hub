-- 0001: init schema — profiles, auth signup trigger, admin helper, shared rate limiting.
--
-- Run first. Every later migration (0002, 0003, …) depends on `public.profiles`
-- and `public.is_admin()` being present.

-- ---------------------------------------------------------------------------
-- profiles — one row per auth.users account. role is user | owner | admin.
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'user' check (role in ('user', 'owner', 'admin')),
  created_at timestamptz not null default now()
);

comment on table public.profiles is
  'Platform user profiles. role controls what a signed-in user may read/write (user, owner, admin).';

-- ---------------------------------------------------------------------------
-- Trigger: create a profile row whenever a new user signs up.
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, created_at)
  values (new.id, 'user', now())
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------------
-- is_admin() — true when the current signed-in user has role 'admin'.
-- ---------------------------------------------------------------------------

create or replace function public.is_admin()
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
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- rate_limits — hashed-identifier rate-limit counters.
-- key_hash is a salted SHA-256 of an identifier (IP, phone, etc.), computed
-- by src/lib/ratelimit.ts. Never store raw identifiers here.
-- ---------------------------------------------------------------------------

create table if not exists public.rate_limits (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  key_hash text not null,
  count integer not null default 1,
  first_hit timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (action, key_hash)
);

comment on table public.rate_limits is
  'Hashed-identifier rate-limit counters consumed by enforce_rate_limit(). Raw identifiers are never stored.';

create index if not exists rate_limits_action_key_idx
  on public.rate_limits (action, key_hash);
create index if not exists rate_limits_updated_at_idx
  on public.rate_limits (updated_at);

-- ---------------------------------------------------------------------------
-- enforce_rate_limit(action, key_hash, max, window)
--
-- Returns true when the request is allowed, false when rate limited.
-- Consumes one counter hit per call. Windows are keyed by (action, key_hash)
-- and slide from first_hit.
-- ---------------------------------------------------------------------------

create or replace function public.enforce_rate_limit(
  p_action text,
  p_key_hash text,
  p_max integer,
  p_window interval
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  -- Drop counters whose window has already passed so the count reflects the
  -- current window only.
  delete from public.rate_limits
  where action = p_action
    and key_hash = p_key_hash
    and first_hit < now() - p_window;

  insert into public.rate_limits (action, key_hash, count, first_hit, updated_at)
  values (p_action, p_key_hash, 1, now(), now())
  on conflict (action, key_hash) do update
  set count = rate_limits.count + 1,
      updated_at = now();

  select count into v_count
  from public.rate_limits
  where action = p_action
    and key_hash = p_key_hash;

  return v_count <= p_max;
end;
$$;

revoke all on function public.enforce_rate_limit(text, text, integer, interval) from public;
grant execute on function public.enforce_rate_limit(text, text, integer, interval) to authenticated;
