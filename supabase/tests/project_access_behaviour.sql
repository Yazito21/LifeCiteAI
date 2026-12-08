-- Who can read and write which rows. Passes both before and after
-- 20261208100000_check_project_access_once_per_query.sql, because the expected
-- values come from is_project_member() and can_edit_project(). Rolls back.
begin;

create temp table t_users(label text, id uuid) on commit drop;
insert into t_users values
  ('superadmin', '00000000-0000-0000-0000-0000000000a1'),
  ('creator_admin', '00000000-0000-0000-0000-0000000000a2'),
  ('project_admin', '00000000-0000-0000-0000-0000000000a3'),
  ('viewer', '00000000-0000-0000-0000-0000000000a4'),
  ('outsider', '00000000-0000-0000-0000-0000000000a5'),
  ('creator_viewer', '00000000-0000-0000-0000-0000000000a6');

insert into auth.users(id, email) select id, label || '@example.test' from t_users;
insert into public.profiles(id, full_name, role)
select id, label, case label when 'superadmin' then 'superadmin' when 'creator_admin' then 'admin' else 'viewer' end::public.app_role from t_users
on conflict (id) do update set role = excluded.role;

-- P1: created by creator_admin (not a member). P2: has an admin and a viewer. P3: created by a viewer.
insert into public.projects(id, company_name, created_by) values
  ('00000000-0000-0000-0000-0000000000b1', 'Access P1', '00000000-0000-0000-0000-0000000000a2'),
  ('00000000-0000-0000-0000-0000000000b2', 'Access P2', null),
  ('00000000-0000-0000-0000-0000000000b3', 'Access P3', '00000000-0000-0000-0000-0000000000a6');
delete from public.project_members where project_id::text like '00000000-0000-0000-0000-0000000000b%';
insert into public.project_members(project_id, user_id, role) values
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000a3', 'admin'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000a4', 'viewer');

create temp table t_projects on commit drop as
  select id from public.projects where id::text like '00000000-0000-0000-0000-0000000000b%';
insert into public.company_registry(project_id, canonical_name, normalized_key)
  select id, 'Rival', 'rival' from t_projects;
insert into public.category_company_assignments(project_id, category, company_id, role)
  select project_id, 'C', id, 'competitor' from public.company_registry where project_id in (select id from t_projects);
insert into public.llm_configs(project_id, provider) select id, 'chatgpt' from t_projects;
insert into public.prompts(project_id, prompt_number, prompt, category, language) select id, 1, 'q', 'C', 'en' from t_projects;
insert into public.visibility_daily(project_id, metric_date) select id, date '2026-01-01' from t_projects;
insert into public.citations(project_id, metric_date, url) select id, date '2026-01-01', 'http://www.example.test/a/?utm_source=x' from t_projects;
grant select on t_users, t_projects to authenticated;

do $test$
declare
  u record; p record; tbl text; seen bigint; expected bigint; rule text; col text; changed bigint; may_edit boolean;
begin
  for u in select * from t_users loop
    perform set_config('request.jwt.claims', json_build_object('sub', u.id, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', u.id::text, true);
    perform set_config('request.jwt.claim.role', 'authenticated', true);

    foreach tbl in array array['projects','project_members','company_registry','category_company_assignments','llm_configs','prompts','visibility_daily','citations'] loop
      col := case tbl when 'projects' then 'id' else 'project_id' end;
      rule := format('public.is_project_member(%I)', col);
      if tbl in ('company_registry','category_company_assignments','llm_configs') then
        rule := rule || format(' or public.can_edit_project(%I)', col);
      elsif tbl = 'projects' then
        rule := rule || ' or (created_by = auth.uid() and public.current_app_role() = ''admin'')';
      end if;
      -- Expected rows: the original rule, evaluated without row security.
      execute format('select count(*) from public.%I where %I in (select id from t_projects) and (%s)', tbl, col, rule) into expected;
      set local role authenticated;
      execute format('select count(*) from public.%I where %I in (select id from t_projects)', tbl, col) into seen;
      reset role;
      if seen <> expected then
        raise exception '% reading %: saw %, expected %', u.label, tbl, seen, expected;
      end if;
    end loop;

    for p in select id from t_projects loop
      may_edit := public.can_edit_project(p.id);
      foreach tbl in array array['company_registry','category_company_assignments','llm_configs'] loop
        set local role authenticated;
        execute format('update public.%I set project_id = project_id where project_id = $1', tbl) using p.id;
        get diagnostics changed = row_count;
        reset role;
        if (changed > 0) <> may_edit then raise exception '% updating %: % rows, may_edit %', u.label, tbl, changed, may_edit; end if;

        begin
          set local role authenticated;
          execute format('delete from public.%I where project_id = $1', tbl) using p.id;
          get diagnostics changed = row_count;
          -- Undo the delete whatever happened.
          raise exception using errcode = 'P0099', message = changed::text;
        exception when sqlstate 'P0099' then changed := sqlerrm::bigint;
        end;
        reset role;
        if (changed > 0) <> may_edit then raise exception '% deleting %: % rows, may_edit %', u.label, tbl, changed, may_edit; end if;
      end loop;

      begin
        set local role authenticated;
        insert into public.llm_configs(project_id, provider) values (p.id, 'gemini');
        raise exception using errcode = 'P0099', message = '1';
      exception
        when sqlstate 'P0099' then changed := 1;
        when insufficient_privilege then changed := 0;
      end;
      reset role;
      if (changed = 1) <> may_edit then raise exception '% inserting llm_configs: %, may_edit %', u.label, changed, may_edit; end if;
    end loop;
  end loop;
  raise notice 'project access behaviour: ok';
end
$test$;

rollback;
