"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Check, Download, Loader2, RotateCcw, Wand2 } from "lucide-react";
import "@/components/report/technical-report.css";
import { startTechnicalAudit, startTechnicalFixes } from "@/components/report/start-technical-audit";
import { TechnicalReportDocument } from "@/components/report/technical-report-document";
import { supabase } from "@/lib/supabase";
import { canEditProject, effectiveStatus } from "@/lib/report-view";
import { TECH_LABELS, TECH_STEP_ORDER } from "@/lib/technical-report-labels";
import type { TechReportRow } from "@/lib/technical-report-types";

const POLL_MS = 3000;

function Progress({ step, language }: { step: string | null; language: "en" | "zh" }) {
  const t = TECH_LABELS[language];
  const current = Math.max(0, TECH_STEP_ORDER.indexOf((step ?? "crawling") as (typeof TECH_STEP_ORDER)[number]));
  return <section className="platform-card mt-6 max-w-xl p-6">
    <h3 className="text-lg font-semibold">Generating the report</h3>
    <p className="mt-1 text-sm text-[var(--muted-foreground)]">Report generation usually takes one to two minutes. You can leave this page and return later to view the result.</p>
    <ol className="mt-5 space-y-3">{TECH_STEP_ORDER.map((key, i) => <li key={key} className="flex items-center gap-3 text-sm">
      {i < current ? <Check size={16} className="text-emerald-700" aria-label="Done" />
        : i === current ? <Loader2 size={16} className="animate-spin text-[var(--primary)]" aria-label="In progress" />
        : <span className="inline-block h-4 w-4 rounded-full border border-[var(--line)]" aria-label="Pending" />}
      <span data-no-translate="true" className={i > current ? "text-[var(--muted-foreground)]" : "font-medium"}>{t.steps[key]}</span>
    </li>)}</ol>
  </section>;
}

export default function TechnicalAuditReportPage() {
  const { projectId, reportId } = useParams<{ projectId: string; reportId: string }>();
  const router = useRouter();
  const [row, setRow] = useState<TechReportRow | null>(null);
  const [company, setCompany] = useState<{ name: string; logoUrl: string | null }>({ name: "", logoUrl: null });
  const [canEdit, setCanEdit] = useState(false);
  const [error, setError] = useState("");
  const [retrying, setRetrying] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const [fixesError, setFixesError] = useState("");
  const fixesStarted = useRef(false);

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase.from("technical_audit_reports").select("*").eq("id", reportId).maybeSingle();
    if (loadError) { setError(loadError.message); return null; }
    if (!data) { setError("This report was not found."); return null; }
    setRow(data as TechReportRow);
    return data as TechReportRow;
  }, [reportId]);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const [project, profile, member] = await Promise.all([
        supabase.from("projects").select("company_name,company_logo_url,created_by").eq("id", projectId).maybeSingle(),
        user ? supabase.from("profiles").select("role").eq("id", user.id).maybeSingle() : Promise.resolve({ data: null }),
        user ? supabase.from("project_members").select("role").eq("project_id", projectId).eq("user_id", user.id).maybeSingle() : Promise.resolve({ data: null }),
      ]);
      if (!alive) return;
      setCompany({ name: project.data?.company_name ?? "", logoUrl: project.data?.company_logo_url ?? null });
      setCanEdit(canEditProject(profile.data?.role, member.data?.role, project.data?.created_by === user?.id));
    })();
    return () => { alive = false; };
  }, [projectId]);

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      const latest = await load();
      if (!alive || !latest) return;
      const status = effectiveStatus(latest);
      const fixesWorking = status === "completed" && (latest.fixes_status === "running" || latest.fixes_status === "pending");
      if (status === "queued" || status === "running" || fixesWorking) timer = setTimeout(tick, POLL_MS);
    };
    void tick();
    return () => { alive = false; if (timer) clearTimeout(timer); };
  }, [load]);

  async function retry() {
    if (!row) return;
    setError(""); setRetrying(true);
    try {
      const id = await startTechnicalAudit(projectId, row.language);
      router.push(`/project/${projectId}/technical-audit/${id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The report could not be started.");
      setRetrying(false);
    }
  }

  const status = row ? effectiveStatus(row) : null;
  const report = row && status === "completed" ? row.report : null;
  const fixesStatus = row?.fixes_status ?? null;
  const fixes = row && fixesStatus === "completed" ? row.fixes : null;
  const fixesWorking = fixesStatus === "running" || fixesStatus === "pending";

  // Drafts the ready-to-use fixes (a second background step). A report waiting for them starts them on its own.
  const requestFixes = useCallback(async () => {
    setFixesError("");
    try {
      await startTechnicalFixes(reportId);
      await load();
      setTimeout(() => { void load(); }, 1500);
    } catch (cause) {
      fixesStarted.current = false;
      setFixesError(cause instanceof Error ? cause.message : "The fixes could not be started. Try again.");
    }
  }, [reportId, load]);

  useEffect(() => {
    if (!report || !canEdit || fixesStatus !== "pending" || fixesStarted.current) return;
    fixesStarted.current = true;
    void requestFixes();
  }, [report, canEdit, fixesStatus, requestFixes]);

  // Asks the server for a download link; it creates and stores the PDF the first time and reuses it afterwards.
  const requestPdf = useCallback(async (): Promise<{ url: string; fileName: string }> => {
    const { data: { session } } = await supabase.auth.getSession();
    const response = await fetch("/api/technical-report-pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token ?? ""}` },
      body: JSON.stringify({ reportId }),
    });
    const payload = await response.json().catch(() => ({})) as { url?: string; fileName?: string; error?: string };
    if (!response.ok || !payload.url) throw new Error(payload.error ?? "The PDF could not be created. Try again.");
    return { url: payload.url, fileName: payload.fileName ?? "report.pdf" };
  }, [reportId]);

  // Make the PDF as soon as the report is ready, so the download button responds at once.
  useEffect(() => {
    if (!report || fixesWorking) return;
    void requestPdf().catch(() => {});
  }, [report, fixesWorking, fixesStatus, requestPdf]);

  async function downloadPdf() {
    setPdfError(""); setPdfBusy(true);
    try {
      const { url, fileName } = await requestPdf();
      const link = document.createElement("a");
      link.href = url; link.download = fileName; link.rel = "noopener";
      document.body.appendChild(link); link.click(); link.remove();
    } catch (cause) {
      setPdfError(cause instanceof Error ? cause.message : "The PDF could not be created. Try again.");
    } finally {
      setPdfBusy(false);
    }
  }

  return <div className="ops-page">
    <div className="report-toolbar flex flex-wrap items-center justify-between gap-3">
      <Link href={`/project/${projectId}/reports?type=technical_audit`} className="platform-btn"><ArrowLeft size={16} /> Back to reports</Link>
      <div className="flex flex-wrap items-center gap-2">
        {report && canEdit && (fixesStatus === null || fixesStatus === "failed") && <button type="button" className="platform-btn" onClick={() => { fixesStarted.current = true; void requestFixes(); }}>
          <Wand2 size={16} /> Generate fixes
        </button>}
        {report && <button type="button" className="platform-btn platform-btn-primary" onClick={() => void downloadPdf()} disabled={pdfBusy || fixesStatus === "running"}>
          {pdfBusy || fixesStatus === "running" ? <><Loader2 size={16} className="animate-spin" /> Preparing PDF…</> : <><Download size={16} /> Download PDF</>}
        </button>}
      </div>
    </div>
    {pdfError && <div role="alert" className="report-toolbar mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{pdfError}</div>}
    {fixesError && <div role="alert" className="report-toolbar mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{fixesError}</div>}
    {report && fixesStatus === "failed" && !fixesError && <div role="alert" className="report-toolbar mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{row?.fixes_error ?? "The fixes could not be generated. Try again."}</div>}
    {report && fixesWorking && <div className="report-toolbar mt-5 flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--card)] px-4 py-3 text-sm text-[var(--muted-foreground)]">
      <Loader2 size={16} className="animate-spin text-[var(--primary)]" /> Preparing the ready-to-use fixes. This takes about a minute, and they will appear in the report when done.
    </div>}
    {error && <div role="alert" className="report-toolbar mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
    {!row && !error && <p className="mt-6 text-sm text-[var(--muted-foreground)]">Loading…</p>}
    {row && (status === "queued" || status === "running") && <Progress step={row.step} language={row.language} />}
    {row && status === "failed" && <section className="platform-card mt-6 max-w-xl p-6">
      <h3 className="text-lg font-semibold">The report could not be generated.</h3>
      <p className="mt-2 text-sm text-[var(--muted-foreground)]">{row.status === "failed" ? (row.error ?? "Something went wrong.") : "The report generation process has stopped making progress. Try generating the report again."}</p>
      {canEdit && <button type="button" onClick={retry} disabled={retrying} className="platform-btn platform-btn-primary mt-4">
        {retrying ? <><Loader2 size={16} className="animate-spin" /> Starting…</> : <><RotateCcw size={16} /> Retry</>}
      </button>}
    </section>}
    {report && <div className="mt-6"><TechnicalReportDocument report={report} logoUrl={company.logoUrl} fixes={fixes} /></div>}
  </div>;
}
