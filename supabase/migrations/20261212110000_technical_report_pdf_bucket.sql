-- Private bucket for generated Technical Audit Report PDFs.
-- Files are stored at <project_id>/<report_id>-v<N>.pdf. Project members can read and add them.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('technical-reports', 'technical-reports', false, 20971520, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 20971520, allowed_mime_types = array['application/pdf'];

create or replace function public.technical_report_path_project(object_name text)
returns uuid
language sql
immutable
set search_path to 'public'
as $function$
  select case when split_part(object_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then split_part(object_name, '/', 1)::uuid end;
$function$;

drop policy if exists "Project members can read technical report PDFs" on storage.objects;
create policy "Project members can read technical report PDFs"
on storage.objects for select to authenticated
using (bucket_id = 'technical-reports' and public.is_project_member(public.technical_report_path_project(name)));

drop policy if exists "Project members can add technical report PDFs" on storage.objects;
create policy "Project members can add technical report PDFs"
on storage.objects for insert to authenticated
with check (bucket_id = 'technical-reports' and public.is_project_member(public.technical_report_path_project(name)));
