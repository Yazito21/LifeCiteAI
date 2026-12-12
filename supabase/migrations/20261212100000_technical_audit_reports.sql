-- Technical Audit Reports: website-only GEO audits (no AI visibility data), in English or Chinese.
-- Rows are written by the technical-audit Edge Function (service role). Project members can read them.

create table if not exists public.technical_audit_reports (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  requested_by uuid references auth.users(id) on delete set null,
  language text not null check (language in ('en', 'zh')),
  website text,
  status text not null default 'queued' check (status in ('queued', 'running', 'completed', 'failed')),
  step text,
  report jsonb,
  geo_score numeric,
  ai_cost_usd numeric(12, 6),
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists technical_audit_reports_project_created_idx
  on public.technical_audit_reports (project_id, created_at desc);

-- One report in progress per project.
create unique index if not exists technical_audit_reports_one_running_idx
  on public.technical_audit_reports (project_id) where status in ('queued', 'running');

alter table public.technical_audit_reports enable row level security;

drop policy if exists "technical audit reports visible to members" on public.technical_audit_reports;
create policy "technical audit reports visible to members" on public.technical_audit_reports
  for select to authenticated
  using (public.is_project_member(project_id));

grant select on public.technical_audit_reports to authenticated;
grant all on public.technical_audit_reports to service_role;

create or replace function public.technical_audit_reports_touch()
returns trigger
language plpgsql
set search_path to 'public'
as $function$
begin
  new.updated_at := now();
  return new;
end;
$function$;

drop trigger if exists technical_audit_reports_touch on public.technical_audit_reports;
create trigger technical_audit_reports_touch
  before update on public.technical_audit_reports
  for each row execute function public.technical_audit_reports_touch();
