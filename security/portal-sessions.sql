-- Professional single-session system (2027-01-02)
-- One row per account = the current session. A new login atomically
-- replaces (invalidates) the previous session instead of being blocked
-- by it; logout deletes the row; heartbeat only refreshes last_seen.
-- Presence (is_online / last_seen_at) is display-only and never blocks
-- a login.

create table if not exists public.portal_active_sessions (
  account_kind text not null check (account_kind in ('user', 'admin')),
  account_id text not null,
  session_id uuid not null unique,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (account_kind, account_id)
);

alter table public.portal_active_sessions enable row level security;
-- No policies: API-denied. Only the security-definer RPCs below touch it.

create or replace function public.claim_portal_session(
  p_kind text,
  p_account_id text,
  p_session_id uuid
) returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_auth uuid := auth.uid();
  v_replaced boolean := false;
begin
  if v_auth is null or p_kind not in ('user', 'admin') or p_session_id is null then
    return jsonb_build_object('success', false, 'code', 'unauthorized');
  end if;

  if p_kind = 'user' then
    if not exists (
      select 1 from public.user_profiles
      where id = p_account_id and auth_user_id = v_auth
    ) then
      return jsonb_build_object('success', false, 'code', 'unauthorized');
    end if;
  else
    if not exists (
      select 1 from public.admin_accounts
      where id = p_account_id and auth_user_id = v_auth
    ) then
      return jsonb_build_object('success', false, 'code', 'unauthorized');
    end if;
  end if;

  select exists (
    select 1 from public.portal_active_sessions
    where account_kind = p_kind and account_id = p_account_id
      and session_id <> p_session_id
  ) into v_replaced;

  insert into public.portal_active_sessions
    (account_kind, account_id, session_id, created_at, last_seen_at)
  values (p_kind, p_account_id, p_session_id, now(), now())
  on conflict (account_kind, account_id) do update
    set session_id = excluded.session_id,
        created_at = case
          when public.portal_active_sessions.session_id = excluded.session_id
            then public.portal_active_sessions.created_at
          else excluded.created_at
        end,
        last_seen_at = excluded.last_seen_at;

  if p_kind = 'user' then
    update public.user_profiles
      set is_online = true, last_seen_at = now()
      where id = p_account_id;
  else
    update public.admin_accounts
      set is_online = true, last_seen_at = now()
      where id = p_account_id;
  end if;

  return jsonb_build_object('success', true, 'replaced', v_replaced);
end;
$function$;

create or replace function public.heartbeat_portal_session(
  p_kind text,
  p_account_id text,
  p_session_id uuid
) returns boolean
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_auth uuid := auth.uid();
begin
  if v_auth is null or p_kind not in ('user', 'admin') or p_session_id is null then
    return false;
  end if;

  if p_kind = 'user' then
    if not exists (
      select 1 from public.user_profiles
      where id = p_account_id and auth_user_id = v_auth
    ) then
      return false;
    end if;
  else
    if not exists (
      select 1 from public.admin_accounts
      where id = p_account_id and auth_user_id = v_auth
    ) then
      return false;
    end if;
  end if;

  update public.portal_active_sessions
    set last_seen_at = now()
    where account_kind = p_kind and account_id = p_account_id
      and session_id = p_session_id;
  if not found then
    -- This session was replaced by a newer login (or released).
    return false;
  end if;

  -- Heartbeat refreshes last-seen only; it never re-marks online and
  -- never blocks anything.
  if p_kind = 'user' then
    update public.user_profiles set last_seen_at = now() where id = p_account_id;
  else
    update public.admin_accounts set last_seen_at = now() where id = p_account_id;
  end if;

  return true;
end;
$function$;

create or replace function public.release_portal_session(
  p_kind text,
  p_account_id text,
  p_session_id uuid
) returns boolean
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_auth uuid := auth.uid();
begin
  if v_auth is null or p_kind not in ('user', 'admin') or p_session_id is null then
    return false;
  end if;

  if p_kind = 'user' then
    if not exists (
      select 1 from public.user_profiles
      where id = p_account_id and auth_user_id = v_auth
    ) then
      return false;
    end if;
  else
    if not exists (
      select 1 from public.admin_accounts
      where id = p_account_id and auth_user_id = v_auth
    ) then
      return false;
    end if;
  end if;

  delete from public.portal_active_sessions
    where account_kind = p_kind and account_id = p_account_id
      and session_id = p_session_id;
  if not found then
    -- Already replaced by a newer session: leave its presence alone.
    return false;
  end if;

  if p_kind = 'user' then
    update public.user_profiles
      set is_online = false, last_seen_at = now()
      where id = p_account_id;
  else
    update public.admin_accounts
      set is_online = false, last_seen_at = now()
      where id = p_account_id;
  end if;

  return true;
end;
$function$;

revoke all on function public.claim_portal_session(text, text, uuid) from public, anon;
revoke all on function public.heartbeat_portal_session(text, text, uuid) from public, anon;
revoke all on function public.release_portal_session(text, text, uuid) from public, anon;
grant execute on function public.claim_portal_session(text, text, uuid) to authenticated;
grant execute on function public.heartbeat_portal_session(text, text, uuid) to authenticated;
grant execute on function public.release_portal_session(text, text, uuid) to authenticated;
