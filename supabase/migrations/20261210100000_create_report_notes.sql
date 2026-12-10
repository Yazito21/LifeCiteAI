-- Report Notes: a short running conversation of notes kept on each project's Reports page.
-- Every project member can read and add notes; people edit and delete their own, and a superadmin can remove any.
create table if not exists public.report_notes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 120),
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists report_notes_project_created_idx on public.report_notes (project_id, created_at);

alter table public.report_notes enable row level security;

drop policy if exists "report notes visible to project members" on public.report_notes;
create policy "report notes visible to project members"
  on public.report_notes for select to authenticated
  using ((select public.is_superadmin()) or project_id in (select public.my_member_project_ids()));

drop policy if exists "report notes added by project members" on public.report_notes;
create policy "report notes added by project members"
  on public.report_notes for insert to authenticated
  with check (author_id = (select auth.uid()) and ((select public.is_superadmin()) or project_id in (select public.my_member_project_ids())));

drop policy if exists "report notes edited by their author" on public.report_notes;
create policy "report notes edited by their author"
  on public.report_notes for update to authenticated
  using (author_id = (select auth.uid()))
  with check (author_id = (select auth.uid()) and ((select public.is_superadmin()) or project_id in (select public.my_member_project_ids())));

drop policy if exists "report notes deleted by their author or a superadmin" on public.report_notes;
create policy "report notes deleted by their author or a superadmin"
  on public.report_notes for delete to authenticated
  using (author_id = (select auth.uid()) or (select public.is_superadmin()));

grant select, insert, update, delete on public.report_notes to authenticated;
grant all on public.report_notes to service_role;

-- Only a change to the text counts as an edit.
create or replace function public.report_notes_touch_updated_at()
returns trigger
language plpgsql
set search_path to 'public'
as $function$
begin
  if new.body is distinct from old.body then new.updated_at := now(); else new.updated_at := old.updated_at; end if;
  return new;
end;
$function$;

drop trigger if exists report_notes_touch_updated_at on public.report_notes;
create trigger report_notes_touch_updated_at
  before update on public.report_notes
  for each row execute function public.report_notes_touch_updated_at();
