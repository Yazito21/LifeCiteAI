-- Guided project setup: create_project_with_setup saves everything or nothing, and respects roles.
-- Runs only in the disposable local Supabase database in GitHub Actions.

begin;
set local role postgres;

do $setup$
declare
  v_admin uuid := gen_random_uuid(); v_super uuid := gen_random_uuid(); v_viewer uuid := gen_random_uuid();
  v_project uuid; v_n integer; v_refused boolean; v_bad jsonb; v_before integer;
  v_prompts jsonb; v_setup jsonb; ts timestamptz := now();
  v_row public.projects;
begin
  insert into auth.users (id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  select u, 'authenticated', 'authenticated', u::text || '@setup-test.invalid', '', '{}'::jsonb, '{}'::jsonb, ts, ts
  from unnest(array[v_admin, v_super, v_viewer]) u;
  insert into public.profiles (id, full_name)
  values (v_admin, 'Setup Admin'), (v_super, 'Setup Super'), (v_viewer, 'Setup Viewer') on conflict (id) do nothing;
  update public.profiles set role = 'admin' where id = v_admin;
  update public.profiles set role = 'superadmin' where id = v_super;
  update public.profiles set role = 'viewer' where id = v_viewer;

  select jsonb_agg(jsonb_build_object('prompt', c || ' question ' || n, 'category', c, 'language', 'English') order by c, n)
  into v_prompts from unnest(array['Mind', 'Skin']) c, generate_series(1, 5) n;
  v_setup := jsonb_build_object(
    'brand_name', 'Setup Own Brand', 'brand_description', '', 'domains', '["own.example","own.example.cn"]'::jsonb,
    'terms', '["OwnCo"]'::jsonb, 'categories', '["Skin","Mind"]'::jsonb, 'tracking_location', 'SG',
    'competitors', '[{"category":"Skin","brand":"Rival","aliases":["RivalCo"],"websites":["rival.example"]}]'::jsonb,
    'prompts', v_prompts);

  set local role authenticated;
  perform set_config('request.jwt.claim.role', 'authenticated', true);

  foreach v_project in array array[v_admin, v_super] loop
    perform set_config('request.jwt.claim.sub', v_project::text, true);
    perform set_config('request.jwt.claims', json_build_object('sub', v_project, 'role', 'authenticated')::text, true);
    v_row.id := public.create_project_with_setup(v_setup);
    select * into v_row from public.projects where id = v_row.id;
    if v_row.brand_domains <> array['own.example','own.example.cn'] or v_row.brand_terms <> array['OwnCo']
       or v_row.categories <> array['Skin','Mind'] or v_row.tracking_market <> 'SG' or v_row.tracking_locations <> array['SG']
       or v_row.brand_description is not null or v_row.competitors_changed_at is not null or v_row.created_by <> v_project then
      raise exception 'project saved wrongly: %', to_jsonb(v_row);
    end if;
    select count(*) into v_n from public.prompts where project_id = v_row.id;
    if v_n <> 10 then raise exception 'prompts: %', v_n; end if;
    select count(*) into v_n from public.category_brand_assignments where project_id = v_row.id and role = 'tracked_brand';
    if v_n <> 2 then raise exception 'tracked brand rows: %', v_n; end if;
    select count(*) into v_n from public.category_brand_assignments where project_id = v_row.id and role = 'competitor';
    if v_n <> 1 then raise exception 'competitor rows: %', v_n; end if;
    select count(*) into v_n from public.project_members where project_id = v_row.id and user_id = v_project;
    if v_n <> 1 then raise exception 'creator is not a member'; end if;
  end loop;

  -- Refusals leave nothing behind, including those found after the project row is written.
  perform set_config('request.jwt.claim.sub', v_admin::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  select count(*) into v_before from public.projects where created_by = v_admin;
  foreach v_bad in array array[
    v_setup || '{"brand_name":" "}'::jsonb,
    v_setup || '{"domains":[]}'::jsonb,
    v_setup || '{"categories":["a","b","c","d","e","f"]}'::jsonb,
    v_setup || '{"categories":["Skin","Overall"]}'::jsonb,
    v_setup || '{"tracking_location":"Mars"}'::jsonb,
    v_setup || jsonb_build_object('prompts', v_prompts - 0),
    v_setup || '{"competitors":[{"category":"Skin","brand":"OwnCo","websites":["x.example"]}]}'::jsonb]
  loop
    v_refused := false;
    begin perform public.create_project_with_setup(v_bad); exception when raise_exception then v_refused := true; end;
    if not v_refused then raise exception 'should have been refused: %', v_bad; end if;
  end loop;
  select count(*) into v_n from public.projects where created_by = v_admin;
  if v_n <> v_before then raise exception 'a refused setup left a project behind'; end if;

  -- A viewer cannot create a project.
  perform set_config('request.jwt.claim.sub', v_viewer::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_viewer, 'role', 'authenticated')::text, true);
  v_refused := false;
  begin perform public.create_project_with_setup(v_setup); exception when insufficient_privilege then v_refused := true; end;
  if not v_refused then raise exception 'a viewer created a project'; end if;
end;
$setup$;

rollback;
