-- Apply the Overall rank definition from 20261204220000 to published history.
-- A day whose stored answers no longer add up to its published answer count keeps
-- its published figures.
do $restate$
declare r record; v_total integer; v_done integer := 0; v_kept integer := 0;
begin
  for r in
    select distinct v.project_id, v.run_id, v.source_run_ids, v.tracking_location, v.metric_date,
           v.response_count, t.provider
    from public.visibility_daily v
    join public.tracking_runs t on t.id = v.run_id and t.run_kind = 'overall_aggregate'
    where v.category = 'Overall'
  loop
    select count(*) into v_total
    from public.tracking_runs m
    cross join lateral public.run_category_responses(m.id) c
    join public.ai_responses ar on ar.id = c.response_id
    where m.id = any(r.source_run_ids) and c.category = m.category
      and ar.response_status = 'completed' and ar.tracking_location = r.tracking_location;
    if v_total = 0 or v_total is distinct from r.response_count then
      v_kept := v_kept + 1;
      continue;
    end if;
    perform public.pool_overall_competitor_presence(r.project_id, r.run_id, r.source_run_ids, r.tracking_location, r.provider);
    update public.visibility_daily v set
      visibility_rank = k.visibility_rank, rank_population_count = k.rank_population_count,
      rank_population_status = k.rank_population_status
    from public.visibility_daily s
    cross join lateral public.canonical_scoped_rank(
      s.project_id, s.run_id, 'Overall', s.metric_date, r.provider, s.tracking_location, s.presence_count, s.response_count) k
    where s.id = v.id and v.run_id = r.run_id and v.category = 'Overall';
    v_done := v_done + 1;
  end loop;
  raise notice 'restated %, kept %', v_done, v_kept;
end $restate$;
