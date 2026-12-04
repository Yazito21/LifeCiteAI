-- Caveats about tracked figures for a date range. Reports whose period overlaps the range print them.
create table if not exists public.project_data_notes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  note text not null check (btrim(note) <> '' and char_length(note) <= 600),
  created_at timestamptz not null default now()
);
create index if not exists project_data_notes_project_idx on public.project_data_notes (project_id, start_date);

alter table public.project_data_notes enable row level security;
revoke all on table public.project_data_notes from public, anon, authenticated;
grant select on table public.project_data_notes to authenticated;
grant all on table public.project_data_notes to service_role;

drop policy if exists "data notes visible to project members" on public.project_data_notes;
create policy "data notes visible to project members" on public.project_data_notes
  for select to authenticated using (public.is_project_member(project_id));
