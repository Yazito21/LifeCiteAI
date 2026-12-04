-- Fewer false brand mentions.
--
-- 1. public.mention_text blanks link addresses and bracketed domain citations before
--    brand names are looked for. Same pattern as visibility-tracking/mention-text.ts.
-- 2. The first part of a competitor's web address is no longer treated as its name.
-- 3. Recalculation applies both, removes competitor mentions that no longer match and
--    refreshes the tracked brand's share of voice and position to match. Published
--    visibility scores of the tracked brand are not restated.

create or replace function public.mention_text(t text) returns text
language plpgsql immutable parallel safe set search_path = public, pg_temp as $fn$
declare
  c_hidden constant text := '\(\[\s*(?:www[.])?[A-Za-z0-9-]+(?:[.][A-Za-z0-9-]+)+\s*\]\(https?://(?:[^()\s]|\([^()\s]*\))*\)\)|\]\(https?://(?:[^()\s]|\([^()\s]*\))*\)|https?://[^][\s<>"''()‘’“”、。〃〈《》「」『』【】！（），：；？]+';
  v_parts text[];
  v_match text[];
  v_i integer := 1;
  v_out text := '';
begin
  if t is null or t !~* 'https?://' then return t; end if;
  v_parts := regexp_split_to_array(t, c_hidden, 'i');
  for v_match in select regexp_matches(t, '(' || c_hidden || ')', 'gi') loop
    v_out := v_out || v_parts[v_i] || repeat(' ', char_length(v_match[1]));
    v_i := v_i + 1;
  end loop;
  return v_out || v_parts[v_i];
end
$fn$;

CREATE OR REPLACE FUNCTION public.competitor_entities(p_project_id uuid)
 RETURNS TABLE(category text, brand_id uuid, canonical_name text, websites text[], aliases text[], pattern text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with base as (
    select a.category, b.id as brand_id, b.canonical_name,
      array(select distinct public.site_host(w) from unnest(
        coalesce(a.websites, '{}') || array[b.primary_website] || coalesce(b.additional_websites, '{}')) w
        where public.site_host(w) is not null) as websites,
      coalesce(b.aliases, '{}') as b_aliases, coalesce(a.aliases, '{}') as a_aliases
    from public.category_brand_assignments a
    join public.brand_registry b on b.id = a.brand_id and b.is_active
    where a.project_id = p_project_id and a.role = 'competitor' and a.include_in_metrics
  )
  select base.category, base.brand_id, base.canonical_name, base.websites, q.al, public.alias_match_pattern(q.al)
  from base
  cross join lateral (
    select array(select distinct btrim(v) from unnest(
      array[base.canonical_name] || base.b_aliases || base.a_aliases || base.websites) v
      where length(btrim(v)) > 1) as al
  ) q;
$function$;

CREATE OR REPLACE FUNCTION public.recompute_competitor_metrics(p_project_id uuid, p_date_from date DEFAULT NULL::date, p_date_to date DEFAULT NULL::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
 SET statement_timeout TO '20min'
AS $function$
declare
  v_project public.projects%rowtype;
  v_categories text[];
  v_tracked_id uuid;
  v_tracked_pattern text;
  v_tracked_sites text[];
  fr record;
  tn text;
  ur record;
  v_pres integer;
  v_resp integer;
  v_score numeric;
  v_synth uuid;
  v_slices integer := 0;
  v_skipped jsonb := '[]'::jsonb;
  v_blocked jsonb := '[]'::jsonb;
  v_units integer := 0;
  v_obs integer := 0;
  v_evidence integer := 0;
  v_citations integer := 0;
  v_archived integer := 0;
  v_overall integer := 0;
  v_entities integer := 0;
  v_preserved jsonb := '[]'::jsonb;
  v_restored integer := 0;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_project_id::text || '|__TRACKING_REPLACEMENT_RECOMPUTE__', 0));
  select * into v_project from public.projects where id = p_project_id;
  if not found then raise exception 'project % not found', p_project_id; end if;
  v_categories := array(select x from unnest(v_project.categories) x where x <> 'Overall');
  if coalesce(cardinality(v_categories), 0) = 0 then
    return jsonb_build_object('status', 'skipped', 'reason', 'project has no categories');
  end if;

  select b.id,
         public.alias_match_pattern(array_remove(
           array[v_project.brand_name, b.canonical_name, b.primary_website]
           || coalesce(b.aliases, '{}') || coalesce(v_project.brand_terms, '{}')
           || coalesce(v_project.brand_domains, '{}') || coalesce(b.additional_websites, '{}'), null))
  into v_tracked_id, v_tracked_pattern
  from public.brand_registry b
  where b.project_id = p_project_id and b.is_tracked_brand and b.is_active
  limit 1;

  select array(select distinct public.site_host(w) from unnest(
           coalesce(v_project.brand_domains, '{}') || array[b.primary_website] || coalesce(b.additional_websites, '{}')) w
         where public.site_host(w) is not null)
  into v_tracked_sites
  from public.brand_registry b
  where b.project_id = p_project_id and b.is_tracked_brand and b.is_active
  limit 1;

  -- 1. Republish verifiable per-category slices of older all-category runs.
  for fr in
    select distinct on (tr.d, tr.tracking_location, tr.provider) tr.*
    from (
      select r.*, (r.completed_at at time zone 'Asia/Kuala_Lumpur')::date as d
      from public.tracking_runs r
      where r.project_id = p_project_id and r.run_kind = 'full' and r.status = 'completed'
        and r.completed_at is not null and r.provider = 'chatgpt'
    ) tr
    where (p_date_from is null or tr.d >= p_date_from) and (p_date_to is null or tr.d <= p_date_to)
      and not exists (
        select 1 from public.tracking_runs x
        where x.project_id = tr.project_id and x.run_kind = 'category' and x.source_run_id is null
          and x.status = 'completed' and x.published_at is not null and x.superseded_at is null
          and x.tracking_location = tr.tracking_location and x.provider = tr.provider
          and (x.published_at at time zone 'Asia/Kuala_Lumpur')::date = tr.d)
    order by tr.d, tr.tracking_location, tr.provider, tr.completed_at desc
  loop
    foreach tn in array v_categories loop
      if exists (select 1 from public.tracking_runs x
                 where x.source_run_id = fr.id and x.category = tn and x.published_at is not null and x.superseded_at is null) then
        continue;
      end if;
      select p.presence_count, p.response_count into v_pres, v_resp from public.run_tracked_presence(fr.id, tn, fr.tracking_location) p;
      select v.visibility_score into v_score from public.visibility_daily v
      where v.project_id = p_project_id and v.metric_date = fr.d and v.category = tn
        and v.llm_provider = 'Overall' and v.tracking_location = fr.tracking_location;
      if coalesce(v_resp, 0) > 0 and v_score is not null
         and abs(round(v_pres::numeric / v_resp * 100, 1) - v_score) <= 0.05 then
        insert into public.tracking_runs (
          project_id, provider, status, total_prompts, completed_prompts, failed_prompts, started_at, completed_at,
          tracking_location, category, published_at, run_kind, source_run_id, error_message)
        values (p_project_id, fr.provider, 'completed', v_resp, v_resp, 0, fr.started_at, fr.completed_at,
          fr.tracking_location, tn, fr.completed_at, 'category', fr.id, 'Backfilled category slice of all-category run ' || fr.id)
        returning id into v_synth;
        update public.visibility_daily set run_id = v_synth
        where project_id = p_project_id and metric_date = fr.d and category = tn
          and tracking_location = fr.tracking_location and llm_provider in ('Overall', 'chatgpt');
        v_slices := v_slices + 1;
      else
        v_skipped := v_skipped || jsonb_build_object(
          'date', fr.d, 'category', tn, 'stored_score', v_score,
          'recomputed', case when coalesce(v_resp, 0) > 0 then round(v_pres::numeric / v_resp * 100, 1) end);
      end if;
    end loop;
  end loop;

  -- 2. Units = published category runs (real or backfilled slices) in range.
  -- Temp tables are transaction-scoped; process one project per transaction.
  create temp table _cm_units on commit drop as
  select tr.id as unit_run, coalesce(tr.source_run_id, tr.id) as src_run, tr.category, tr.tracking_location as loc,
         tr.provider, (tr.published_at at time zone 'Asia/Kuala_Lumpur')::date as d
  from public.tracking_runs tr
  where tr.project_id = p_project_id and tr.run_kind = 'category' and tr.status = 'completed'
    and tr.published_at is not null and tr.superseded_at is null and tr.provider <> 'Overall'
    and tr.category = any(v_categories)
    and (p_date_from is null or (tr.published_at at time zone 'Asia/Kuala_Lumpur')::date >= p_date_from)
    and (p_date_to is null or (tr.published_at at time zone 'Asia/Kuala_Lumpur')::date <= p_date_to);

  create temp table _cm_resp on commit drop as
  select distinct on (u.unit_run, coalesce(ar.prompt_id::text, md5(btrim(ar.prompt_snapshot)), ar.id::text))
         u.unit_run, u.src_run, u.category, u.loc, u.d, u.provider,
         ar.id as response_id, ar.response_text, public.mention_text(ar.response_text) as visible_text, ar.raw_response
  from _cm_units u
  cross join lateral public.run_category_responses(u.unit_run) c
  join public.ai_responses ar on ar.id = c.response_id and ar.response_status = 'completed'
    and coalesce(btrim(ar.response_text), '') <> ''
  where c.category = u.category
  order by u.unit_run, coalesce(ar.prompt_id::text, md5(btrim(ar.prompt_snapshot)), ar.id::text),
           ar.captured_at desc, ar.id desc;
  create index on _cm_resp (unit_run);

  -- Never rewrite a unit whose published figures cannot be reproduced from what is
  -- stored: rebuilding it would silently replace correct history.
  create temp table _cm_check on commit drop as
  select u.unit_run, u.category, u.loc, u.d, u.provider, s.published_responses, coalesce(f.n, 0) as response_found,
         coalesce(f.n, 0) > 0 and (s.published_score is null
           or abs(round(f.with_evidence::numeric / f.n * 100, 1) - s.published_score) <= 0.05) as evidence_ok,
         -- Older data can lack stored tracked-brand mentions that the answer text still shows.
         coalesce(f.n, 0) > 0 and v_tracked_id is not null
           and not exists (select 1 from public.tracking_runs tx where tx.id = u.unit_run and tx.data_source = 'profound_import')
           and abs(round(f.with_either::numeric / f.n * 100, 1) - s.published_score) <= 0.05 as text_ok
  from _cm_units u
  left join (
    select r.unit_run, count(*)::integer as n,
           count(*) filter (where h.has_evidence)::integer as with_evidence,
           count(*) filter (where h.has_evidence or r.response_text ~* v_tracked_pattern)::integer as with_either
    from _cm_resp r
    cross join lateral (select exists (
        select 1 from public.response_brand_evidence e
        where e.response_id = r.response_id and e.brand_id = v_tracked_id and e.match_source = 'response_text') as has_evidence) h
    group by r.unit_run) f on f.unit_run = u.unit_run
  left join lateral (
    select max(v.response_count) as published_responses, max(v.visibility_score) as published_score
    from public.visibility_daily v where v.run_id = u.unit_run and v.category = u.category) s on true;

  create temp table _cm_preserved on commit drop as
  select c.unit_run, c.category, c.loc, c.d, c.provider, c.published_responses, c.response_found,
         case when c.response_found = 0 or c.published_responses <> c.response_found
              then 'answers_missing' else 'score_not_reproducible' end as reason
  from _cm_check c
  where c.response_found = 0 or c.published_responses <> c.response_found
     or (not c.evidence_ok and not coalesce(c.text_ok, false));
  delete from _cm_resp r using _cm_preserved p where p.unit_run = r.unit_run;
  delete from _cm_units u using _cm_preserved p where p.unit_run = u.unit_run;
  select coalesce(jsonb_agg(jsonb_build_object(
           'date', d, 'category', category, 'provider', provider, 'location', loc, 'reason', reason,
           'published_responses', published_responses, 'stored_responses_found', response_found)
           order by d, category, provider), '[]'::jsonb)
  into v_preserved from _cm_preserved;

  -- Restore missing tracked-brand mentions only where doing so reproduces the published score.
  insert into public.response_brand_evidence (
    project_id, response_id, brand_id, category, match_source, matched_value, evidence_text,
    first_position, occurrence_count, confidence)
  select p_project_id, r.response_id, v_tracked_id, r.category, 'response_text', v_project.brand_name,
         substr(r.response_text, greatest(1, regexp_instr(r.response_text, v_tracked_pattern, 1, 1, 0, 'i') - 80), 260),
         regexp_instr(r.response_text, v_tracked_pattern, 1, 1, 0, 'i') - 1,
         regexp_count(r.response_text, v_tracked_pattern, 1, 'i'), 'deterministic'
  from _cm_resp r
  join _cm_check c on c.unit_run = r.unit_run and not c.evidence_ok and c.text_ok
  where r.response_text ~* v_tracked_pattern
    and not exists (select 1 from public.response_brand_evidence e
                    where e.response_id = r.response_id and e.brand_id = v_tracked_id and e.match_source = 'response_text')
  on conflict (response_id, brand_id, category, match_source, matched_value) do nothing;
  get diagnostics v_restored = row_count;

  create temp table _cm_entities on commit drop as
  select * from public.competitor_entities(p_project_id) e where e.pattern is not null and e.category = any(v_categories);
  select count(distinct brand_id) into v_entities from _cm_entities;

  -- 3a. Text matches (competitors) plus the tracked brand for position ordering.
  create temp table _cm_hits on commit drop as
  select r.unit_run, r.response_id, e.brand_id, false as is_tracked,
         regexp_count(r.visible_text, e.pattern, 1, 'i') as n,
         regexp_instr(r.visible_text, e.pattern, 1, 1, 0, 'i') as pos
  from _cm_resp r
  join _cm_entities e on e.category = r.category and r.visible_text ~* e.pattern;
  if v_tracked_pattern is not null then
    insert into _cm_hits
    select r.unit_run, r.response_id, v_tracked_id, true,
           regexp_count(r.visible_text, v_tracked_pattern, 1, 'i'),
           regexp_instr(r.visible_text, v_tracked_pattern, 1, 1, 0, 'i')
    from _cm_resp r where r.visible_text ~* v_tracked_pattern
      and not exists (select 1 from public.tracking_runs tx where tx.id = r.unit_run and tx.data_source = 'profound_import');
    -- Imported runs: the tracked brand's presence is the stored evidence (it may come from the source's own flag).
    insert into _cm_hits
    select r.unit_run, r.response_id, v_tracked_id, true, e.occurrence_count, e.first_position + 1
    from _cm_resp r
    join public.response_brand_evidence e on e.response_id = r.response_id and e.brand_id = v_tracked_id and e.match_source = 'response_text'
    where exists (select 1 from public.tracking_runs tx where tx.id = r.unit_run and tx.data_source = 'profound_import');
  end if;

  -- Mentions stored earlier that today's matching rules no longer find are removed.
  delete from public.response_brand_evidence e
  using _cm_resp r, _cm_entities en
  where e.project_id = p_project_id and e.response_id = r.response_id and e.category = r.category
    and en.category = r.category and en.brand_id = e.brand_id and e.match_source = 'response_text'
    and e.brand_id is distinct from v_tracked_id
    and not exists (select 1 from _cm_hits h where h.unit_run = r.unit_run and h.response_id = r.response_id
                    and h.brand_id = e.brand_id);

  -- 3b. Evidence for the current competitor set (response-text matches).
  insert into public.response_brand_evidence (
    project_id, response_id, brand_id, category, match_source, matched_value, evidence_text,
    first_position, occurrence_count, confidence)
  select p_project_id, h.response_id, h.brand_id, e.category, 'response_text', e.canonical_name,
         substr(r.response_text, greatest(1, h.pos - 80), 260), h.pos - 1, h.n, 'deterministic'
  from _cm_hits h
  join _cm_resp r on r.response_id = h.response_id and r.unit_run = h.unit_run
  join _cm_entities e on e.brand_id = h.brand_id and e.category = r.category
  where not h.is_tracked
  on conflict (response_id, brand_id, category, match_source, matched_value) do update set
    evidence_text = excluded.evidence_text, first_position = excluded.first_position,
    occurrence_count = excluded.occurrence_count;
  get diagnostics v_evidence = row_count;

  -- 3c. Citation occurrences: cited URLs (url_citation annotations) attributed by domain to each entity.
  -- Competitors are rebuilt for their current set. The tracked brand is rebuilt only where it has no normalized
  -- occurrences yet (older days), so already-correct tracked counts are left untouched.
  create temp table _cm_cit_entities on commit drop as
  select e.category, e.brand_id, e.websites, false as is_tracked from _cm_entities e
  union all
  select tp.category_name, v_tracked_id, coalesce(v_tracked_sites, '{}'), true
  from unnest(v_categories) as tp(category_name) where v_tracked_id is not null;

  create temp table _cm_tracked_missing on commit drop as
  select u.unit_run from _cm_units u
  where v_tracked_id is not null and not exists (
    select 1 from public.citation_occurrences co join _cm_resp r on r.response_id = co.response_id
    where r.unit_run = u.unit_run and co.entity_id = v_tracked_id);

  create temp table _cm_cit on commit drop as
  select distinct r.unit_run, r.src_run, r.response_id, r.category, r.loc, r.d, r.provider, e.brand_id, e.is_tracked,
         cu.url as citation_url, public.canonicalize_citation_url(cu.url) as canonical_url,
         lower(split_part(split_part(regexp_replace(public.canonicalize_citation_url(cu.url), '^https?://', '', 'i'), '/', 1), ':', 1)) as host
  from _cm_resp r
  cross join lateral (
    select a ->> 'url' as url
    from jsonb_path_query(r.raw_response, '$.output[*].content[*].annotations[*] ? (@.type == "url_citation")') a
  ) cu
  join _cm_cit_entities e on e.category = r.category
  where cu.url ~* '^https?://'
    and (not e.is_tracked or r.unit_run in (select unit_run from _cm_tracked_missing))
    and exists (select 1 from unnest(e.websites) w
                where lower(split_part(split_part(regexp_replace(public.canonicalize_citation_url(cu.url), '^https?://', '', 'i'), '/', 1), ':', 1)) = w
                   or lower(split_part(split_part(regexp_replace(public.canonicalize_citation_url(cu.url), '^https?://', '', 'i'), '/', 1), ':', 1)) like '%.' || w);

  delete from public.citation_occurrences co
  using _cm_resp r, _cm_entities e
  where co.response_id = r.response_id and co.entity_id = e.brand_id and e.category = r.category;
  insert into public.citation_occurrences (
    project_id, response_id, entity_id, category, metric_date, provider, tracking_location, run_id,
    citation_url, canonical_url, canonical_domain, citation_index)
  select distinct on (response_id, brand_id, canonical_url)
         p_project_id, response_id, brand_id, category, d, provider, loc, src_run, citation_url, canonical_url, host, 1
  from _cm_cit
  order by response_id, brand_id, canonical_url, citation_url
  on conflict (response_id, entity_id, canonical_url) do nothing;
  get diagnostics v_citations = row_count;

  -- Tracked-brand daily citation count for the units that were just (re)built.
  update public.visibility_daily v set citation_count = x.n
  from (select m.unit_run, count(distinct c.response_id::text || '|' || c.canonical_url)::integer as n  -- NULL-safe: a unit with no tracked citations counts 0, not 1
        from _cm_tracked_missing m
        left join _cm_cit c on c.unit_run = m.unit_run and c.is_tracked
        group by m.unit_run) x
  where v.run_id = x.unit_run;

  -- 3d. Competitor observations for every unit (zero-presence competitors included).
  insert into public.category_brand_observations (
    project_id, brand_id, category, metric_date, tracking_location, llm_provider,
    presence_count, response_count, mention_count, citation_count, average_position, run_id)
  select p_project_id, e.brand_id, u.category, u.d, u.loc, u.provider,
         coalesce(h.presence, 0), rc.n, coalesce(h.mentions, 0), coalesce(cc.n, 0), ap.avg_pos, u.unit_run
  from _cm_units u
  join (select unit_run, count(*)::integer as n from _cm_resp group by unit_run) rc on rc.unit_run = u.unit_run
  join _cm_entities e on e.category = u.category
  left join (select unit_run, brand_id, count(*)::integer as presence, sum(n)::integer as mentions
             from _cm_hits where not is_tracked group by unit_run, brand_id) h
         on h.unit_run = u.unit_run and h.brand_id = e.brand_id
  left join (select unit_run, brand_id, count(distinct (response_id, canonical_url))::integer as n
             from _cm_cit where not is_tracked group by unit_run, brand_id) cc
         on cc.unit_run = u.unit_run and cc.brand_id = e.brand_id
  left join (select unit_run, brand_id, round(avg(rk)::numeric, 2) as avg_pos
             from (select unit_run, brand_id,
                          row_number() over (partition by response_id order by pos, is_tracked desc, brand_id) as rk
                   from _cm_hits) z group by unit_run, brand_id) ap
         on ap.unit_run = u.unit_run and ap.brand_id = e.brand_id
  on conflict (project_id, brand_id, category, metric_date, tracking_location, llm_provider) do update set
    presence_count = excluded.presence_count, response_count = excluded.response_count,
    mention_count = excluded.mention_count, citation_count = excluded.citation_count,
    average_position = excluded.average_position, run_id = excluded.run_id;
  get diagnostics v_obs = row_count;

  -- 3e. Archive then remove derived observations of brands that are no longer competitors in these scopes.
  insert into public.category_brand_observations_archive
  select o.*, now(), 'competitor set replaced'
  from public.category_brand_observations o
  join _cm_units u on u.category = o.category and u.d = o.metric_date and u.loc = o.tracking_location and u.provider = o.llm_provider
  where o.project_id = p_project_id
    and not exists (select 1 from _cm_entities e where e.category = o.category and e.brand_id = o.brand_id);
  get diagnostics v_archived = row_count;
  delete from public.category_brand_observations o
  using _cm_units u
  where o.project_id = p_project_id and u.category = o.category and u.d = o.metric_date
    and u.loc = o.tracking_location and u.provider = o.llm_provider
    and not exists (select 1 from _cm_entities e where e.category = o.category and e.brand_id = o.brand_id);

  -- 3f. Tracked-brand share of voice and position depend on the competitor mentions, so they follow them.
  update public.visibility_daily v set
    share_of_voice_score = x.sov, share_of_voice_rank = x.sov_rank,
    average_position = x.pos, average_position_rank = x.pos_rank
  from (
    select u.unit_run,
           case when t.total > 0 then round(t.mine::numeric / t.total * 100, 1) else 0 end as sov,
           1 + (select count(*) from public.category_brand_observations o
                where o.run_id = u.unit_run and o.category = u.category and o.response_count > 0 and o.mention_count > t.mine)::integer as sov_rank,
           tp.avg_pos as pos,
           case when tp.avg_pos is not null and exists (
                  select 1 from public.category_brand_observations o
                  where o.run_id = u.unit_run and o.category = u.category and o.average_position is not null)
                then 1 + (select count(*) from public.category_brand_observations o
                          where o.run_id = u.unit_run and o.category = u.category and o.average_position is not null
                            and o.average_position < tp.avg_pos)::integer end as pos_rank
    from _cm_units u
    cross join lateral (select coalesce(sum(h.n) filter (where h.is_tracked), 0) as mine, coalesce(sum(h.n), 0) as total
                        from _cm_hits h where h.unit_run = u.unit_run) t
    left join lateral (
      select round(avg(z.rk)::numeric, 2) as avg_pos
      from (select row_number() over (partition by hh.response_id order by hh.pos, hh.is_tracked desc, hh.brand_id) as rk, hh.is_tracked, hh.pos
            from _cm_hits hh where hh.unit_run = u.unit_run) z
      where z.is_tracked and z.pos is not null) tp on true
  ) x
  where v.run_id = x.unit_run;

  -- 4. Rank + population via the canonical implementation; a unit whose tracked score no longer reproduces is reported.
  for ur in select * from _cm_units order by d, category loop
    begin
      perform public.finalize_run_metrics(ur.unit_run);
      v_units := v_units + 1;
    exception when others then
      v_blocked := v_blocked || jsonb_build_object('date', ur.d, 'category', ur.category, 'reason', sqlerrm);
      insert into _cm_preserved (unit_run, category, loc, d, provider) values (ur.unit_run, ur.category, ur.loc, ur.d, ur.provider);
    end;
  end loop;

  -- 5. Overall pools the category runs of each day.
  -- A day with a preserved unit keeps its published Overall figures.
  for ur in select distinct u.d, u.loc, u.provider from _cm_units u
            where not exists (select 1 from _cm_preserved p where p.d = u.d and p.loc = u.loc and p.provider = u.provider)
            order by u.d loop
    if public.publish_engine_overall_metrics(p_project_id, ur.d, ur.loc, ur.provider, not exists (
        select 1 from public.tracking_runs tx
        where tx.project_id = p_project_id and tx.tracking_location = ur.loc and tx.run_kind = 'category'
          and tx.status = 'completed' and tx.published_at is not null and tx.superseded_at is null
          and tx.provider <> 'Overall' and tx.provider <> ur.provider
          and (tx.published_at at time zone 'Asia/Kuala_Lumpur')::date = ur.d)) is not null then
      v_overall := v_overall + 1;
    end if;
    -- Days with several engines are also pooled across engines (idempotent per day).
    if exists (select 1 from public.tracking_runs tx
               where tx.project_id = p_project_id and tx.tracking_location = ur.loc and tx.run_kind = 'category'
                 and tx.status = 'completed' and tx.published_at is not null and tx.superseded_at is null
                 and tx.provider <> 'Overall' and tx.provider <> ur.provider
                 and (tx.published_at at time zone 'Asia/Kuala_Lumpur')::date = ur.d)
       and not exists (select 1 from _cm_preserved p where p.d = ur.d and p.loc = ur.loc)
       -- Cross-engine share of voice and position still need the live prompt link.
       and not exists (select 1 from _cm_resp r join public.ai_responses ar on ar.id = r.response_id
                       where r.d = ur.d and r.loc = ur.loc and ar.prompt_id is null) then
      perform public.publish_cross_engine_metrics(p_project_id, ur.d, ur.loc);
    end if;
  end loop;

  return jsonb_build_object(
    'status', 'completed', 'competitors', v_entities, 'slices_backfilled', v_slices,
    'units_finalized', v_units, 'overall_days', v_overall,
    'observations_written', v_obs, 'evidence_rows', v_evidence, 'citation_occurrences_added', v_citations,
    'observations_archived', v_archived, 'slices_unverified', v_skipped, 'units_blocked', v_blocked,
    'units_preserved', v_preserved, 'tracked_mentions_restored', v_restored);
end;
$function$;
