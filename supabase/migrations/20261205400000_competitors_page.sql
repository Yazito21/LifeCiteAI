-- Competitors page: saves the competitor list in single transactions, keeps the tracked brand in
-- step with Settings, and stops list changes from recalculating history on their own.

alter table public.projects add column if not exists competitors_changed_at timestamptz;

create or replace function public.mark_competitors_changed(p_project_id uuid)
returns void language sql security definer set search_path = public as $$
  update public.projects set competitors_changed_at = clock_timestamp() where id = p_project_id;
$$;
revoke all on function public.mark_competitors_changed(uuid) from public, anon, authenticated;

-- A changed list is now only recorded. Recalculation runs when a user asks for it.
create or replace function public.competitor_assignment_changed() returns trigger
language plpgsql security definer set search_path = public as $$
declare changed boolean := false;
begin
  if tg_op = 'DELETE' then
    if old.role = 'competitor' then
      insert into public.category_brand_assignments_archive select old.*, now(), 'deleted';
      perform public.mark_competitors_changed(old.project_id);
    end if;
    return old;
  elsif tg_op = 'UPDATE' then
    changed := (old.role, old.include_in_metrics, old.category, old.brand_id, old.aliases, old.websites)
               is distinct from (new.role, new.include_in_metrics, new.category, new.brand_id, new.aliases, new.websites);
    if changed and (old.role = 'competitor' or new.role = 'competitor') then
      insert into public.category_brand_assignments_archive select old.*, now(), 'updated';
      perform public.mark_competitors_changed(new.project_id);
    end if;
    return new;
  else
    if new.role = 'competitor' then perform public.mark_competitors_changed(new.project_id); end if;
    return new;
  end if;
end;
$$;

create or replace function public.competitor_registry_changed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (old.canonical_name, old.aliases, old.primary_website, old.additional_websites, old.is_active)
     is distinct from (new.canonical_name, new.aliases, new.primary_website, new.additional_websites, new.is_active)
     and exists (select 1 from public.category_brand_assignments a
                 where a.brand_id = new.id and a.role = 'competitor' and a.include_in_metrics) then
    perform public.mark_competitors_changed(new.project_id);
  end if;
  return new;
end;
$$;

-- Trimmed, non-empty, first occurrence of each value, in the given order.
create or replace function public.clean_text_list(p_values text[])
returns text[] language sql immutable set search_path = public as $$
  select coalesce(array_agg(v order by first_at), '{}')
  from (select btrim(value) as v, min(position) as first_at
        from unnest(coalesce(p_values, '{}')) with ordinality as t(value, position)
        where btrim(value) <> '' group by btrim(value)) d;
$$;

create or replace function public.json_text_list(p_value jsonb)
returns text[] language sql immutable set search_path = public as $$
  select public.clean_text_list(array(select jsonb_array_elements_text(
    case when jsonb_typeof(p_value) = 'array' then p_value else '[]'::jsonb end)));
$$;

-- Stops two people saving the same project's list at once, and checks edit access.
create or replace function public.lock_competitor_list(p_project_id uuid)
returns public.projects language plpgsql set search_path = public as $$
declare v_project public.projects;
begin
  if not public.can_edit_project(p_project_id) then raise exception 'Only project admins can change this project.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('competitor-list:' || p_project_id::text, 0));
  select * into v_project from public.projects where id = p_project_id;
  if not found then raise exception 'Project not found.'; end if;
  return v_project;
end;
$$;

create or replace function public.check_competitor(p_project public.projects, p_category text, p_name text, p_websites text[])
returns void language plpgsql set search_path = public as $$
declare v_key text := public.brand_key(p_name);
begin
  if v_key = '' then raise exception 'Every competitor needs a name.'; end if;
  if not (p_category = any (p_project.categories)) then
    raise exception '%: "%" is not one of this project''s categories.', p_name, p_category;
  end if;
  if cardinality(p_websites) = 0 then raise exception '%: a website is required.', p_name; end if;
  if v_key = public.brand_key(p_project.brand_name)
     or exists (select 1 from unnest(p_project.brand_terms) t where public.brand_key(t) = v_key)
     or exists (select 1 from public.brand_registry b
                where b.project_id = p_project.id and b.is_tracked_brand and b.normalized_key = v_key) then
    raise exception '%: this is your own brand, so it cannot be a competitor.', p_name;
  end if;
  if exists (select 1 from unnest(p_project.brand_domains) d, unnest(p_websites) w
             where regexp_replace(lower(d), '^www\.', '') = regexp_replace(lower(w), '^www\.', '')) then
    raise exception '%: a website listed here is one of your brand domains.', p_name;
  end if;
end;
$$;

create or replace function public.check_competitor_limit(p_project_id uuid)
returns void language plpgsql set search_path = public as $$
declare r record;
begin
  select category, count(*) as n into r from public.category_brand_assignments
  where project_id = p_project_id and role = 'competitor' and include_in_metrics
  group by category having count(*) > 99 limit 1;
  if found then raise exception '%: at most 99 competitors are allowed; this would make %.', r.category, r.n; end if;
end;
$$;

-- Adds competitors (one or a whole workbook). Existing ones gain any new names and websites;
-- nothing is ever removed here. Rows: {category, brand, aliases[], websites[]}.
create or replace function public.save_competitors(p_project_id uuid, p_rows jsonb)
returns jsonb language plpgsql set search_path = public as $$
declare
  v_project public.projects;
  v_row jsonb;
  v_category text; v_name text; v_key text; v_aliases text[]; v_websites text[];
  v_brand public.brand_registry;
  v_assignment public.category_brand_assignments;
  v_all_aliases text[]; v_all_websites text[];
  v_added integer := 0; v_updated integer := 0; v_unchanged integer := 0;
begin
  v_project := public.lock_competitor_list(p_project_id);
  for v_row in select value from jsonb_array_elements(p_rows) loop
    v_category := btrim(coalesce(v_row->>'category', ''));
    v_name := btrim(coalesce(v_row->>'brand', ''));
    v_key := public.brand_key(v_name);
    v_aliases := public.json_text_list(v_row->'aliases');
    v_websites := public.json_text_list(v_row->'websites');
    perform public.check_competitor(v_project, v_category, v_name, v_websites);

    select * into v_brand from public.brand_registry where project_id = p_project_id and normalized_key = v_key;
    if not found then
      insert into public.brand_registry (project_id, canonical_name, normalized_key, aliases, primary_website, additional_websites, is_tracked_brand, is_active)
      values (p_project_id, v_name, v_key, v_aliases, v_websites[1], v_websites[2:], false, true)
      returning * into v_brand;
      v_all_aliases := v_aliases; v_all_websites := v_websites;
    else
      v_all_aliases := public.clean_text_list(v_brand.aliases || v_aliases);
      v_all_websites := public.clean_text_list(v_websites || array[v_brand.primary_website] || v_brand.additional_websites);
    end if;

    select * into v_assignment from public.category_brand_assignments
    where project_id = p_project_id and category = v_category and brand_id = v_brand.id;
    if not found then
      insert into public.category_brand_assignments (project_id, category, brand_id, role, aliases, websites, include_in_metrics, updated_at)
      values (p_project_id, v_category, v_brand.id, 'competitor', v_aliases, v_websites, true, now());
      v_added := v_added + 1;
    elsif not v_assignment.include_in_metrics then
      update public.category_brand_assignments
      set include_in_metrics = true, role = 'competitor',
          aliases = public.clean_text_list(aliases || v_aliases), websites = public.clean_text_list(v_websites || websites), updated_at = now()
      where project_id = p_project_id and category = v_category and brand_id = v_brand.id;
      v_added := v_added + 1;
    elsif not v_brand.is_active
       or not (v_aliases <@ (v_brand.aliases || v_assignment.aliases))
       or not (v_websites <@ (v_assignment.websites || array[v_brand.primary_website] || v_brand.additional_websites))
       or v_websites[1] is distinct from v_brand.primary_website then
      update public.category_brand_assignments
      set aliases = public.clean_text_list(aliases || v_aliases), websites = public.clean_text_list(v_websites || websites), updated_at = now()
      where project_id = p_project_id and category = v_category and brand_id = v_brand.id;
      v_updated := v_updated + 1;
    else
      v_unchanged := v_unchanged + 1;
    end if;

    update public.brand_registry
    set aliases = v_all_aliases, primary_website = v_all_websites[1], additional_websites = v_all_websites[2:],
        is_active = true, updated_at = now()
    where id = v_brand.id
      and (aliases, primary_website, additional_websites, is_active)
          is distinct from (v_all_aliases, v_all_websites[1], v_all_websites[2:], true);
  end loop;
  perform public.check_competitor_limit(p_project_id);
  return jsonb_build_object('added', v_added, 'updated', v_updated, 'unchanged', v_unchanged);
end;
$$;

-- Edits one competitor. Name, websites and other names are the brand's, so they apply in every
-- category it belongs to; the category change moves only the edited entry.
create or replace function public.update_competitor(
  p_project_id uuid, p_brand_id uuid, p_old_category text, p_category text, p_name text, p_aliases text[], p_websites text[]
) returns void language plpgsql set search_path = public as $$
declare
  v_project public.projects;
  v_name text := btrim(coalesce(p_name, ''));
  v_aliases text[] := public.clean_text_list(p_aliases);
  v_websites text[] := public.clean_text_list(p_websites);
begin
  v_project := public.lock_competitor_list(p_project_id);
  perform public.check_competitor(v_project, p_category, v_name, v_websites);
  if not exists (select 1 from public.category_brand_assignments
                 where project_id = p_project_id and brand_id = p_brand_id and category = p_old_category and role = 'competitor') then
    raise exception 'This competitor is no longer in the list. Refresh the page.';
  end if;
  if exists (select 1 from public.brand_registry
             where project_id = p_project_id and normalized_key = public.brand_key(v_name) and id <> p_brand_id) then
    raise exception '%: another brand with this name already exists in this project.', v_name;
  end if;
  if p_category <> p_old_category then
    if exists (select 1 from public.category_brand_assignments
               where project_id = p_project_id and brand_id = p_brand_id and category = p_category) then
      raise exception '%: this competitor is already listed under "%".', v_name, p_category;
    end if;
    update public.category_brand_assignments set category = p_category, updated_at = now()
    where project_id = p_project_id and brand_id = p_brand_id and category = p_old_category;
  end if;
  update public.brand_registry
  set canonical_name = v_name, normalized_key = public.brand_key(v_name), aliases = v_aliases,
      primary_website = v_websites[1], additional_websites = v_websites[2:], is_active = true, updated_at = now()
  where id = p_brand_id and project_id = p_project_id;
  update public.category_brand_assignments set aliases = v_aliases, websites = v_websites, updated_at = now()
  where project_id = p_project_id and brand_id = p_brand_id and role = 'competitor'
    and (aliases, websites) is distinct from (v_aliases, v_websites);
  perform public.check_competitor_limit(p_project_id);
end;
$$;

-- Removes competitors from categories. Items: {brand_id, category}.
create or replace function public.remove_competitors(p_project_id uuid, p_items jsonb)
returns integer language plpgsql set search_path = public as $$
declare v_removed integer;
begin
  perform public.lock_competitor_list(p_project_id);
  delete from public.category_brand_assignments a
  using jsonb_to_recordset(p_items) as i(brand_id uuid, category text)
  where a.project_id = p_project_id and a.brand_id = i.brand_id and a.category = i.category and a.role = 'competitor';
  get diagnostics v_removed = row_count;
  update public.brand_registry b set is_active = false, updated_at = now()
  where b.project_id = p_project_id and b.is_active and not b.is_tracked_brand
    and b.id in (select (value->>'brand_id')::uuid from jsonb_array_elements(p_items))
    and not exists (select 1 from public.category_brand_assignments a where a.brand_id = b.id);
  return v_removed;
end;
$$;

-- Saves the Settings page's brand domains, mention terms and categories, and keeps the tracked
-- brand listed once in every category. Removing a category removes its list.
create or replace function public.save_visibility_config(p_project_id uuid, p_domains text[], p_terms text[], p_categories text[])
returns jsonb language plpgsql set search_path = public as $$
declare
  v_project public.projects;
  v_domains text[] := public.clean_text_list(p_domains);
  v_terms text[] := public.clean_text_list(p_terms);
  v_categories text[] := public.clean_text_list(p_categories);
  v_tracked uuid;
  v_removed integer;
begin
  v_project := public.lock_competitor_list(p_project_id);
  if cardinality(v_categories) = 0 then raise exception 'Keep at least one tracking category.'; end if;
  update public.projects set brand_domains = v_domains, brand_terms = v_terms, categories = v_categories where id = p_project_id;

  select id into v_tracked from public.brand_registry
  where project_id = p_project_id and (is_tracked_brand or normalized_key = public.brand_key(v_project.brand_name))
  order by is_tracked_brand desc limit 1;
  if v_tracked is null then
    insert into public.brand_registry (project_id, canonical_name, normalized_key, aliases, primary_website, additional_websites, is_tracked_brand, is_active)
    values (p_project_id, v_project.brand_name, public.brand_key(v_project.brand_name), v_terms, v_domains[1], coalesce(v_domains[2:], '{}'), true, true)
    returning id into v_tracked;
  else
    update public.brand_registry
    set aliases = v_terms, primary_website = v_domains[1], additional_websites = coalesce(v_domains[2:], '{}'),
        is_tracked_brand = true, is_active = true, updated_at = now()
    where id = v_tracked;
  end if;

  select count(*) into v_removed from public.category_brand_assignments
  where project_id = p_project_id and role = 'competitor' and include_in_metrics and not (category = any (v_categories));
  delete from public.category_brand_assignments where project_id = p_project_id and not (category = any (v_categories));
  update public.brand_registry b set is_active = false, updated_at = now()
  where b.project_id = p_project_id and b.is_active and not b.is_tracked_brand
    and not exists (select 1 from public.category_brand_assignments a where a.brand_id = b.id);

  insert into public.category_brand_assignments (project_id, category, brand_id, role, aliases, websites, include_in_metrics, updated_at)
  select p_project_id, c, v_tracked, 'tracked_brand', v_terms, v_domains, true, now() from unnest(v_categories) c
  on conflict (project_id, category, brand_id) do update
    set role = 'tracked_brand', aliases = excluded.aliases, websites = excluded.websites, include_in_metrics = true, updated_at = now();
  return jsonb_build_object('removed_competitors', v_removed);
end;
$$;

do $grants$
declare f text;
begin
  foreach f in array array[
    'public.lock_competitor_list(uuid)',
    'public.check_competitor(public.projects, text, text, text[])',
    'public.check_competitor_limit(uuid)',
    'public.save_competitors(uuid, jsonb)',
    'public.update_competitor(uuid, uuid, text, text, text, text[], text[])',
    'public.remove_competitors(uuid, jsonb)',
    'public.save_visibility_config(uuid, text[], text[], text[])'
  ] loop
    execute 'revoke all on function ' || f || ' from public, anon';
    execute 'grant execute on function ' || f || ' to authenticated, service_role';
  end loop;
end $grants$;
