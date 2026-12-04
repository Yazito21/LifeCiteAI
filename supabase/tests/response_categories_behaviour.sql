-- Answers keep their category after prompts are replaced, and only members can ask.
-- Runs only in the disposable local Supabase database in GitHub Actions.

begin;
set local role postgres;

do $categories$
declare
  v_project uuid; v_other uuid; v_member uuid := gen_random_uuid(); v_outsider uuid := gen_random_uuid();
  v_skin uuid; v_full uuid; v_prompt uuid;
  v_old uuid := gen_random_uuid(); v_live uuid := gen_random_uuid(); v_by_text uuid := gen_random_uuid(); v_unknown uuid := gen_random_uuid();
  v_got jsonb;
  ts timestamptz := now();
begin
  insert into auth.users (id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  select u, 'authenticated', 'authenticated', u::text || '@categories-test.invalid', '', '{}'::jsonb, '{}'::jsonb, ts, ts
  from unnest(array[v_member, v_outsider]) u;
  insert into public.profiles (id, full_name)
  values (v_member, 'Synthetic Member'), (v_outsider, 'Synthetic Outsider') on conflict (id) do nothing;

  insert into public.projects (brand_name, brand_terms, brand_domains, categories, tracking_market, tracking_locations)
  values ('Synthetic Category Brand', array['Acme'], array['acme.example'], array['Skin', 'Hair'], 'MY', array['MY'])
  returning id into v_project;
  insert into public.projects (brand_name, brand_terms, brand_domains, categories, tracking_market, tracking_locations)
  values ('Synthetic Other Brand', array['Other'], array['other.example'], array['Skin'], 'MY', array['MY'])
  returning id into v_other;
  insert into public.project_members (project_id, user_id) values (v_project, v_member);

  insert into public.prompts (project_id, prompt_number, prompt, category, language)
  values (v_project, 1, 'a current hair question', 'Hair', 'en') returning id into v_prompt;
  insert into public.tracking_runs (project_id, provider, status, total_prompts, completed_prompts, failed_prompts, started_at, completed_at, tracking_location, category, run_kind)
  values (v_project, 'chatgpt', 'completed', 1, 1, 0, ts, ts, 'MY', 'Skin', 'category') returning id into v_skin;
  insert into public.tracking_runs (project_id, provider, status, total_prompts, completed_prompts, failed_prompts, started_at, completed_at, tracking_location, run_kind)
  values (v_project, 'chatgpt', 'completed', 3, 3, 0, ts, ts, 'MY', 'full') returning id into v_full;

  insert into public.ai_responses (id, project_id, prompt_id, llm_provider, captured_at, prompt_snapshot, raw_response, response_text, response_status, run_id, tracking_location)
  values (v_old, v_project, null, 'chatgpt', ts, 'a replaced skin question', '{}'::jsonb, 'x', 'completed', v_skin, 'MY'),
         (v_live, v_project, v_prompt, 'chatgpt', ts, 'a current hair question', '{}'::jsonb, 'x', 'completed', v_full, 'MY'),
         (v_by_text, v_project, null, 'chatgpt', ts, ' a replaced skin question ', '{}'::jsonb, 'x', 'completed', v_full, 'MY'),
         (v_unknown, v_project, null, 'chatgpt', ts, 'a question nobody knows', '{}'::jsonb, 'x', 'completed', v_full, 'MY');

  perform set_config('request.jwt.claim.sub', v_member::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_member, 'role', 'authenticated')::text, true);
  select jsonb_object_agg(response_id, category) into v_got
  from public.get_response_categories(v_project, array[v_old, v_live, v_by_text, v_unknown]);
  if v_got is distinct from jsonb_build_object(v_old, 'Skin', v_live, 'Hair', v_by_text, 'Skin') then
    raise exception 'unexpected categories: %', v_got;
  end if;

  perform set_config('request.jwt.claim.sub', v_outsider::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_outsider, 'role', 'authenticated')::text, true);
  begin
    perform * from public.get_response_categories(v_project, array[v_old]);
    raise exception 'an outsider was allowed to read categories';
  exception when insufficient_privilege then null;
  end;

  -- A member of one project cannot read another project's answers by passing its ids.
  insert into public.project_members (project_id, user_id) values (v_other, v_outsider);
  if exists (select 1 from public.get_response_categories(v_other, array[v_old, v_live])) then
    raise exception 'answers of another project were returned';
  end if;

  if has_function_privilege('anon', 'public.get_response_categories(uuid, uuid[])', 'execute') then
    raise exception 'anonymous callers must not execute the function';
  end if;
end;
$categories$;

rollback;
