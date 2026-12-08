"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { FileText, Loader2 } from "lucide-react";
import { startReport } from "@/components/report/start-report";
import { supabase } from "@/lib/supabase";
import { MIN_TRACKING_DATE, malaysiaDateString } from "@/lib/reporting-date";
import { periodFromChoice, type PeriodChoice } from "@/lib/report-data";
import { effectiveStatus, fmtDate, fmtScore, rating, type Tone } from "@/lib/report-view";
import { trackingLocationLabel } from "@/lib/tracking-locations";
import type { ReportStatus } from "@/lib/report-types";

type AuditRow = {
  id: string;
  created_at: string;
  updated_at: string;
  period_label: string | null;
  period_start: string;
  period_end: string;
  status: ReportStatus;
  ai_visibility_score: number | null;
  geo_score: number | null;
  seo_score: number | null;
  error: string | null;
};

const PERIODS: PeriodChoice[] = ["Last 7 Days", "Last 30 Days", "Last 90 Days", "Custom"];
const toneClass: Record<Tone, string> = {
  good: "bg-emerald-50 text-emerald-800 border-emerald-200",
  fair: "bg-amber-50 text-amber-900 border-amber-200",
  poor: "bg-rose-50 text-rose-800 border-rose-200",
};
const statusText: Record<ReportStatus, string> = { queued: "Queued", running: "Generating…", completed: "Ready", failed: "Failed" };

function ScoreChip({ label, score }: { label: string; score: number | null }) {
  const r = rating(score);
  return <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${toneClass[r.tone]}`}>
    {label} <span className="tabular-nums">{fmtScore(score, 0)}</span>
  </span>;
}

/** State for creating and listing Technical Audit reports; shared by the form and the saved list. */
export function useTechnicalAudit(projectId: string, canGenerate: boolean) {
  const [reports, setReports] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [location, setLocation] = useState("");
  const [choice, setChoice] = useState<PeriodChoice>("Last 30 Days");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState(malaysiaDateString());
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const [list, project] = await Promise.all([
      supabase.from("audit_reports")
        .select("id,created_at,updated_at,period_label,period_start,period_end,status,ai_visibility_score,geo_score,seo_score,error")
        .eq("project_id", projectId).order("created_at", { ascending: false }),
      supabase.from("projects").select("tracking_market").eq("id", projectId).maybeSingle(),
    ]);
    if (list.error) setError(list.error.message);
    setReports((list.data ?? []) as AuditRow[]);
    setLocation(project.data?.tracking_market ?? "MY");
    setLoading(false);
  }, [projectId]);

  useEffect(() => { void load(); }, [load]);

  // Keep the list fresh while a report is still being prepared.
  const inProgress = reports.some((report) => {
    const status = effectiveStatus(report);
    return status === "queued" || status === "running";
  });
  useEffect(() => {
    if (!inProgress) return;
    const timer = window.setInterval(() => { void load(); }, 6000);
    return () => window.clearInterval(timer);
  }, [inProgress, load]);

  async function generate() {
    if (!canGenerate) return;
    setError(""); setNotice("");
    try {
      const period = periodFromChoice(choice, customStart, customEnd);
      await startReport(projectId, period, setBusy);
      setNotice("Report started. It appears in Saved Reports below and is ready in a minute or two.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The report could not be started. Try again.");
    } finally {
      setBusy("");
    }
  }

  return { reports, loading, location, choice, setChoice, customStart, setCustomStart, customEnd, setCustomEnd, busy, error, notice, generate, canGenerate };
}
export type TechnicalAudit = ReturnType<typeof useTechnicalAudit>;

/** The period picker and Generate button for a Technical Audit report. */
export function TechnicalAuditControls({ audit }: { audit: TechnicalAudit }) {
  if (!audit.canGenerate) return <div className="mt-5 rounded-xl border border-dashed border-[var(--line)] p-5 text-center text-sm text-[var(--muted-foreground)]">Only project editors can generate Technical Audit reports. Existing reports are listed below.</div>;
  return <div className="mt-5 border-t border-[var(--line)] pt-4">
    <p className="text-xs text-[var(--muted-foreground)]">Each report combines the project’s tracking results with a new audit of the company website and selected competitors. Generation usually takes one to two minutes, and you can leave this page while it runs.</p>
    <div className="mt-4 flex flex-wrap items-end gap-4">
      <div>
        <span className="ops-filter-label">Period</span>
        <div className="mt-2 flex flex-wrap gap-2">
          {PERIODS.map((value) => <button key={value} type="button" onClick={() => audit.setChoice(value)} className={`ops-filter-btn ${audit.choice === value ? "is-active" : ""}`}>{value}</button>)}
        </div>
      </div>
      {audit.choice === "Custom" && <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor="audit-start">Start date</label>
        <input id="audit-start" type="date" value={audit.customStart} min={MIN_TRACKING_DATE} max={audit.customEnd} onChange={(e) => audit.setCustomStart(e.target.value)} className="platform-input max-w-[180px] text-xs" />
        <span className="text-xs font-semibold text-[var(--muted-foreground)]">to</span>
        <label className="sr-only" htmlFor="audit-end">End date</label>
        <input id="audit-end" type="date" value={audit.customEnd} min={audit.customStart || MIN_TRACKING_DATE} onChange={(e) => audit.setCustomEnd(e.target.value)} className="platform-input max-w-[180px] text-xs" />
      </div>}
      <div>
        <span className="ops-filter-label">Location</span>
        <p className="mt-2 text-sm font-medium">{audit.location ? trackingLocationLabel(audit.location) : "—"}</p>
      </div>
      <button type="button" onClick={() => void audit.generate()} disabled={Boolean(audit.busy)} className="platform-btn platform-btn-primary ml-auto">
        {audit.busy ? <><Loader2 size={16} className="animate-spin" /> {audit.busy}</> : <><FileText size={16} /> Generate report</>}
      </button>
    </div>
  </div>;
}

/** Saved Technical Audit reports. Opening one shows the finished report. */
export function TechnicalAuditSaved({ audit, projectId }: { audit: TechnicalAudit; projectId: string }) {
  const { reports, loading } = audit;
  return <section className="mt-8 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 sm:p-5">
    <div className="mb-4 flex items-center justify-between"><h2 className="font-bold">Saved Reports</h2><span className="text-xs text-[var(--muted-foreground)]">{reports.length} saved</span></div>
    {loading ? <p className="text-sm text-[var(--muted-foreground)]">Loading…</p>
      : !reports.length ? <p className="text-sm text-[var(--muted-foreground)]">No Technical Audit reports yet.{audit.canGenerate ? " Generate the first one above." : ""}</p>
      : <div className="overflow-x-auto"><table className="platform-table min-w-[760px]">
        <thead><tr><th className="text-left">Created</th><th className="text-left">Period</th><th className="text-left">Scores</th><th className="text-left">Status</th><th /></tr></thead>
        <tbody>{reports.map((report) => {
          const status = effectiveStatus(report);
          return <tr key={report.id}>
            <td>{fmtDate(report.created_at)}</td>
            <td>{report.period_label ?? "Custom"}<div className="text-xs text-[var(--muted-foreground)]">{fmtDate(report.period_start)} – {fmtDate(report.period_end)}</div></td>
            <td>{status === "completed"
              ? <div className="flex flex-wrap gap-1.5"><ScoreChip label="AI visibility" score={report.ai_visibility_score} /><ScoreChip label="GEO" score={report.geo_score} /><ScoreChip label="SEO" score={report.seo_score} /></div>
              : <span className="text-xs text-[var(--muted-foreground)]">—</span>}</td>
            <td className={status === "failed" ? "text-rose-700" : ""}>{statusText[status]}</td>
            <td className="text-right"><Link href={`/project/${projectId}/old-reports/${report.id}`} className="platform-btn">Open</Link></td>
          </tr>;
        })}</tbody>
      </table></div>}
  </section>;
}
