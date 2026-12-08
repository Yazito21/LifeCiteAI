-- get_cumulative_citations cleaned every citation URL on every read. The cleaned
-- form is now stored when the row is written.
-- If canonicalize_citation_url() ever changes, this column must be rebuilt.

alter table public.citations
  add column if not exists canonical_url text
  generated always as (public.canonicalize_citation_url(url)) stored;

create or replace function public.get_cumulative_citations(
  p_project_id uuid, p_start_date date, p_end_date date, p_category text default null,
  p_engines text[] default '{}', p_company_related_only boolean default false,
  p_tracking_location text default null)
returns table(url text, page_name text, company_name text, frequency bigint)
language plpgsql stable security definer
set search_path = public, pg_temp
set statement_timeout = '30s'
as $function$
begin
  if auth.uid() is null or not public.is_project_member(p_project_id) then
    raise exception 'Not authorized to access this project' using errcode = '42501';
  end if;

  return query
  select c.canonical_url, max(c.page_name), max(c.company_name),
         sum(coalesce(c.frequency, 1))::bigint
  from public.citations c
  where c.project_id = p_project_id
    and c.metric_date between p_start_date and p_end_date
    and c.tracking_location = coalesce(p_tracking_location, (
      select p.tracking_market from public.projects p where p.id = p_project_id
    ), 'LEGACY')
    and (p_category is null or c.category = p_category)
    and (coalesce(array_length(p_engines, 1), 0) = 0 or c.llm_provider = any(p_engines))
    and (not p_company_related_only or c.is_company_related = true)
  group by c.canonical_url
  order by sum(coalesce(c.frequency, 1)) desc, c.canonical_url asc;
end;
$function$;
