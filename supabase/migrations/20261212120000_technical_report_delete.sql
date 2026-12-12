-- Let project editors delete a Technical Audit report and its stored PDF.
-- The app removes the PDF files from the technical-reports bucket first, then the row.

drop policy if exists "technical audit reports deletable by editors" on public.technical_audit_reports;
create policy "technical audit reports deletable by editors" on public.technical_audit_reports
  for delete to authenticated
  using (public.can_edit_project(project_id));

grant delete on public.technical_audit_reports to authenticated;

drop policy if exists "Project editors can delete technical report PDFs" on storage.objects;
create policy "Project editors can delete technical report PDFs"
on storage.objects for delete to authenticated
using (bucket_id = 'technical-reports' and public.can_edit_project(public.technical_report_path_project(name)));
