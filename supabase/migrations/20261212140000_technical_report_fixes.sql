-- Ready-to-use fixes (contradictions, rewrites, JSON-LD, llms.txt) drafted after the main report.
alter table public.technical_audit_reports
  add column if not exists fixes jsonb,
  add column if not exists fixes_status text check (fixes_status in ('pending', 'running', 'completed', 'failed')),
  add column if not exists fixes_error text;
