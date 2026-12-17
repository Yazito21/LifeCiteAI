-- Visibility rank = position after ordering by (1) visibility score, (2) citations, (3) company name A to Z.
-- Scores are compared at the one decimal they are stored/shown with. Ties no longer share a rank, and the
-- tracked company gets no tie priority. Mirrors rankCompanies() in lib/leaderboard.ts.

create or replace function public.canonical_scoped_rank(
  p_project_id uuid, p_run_id uuid, p_category text, p_metric_date date,
  p_provider text, p_location text, p_tracked_presence integer, p_tracked_responses integer,
  p_tracked_citations integer default 0
) returns table(visibility_rank integer, rank_population_count integer, rank_population_status text)
language sql stable security definer set search_path = public as $$
  with comp as (
    select round(o.presence_count::numeric * 100 / o.response_count, 1) as score,
           coalesce(o.citation_count, 0) as citations,
           lower(coalesce(c.canonical_name, '')) as name
    from public.category_company_observations o
    left join public.company_registry c on c.id = o.company_id
    where o.project_id = p_project_id and o.run_id = p_run_id and o.category = p_category
      and o.metric_date = p_metric_date and o.llm_provider = p_provider
      and o.tracking_location = p_location and o.response_count > 0
      and exists (
        select 1 from public.category_company_assignments a
        where a.project_id = p_project_id and a.company_id = o.company_id and a.role = 'competitor'
          and a.include_in_metrics and (p_category = 'Overall' or a.category = p_category))
  ),
  me as (
    select round(p_tracked_presence::numeric * 100 / nullif(p_tracked_responses, 0), 1) as score,
           coalesce(p_tracked_citations, 0) as citations,
           lower(coalesce((select p.company_name from public.projects p where p.id = p_project_id), '')) as name
  )
  select
    case when coalesce(p_tracked_responses, 0) = 0 or not exists (select 1 from comp) then null
         else 1 + (select count(*) from comp c, me
                   where c.score > me.score
                      or (c.score = me.score and c.citations > me.citations)
                      or (c.score = me.score and c.citations = me.citations and c.name < me.name))::integer
    end,
    case when coalesce(p_tracked_responses, 0) = 0 or not exists (select 1 from comp) then 0
         else (select count(*) from comp)::integer + 1 end,
    case when coalesce(p_tracked_responses, 0) = 0 or not exists (select 1 from comp)
         then 'no_eligible_observations' else 'verified' end;
$$;
revoke all on function public.canonical_scoped_rank(uuid, uuid, text, date, text, text, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.canonical_scoped_rank(uuid, uuid, text, date, text, text, integer, integer, integer) to service_role;
comment on function public.canonical_scoped_rank(uuid, uuid, text, date, text, text, integer, integer, integer) is
  'Single rank implementation. Rank 1 is best; ordered by score (one decimal), then citations, then company name A to Z. Ties do not share a rank. Population = tracked company + competitors with response_count > 0 in the same run/category/date/provider/location.';

-- Callers pass the tracked company's citations alongside its presence/responses.
do $patch$
declare
  d text;
  n integer;
  target record;
begin
  for target in select * from (values
    ('public.finalize_run_metrics(uuid)',
     '(select v2.citation_count from public.visibility_daily v2 where v2.id = r.id)'),
    ('public.publish_engine_overall_metrics(uuid,date,text,text,boolean)',
     '(select coalesce(sum(v.citation_count), 0)::integer from public.visibility_daily v join unnest(v_members, v_member_categories) m(run_id, category) on v.run_id = m.run_id and v.category = m.category where v.project_id = p_project_id and v.metric_date = p_metric_date and v.tracking_location = p_location and v.llm_provider = p_provider)'),
    ('public.publish_cross_engine_metrics(uuid,date,text)',
     '(select coalesce(sum(v.citation_count), 0)::integer from public.visibility_daily v join unnest(v_members, v_member_categories, v_member_providers) m(run_id, category, provider) on v.run_id = m.run_id and v.category = m.category and v.llm_provider = m.provider where v.project_id = p_project_id and v.metric_date = p_metric_date and v.tracking_location = p_location)')
  ) as t(fn, expr)
  loop
    d := pg_get_functiondef(target.fn::regprocedure);
    n := (length(d) - length(replace(d, 'canonical_scoped_rank(', ''))) / length('canonical_scoped_rank(');
    if n <> 1 then raise exception 'expected one rank call in %, found %', target.fn, n; end if;
    d := regexp_replace(d, '(canonical_scoped_rank\([^;]*?)\s*\);', '\1, ' || replace(target.expr, '\', '\\') || ');');
    if position(target.expr in d) = 0 then raise exception 'patch failed for %', target.fn; end if;
    execute d;
  end loop;

  d := pg_get_functiondef('public.check_metric_integrity(uuid,date,date)'::regprocedure);
  if position('v.presence_count, v.response_count) k' in d) = 0 then raise exception 'check_metric_integrity anchor missing'; end if;
  execute replace(d, 'v.presence_count, v.response_count) k', 'v.presence_count, v.response_count, v.citation_count) k');
end $patch$;

drop function public.canonical_scoped_rank(uuid, uuid, text, date, text, text, integer, integer);

-- Re-stamp the stored ranks of existing rows with the new rule. Rows whose competitor set has changed since they were
-- published (different population) are left as they are; the competitor recompute re-publishes those.
with calc as (
  select v.id, k.visibility_rank as new_rank, k.rank_population_count as new_population
  from public.visibility_daily v
  join public.tracking_runs tr on tr.id = v.run_id
  cross join lateral public.canonical_scoped_rank(v.project_id, v.run_id, v.category, v.metric_date,
    coalesce(tr.provider, 'chatgpt'), v.tracking_location, v.presence_count, v.response_count, v.citation_count) k
  where v.presence_count is not null and v.response_count is not null and v.rank_population_status = 'verified'
)
update public.visibility_daily v set visibility_rank = calc.new_rank
from calc
where calc.id = v.id and calc.new_rank is not null and calc.new_population = v.rank_population_count
  and v.visibility_rank is distinct from calc.new_rank;
