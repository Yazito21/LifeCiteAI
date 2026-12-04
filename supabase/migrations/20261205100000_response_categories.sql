-- Category of stored answers, for the Responses page and the citation details popup.
--
-- Both found an answer's category through ai_responses.prompt_id, which is cleared when a
-- prompt is replaced, so older answers disappeared under a category filter. This applies
-- the rule run_category_responses() uses: the category run, else the live prompt, else the
-- stored prompt text when it belongs to exactly one category.
-- Answers whose category cannot be established are left out of the result.

create or replace function public.get_response_categories(p_project_id uuid, p_response_ids uuid[])
returns table(response_id uuid, category text)
language plpgsql stable security definer set search_path = public, pg_temp as $$
#variable_conflict use_column
begin
  if not coalesce(public.is_project_member(p_project_id), false) then
    raise exception 'Not a member of this project' using errcode = '42501';
  end if;
  if coalesce(array_length(p_response_ids, 1), 0) > 1000 then
    raise exception 'At most 1000 answers per call' using errcode = '22023';
  end if;

  return query
  with resp as materialized (
    select ar.id, btrim(ar.prompt_snapshot) as text,
           coalesce(case when t.run_kind = 'category' and t.source_run_id is null then t.category end,
                    pr.category) as direct
    from public.ai_responses ar
    left join public.tracking_runs t on t.id = ar.run_id
    left join public.prompts pr on pr.id = ar.prompt_id
    where ar.project_id = p_project_id and ar.id = any(p_response_ids)
  ),
  known as materialized (
    select k.text, min(k.category) as category
    from (
      select btrim(p.prompt) as text, p.category
      from public.prompts p
      where p.project_id = p_project_id and exists (select 1 from resp where direct is null)
      union all
      select btrim(a.prompt_snapshot), t.category
      from public.tracking_runs t
      join public.ai_responses a on a.run_id = t.id
      where t.project_id = p_project_id and t.run_kind = 'category'
        and t.source_run_id is null and t.category is not null
        and exists (select 1 from resp where direct is null)
    ) k
    group by k.text
    having count(distinct k.category) = 1
  )
  select r.id, coalesce(r.direct, known.category)
  from resp r
  left join known on r.direct is null and known.text = r.text
  where coalesce(r.direct, known.category) is not null;
end;
$$;

revoke all on function public.get_response_categories(uuid, uuid[]) from public, anon;
grant execute on function public.get_response_categories(uuid, uuid[]) to authenticated, service_role;
