-- Guided project setup: creates a project with its settings, competitors, prompts and tracking
-- location in one transaction, so a refused entry leaves nothing behind. It runs as the caller:
-- the existing row security and competitor rules apply. API keys and models are saved afterwards
-- by the llm-key-management function.

create or replace function public.create_project_with_setup(p_setup jsonb)
returns uuid language plpgsql security invoker set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_project uuid := gen_random_uuid();
  v_name text := btrim(coalesce(p_setup->>'brand_name', ''));
  v_domains text[] := public.json_text_list(p_setup->'domains');
  v_terms text[] := public.json_text_list(p_setup->'terms');
  v_categories text[] := public.json_text_list(p_setup->'categories');
  v_location text := coalesce(p_setup->>'tracking_location', '');
  v_competitors jsonb := coalesce(p_setup->'competitors', '[]'::jsonb);
  v_prompts jsonb := coalesce(p_setup->'prompts', '[]'::jsonb);
  v_short text;
begin
  if v_user is null then raise exception 'Sign in to create a project.'; end if;
  if public.brand_key(v_name) = '' then raise exception 'Enter the brand name.'; end if;
  if cardinality(v_domains) = 0 then raise exception 'Enter the main website.'; end if;
  if cardinality(v_categories) not between 1 and 5 then raise exception 'Use between 1 and 5 categories.'; end if;
  if (select count(distinct lower(c)) from unnest(v_categories) c) <> cardinality(v_categories)
     or exists (select 1 from unnest(v_categories) c where lower(c) = 'overall') then
    raise exception 'Category names must be different from each other and cannot be "Overall".';
  end if;
  if v_location <> 'GLOBAL' and v_location !~ '^[A-Z]{2}$' then raise exception 'Choose a tracking location.'; end if;
  if jsonb_array_length(v_prompts) > 50 then raise exception 'Use at most 50 prompts.'; end if;
  if exists (select 1 from jsonb_array_elements(v_prompts) p
             where btrim(coalesce(p->>'prompt', '')) = '' or btrim(coalesce(p->>'language', '')) = ''
                or not (coalesce(p->>'category', '') = any (v_categories))) then
    raise exception 'Every prompt needs text, a language and one of the categories.';
  end if;
  select c into v_short from unnest(v_categories) c
  where (select count(*) from jsonb_array_elements(v_prompts) p where p->>'category' = c) < 5
  limit 1;
  if v_short is not null then raise exception '"%" needs at least 5 prompts.', v_short; end if;

  insert into public.projects (id, brand_name, brand_description, categories, tracking_market, tracking_locations, created_by)
  values (v_project, v_name, nullif(btrim(coalesce(p_setup->>'brand_description', '')), ''), v_categories,
          v_location, array[v_location], v_user);
  insert into public.project_members (project_id, user_id, role)
  values (v_project, v_user, case when public.is_superadmin() then 'superadmin' else 'admin' end::public.app_role);

  -- Settings first, so competitors are checked against the tracked brand's names and websites.
  perform public.save_visibility_config(v_project, v_domains, v_terms, v_categories);
  if jsonb_array_length(v_competitors) > 0 then
    perform public.save_competitors(v_project, v_competitors);
  end if;
  -- A new list has no past results to recalculate.
  update public.projects set competitors_changed_at = null where id = v_project;

  insert into public.prompts (project_id, prompt_number, prompt, category, language)
  select v_project, n, btrim(p->>'prompt'), p->>'category', btrim(p->>'language')
  from jsonb_array_elements(v_prompts) with ordinality as t(p, n);

  return v_project;
end;
$$;

revoke all on function public.create_project_with_setup(jsonb) from public, anon;
grant execute on function public.create_project_with_setup(jsonb) to authenticated, service_role;
