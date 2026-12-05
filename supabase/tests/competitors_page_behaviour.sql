-- The Competitors page functions: adding, editing and removing competitors, the tracked brand
-- following Settings, and list changes no longer recalculating on their own.
-- Runs only in the disposable local Supabase database in GitHub Actions.

begin;
set local role postgres;

do $competitors$
declare
  v_project uuid; v_admin uuid := gen_random_uuid(); v_viewer uuid := gen_random_uuid();
  v_rival uuid; v_result jsonb; v_n integer; v_changed timestamptz; v_refused boolean;
  ts timestamptz := now();
begin
  insert into auth.users (id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  select u, 'authenticated', 'authenticated', u::text || '@competitors-test.invalid', '', '{}'::jsonb, '{}'::jsonb, ts, ts
  from unnest(array[v_admin, v_viewer]) u;
  insert into public.profiles (id, full_name)
  values (v_admin, 'Synthetic Admin'), (v_viewer, 'Synthetic Viewer') on conflict (id) do nothing;
  insert into public.projects (brand_name, brand_terms, brand_domains, categories, tracking_market, tracking_locations)
  values ('Synthetic Own Brand', '{}', '{}', array['Old'], 'MY', array['MY'])
  returning id into v_project;
  insert into public.project_members (project_id, user_id, role) values (v_project, v_admin, 'admin'), (v_project, v_viewer, 'viewer');

  set local role authenticated;
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', v_admin::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);

  -- Settings creates the tracked brand in every category.
  perform public.save_visibility_config(v_project, array['own.example'], array['OwnCo'], array['Skin', 'Mind']);
  select count(*) into v_n from public.category_brand_assignments where project_id = v_project and role = 'tracked_brand';
  if v_n <> 2 then raise exception 'tracked brand listed % times', v_n; end if;

  v_result := public.save_competitors(v_project, '[
    {"category":"Skin","brand":"Rival","aliases":["RivalCo"],"websites":["rival.example"]},
    {"category":"Mind","brand":"Rival","aliases":[],"websites":["rival.example"]},
    {"category":"Skin","brand":"Other","websites":["other.example"]}]');
  if (v_result->>'added')::integer <> 3 then raise exception 'add: %', v_result; end if;
  v_result := public.save_competitors(v_project, '[{"category":"Skin","brand":"rival","websites":["rival.example"]}]');
  if (v_result->>'unchanged')::integer <> 1 then raise exception 'repeat upload changed something: %', v_result; end if;
  select id into v_rival from public.brand_registry where project_id = v_project and normalized_key = public.brand_key('Rival');
  if not exists (select 1 from public.brand_registry where id = v_rival and aliases = array['RivalCo']) then
    raise exception 'a repeat upload removed an alias';
  end if;

  -- Changes are recorded but nothing is queued.
  select competitors_changed_at into v_changed from public.projects where id = v_project;
  if v_changed is null then raise exception 'change not recorded'; end if;
  select count(*) into v_n from public.competitor_recompute_jobs where project_id = v_project;
  if v_n <> 0 then raise exception 'a recalculation was queued automatically'; end if;

  -- Refusals: own brand by name or domain, unknown category, and nothing partly saved.
  foreach v_result in array array[
    '[{"category":"Skin","brand":"OwnCo","websites":["x.example"]}]'::jsonb,
    '[{"category":"Skin","brand":"New","websites":["own.example"]}]'::jsonb,
    '[{"category":"Skin","brand":"Kept Out","websites":["k.example"]},{"category":"Nope","brand":"Bad","websites":["b.example"]}]'::jsonb]
  loop
    v_refused := false;
    begin perform public.save_competitors(v_project, v_result); exception when raise_exception then v_refused := true; end;
    if not v_refused then raise exception 'should have been refused: %', v_result; end if;
  end loop;
  if exists (select 1 from public.brand_registry where project_id = v_project and canonical_name = 'Kept Out') then
    raise exception 'a refused upload was partly saved';
  end if;

  -- The 99 limit.
  v_refused := false;
  begin
    perform public.save_competitors(v_project, (select jsonb_agg(jsonb_build_object('category', 'Skin', 'brand', 'Bulk ' || n, 'websites', jsonb_build_array('b' || n || '.example'))) from generate_series(1, 98) n));
  exception when raise_exception then v_refused := true;
  end;
  if not v_refused then raise exception 'the limit of 99 was not enforced'; end if;

  -- Editing applies to every category; aliases can be removed.
  perform public.update_competitor(v_project, v_rival, 'Skin', 'Skin', 'Rival Group', '{}', array['rivalgroup.example']);
  select count(*) into v_n from public.category_brand_assignments where brand_id = v_rival and websites = array['rivalgroup.example'] and aliases = '{}';
  if v_n <> 2 then raise exception 'edit reached % categories', v_n; end if;

  if public.remove_competitors(v_project, jsonb_build_array(jsonb_build_object('brand_id', v_rival, 'category', 'Skin'))) <> 1 then raise exception 'remove failed'; end if;
  if not exists (select 1 from public.brand_registry where id = v_rival and is_active) then raise exception 'brand still in another category was switched off'; end if;
  perform public.remove_competitors(v_project, jsonb_build_array(jsonb_build_object('brand_id', v_rival, 'category', 'Mind')));
  if exists (select 1 from public.brand_registry where id = v_rival and is_active) then raise exception 'unused brand still active'; end if;

  -- Removing a category removes its list; the tracked brand follows the categories.
  v_result := public.save_visibility_config(v_project, array['own.example'], array['OwnCo'], array['Mind', 'Body']);
  if (v_result->>'removed_competitors')::integer <> 1 then raise exception 'category removal: %', v_result; end if;
  select count(*) into v_n from public.category_brand_assignments where project_id = v_project and role = 'tracked_brand' and category in ('Mind', 'Body');
  if v_n <> 2 then raise exception 'tracked brand does not follow categories'; end if;

  -- The button still queues a recalculation.
  perform public.request_competitor_recompute(v_project);
  select count(*) into v_n from public.competitor_recompute_jobs where project_id = v_project and status = 'queued';
  if v_n <> 1 then raise exception 'manual recalculation not queued'; end if;

  perform set_config('request.jwt.claim.sub', v_viewer::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_viewer, 'role', 'authenticated')::text, true);
  v_refused := false;
  begin
    perform public.save_competitors(v_project, '[{"category":"Mind","brand":"Sneaky","websites":["s.example"]}]');
  exception when raise_exception then v_refused := true;
  end;
  if not v_refused then raise exception 'a viewer changed the list'; end if;
end $competitors$;

rollback;
