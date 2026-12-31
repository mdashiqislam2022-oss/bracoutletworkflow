-- Security Step 3 rollback: re-opens RLS to the pre-Step-3 state.
-- Use only if Stage B breaks the live app. Stage A objects (auth linking,
-- RPCs, helpers, guard triggers) stay; they are backward compatible.
-- Note: nulled admin pin_hash/password values are NOT restored (the app
-- does not need them; admin login is verified by Supabase Auth).

begin;

do $$
declare r record;
begin
  for r in select schemaname, tablename, policyname from pg_policies
           where schemaname in ('public','storage') loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

grant select, insert, update, delete on all tables in schema public
  to anon, authenticated;
grant select, insert, update on public.user_profiles to anon, authenticated;
grant select, insert, update on public.admin_accounts to anon, authenticated;
alter default privileges in schema public
  grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema public
  grant execute on functions to anon, authenticated;
alter default privileges in schema public
  grant usage, select on sequences to anon, authenticated;

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('create policy %I on public.%I for all to public
      using (true) with check (true)', 'rollback_open_'||t, t);
  end loop;
end $$;

grant execute on function public.set_user_pin(text, text) to anon;
grant execute on function public.acquire_afo_session(text, uuid, integer)
  to public, anon, authenticated;
grant execute on function public.create_afo_session(uuid)
  to public, anon, authenticated;
grant execute on function public.heartbeat_afo_session(text, uuid)
  to public, anon, authenticated;
grant execute on function public.release_afo_session(text, uuid)
  to public, anon, authenticated;

alter publication supabase_realtime add table public.user_profiles;
alter publication supabase_realtime add table public.admin_accounts;

create policy rollback_avatars_all on storage.objects
  for all to public using (bucket_id = 'avatars')
  with check (bucket_id = 'avatars');
create policy rollback_signatures_all on storage.objects
  for all to authenticated using (bucket_id = 'account-signatures')
  with check (bucket_id = 'account-signatures');

commit;
