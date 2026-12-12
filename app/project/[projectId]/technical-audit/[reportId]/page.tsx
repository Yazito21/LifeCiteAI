"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Check, Download, Loader2, RotateCcw } from "lucide-react";
import { startTechnicalAudit } from "@/components/report/start-technical-audit";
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
      if (status === "queued" || status === "running") timer = setTimeout(tick, POLL_MS);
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

  return <div className="ops-page">
    <div className="report-toolbar flex flex-wrap items-center justify-between gap-3">
      <Link href={`/project/${projectId}/reports?type=technical_audit`} className="platform-btn"><ArrowLeft size={16} /> Back to reports</Link>
      {report && <button type="button" className="platform-btn platform-btn-primary" onClick={() => window.print()}><Download size={16} /> Download PDF</button>}
    </div>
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
    {report && <div className="mt-6"><TechnicalReportDocument report={report} logoUrl={company.logoUrl} /></div>}
  </div>;
}
