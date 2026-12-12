-- The AI-visibility "audit report" (site-audit function) was replaced by the website-only
-- Technical Audit Report (technical_audit_reports). Its table is empty and no longer used.
drop table if exists public.audit_reports cascade;
drop function if exists public.audit_reports_guard_update();
