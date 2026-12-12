import { supabase } from "@/lib/supabase";
import type { TechLang } from "@/lib/technical-report-types";

/** Asks the technical-audit function to build a website-only report in the chosen language. Returns the report id. */
export async function startTechnicalAudit(projectId: string, language: TechLang): Promise<string> {
  const { data, error } = await supabase.functions.invoke("technical-audit", { body: { action: "start", project_id: projectId, language } });
  if (error) {
    const context = (error as { context?: Response }).context;
    let payload: { message?: string } | undefined;
    try { payload = await context?.json(); } catch { payload = undefined; }
    throw new Error(payload?.message ?? (context?.status === 403 ? "Only admins can generate reports." : "The report could not be started. Try again."));
  }
  const reportId = (data as { report_id?: string } | null)?.report_id;
  if (!reportId) throw new Error("The report could not be started. Try again.");
  return reportId;
}

/** Asks the technical-audit function to draft the ready-to-use fixes for a finished report. */
export async function startTechnicalFixes(reportId: string): Promise<void> {
  const { error } = await supabase.functions.invoke("technical-audit", { body: { action: "fixes", report_id: reportId } });
  if (!error) return;
  const context = (error as { context?: Response }).context;
  // 409 means another request already started them, which is fine.
  if (context?.status === 409) return;
  let payload: { message?: string } | undefined;
  try { payload = await context?.json(); } catch { payload = undefined; }
  throw new Error(payload?.message ?? "The fixes could not be started. Try again.");
}
