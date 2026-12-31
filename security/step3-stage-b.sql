-- Security Step 3, Stage B: THE LOCK.
-- *** RUN ONLY AFTER the Step 3 code is deployed and verified live. ***
-- Running this before deploy breaks the old anon-based code.
-- Rollback: security/step3-rollback.sql

begin;

-- Admin credential columns are no longer used (Auth verifies the PIN).
alter table public.admin_accounts alter column pin_hash drop not null;
alter table public.admin_accounts alter column password drop not null;
update public.admin_accounts set pin_hash = null, password = null;

-- Drop every existing public-schema policy (all were USING(true)).
do $$
declare r record;
begin
  for r in select schemaname, tablename, policyname from pg_policies
           where schemaname = 'public' loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- Grants: anon gets nothing on tables except minimal outlet directory.
revoke all on all tables in schema public from public, anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select (id, code, name, district, division, zone, manager_name,
              address, is_active, is_suspended, is_deleted, status)
  on public.outlets to anon;
-- Sensitive columns: never selectable/updatable by API roles.
revoke select, insert, update on public.user_profiles from authenticated;
grant select (id, email, username, full_name, phone, avatar_url, outlet_id,
  outlet_name, outlet_code, outlet_location, district, employee_id,
  designation, years_of_service, bio, blood_group, emergency_contact,
  supervisor_name, facebook, instagram, whatsapp, role, status,
  previous_outlet_ids, previous_outlet_access_revoked,
  needs_reset_login_notice, created_at, updated_at, last_login_at,
  is_online, last_seen_at, must_change_pin, locked_until, auth_user_id)
  on public.user_profiles to authenticated;
grant insert (id, email, username, full_name, phone, avatar_url, outlet_id,
  outlet_name, outlet_code, outlet_location, district, employee_id,
  designation, years_of_service, bio, blood_group, emergency_contact,
  supervisor_name, facebook, instagram, whatsapp, role, status,
  previous_outlet_ids, previous_outlet_access_revoked,
  needs_reset_login_notice, created_at, updated_at, last_login_at,
  is_online, last_seen_at)
  on public.user_profiles to authenticated;
grant update (email, username, full_name, phone, avatar_url, outlet_id,
  outlet_name, outlet_code, outlet_location, district, employee_id,
  designation, years_of_service, bio, blood_group, emergency_contact,
  supervisor_name, facebook, instagram, whatsapp, role, status,
  previous_outlet_ids, previous_outlet_access_revoked,
  needs_reset_login_notice, updated_at, last_login_at, is_online,
  last_seen_at, must_change_pin)
  on public.user_profiles to authenticated;
revoke select, insert, update on public.admin_accounts from authenticated;
grant select (id, email, phone, username, full_name, avatar_url,
  is_main_admin, delegated_by, delegated_at, permissions, status,
  created_at, last_login_at, is_online, last_seen_at, auth_user_id)
  on public.admin_accounts to authenticated;
grant insert (id, email, phone, username, full_name, avatar_url,
  is_main_admin, delegated_by, delegated_at, permissions, status,
  created_at, last_login_at, is_online, last_seen_at)
  on public.admin_accounts to authenticated;
grant update (email, phone, username, full_name, avatar_url, is_main_admin,
  delegated_by, delegated_at, permissions, status, last_login_at,
  is_online, last_seen_at)
  on public.admin_accounts to authenticated;

-- Future objects must not silently re-open.
alter default privileges in schema public
  revoke all on tables from public, anon, authenticated;
alter default privileges in schema public
  revoke all on functions from public, anon, authenticated;
alter default privileges in schema public
  revoke all on sequences from public, anon, authenticated;

-- Function grants.
revoke execute on function public.set_user_pin(text, text) from anon;
revoke all on function public.acquire_afo_session(text, uuid, integer)
  from public, anon, authenticated;
revoke all on function public.create_afo_session(uuid)
  from public, anon, authenticated;
revoke all on function public.heartbeat_afo_session(text, uuid)
  from public, anon, authenticated;
revoke all on function public.release_afo_session(text, uuid)
  from public, anon, authenticated;

-- Realtime: identity tables leave the publication (payloads would carry
-- credential columns); presence is polled/fetched instead.
alter publication supabase_realtime drop table public.user_profiles;
alter publication supabase_realtime drop table public.admin_accounts;

-- ---------- Policies ----------
-- Generic outlet-scoped business tables.
do $$
declare t text;
begin
  foreach t in array array[
    'work_submissions','cheque_card_registry','loan_records',
    'customer_accounts','all_accounts','supporting_records',
    'mother_amounts',
    'denomination_adjustments','courier_records']
    -- outlet_transfers/outlet_vaults do not exist in the live DB
    -- (fetchAllData queries them and tolerates the error).
  loop
    execute format('create policy %I on public.%I for select to authenticated
      using (public.is_admin() or outlet_id = public.my_outlet_id())',
      t||'_select', t);
    execute format('create policy %I on public.%I for insert to authenticated
      with check (public.is_admin() or outlet_id = public.my_outlet_id())',
      t||'_insert', t);
    execute format('create policy %I on public.%I for update to authenticated
      using (public.is_admin() or outlet_id = public.my_outlet_id())
      with check (public.is_admin() or outlet_id = public.my_outlet_id())',
      t||'_update', t);
    execute format('create policy %I on public.%I for delete to authenticated
      using (public.is_admin() or outlet_id = public.my_outlet_id())',
      t||'_delete', t);
  end loop;
end $$;

-- Cross-outlet readable cash tables.
create policy denomination_segregations_select on public.denomination_segregations
  for select to authenticated using (public.is_admin()
    or outlet_id = public.my_outlet_id() or cross_outlet_id = public.my_outlet_id());
create policy denomination_segregations_write on public.denomination_segregations
  for insert to authenticated with check (public.is_admin() or outlet_id = public.my_outlet_id());
create policy denomination_segregations_update on public.denomination_segregations
  for update to authenticated using (public.is_admin() or outlet_id = public.my_outlet_id())
  with check (public.is_admin() or outlet_id = public.my_outlet_id());
create policy denomination_segregations_delete on public.denomination_segregations
  for delete to authenticated using (public.is_admin() or outlet_id = public.my_outlet_id());

create policy cash_transfers_select on public.cash_transfers
  for select to authenticated using (public.is_admin()
    or outlet_id = public.my_outlet_id() or destination_outlet_id = public.my_outlet_id());
create policy cash_transfers_insert on public.cash_transfers
  for insert to authenticated with check (public.is_admin() or outlet_id = public.my_outlet_id());
create policy cash_transfers_update on public.cash_transfers
  for update to authenticated using (public.is_admin() or outlet_id = public.my_outlet_id())
  with check (public.is_admin() or outlet_id = public.my_outlet_id());
create policy cash_transfers_delete on public.cash_transfers
  for delete to authenticated using (public.is_admin() or outlet_id = public.my_outlet_id());

-- Outlets directory.
create policy outlets_select on public.outlets
  for select to anon, authenticated using (true);
create policy outlets_insert on public.outlets
  for insert to authenticated with check (public.is_admin());
create policy outlets_update on public.outlets
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy outlets_delete on public.outlets
  for delete to authenticated using (public.is_admin());

-- Identity tables.
create policy user_profiles_select on public.user_profiles
  for select to authenticated using (public.is_admin()
    or id = public.my_user_id() or outlet_id = public.my_outlet_id());
create policy user_profiles_insert on public.user_profiles
  for insert to authenticated with check (public.is_admin());
create policy user_profiles_update on public.user_profiles
  for update to authenticated using (public.is_admin() or id = public.my_user_id())
  with check (public.is_admin() or id = public.my_user_id());
create policy user_profiles_delete on public.user_profiles
  for delete to authenticated using (public.is_admin());

create policy admin_accounts_select on public.admin_accounts
  for select to authenticated using (public.is_admin() or auth_user_id = auth.uid());
create policy admin_accounts_insert on public.admin_accounts
  for insert to authenticated with check (public.is_main_admin());
create policy admin_accounts_update on public.admin_accounts
  for update to authenticated using (public.is_admin() or auth_user_id = auth.uid())
  with check (public.is_admin() or auth_user_id = auth.uid());
create policy admin_accounts_delete on public.admin_accounts
  for delete to authenticated using (public.is_main_admin());

-- Notes: own only.
create policy afo_notes_all on public.afo_notes
  for all to authenticated
  using (public.is_admin() or user_id = public.my_user_id())
  with check (public.is_admin() or user_id = public.my_user_id());

-- Rules: admin writes, assigned outlets read.
create policy outlet_rules_select on public.outlet_rules
  for select to authenticated using (public.is_admin()
    or outlet_ids @> jsonb_build_array(public.my_outlet_id()));
create policy outlet_rules_write on public.outlet_rules
  for insert to authenticated with check (public.is_admin());
create policy outlet_rules_update on public.outlet_rules
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy outlet_rules_delete on public.outlet_rules
  for delete to authenticated using (public.is_admin());

-- Mail.
create policy station_mail_select on public.station_mail_messages
  for select to authenticated using (public.is_admin()
    or recipient_user_id in (public.my_user_id(), public.my_username(),
                             public.my_profile_email(), 'ALL')
    or recipient_outlet_id in (public.my_outlet_id(), 'ALL'));
create policy station_mail_insert on public.station_mail_messages
  for insert to authenticated with check (public.is_admin()
    or coalesce(sender_role,'') <> 'ADMIN');
create policy station_mail_update on public.station_mail_messages
  for update to authenticated using (public.is_admin()
    or recipient_user_id in (public.my_user_id(), public.my_username(),
                             public.my_profile_email(), 'ALL')
    or recipient_outlet_id in (public.my_outlet_id(), 'ALL'))
  with check (true);
create policy station_mail_delete on public.station_mail_messages
  for delete to authenticated using (public.is_admin()
    or recipient_user_id in (public.my_user_id(), public.my_username(),
                             public.my_profile_email(), 'ALL')
    or recipient_outlet_id in (public.my_outlet_id(), 'ALL'));

-- Notifications.
create policy station_notifications_select on public.station_notifications
  for select to authenticated using (public.is_admin() or (
    coalesce(target_audience,'ALL') <> 'ADMIN_ONLY'
    and target_user_id in (public.my_user_id(), 'ALL')
    and target_outlet_id in (public.my_outlet_id(), 'ALL')));
create policy station_notifications_insert on public.station_notifications
  for insert to authenticated with check (public.is_admin()
    or target_user_id = public.my_user_id());
create policy station_notifications_update on public.station_notifications
  for update to authenticated using (public.is_admin() or (
    coalesce(target_audience,'ALL') <> 'ADMIN_ONLY'
    and target_user_id in (public.my_user_id(), 'ALL')
    and target_outlet_id in (public.my_outlet_id(), 'ALL')))
  with check (true);
create policy station_notifications_delete on public.station_notifications
  for delete to authenticated using (public.is_admin() or (
    coalesce(target_audience,'ALL') <> 'ADMIN_ONLY'
    and target_user_id in (public.my_user_id(), 'ALL')
    and target_outlet_id in (public.my_outlet_id(), 'ALL')));

-- Password reset requests (anon creation goes through the RPC).
create policy password_reset_requests_select on public.password_reset_requests
  for select to authenticated using (public.is_admin() or user_id = public.my_user_id());
create policy password_reset_requests_insert on public.password_reset_requests
  for insert to authenticated with check (public.is_admin());
create policy password_reset_requests_update on public.password_reset_requests
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy password_reset_requests_delete on public.password_reset_requests
  for delete to authenticated using (public.is_admin());

-- AFO transfers.
create policy afo_transfers_select on public.afo_transfers
  for select to authenticated using (public.is_admin() or user_id = public.my_user_id());
create policy afo_transfers_write on public.afo_transfers
  for insert to authenticated with check (public.is_admin());
create policy afo_transfers_update on public.afo_transfers
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy afo_transfers_delete on public.afo_transfers
  for delete to authenticated using (public.is_admin());

-- Audit + governance + legacy tables.
create policy audit_logs_select on public.audit_logs
  for select to authenticated using (public.is_admin());
create policy audit_logs_insert on public.audit_logs
  for insert to authenticated with check (true);
create policy audit_logs_update on public.audit_logs
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy audit_logs_delete on public.audit_logs
  for delete to authenticated using (public.is_admin());

create policy portal_governance_select on public.portal_governance
  for select to authenticated using (true);
create policy portal_governance_write on public.portal_governance
  for insert to authenticated with check (public.is_admin());
create policy portal_governance_update on public.portal_governance
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy portal_governance_delete on public.portal_governance
  for delete to authenticated using (public.is_admin());

create policy profiles_all on public.profiles
  for all to authenticated
  using (public.is_admin() or user_id = auth.uid())
  with check (public.is_admin() or user_id = auth.uid());
create policy outlet_reports_all on public.outlet_reports
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
-- afo_active_sessions: intentionally no policies (API-denied).

-- Account signatures follow the parent account's outlet.
create policy account_signatures_all on public.account_signatures
  for all to authenticated
  using (public.is_admin() or exists (
    select 1 from public.all_accounts a
    where a.id = account_signatures.account_id
      and a.outlet_id = public.my_outlet_id()))
  with check (public.is_admin() or exists (
    select 1 from public.all_accounts a
    where a.id = account_signatures.account_id
      and a.outlet_id = public.my_outlet_id()));

-- ---------- Storage ----------
do $$
declare r record;
begin
  for r in select policyname from pg_policies
           where schemaname = 'storage' and tablename = 'objects' loop
    execute format('drop policy %I on storage.objects', r.policyname);
  end loop;
end $$;

create policy avatars_select on storage.objects
  for select to public using (bucket_id = 'avatars');
create policy avatars_insert on storage.objects
  for insert to authenticated with check (bucket_id = 'avatars' and (
    public.is_admin()
    or name like public.my_user_id() || '-%'
    or exists (select 1 from public.admin_accounts
               where auth_user_id = auth.uid() and name like id || '-%')));
create policy avatars_update on storage.objects
  for update to authenticated using (bucket_id = 'avatars' and (
    public.is_admin()
    or name like public.my_user_id() || '-%'
    or exists (select 1 from public.admin_accounts
               where auth_user_id = auth.uid() and name like id || '-%')))
  with check (bucket_id = 'avatars');
create policy avatars_delete on storage.objects
  for delete to authenticated using (bucket_id = 'avatars' and public.is_admin());

create policy signatures_select on storage.objects
  for select to authenticated using (bucket_id = 'account-signatures' and (
    public.is_admin() or exists (
      select 1 from public.all_accounts a
      where a.id = split_part(storage.objects.name, '/', 1)
        and a.outlet_id = public.my_outlet_id())));
create policy signatures_insert on storage.objects
  for insert to authenticated with check (bucket_id = 'account-signatures' and (
    public.is_admin() or exists (
      select 1 from public.all_accounts a
      where a.id = split_part(storage.objects.name, '/', 1)
        and a.outlet_id = public.my_outlet_id())));
create policy signatures_update on storage.objects
  for update to authenticated using (bucket_id = 'account-signatures' and (
    public.is_admin() or exists (
      select 1 from public.all_accounts a
      where a.id = split_part(storage.objects.name, '/', 1)
        and a.outlet_id = public.my_outlet_id())))
  with check (bucket_id = 'account-signatures');
create policy signatures_delete on storage.objects
  for delete to authenticated using (bucket_id = 'account-signatures'
    and public.is_admin());

commit;
