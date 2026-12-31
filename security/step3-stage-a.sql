-- Security Step 3, Stage A (additive, backward compatible with live code).
-- Auth identity linking + login/signup/reset RPCs + RLS helper functions.
-- Safe to run BEFORE deploying the Step 3 code. Does NOT tighten RLS yet.

alter table public.user_profiles add column if not exists auth_user_id uuid;
alter table public.admin_accounts add column if not exists auth_user_id uuid;
create unique index if not exists idx_user_profiles_auth_user_id
  on public.user_profiles(auth_user_id) where auth_user_id is not null;
create unique index if not exists idx_admin_accounts_auth_user_id
  on public.admin_accounts(auth_user_id) where auth_user_id is not null;

update public.user_profiles up set auth_user_id = au.id
from auth.users au
where up.auth_user_id is null and lower(au.email) = lower(up.email);
update public.admin_accounts aa set auth_user_id = au.id
from auth.users au
where aa.auth_user_id is null and lower(au.email) = lower(aa.email);

-- ---------- RLS identity helpers ----------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admin_accounts
    where auth_user_id = auth.uid() and coalesce(status,'ACTIVE') <> 'SUSPENDED'
  );
$$;
create or replace function public.is_main_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admin_accounts
    where auth_user_id = auth.uid() and is_main_admin
      and coalesce(status,'ACTIVE') <> 'SUSPENDED'
  );
$$;
create or replace function public.my_user_id()
returns text language sql stable security definer set search_path = public as $$
  select id from public.user_profiles where auth_user_id = auth.uid() limit 1;
$$;
create or replace function public.my_outlet_id()
returns text language sql stable security definer set search_path = public as $$
  select outlet_id from public.user_profiles where auth_user_id = auth.uid() limit 1;
$$;
create or replace function public.my_username()
returns text language sql stable security definer set search_path = public as $$
  select username from public.user_profiles where auth_user_id = auth.uid() limit 1;
$$;
create or replace function public.my_profile_email()
returns text language sql stable security definer set search_path = public as $$
  select email from public.user_profiles where auth_user_id = auth.uid() limit 1;
$$;
revoke all on function public.is_admin(), public.is_main_admin(),
  public.my_user_id(), public.my_outlet_id(), public.my_username(),
  public.my_profile_email() from public;
grant execute on function public.is_admin(), public.is_main_admin(),
  public.my_user_id(), public.my_outlet_id(), public.my_username(),
  public.my_profile_email() to authenticated, service_role;

-- ---------- internal: ensure Auth user for a profile ----------
create or replace function public.ensure_user_auth(p_user_id text, p_pin text)
returns text
language plpgsql security definer set search_path = public, extensions, auth as $$
declare
  v_profile public.user_profiles%rowtype;
  v_auth_id uuid;
  v_auth_email text;
  v_derived text;
begin
  select * into v_profile from public.user_profiles where id = p_user_id;
  if not found then return null; end if;
  v_derived := 'Bank-' || lower(coalesce(v_profile.username, split_part(v_profile.email,'@',1)))
               || '-' || p_pin || '!Key';

  if v_profile.auth_user_id is not null then
    select id, email into v_auth_id, v_auth_email from auth.users where id = v_profile.auth_user_id;
  end if;
  if v_auth_id is null then
    select id, email into v_auth_id, v_auth_email from auth.users
    where lower(email) = lower(v_profile.email) limit 1;
  end if;

  if v_auth_id is not null then
    update auth.users
    set encrypted_password = extensions.crypt(v_derived, extensions.gen_salt('bf')),
        email_confirmed_at = coalesce(email_confirmed_at, now()),
        updated_at = now()
    where id = v_auth_id;
  else
    v_auth_id := gen_random_uuid();
    v_auth_email := lower(regexp_replace(v_profile.id, '[^a-zA-Z0-9]+', '-', 'g'))
                    || '@users.bracoutlet.local';
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, recovery_token,
      email_change_token_new, email_change, email_change_token_current,
      phone_change, phone_change_token, reauthentication_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_auth_id, 'authenticated',
      'authenticated', v_auth_email,
      extensions.crypt(v_derived, extensions.gen_salt('bf')),
      now(), '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('user_profile_id', v_profile.id),
      now(), now(), '', '', '', '', '', '', '', ''
    );
    insert into auth.identities (
      id, user_id, provider_id, provider, identity_data,
      last_sign_in_at, created_at, updated_at
    ) values (
      gen_random_uuid(), v_auth_id, v_auth_id::text, 'email',
      jsonb_build_object('sub', v_auth_id::text, 'email', v_auth_email,
                         'email_verified', true, 'phone_verified', false),
      now(), now(), now()
    );
  end if;

  update public.user_profiles set auth_user_id = v_auth_id where id = p_user_id;
  return v_auth_email;
end;
$$;
revoke all on function public.ensure_user_auth(text, text) from public, anon, authenticated;

-- ---------- resolve_login ----------
create or replace function public.resolve_login(p_identifier text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_admin public.admin_accounts%rowtype;
  v_user public.user_profiles%rowtype;
  v_id text := lower(trim(coalesce(p_identifier,'')));
begin
  if v_id = '' then return jsonb_build_object('kind', null); end if;
  select * into v_admin from public.admin_accounts
  where lower(username) = v_id limit 1;
  if found then
    return jsonb_build_object('kind','admin','auth_email',v_admin.email,
      'username',v_admin.username,'status',v_admin.status);
  end if;
  select * into v_user from public.user_profiles
  where lower(username) = v_id or lower(email) = v_id
     or regexp_replace(phone,'[\s-]','','g') = regexp_replace(v_id,'[\s-]','','g')
  order by case when lower(username)=v_id then 0
                when lower(email)=v_id then 1 else 2 end
  limit 1;
  if found then
    return jsonb_build_object('kind','user','username',v_user.username,
      'status',v_user.status,'locked_until',v_user.locked_until);
  end if;
  return jsonb_build_object('kind', null);
end;
$$;
revoke all on function public.resolve_login(text) from public;
grant execute on function public.resolve_login(text) to anon, authenticated, service_role;

-- ---------- provision_user_auth (verify PIN + Auth session identity) ----------
create or replace function public.provision_user_auth(p_identifier text, p_pin text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  v_user public.user_profiles%rowtype;
  v_ok boolean;
  v_auth_email text;
begin
  select * into v_user from public.user_profiles
  where lower(username) = lower(trim(p_identifier))
     or lower(email) = lower(trim(p_identifier))
     or regexp_replace(phone,'[\s-]','','g') = regexp_replace(trim(p_identifier),'[\s-]','','g')
  order by case when lower(username)=lower(trim(p_identifier)) then 0
                when lower(email)=lower(trim(p_identifier)) then 1 else 2 end
  limit 1;
  if not found then
    return jsonb_build_object('ok',false,'code','not_found');
  end if;
  v_ok := public.verify_user_password(p_identifier, p_pin);
  if not v_ok then
    select locked_until into v_user.locked_until from public.user_profiles where id = v_user.id;
    return jsonb_build_object('ok',false,'code','bad_pin',
      'locked_until', case when v_user.locked_until > now() then v_user.locked_until end,
      'status', v_user.status);
  end if;
  v_auth_email := public.ensure_user_auth(v_user.id, p_pin);
  return jsonb_build_object('ok',true,'code','ok','auth_email',v_auth_email,
    'user_id',v_user.id,'username',v_user.username,'status',v_user.status);
end;
$$;
revoke all on function public.provision_user_auth(text, text) from public;
grant execute on function public.provision_user_auth(text, text) to anon, authenticated, service_role;

-- ---------- set_user_pin: self/admin check when authenticated ----------
-- Anon execute is revoked in Stage B (after new code deploy); until then
-- the check applies whenever a real Auth session is present, so the old
-- live code keeps working during the transition.
create or replace function public.set_user_pin(p_user_id text, p_pin text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare
  v_username text;
begin
  if p_pin is null or p_pin !~ '^[0-9]{4}$' then
    raise exception 'PIN must be exactly 4 digits' using errcode = '22023';
  end if;
  if auth.uid() is not null
     and not public.is_admin()
     and public.my_user_id() is distinct from p_user_id then
    raise exception 'Not allowed to set this PIN' using errcode = '42501';
  end if;
  select username into v_username from public.user_profiles where id = p_user_id;
  if not found then return false; end if;
  update public.user_profiles
  set password_hash = extensions.crypt(p_pin, extensions.gen_salt('bf')),
      password = null, must_change_pin = false,
      failed_attempts = 0, locked_until = null
  where id = p_user_id;
  -- Keep the Auth password in sync with the new PIN (derived formula).
  perform public.ensure_user_auth(p_user_id, p_pin);
  return true;
end;
$$;
revoke all on function public.set_user_pin(text, text) from public;
grant execute on function public.set_user_pin(text, text) to anon, authenticated, service_role;

-- ---------- signup_user ----------
create or replace function public.signup_user(p jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  v_email text := lower(trim(coalesce(p->>'email','')));
  v_username text := lower(trim(coalesce(p->>'username','')));
  v_pin text := trim(coalesce(p->>'password',''));
  v_outlet_name text := trim(coalesce(p->>'outletName',''));
  v_outlet public.outlets%rowtype;
  v_existing public.user_profiles%rowtype;
  v_user_id text;
  v_employee_id text;
begin
  if v_email = '' or v_email not like '%@%' or trim(coalesce(p->>'fullName','')) = ''
     or trim(coalesce(p->>'phone','')) = '' or v_pin !~ '^[0-9]{4}$' then
    return jsonb_build_object('ok',false,'code','invalid');
  end if;
  if v_username = '' then v_username := split_part(v_email,'@',1); end if;

  select * into v_outlet from public.outlets
  where id = p->>'outletId'
     or (v_outlet_name <> '' and lower(name) = lower(v_outlet_name))
  order by case when id = p->>'outletId' then 0 else 1 end limit 1;
  if not found then
    if v_outlet_name = '' then
      select * into v_outlet from public.outlets order by created_at limit 1;
    end if;
    if v_outlet.id is null then
      insert into public.outlets (id, code, name, district, division, zone,
        manager_name, manager_phone, contact_email, address, is_active, status)
      values ('OUT-' || (extract(epoch from now())*1000)::bigint::text,
        coalesce(nullif(p->>'outletCode',''),
                 'OUT-' || (100 + floor(random()*900))::int::text),
        v_outlet_name, 'Dhaka', 'Dhaka', 'Operations Division',
        'Branch Manager', '+880 1700-000000', 'outlet@bracbank.com',
        v_outlet_name || ', BRAC Bank Agent Banking', true, 'ACTIVE')
      returning * into v_outlet;
    end if;
  end if;

  select * into v_existing from public.user_profiles
  where lower(email) = v_email limit 1;
  if found then
    if v_existing.previous_outlet_ids is not null
       and v_outlet.id = any(v_existing.previous_outlet_ids) then
      return jsonb_build_object('ok',false,'code','station_restricted',
        'outlet_name', v_outlet.name);
    end if;
    if v_existing.outlet_id = v_outlet.id
       or coalesce(v_existing.previous_outlet_access_revoked,false) then
      if exists (select 1 from public.user_profiles
                 where lower(username) = v_username and id <> v_existing.id) then
        return jsonb_build_object('ok',false,'code','username_taken');
      end if;
      update public.user_profiles set
        username = v_username,
        full_name = coalesce(nullif(trim(p->>'fullName'),''), full_name),
        phone = coalesce(nullif(trim(p->>'phone'),''), phone),
        avatar_url = coalesce(nullif(p->>'avatarUrl',''), avatar_url),
        district = coalesce(nullif(p->>'district',''), district),
        previous_outlet_access_revoked = false,
        last_login_at = now()
      where id = v_existing.id;
      perform public.set_user_pin_internal(v_existing.id, v_pin);
      return jsonb_build_object('ok',true,'code','reactivated',
        'user_id',v_existing.id,'outlet_id',v_outlet.id,
        'outlet_name',v_outlet.name,'outlet_code',v_outlet.code,
        'username',v_username,'employee_id',v_existing.employee_id);
    end if;
    return jsonb_build_object('ok',false,'code','email_exists');
  end if;

  if exists (select 1 from public.user_profiles where lower(username) = v_username) then
    return jsonb_build_object('ok',false,'code','username_taken');
  end if;

  v_user_id := 'USR-AFO-' || upper(substr(md5(random()::text || clock_timestamp()::text),1,10));
  v_employee_id := 'BBL-AFO-' || (10000 + floor(random()*90000))::int::text;
  insert into public.user_profiles (
    id, email, username, full_name, phone, avatar_url, outlet_id,
    outlet_name, outlet_code, outlet_location, district, employee_id,
    designation, years_of_service, bio, blood_group, emergency_contact,
    supervisor_name, role, status, password_hash, created_at, last_login_at
  ) values (
    v_user_id, v_email, v_username, trim(p->>'fullName'), trim(p->>'phone'),
    coalesce(nullif(p->>'avatarUrl',''),
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'),
    v_outlet.id, v_outlet.name,
    coalesce(nullif(p->>'outletCode',''), v_outlet.code),
    v_outlet.address, nullif(p->>'district',''), v_employee_id,
    'Assistant Field Officer (AFO)', 0.1,
    'Assistant Field Officer stationed at ' || v_outlet.name || '.',
    'B+', '+880 1700-000000 (Family)', v_outlet.manager_name,
    'USER', 'ACTIVE',
    extensions.crypt(v_pin, extensions.gen_salt('bf')), now(), now()
  );
  perform public.ensure_user_auth(v_user_id, v_pin);
  return jsonb_build_object('ok',true,'code','created','user_id',v_user_id,
    'outlet_id',v_outlet.id,'outlet_name',v_outlet.name,
    'outlet_code',coalesce(nullif(p->>'outletCode',''), v_outlet.code),
    'username',v_username,'employee_id',v_employee_id);
end;
$$;

-- Internal PIN setter used by signup (no caller check; not granted).
create or replace function public.set_user_pin_internal(p_user_id text, p_pin text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  update public.user_profiles
  set password_hash = extensions.crypt(p_pin, extensions.gen_salt('bf')),
      password = null, must_change_pin = false,
      failed_attempts = 0, locked_until = null
  where id = p_user_id;
  perform public.ensure_user_auth(p_user_id, p_pin);
end;
$$;
revoke all on function public.set_user_pin_internal(text, text) from public, anon, authenticated;
revoke all on function public.signup_user(jsonb) from public;
grant execute on function public.signup_user(jsonb) to anon, authenticated, service_role;

-- ---------- request_password_reset ----------
create or replace function public.request_password_reset(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user public.user_profiles%rowtype;
  v_outlet public.outlets%rowtype;
  v_req_id text := 'REQ-RST-' || upper(substr(md5(random()::text || clock_timestamp()::text),1,10));
  v_name text := trim(coalesce(p->>'fullName',''));
  v_contact text := trim(coalesce(p->>'emailOrPhone',''));
begin
  select * into v_user from public.user_profiles
  where lower(email) = lower(v_contact) or lower(username) = lower(v_contact)
     or regexp_replace(phone,'[\s\-+()]','','g') = regexp_replace(v_contact,'[\s\-+()]','','g')
  limit 1;
  select * into v_outlet from public.outlets
  where id = coalesce(p->>'outletId', v_user.outlet_id) limit 1;
  if not found then
    select * into v_outlet from public.outlets order by created_at limit 1;
  end if;
  insert into public.password_reset_requests (
    id, user_id, full_name, email_or_phone, outlet_id, outlet_name,
    outlet_code, user_note, requested_at, status)
  values (v_req_id, v_user.id,
    coalesce(nullif(v_name,''), v_user.full_name, 'Station Officer'),
    v_contact, v_outlet.id, coalesce(v_outlet.name, p->>'outletName'),
    coalesce(nullif(p->>'outletCode',''), v_outlet.code, 'BBL-OUT-101'),
    coalesce(nullif(p->>'userNote',''),
      'User forgot password/username and requested reset from Central Admin.'),
    now(), 'PENDING');
  insert into public.station_notifications (
    id, title, message, type, priority, target_user_id, target_outlet_id,
    target_audience, link_tab, is_read, created_at)
  values ('NOTIF-' || upper(substr(md5(random()::text || clock_timestamp()::text),1,10)),
    'Password Reset Request: ' || coalesce(nullif(v_name,''), v_user.full_name, 'Station Officer'),
    coalesce(nullif(v_name,''), v_user.full_name, 'Station Officer')
      || ' (' || v_contact || ', Outlet: ' || coalesce(v_outlet.name,'') || ') submitted a password reset request.',
    'ALERT', 'HIGH', 'ALL', 'ALL', 'ADMIN_ONLY', 'users', false, now());
  return jsonb_build_object('ok',true,'request_id',v_req_id);
end;
$$;
revoke all on function public.request_password_reset(jsonb) from public;
grant execute on function public.request_password_reset(jsonb) to anon, authenticated, service_role;

-- ---------- guard triggers (enforced for authenticated non-admins) ----------
create or replace function public.guard_user_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.outlet_id is distinct from old.outlet_id
       or new.status is distinct from old.status
       or new.role is distinct from old.role
       or new.auth_user_id is distinct from old.auth_user_id
       or new.password_hash is distinct from old.password_hash
       or new.password is distinct from old.password
       or new.must_change_pin is distinct from old.must_change_pin
       or new.failed_attempts is distinct from old.failed_attempts
       or new.locked_until is distinct from old.locked_until
       or new.previous_outlet_ids is distinct from old.previous_outlet_ids
       or new.previous_outlet_access_revoked is distinct from old.previous_outlet_access_revoked then
      raise exception 'Protected profile fields cannot be changed' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists trg_guard_user_profile on public.user_profiles;
create trigger trg_guard_user_profile before update on public.user_profiles
  for each row execute function public.guard_user_profile();

create or replace function public.guard_admin_account()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_main_admin() then
    if new.is_main_admin is distinct from old.is_main_admin
       or new.permissions is distinct from old.permissions
       or new.status is distinct from old.status
       or new.auth_user_id is distinct from old.auth_user_id
       or new.email is distinct from old.email
       or new.username is distinct from old.username then
      raise exception 'Protected admin fields cannot be changed' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists trg_guard_admin_account on public.admin_accounts;
create trigger trg_guard_admin_account before update on public.admin_accounts
  for each row execute function public.guard_admin_account();
