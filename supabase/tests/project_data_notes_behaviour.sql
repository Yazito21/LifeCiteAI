-- Members read their project's data notes; nobody else does, and app users cannot write them.
-- Runs only in the disposable local Supabase database in GitHub Actions.

begin;
set local role postgres;

do $notes$
declare
  v_project uuid; v_member uuid := gen_random_uuid(); v_outsider uuid := gen_random_uuid(); v_seen integer;
  ts timestamptz := now();
begin
  insert into auth.users (id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  select u, 'authenticated', 'authenticated', u::text || '@notes-test.invalid', '', '{}'::jsonb, '{}'::jsonb, ts, ts
  from unnest(array[v_member, v_outsider]) u;
  insert into public.profiles (id, full_name)
  values (v_member, 'Synthetic Member'), (v_outsider, 'Synthetic Outsider') on conflict (id) do nothing;
  insert into public.projects (brand_name, brand_terms, brand_domains, categories, tracking_market, tracking_locations)
  values ('Synthetic Notes Brand', array['Acme'], array['acme.example'], array['Skin'], 'MY', array['MY'])
  returning id into v_project;
  insert into public.project_members (project_id, user_id) values (v_project, v_member);
  insert into public.project_data_notes (project_id, start_date, end_date, note)
  values (v_project, '2026-10-15', '2026-10-20', 'Synthetic note.');

  set local role authenticated;
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', v_member::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_member, 'role', 'authenticated')::text, true);
  select count(*) into v_seen from public.project_data_notes where project_id = v_project;
  if v_seen <> 1 then raise exception 'member saw % notes', v_seen; end if;
  begin
    insert into public.project_data_notes (project_id, start_date, end_date, note) values (v_project, '2026-10-15', '2026-10-15', 'x');
    raise exception 'member could write a note';
  exception when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claim.sub', v_outsider::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_outsider, 'role', 'authenticated')::text, true);
  select count(*) into v_seen from public.project_data_notes where project_id = v_project;
  if v_seen <> 0 then raise exception 'outsider saw % notes', v_seen; end if;
  set local role postgres;
  if has_table_privilege('anon', 'public.project_data_notes', 'select') then raise exception 'anon can read notes'; end if;
end $notes$;

rollback;
