import { createClient } from "@supabase/supabase-js";
import { buildHtml, renderPdf } from "@/lib/technical-report-pdf";
import { TECH_LABELS, techDate } from "@/lib/technical-report-labels";
import { reportDay } from "@/lib/technical-report-geo-labels";
import type { TechFixes, TechReport } from "@/lib/technical-report-types";

export const runtime = "nodejs";
export const maxDuration = 60;

const BUCKET = "technical-reports";
// Bump when the report design changes, so older cached PDFs are not served.
// A report with ready-to-use fixes is a different document, so it is stored under the next number.
const PDF_VERSION = 3;
const PDF_VERSION_WITH_FIXES = 4;
const SIGNED_URL_SECONDS = 120;

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

const safeName = (text: string) => text.replace(/[^\p{L}\p{N} ._-]/gu, "").trim().replace(/\s+/g, "-").slice(0, 60) || "Report";

/** Returns a short-lived download link for the report's PDF, making and storing the PDF first if it does not exist yet. */
export async function POST(req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return json({ error: "Sign in to download this report." }, 401);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return json({ error: "The platform is not configured." }, 500);

  let reportId = "";
  try {
    reportId = String(((await req.json()) as { reportId?: unknown }).reportId ?? "");
  } catch { /* handled below */ }
  if (!/^[0-9a-f-]{36}$/i.test(reportId)) return json({ error: "Missing report." }, 400);

  // Everything below runs as the signed-in user, so database and storage permissions apply to them.
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: row, error } = await supabase.from("technical_audit_reports")
    .select("id,project_id,language,status,report,fixes,fixes_status,created_at").eq("id", reportId).maybeSingle();
  if (error || !row) return json({ error: "This report was not found." }, 404);
  if (row.status !== "completed" || !row.report) return json({ error: "The report is not ready yet." }, 409);
  if (row.fixes_status === "running") return json({ error: "The fixes are still being prepared. Try again in a minute." }, 409);
  const report = row.report as TechReport;
  const fixes = row.fixes_status === "completed" ? (row.fixes as TechFixes | null) : null;

  const objectPath = `${row.project_id}/${row.id}-v${fixes ? PDF_VERSION_WITH_FIXES : PDF_VERSION}.pdf`;
  const fileName = `GEO-Technical-Audit-${safeName(report.company)}-${reportDay(report.generatedAt)}${report.language === "zh" ? "-ZH" : ""}.pdf`;
  const sign = () => supabase.storage.from(BUCKET).createSignedUrl(objectPath, SIGNED_URL_SECONDS, { download: fileName });

  const existing = await sign();
  if (existing.data?.signedUrl) return json({ url: existing.data.signedUrl, fileName, cached: true });

  try {
    const [project] = await Promise.all([supabase.from("projects").select("company_logo_url").eq("id", row.project_id).maybeSingle()]);
    const origin = new URL(req.url).origin;
    const t = TECH_LABELS[report.language];
    const html = await buildHtml(report, project.data?.company_logo_url ?? null, origin, fixes);
    const pdf = await renderPdf(html, `${report.company} · GEO Technical Audit Report · ${reportDay(report.generatedAt)}`);
    const upload = await supabase.storage.from(BUCKET).upload(objectPath, pdf, { contentType: "application/pdf", upsert: false });
    // A second request may have stored the same file a moment earlier; that is fine.
    if (upload.error && !/exists|duplicate/i.test(upload.error.message)) throw new Error(upload.error.message);
    const signed = await sign();
    if (!signed.data?.signedUrl) throw new Error(signed.error?.message ?? "The PDF could not be shared.");
    return json({ url: signed.data.signedUrl, fileName, cached: false });
  } catch (cause) {
    console.error("TECHNICAL_REPORT_PDF_FAILED", cause);
    return json({ error: "The PDF could not be created. Try again." }, 500);
  }
}
