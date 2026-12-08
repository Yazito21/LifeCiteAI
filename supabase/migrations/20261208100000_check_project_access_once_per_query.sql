-- Row access checks ran is_project_member(project_id) once for every row read
-- (about 0.14 ms per row). The helpers below return the caller's project ids once
-- per query. Who can see or change which row is unchanged.

create or replace function public.my_member_project_ids()
returns setof uuid
language sql stable security definer set search_path = public
as $$ select pm.project_id from public.project_members pm where pm.user_id = auth.uid() $$;

-- Same rule as can_edit_project(), superadmin aside.
create or replace function public.my_editable_project_ids()
returns setof uuid
language sql stable security definer set search_path = public
as $$
  select pm.project_id from public.project_members pm
  where pm.user_id = auth.uid() and pm.role in ('admin', 'superadmin')
  union
  select p.id from public.projects p
  where p.created_by = auth.uid() and public.current_app_role() = 'admin'
$$;

revoke all on function public.my_member_project_ids() from public, anon;
revoke all on function public.my_editable_project_ids() from public, anon;
grant execute on function public.my_member_project_ids() to authenticated;
grant execute on function public.my_editable_project_ids() to authenticated;

do $migration$
declare
  r record;
begin
  -- Tables whose read access is "project member".
  for r in
    select * from (values
      ('ai_responses', 'ai responses readable by project members'),
      ('audit_reports', 'audit reports visible to members'),
      ('category_company_observations', 'category company observations visible to members'),
      ('citations', 'citations visible to members'),
      ('client_reports', 'client reports visible to project members'),
      ('competitor_recompute_jobs', 'members read recompute jobs'),
      ('competitors', 'competitors visible to members'),
      ('direct_competitor_observations', 'direct competitor observations visible to members'),
      ('direct_competitors', 'direct competitors visible to members'),
      ('project_data_notes', 'data notes visible to project members'),
      ('project_members', 'members visible to project users'),
      ('prompts', 'prompts visible to members'),
      ('response_company_evidence', 'response company evidence visible to members'),
      ('visibility_daily', 'analytics visible to members')
    ) as t(table_name, policy_name)
  loop
    if to_regclass('public.' || r.table_name) is not null and exists (
      select 1 from pg_policies where schemaname = 'public' and tablename = r.table_name and policyname = r.policy_name
    ) then
      execute format(
        'alter policy %I on public.%I using ((select public.is_superadmin()) or project_id in (select public.my_member_project_ids()))',
        r.policy_name, r.table_name);
    end if;
  end loop;

  -- Tables that also had an "editable by admins" policy for ALL commands. That
  -- policy applied to reads too, so reads are the union of both rules, and the
  -- edit rule now covers writes only.
  for r in
    select * from (values
      ('category_company_assignments', 'category assignments visible to members', 'category assignments editable by admins'),
      ('company_registry', 'company registry visible to members', 'company registry editable by admins'),
      ('llm_configs', 'llm configs visible to members', 'llm configs editable by admins')
    ) as t(table_name, read_policy, edit_policy)
  loop
    execute format(
      'alter policy %I on public.%I using ((select public.is_superadmin()) or project_id in (select public.my_member_project_ids()) or project_id in (select public.my_editable_project_ids()))',
      r.read_policy, r.table_name);
    execute format('drop policy %I on public.%I', r.edit_policy, r.table_name);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.can_edit_project(project_id))',
      r.edit_policy || ' (insert)', r.table_name);
    execute format('create policy %I on public.%I for update to authenticated using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id))',
      r.edit_policy || ' (update)', r.table_name);
    execute format('create policy %I on public.%I for delete to authenticated using (public.can_edit_project(project_id))',
      r.edit_policy || ' (delete)', r.table_name);
  end loop;
end
$migration$;

alter policy "projects visible to members" on public.projects using (
  (select public.is_superadmin())
  or id in (select public.my_member_project_ids())
  or (created_by = (select auth.uid()) and (select public.current_app_role()) = 'admin'::public.app_role)
);
