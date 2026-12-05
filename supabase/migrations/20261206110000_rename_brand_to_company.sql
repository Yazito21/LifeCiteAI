-- Rename "brand" to "company" in the database.
--
-- What changes: tables, columns, indexes, constraints, triggers, policies, functions (names, bodies,
-- parameter and result names), the "tracked_brand" role value, and the keys of stored JSON.
-- What does not change: the storage bucket "project-brand-logos" (its files would have to be copied),
-- and anything containing the word "branding", which means visual identity.
--
-- Deploy together with the edge functions and the web app from the same release: they use the new names.

set local check_function_bodies = off;

-- Maps one name: brands -> companies, brand -> company, keeping capitalisation.
-- "branding" and the bucket name "project-brand-logos" are left alone.
create or replace function pg_temp.company_name(t text) returns text
language sql immutable as $$
  select replace(
    regexp_replace(
      regexp_replace(
        regexp_replace(
          regexp_replace(
            regexp_replace(replace(t, 'project-brand-logos', E'\u0001KEEPBUCKET\u0001'), 'brands(?![a-z])', 'companies', 'g'),
            'Brands(?![a-z])', 'Companies', 'g'),
          'brand(?!ing)', 'company', 'g'),
        'Brand(?!ing)', 'Company', 'g'),
      'BRAND(?!ING)', 'COMPANY', 'g'),
    E'\u0001KEEPBUCKET\u0001', 'project-brand-logos')
$$;

-- Renames the keys of a JSON document and exact "brand" / "tracked_brand" string values. Other values are kept.
create or replace function pg_temp.company_json(j jsonb) returns jsonb
language plpgsql immutable as $$
declare
  k text;
  v jsonb;
  out jsonb;
begin
  if j is null then return null; end if;
  case jsonb_typeof(j)
    when 'object' then
      out := '{}'::jsonb;
      for k, v in select key, value from jsonb_each(j) loop
        out := out || jsonb_build_object(pg_temp.company_name(k), pg_temp.company_json(v));
      end loop;
      return out;
    when 'array' then
      select coalesce(jsonb_agg(pg_temp.company_json(e) order by ord), '[]'::jsonb)
        into out from jsonb_array_elements(j) with ordinality as t(e, ord);
      return out;
    when 'string' then
      if j #>> '{}' = 'brand' then return to_jsonb('company'::text); end if;
      if j #>> '{}' = 'tracked_brand' then return to_jsonb('tracked_company'::text); end if;
      return j;
    else
      return j;
  end case;
end
$$;

do $$
declare
  r record;
  newdef text;
  grantees text[];
  new_sig text;
  g text;
begin
  perform set_config('check_function_bodies', 'off', true);

  -- 1. Constraints that hold names or values: drop now, add back with the new wording once the data has moved.
  create temp table constraint_backup on commit drop as
    select conrelid::regclass::text as tbl, conname, pg_get_constraintdef(oid) as def
    from pg_constraint
    where connamespace = 'public'::regnamespace and contype = 'c'
      and pg_get_constraintdef(oid) ~ 'brand(?!ing)';
  for r in select * from constraint_backup loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
  end loop;

  -- 2. Tables and the view.
  for r in
    select c.relname, c.relkind from pg_class c
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'v') and c.relname ~ 'brand(?!ing)'
  loop
    if r.relkind = 'v' then
      execute format('alter view public.%I rename to %I', r.relname, pg_temp.company_name(r.relname));
    else
      execute format('alter table public.%I rename to %I', r.relname, pg_temp.company_name(r.relname));
    end if;
  end loop;

  -- 3. Columns.
  for r in
    select c.relname, a.attname
    from pg_attribute a join pg_class c on c.oid = a.attrelid
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
      and a.attnum > 0 and not a.attisdropped and a.attname ~ 'brand(?!ing)'
  loop
    execute format('alter table public.%I rename column %I to %I', r.relname, r.attname, pg_temp.company_name(r.attname));
  end loop;

  -- 4. Indexes not owned by a constraint, then constraints (which rename their own indexes).
  for r in
    select c.relname from pg_class c
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'i' and c.relname ~ 'brand(?!ing)'
      and not exists (select 1 from pg_constraint k where k.conindid = c.oid)
  loop
    execute format('alter index public.%I rename to %I', r.relname, pg_temp.company_name(r.relname));
  end loop;
  for r in
    select conrelid::regclass::text as tbl, conname from pg_constraint
    where connamespace = 'public'::regnamespace and conname ~ 'brand(?!ing)'
  loop
    execute format('alter table %s rename constraint %I to %I', r.tbl, r.conname, pg_temp.company_name(r.conname));
  end loop;

  -- 5. Triggers and policies.
  for r in
    select c.relname as tbl, t.tgname from pg_trigger t join pg_class c on c.oid = t.tgrelid
    where not t.tgisinternal and c.relnamespace = 'public'::regnamespace and t.tgname ~ 'brand(?!ing)'
  loop
    execute format('alter trigger %I on public.%I rename to %I', r.tgname, r.tbl, pg_temp.company_name(r.tgname));
  end loop;
  for r in select schemaname, tablename, policyname from pg_policies where schemaname = 'public' and policyname ~ 'brand(?!ing)' loop
    execute format('alter policy %I on %I.%I rename to %I', r.policyname, r.schemaname, r.tablename, pg_temp.company_name(r.policyname));
  end loop;
  -- Storage policies belong to the storage owner: rename them if this role may, otherwise leave them as they are.
  for r in select policyname from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname ~ 'brand(?!ing)' loop
    begin
      execute format('alter policy %I on storage.objects rename to %I', r.policyname, pg_temp.company_name(r.policyname));
    exception when others then
      raise notice 'storage policy "%" left as it is: %', r.policyname, sqlerrm;
    end;
  end loop;

  -- 6. Function names first, so every body can call the new names.
  for r in
    select p.oid::regprocedure::text as sig, p.proname from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.prokind in ('f', 'p') and p.proname ~ 'brand(?!ing)'
  loop
    execute format('alter function %s rename to %I', r.sig, pg_temp.company_name(r.proname));
  end loop;

  -- 7. Function bodies. A function whose parameter or result names change is dropped and created again,
  --    and its execute grants are put back exactly as they were.
  create temp table fn_todo on commit drop as
    select p.oid as fn_oid, p.proname, p.oid::regprocedure::text as sig,
           (pg_get_function_arguments(p.oid) ~ 'brand(?!ing)' or coalesce(pg_get_function_result(p.oid), '') ~ 'brand(?!ing)') as needs_drop
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.prokind in ('f', 'p')
      and pg_get_functiondef(p.oid) ~ 'brand(?!ing)';

  for r in select * from fn_todo where needs_drop loop
    newdef := pg_temp.company_name(pg_get_functiondef(r.fn_oid));
    select array_agg(distinct case when a.grantee = 0 then 'public' else (select rolname::text from pg_roles where oid = a.grantee) end)
      into grantees
      from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
      where p.oid = r.fn_oid and a.privilege_type = 'EXECUTE';
    execute 'drop function ' || r.sig;
    execute newdef;
    select p.oid::regprocedure::text into new_sig from pg_proc p
      where p.pronamespace = 'public'::regnamespace and p.proname = pg_temp.company_name(r.proname);
    execute format('revoke all on function %s from public, anon, authenticated, service_role', new_sig);
    foreach g in array coalesce(grantees, '{}') loop
      if g <> 'postgres' then
        execute format('grant execute on function %s to %s', new_sig, case when g = 'public' then 'public' else quote_ident(g) end);
      end if;
    end loop;
  end loop;

  for r in select * from fn_todo where not needs_drop loop
    execute pg_temp.company_name(pg_get_functiondef(r.fn_oid));
  end loop;

  -- 8. Stored values.
  update public.category_company_assignments set role = 'tracked_company' where role = 'tracked_brand';
  if exists (select 1 from information_schema.columns where table_schema = 'public'
             and table_name = 'category_company_assignments_archive' and column_name = 'role') then
    execute 'update public.category_company_assignments_archive set role = ''tracked_company'' where role = ''tracked_brand''';
  end if;

  update public.tracking_run_candidate_rows
     set table_key = pg_temp.company_name(table_key), row_data = pg_temp.company_json(row_data)
   where table_key ~ 'brand(?!ing)' or row_data::text ~* '"[^"]*brand[^"]*"\s*:' or row_data::text ~ '"(tracked_)?brand"';
  update public.audit_reports
     set visibility_snapshot = pg_temp.company_json(visibility_snapshot), audit = pg_temp.company_json(audit)
   where visibility_snapshot::text ~* 'brand' or audit::text ~* 'brand';
  update public.ai_responses set project_snapshot = pg_temp.company_json(project_snapshot)
   where project_snapshot::text ~* '"[^"]*brand[^"]*"\s*:';
  update public.tracking_run_replacements set deleted_row_counts = pg_temp.company_json(deleted_row_counts)
   where deleted_row_counts::text ~* '"[^"]*brand[^"]*"\s*:';

  -- 9. Put the constraints back, now worded with "company".
  for r in select * from constraint_backup loop
    execute format('alter table %s add constraint %I %s',
                   pg_temp.company_name(r.tbl), pg_temp.company_name(r.conname), pg_temp.company_name(r.def));
  end loop;
end
$$;

notify pgrst, 'reload schema';
