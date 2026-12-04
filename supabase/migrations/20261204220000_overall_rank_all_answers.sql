-- Overall rank compares every brand across all of the day's answers.
--
-- The tracked brand's Overall rate uses every answer, but each competitor's Overall
-- rate was the sum of its category results, so a competitor assigned to one category
-- was measured on that category's answers only. One mention in 10 answers then beat
-- several mentions in 50. Overall presence and answer counts of competitors now use
-- the same answers as the tracked brand. Category results, share of voice, position
-- and citation counts are unchanged.

create or replace function public.pool_overall_competitor_presence(
  p_project_id uuid, p_run_id uuid, p_member_runs uuid[], p_location text, p_provider text)
returns integer
language plpgsql security definer set search_path = public, pg_temp as $fn$
declare v_rows integer;
begin
  with members as materialized (
    select r.id as run_id, r.category from public.tracking_runs r
    where r.id = any(p_member_runs) and r.project_id = p_project_id
  ),
  resp as materialized (
    select ar.id, public.mention_text(ar.response_text) as visible_text
    from members m
    cross join lateral public.run_category_responses(m.run_id) c
    join public.ai_responses ar on ar.id = c.response_id
    where c.category = m.category and ar.response_status = 'completed' and ar.tracking_location = p_location
  ),
  entities as materialized (
    select e.brand_id, public.alias_match_pattern(array_agg(distinct a.alias)) as pattern
    from public.competitor_entities(p_project_id) e
    cross join lateral unnest(e.aliases) as a(alias)
    where e.category in (select m.category from members m)
    group by e.brand_id
  ),
  hits as materialized (
    select e.brand_id, h.presence
    from entities e
    cross join lateral (
      select count(*)::integer as presence from resp r where r.visible_text ~* e.pattern
    ) h
    where e.pattern is not null
  )
  update public.category_brand_observations o set
    presence_count = hits.presence, response_count = (select count(*) from resp)
  from hits
  where o.project_id = p_project_id and o.run_id = p_run_id and o.category = 'Overall'
    and o.tracking_location = p_location and o.llm_provider = p_provider and o.brand_id = hits.brand_id
    and exists (select 1 from resp);
  get diagnostics v_rows = row_count;
  return v_rows;
end
$fn$;
revoke all on function public.pool_overall_competitor_presence(uuid, uuid, uuid[], text, text) from public, anon, authenticated;
grant execute on function public.pool_overall_competitor_presence(uuid, uuid, uuid[], text, text) to service_role;

do $patch$
declare
  d text;
  anchor constant text := 'select * into v_rank from public.canonical_scoped_rank(';
  target record;
begin
  for target in select * from (values
    ('public.publish_engine_overall_metrics(uuid,date,text,text,boolean)',
     'perform public.pool_overall_competitor_presence(p_project_id, v_agg, v_members, p_location, p_provider);'),
    ('public.publish_cross_engine_metrics(uuid,date,text)',
     'if sc = ''Overall'' then perform public.pool_overall_competitor_presence(p_project_id, v_agg, v_members, p_location, ''Overall''); end if;')
  ) as t(fn, call)
  loop
    d := pg_get_functiondef(target.fn::regprocedure);
    if (length(d) - length(replace(d, anchor, ''))) / length(anchor) <> 1 then
      raise exception 'expected one rank step in %', target.fn;
    end if;
    execute replace(d, anchor, target.call || E'\n\n  ' || anchor);
  end loop;
end $patch$;
