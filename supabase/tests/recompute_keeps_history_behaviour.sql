-- Competitor recalculation keeps history after prompts are replaced.
-- Runs only in the disposable local Supabase database in GitHub Actions.

begin;
set local role postgres;
select set_config('request.jwt.claim.role', 'service_role', true);

do $keeps_history$
declare
  v_project uuid; v_tracked uuid; v_competitor uuid; v_prompt uuid; v_prompt_2 uuid;
  v_run uuid; v_full uuid; v_slice uuid; v_missing uuid; v_unproven uuid;
  v_result jsonb;
  v_today date := (now() at time zone 'Asia/Kuala_Lumpur')::date;
  d_run date; d_full date; d_missing date; d_unproven date;
  ts timestamptz;
  s1 text := 'Which clinics are recommended for skin treatments?';
  s2 text := 'Which providers offer skin treatment advice?';
begin
  d_run := v_today - 4; d_full := v_today - 3; d_missing := v_today - 2; d_unproven := v_today - 1;

  insert into public.projects (brand_name, brand_terms, brand_domains, categories, tracking_market, tracking_locations)
  values ('Synthetic History Brand', array['Acme Clinic'], array['acme.example'], array['Skin'], 'MY', array['MY'])
  returning id into v_project;
  insert into public.brand_registry (project_id, canonical_name, normalized_key, aliases, primary_website, is_tracked_brand, is_active)
  values (v_project, 'Acme Clinic', 'acme-clinic', array['Acme'], 'acme.example', true, true) returning id into v_tracked;
  insert into public.brand_registry (project_id, canonical_name, normalized_key, aliases, primary_website, is_tracked_brand, is_active)
  values (v_project, 'Beta Clinic', 'beta-clinic', array['Beta'], 'beta.example', false, true) returning id into v_competitor;
  insert into public.category_brand_assignments (project_id, category, brand_id, role, aliases, websites, include_in_metrics)
  values (v_project, 'Skin', v_competitor, 'competitor', array['Beta'], array['beta.example'], true);
  insert into public.prompts (project_id, prompt_number, prompt, category, language, active)
  values (v_project, 1, s1, 'Skin', 'English', true) returning id into v_prompt;
  insert into public.prompts (project_id, prompt_number, prompt, category, language, active)
  values (v_project, 2, s2, 'Skin', 'English', true) returning id into v_prompt_2;

  -- 1. Category run whose tracked-brand mention was never stored as evidence.
  ts := (d_run::text || ' 12:00:00+08')::timestamptz;
  insert into public.tracking_runs (project_id, provider, status, total_prompts, completed_prompts, failed_prompts, started_at, completed_at, tracking_location, category, run_kind)
  values (v_project, 'chatgpt', 'completed', 2, 2, 0, ts, ts, 'MY', 'Skin', 'category') returning id into v_run;
  insert into public.ai_responses (project_id, prompt_id, llm_provider, captured_at, prompt_snapshot, raw_response, response_text, response_status, run_id, tracking_location)
  values (v_project, v_prompt, 'chatgpt', ts, s1, '{}'::jsonb, 'Acme Clinic and Beta Clinic are recommended.', 'completed', v_run, 'MY'),
         (v_project, v_prompt_2, 'chatgpt', ts, s2, '{}'::jsonb, 'Beta Clinic is another option.', 'completed', v_run, 'MY');
  insert into public.visibility_daily (project_id, metric_date, category, llm_provider, tracking_location, run_id, visibility_score, citation_count, presence_count, response_count, rank_population_status)
  values (v_project, d_run, 'Skin', 'chatgpt', 'MY', v_run, 50, 0, 1, 2, 'unverified');
  insert into public.response_brand_evidence (project_id, response_id, brand_id, category, match_source, matched_value, evidence_text, first_position, occurrence_count, confidence)
  select v_project, a.id, v_tracked, 'Skin', 'response_text', 'Acme Clinic', 'Published mention', 0, 1, 'verified'
  from public.ai_responses a where a.run_id = v_run order by a.prompt_snapshot desc limit 1;
  update public.tracking_runs set published_at = ts where id = v_run;

  -- 2. Older all-category run, reachable only through its category slice.
  ts := (d_full::text || ' 12:00:00+08')::timestamptz;
  insert into public.tracking_runs (project_id, provider, status, total_prompts, completed_prompts, failed_prompts, started_at, completed_at, tracking_location, category, run_kind)
  values (v_project, 'chatgpt', 'completed', 1, 1, 0, ts, ts, 'MY', null, 'full') returning id into v_full;
  insert into public.ai_responses (project_id, prompt_id, llm_provider, captured_at, prompt_snapshot, raw_response, response_text, response_status, run_id, tracking_location)
  values (v_project, v_prompt, 'chatgpt', ts, s1, '{}'::jsonb, 'Acme Clinic is recommended.', 'completed', v_full, 'MY');
  insert into public.tracking_runs (project_id, provider, status, total_prompts, completed_prompts, failed_prompts, started_at, completed_at, tracking_location, category, run_kind, source_run_id)
  values (v_project, 'chatgpt', 'completed', 1, 1, 0, ts, ts, 'MY', 'Skin', 'category', v_full) returning id into v_slice;
  insert into public.visibility_daily (project_id, metric_date, category, llm_provider, tracking_location, run_id, visibility_score, citation_count, presence_count, response_count, rank_population_status)
  values (v_project, d_full, 'Skin', 'chatgpt', 'MY', v_slice, 100, 0, 1, 1, 'unverified');
  insert into public.response_brand_evidence (project_id, response_id, brand_id, category, match_source, matched_value, evidence_text, first_position, occurrence_count, confidence)
  select v_project, a.id, v_tracked, 'Skin', 'response_text', 'Acme Clinic', 'Published mention', 0, 1, 'verified'
  from public.ai_responses a where a.run_id = v_full order by a.prompt_snapshot desc limit 1;
  update public.tracking_runs set published_at = ts where id = v_slice;

  -- 3. Published from three answers, only one of which is still stored.
  ts := (d_missing::text || ' 12:00:00+08')::timestamptz;
  insert into public.tracking_runs (project_id, provider, status, total_prompts, completed_prompts, failed_prompts, started_at, completed_at, tracking_location, category, run_kind)
  values (v_project, 'chatgpt', 'completed', 3, 3, 0, ts, ts, 'MY', 'Skin', 'category') returning id into v_missing;
  insert into public.ai_responses (project_id, prompt_id, llm_provider, captured_at, prompt_snapshot, raw_response, response_text, response_status, run_id, tracking_location)
  values (v_project, v_prompt, 'chatgpt', ts, s2, '{}'::jsonb, 'Beta Clinic.', 'completed', v_missing, 'MY'),
         (v_project, v_prompt, 'chatgpt', ts, 'Removed one', '{}'::jsonb, 'Other.', 'completed', v_missing, 'MY'),
         (v_project, v_prompt, 'chatgpt', ts, 'Removed two', '{}'::jsonb, 'Other.', 'completed', v_missing, 'MY');
  insert into public.visibility_daily (project_id, metric_date, category, llm_provider, tracking_location, run_id, visibility_score, visibility_rank, rank_population_count, citation_count, presence_count, response_count, rank_population_status)
  values (v_project, d_missing, 'Skin', 'chatgpt', 'MY', v_missing, 33.3, 7, 9, 5, 1, 3, 'verified');
  insert into public.response_brand_evidence (project_id, response_id, brand_id, category, match_source, matched_value, evidence_text, first_position, occurrence_count, confidence)
  select v_project, a.id, v_tracked, 'Skin', 'response_text', 'Acme Clinic', 'Published mention', 0, 1, 'verified'
  from public.ai_responses a where a.run_id = v_missing order by a.prompt_snapshot desc limit 1;
  update public.tracking_runs set published_at = ts where id = v_missing;

  -- 4. Published score that neither stored evidence nor answer text reproduces.
  ts := (d_unproven::text || ' 12:00:00+08')::timestamptz;
  insert into public.tracking_runs (project_id, provider, status, total_prompts, completed_prompts, failed_prompts, started_at, completed_at, tracking_location, category, run_kind)
  values (v_project, 'chatgpt', 'completed', 1, 1, 0, ts, ts, 'MY', 'Skin', 'category') returning id into v_unproven;
  insert into public.ai_responses (project_id, prompt_id, llm_provider, captured_at, prompt_snapshot, raw_response, response_text, response_status, run_id, tracking_location)
  values (v_project, v_prompt, 'chatgpt', ts, s1, '{}'::jsonb, 'Beta Clinic.', 'completed', v_unproven, 'MY');
  insert into public.visibility_daily (project_id, metric_date, category, llm_provider, tracking_location, run_id, visibility_score, visibility_rank, rank_population_count, citation_count, presence_count, response_count, rank_population_status)
  values (v_project, d_unproven, 'Skin', 'chatgpt', 'MY', v_unproven, 100, 3, 9, 4, 1, 1, 'verified');
  insert into public.response_brand_evidence (project_id, response_id, brand_id, category, match_source, matched_value, evidence_text, first_position, occurrence_count, confidence)
  select v_project, a.id, v_tracked, 'Skin', 'response_text', 'Acme Clinic', 'Published mention', 0, 1, 'verified'
  from public.ai_responses a where a.run_id = v_unproven order by a.prompt_snapshot desc limit 1;
  update public.tracking_runs set published_at = ts where id = v_unproven;

  -- Reproduce the older data: stored mentions are absent and some answers are gone.
  delete from public.response_brand_evidence where project_id = v_project and brand_id = v_tracked
    and response_id in (select id from public.ai_responses where run_id in (v_run, v_full, v_unproven));
  delete from public.ai_responses where run_id = v_missing and prompt_snapshot like 'Removed%';
  update public.visibility_daily set visibility_rank = 7, rank_population_count = 9, rank_population_status = 'verified', citation_count = 5 where run_id = v_missing;
  update public.visibility_daily set visibility_rank = 3, rank_population_count = 9, rank_population_status = 'verified', citation_count = 4 where run_id = v_unproven;

  -- Replacing prompts nulls ai_responses.prompt_id.
  delete from public.prompts where project_id = v_project;
  if exists (select 1 from public.ai_responses where project_id = v_project and prompt_id is not null) then
    raise exception 'fixture expects prompt links to be cleared';
  end if;

  v_result := public.recompute_competitor_metrics(v_project);

  if jsonb_array_length(v_result->'units_blocked') <> 0 then
    raise exception 'unexpected blocked units: %', v_result;
  end if;
  if (v_result->>'tracked_mentions_restored')::integer <> 2 then
    raise exception 'expected two restored tracked mentions: %', v_result;
  end if;
  if (select count(*) from public.visibility_daily where project_id = v_project and category = 'Skin'
        and ((metric_date = d_run and visibility_score = 50 and presence_count = 1 and response_count = 2 and visibility_rank = 2)
          or (metric_date = d_full and visibility_score = 100 and presence_count = 1 and response_count = 1 and visibility_rank = 1))
        and llm_provider = 'chatgpt' and rank_population_count = 2) <> 2 then
    raise exception 'history without prompt links was not rebuilt correctly: %',
      (select jsonb_agg(to_jsonb(v)) from public.visibility_daily v where project_id = v_project);
  end if;
  if not exists (select 1 from public.visibility_daily where project_id = v_project and metric_date = d_missing and category = 'Skin'
        and visibility_rank = 7 and rank_population_count = 9 and citation_count = 5 and response_count = 3)
     or not exists (select 1 from public.visibility_daily where project_id = v_project and metric_date = d_unproven and category = 'Skin'
        and visibility_rank = 3 and rank_population_count = 9 and citation_count = 4 and visibility_score = 100) then
    raise exception 'results that cannot be reproduced must stay unchanged';
  end if;
  if exists (select 1 from public.visibility_daily where project_id = v_project and category = 'Overall' and metric_date in (d_missing, d_unproven)) then
    raise exception 'Overall must not be rewritten for a preserved day';
  end if;
  if not exists (select 1 from jsonb_array_elements(v_result->'units_preserved') x where x->>'date' = d_missing::text and x->>'reason' = 'answers_missing')
     or not exists (select 1 from jsonb_array_elements(v_result->'units_preserved') x where x->>'date' = d_unproven::text and x->>'reason' = 'score_not_reproducible')
     or jsonb_array_length(v_result->'units_preserved') <> 2 then
    raise exception 'preserved results were not reported correctly: %', v_result->'units_preserved';
  end if;
end
$keeps_history$;

rollback;
select 'recompute keeps-history behavioural tests passed' as result;
