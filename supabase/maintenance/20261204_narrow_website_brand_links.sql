-- One-time cleanup of old website-to-brand links (run after 20261204200000_fewer_false_mentions.sql).
-- It only narrows existing links; it never adds a brand to a page.
-- 1. Run this file to create the helpers.
-- 2. select maint_20261204.compute('<project id>', '<from>', '<to>');   -- repeat per project (split large ones by date)
-- 3. select maint_20261204.apply('<project id>');
-- maint_20261204.tp_new keeps the previous values (old_ids, old_names, old_status) for restoring.

create schema if not exists maint_20261204;
revoke all on schema maint_20261204 from public;

create or replace function maint_20261204.cited_context(t text, url text) returns text
language plpgsql immutable set search_path = public, pg_temp as $fn$
declare
  needle text := url; l text[]; v text[]; i int; s int; out text := '';
begin
  if position(needle in t) = 0 then needle := split_part(split_part(url,'?',1),'#',1); end if;
  if needle = '' or position(needle in t) = 0 then return ''; end if;
  l := string_to_array(t, E'\n');
  for i in 1..array_length(l,1) loop v[i] := public.mention_text(l[i]); end loop;
  for i in 1..array_length(l,1) loop
    continue when position(needle in l[i]) = 0;
    s := i;
    while s > 1 and not (v[s] ~ '[[:alnum:]]' and (l[s] ~ '^(#{1,6}\s|\d+[.)、]|[-*•]\s|\*\*|\|)'
          or (l[s] !~ '^\s' and l[s-1] ~ '^\s*$'))) loop
      s := s - 1;
    end loop;
    out := out || E'\n' || array_to_string(v[s:i], E'\n');
  end loop;
  return out;
end $fn$;

create table if not exists maint_20261204.tp_new(
  id uuid primary key, project_id uuid, old_ids uuid[], old_names text[], old_status text,
  new_ids uuid[], new_names text[], new_status text);

create or replace function maint_20261204.compute(p uuid, d0 date, d1 date) returns void
language plpgsql set search_path = public, pg_temp as $fn$
begin
  drop table if exists _bp, _rows, _resp, _ctx;
  create temp table _bp as
  with pair as (
    select distinct t.category, u.brand_id from third_party_mentions t cross join lateral unnest(t.associated_brand_ids) u(brand_id)
    where t.project_id = p and t.association_status = 'inferred' and t.metric_date between d0 and d1)
  select pair.category, pair.brand_id, br.canonical_name,
    alias_match_pattern(array(select distinct btrim(x) from unnest(
      array[br.canonical_name] || coalesce(br.aliases,'{}') || coalesce(a.aliases,'{}')
      || case when a.role = 'tracked_brand' or br.is_tracked_brand then coalesce(pj.brand_terms,'{}') else '{}'::text[] end) x
      where length(btrim(x)) > 1)) as pattern,
    array(select distinct h from (
        select regexp_replace(regexp_replace(s.bare, '[/?#:].*$', ''), '^www[.]', '') as h
        from (select regexp_replace(lower(btrim(w)), '^[a-z]+://', '') as bare
              from unnest(coalesce(a.websites,'{}') || array[br.primary_website] || coalesce(br.additional_websites,'{}')) w
              where w is not null) s
        where split_part(split_part(s.bare,'?',1),'#',1) !~ '/[^/]') o
      where position('.' in h) > 0) as hosts
  from pair join brand_registry br on br.id = pair.brand_id
  join projects pj on pj.id = p
  left join category_brand_assignments a on a.project_id = p and a.brand_id = pair.brand_id and a.category = pair.category;
  create index on _bp(category, brand_id);

  create temp table _rows as
  select t.id, t.response_id, t.metric_date, t.category, t.url, t.associated_brand_ids as ids, t.associated_brand_names as names,
    t.association_status as status, lower(coalesce(t.website_name,'') || ' ' || t.url) as page,
    regexp_replace(lower(t.hostname), '^www[.]', '') as host
  from third_party_mentions t
  where t.project_id = p and t.association_status = 'inferred' and t.metric_date between d0 and d1
    and cardinality(t.associated_brand_ids) > 0
    and not exists (select 1 from maint_20261204.tp_new n where n.id = t.id);

  create temp table _resp as
  select ar.id, (ar.captured_at at time zone 'Asia/Kuala_Lumpur')::date as d, ar.response_text
  from ai_responses ar where ar.project_id = p and ar.response_text is not null
    and (ar.id in (select response_id from _rows)
      or (exists (select 1 from _rows where response_id is null)
          and (ar.captured_at at time zone 'Asia/Kuala_Lumpur')::date between d0 and d1));
  create index on _resp(id); create index on _resp(d);
  analyze _rows; analyze _resp;

  create temp table _ctx as
  select x.id, string_agg(maint_20261204.cited_context(r.response_text, x.url), E'\n') as context
  from _rows x join _resp r on r.id = x.response_id group by x.id;
  insert into _ctx
  with nr as (select x.id, x.url, x.metric_date, split_part(split_part(x.url,'?',1),'#',1) as bare from _rows x where x.response_id is null),
  hit as (select nr.id, nr.url, r.id as rid, position(nr.url in r.response_text) > 0 as exact
          from nr join _resp r on r.d = nr.metric_date and position(nr.bare in r.response_text) > 0),
  best as (select h.*, bool_or(h.exact) over (partition by h.id) as any_exact from hit h)
  select b.id, string_agg(maint_20261204.cited_context(r.response_text, b.url), E'\n')
  from best b join _resp r on r.id = b.rid where b.exact or not b.any_exact group by b.id;
  create index on _ctx(id); analyze _ctx;

  insert into maint_20261204.tp_new
  select x.id, p, x.ids, x.names, x.status,
    coalesce(case when d.ids is not null then d.ids else n.ids end, '{}'),
    coalesce(case when d.ids is not null then d.names else n.names end, '{}'),
    case when d.ids is not null then 'verified' when n.ids is not null then 'inferred' else 'unverified' end
  from _rows x
  left join _ctx c on c.id = x.id
  left join lateral (select array_agg(b.brand_id order by b.canonical_name) ids, array_agg(b.canonical_name order by b.canonical_name) names
    from _bp b where b.category = x.category and b.brand_id = any(x.ids)
      and (x.page ~* b.pattern or exists (select 1 from unnest(b.hosts) h where x.host = h or right(x.host, length(h)+1) = '.' || h))) d on true
  left join lateral (select array_agg(b.brand_id order by b.canonical_name) ids, array_agg(b.canonical_name order by b.canonical_name) names
    from _bp b where d.ids is null and coalesce(c.context,'') <> '' and b.category = x.category and b.brand_id = any(x.ids) and c.context ~* b.pattern) n on true;
  drop table _bp, _rows, _resp, _ctx;
end $fn$;

create or replace function maint_20261204.apply(p uuid) returns integer
language plpgsql set search_path = public, pg_temp as $fn$
declare n integer;
begin
  update third_party_mentions t
  set associated_brand_ids = x.new_ids, associated_brand_names = x.new_names, association_status = x.new_status
  from maint_20261204.tp_new x
  where x.project_id = p and t.id = x.id;
  get diagnostics n = row_count;
  return n;
end $fn$;
