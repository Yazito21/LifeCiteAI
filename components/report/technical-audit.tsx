"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { FileText, Loader2 } from "lucide-react";
import { startTechnicalAudit } from "@/components/report/start-technical-audit";
import { usePlatformLanguage } from "@/components/language-provider";
import { supabase } from "@/lib/supabase";
import { effectiveStatus, fmtDate, fmtScore, rating, type Tone } from "@/lib/report-view";
import type { ReportStatus } from "@/lib/report-types";
import type { TechLang } from "@/lib/technical-report-types";

type TechRow = { id: string; created_at: string; updated_at: string; language: TechLang; status: ReportStatus; geo_score: number | null; error: string | null };
type EarlierRow = { id: string; created_at: string; period_label: string | null; period_start: string; period_end: string; status: ReportStatus; geo_score: number | null; updated_at: string };

const toneClass: Record<Tone, string> = {
  good: "bg-emerald-50 text-emerald-800 border-emerald-200",
  fair: "bg-amber-50 text-amber-900 border-amber-200",
  poor: "bg-rose-50 text-rose-800 border-rose-200",
};
const statusText: Record<ReportStatus, string> = { queued: "Queued", running: "Generating…", completed: "Ready", failed: "Failed" };
const LANGUAGE_NAME: Record<TechLang, string> = { en: "English", zh: "中文" };

function ScoreChip({ label, score }: { label: string; score: number | null }) {
  const r = rating(score);
  return <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${toneClass[r.tone]}`}>
    {label} <span className="tabular-nums">{fmtScore(score, 0)}</span>
  </span>;
}

/** State for creating and listing Technical Audit reports; shared by the form and the saved list. */
export function useTechnicalAudit(projectId: string, canGenerate: boolean) {
  const { language: platformLanguage } = usePlatformLanguage();
  const [pickedLanguage, setPickedLanguage] = useState<TechLang | null>(null);
  // Until the user picks a language here, the report follows the platform's language toggle.
  const language: TechLang = pickedLanguage ?? (platformLanguage === "zh" ? "zh" : "en");
  const [reports, setReports] = useState<TechRow[]>([]);
  const [earlier, setEarlier] = useState<EarlierRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const [list, old] = await Promise.all([
      supabase.from("technical_audit_reports").select("id,created_at,updated_at,language,status,geo_score,error").eq("project_id", projectId).order("created_at", { ascending: false }),
      supabase.from("audit_reports").select("id,created_at,updated_at,period_label,period_start,period_end,status,geo_score").eq("project_id", projectId).order("created_at", { ascending: false }),
    ]);
    if (list.error) setError(list.error.message);
    setReports((list.data ?? []) as TechRow[]);
    setEarlier((old.data ?? []) as EarlierRow[]);
    setLoading(false);
  }, [projectId]);

  useEffect(() => { void load(); }, [load]);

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
    setError(""); setNotice(""); setBusy(true);
    try {
      await startTechnicalAudit(projectId, language);
      setNotice("Report started. It appears in Saved Reports below and is ready in a minute or two.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The report could not be started. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return { reports, earlier, loading, language, setLanguage: setPickedLanguage, busy, error, notice, generate, canGenerate };
}
export type TechnicalAudit = ReturnType<typeof useTechnicalAudit>;

/** The language choice and Generate button for a Technical Audit report. */
export function TechnicalAuditControls({ audit }: { audit: TechnicalAudit }) {
  if (!audit.canGenerate) return <div className="mt-5 rounded-xl border border-dashed border-[var(--line)] p-5 text-center text-sm text-[var(--muted-foreground)]">Only project editors can generate Technical Audit reports. Existing reports are listed below.</div>;
  return <div className="mt-5 border-t border-[var(--line)] pt-4">
    <p className="text-xs text-[var(--muted-foreground)]">The report audits the company website only and contains no AI visibility tracking data. Generation usually takes one to two minutes, and you can leave this page while it runs.</p>
    <div className="mt-4 flex flex-wrap items-end gap-4">
      <div>
        <span className="ops-filter-label">Report language</span>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Report language">
          {(["en", "zh"] as TechLang[]).map((value) => <button key={value} type="button" aria-pressed={audit.language === value} onClick={() => audit.setLanguage(value)} className={`ops-filter-btn ${audit.language === value ? "is-active" : ""}`} data-no-translate="true">{LANGUAGE_NAME[value]}</button>)}
        </div>
      </div>
      <button type="button" onClick={() => void audit.generate()} disabled={audit.busy} className="platform-btn platform-btn-primary ml-auto">
        {audit.busy ? <><Loader2 size={16} className="animate-spin" /> Starting the audit…</> : <><FileText size={16} /> Generate report</>}
      </button>
    </div>
  </div>;
}

/** Saved Technical Audit reports. Opening one shows the finished report. */
export function TechnicalAuditSaved({ audit, projectId }: { audit: TechnicalAudit; projectId: string }) {
  const { reports, earlier, loading } = audit;
  return <>
    <section className="mt-8 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between"><h2 className="font-bold">Saved Reports</h2><span className="text-xs text-[var(--muted-foreground)]">{reports.length} saved</span></div>
      {loading ? <p className="text-sm text-[var(--muted-foreground)]">Loading…</p>
        : !reports.length ? <p className="text-sm text-[var(--muted-foreground)]">No Technical Audit reports yet.{audit.canGenerate ? " Generate the first one above." : ""}</p>
        : <div className="overflow-x-auto"><table className="platform-table min-w-[640px]">
          <thead><tr><th className="text-left">Created</th><th className="text-left">Language</th><th className="text-left">GEO score</th><th className="text-left">Status</th><th /></tr></thead>
          <tbody>{reports.map((report) => {
            const status = effectiveStatus(report);
            return <tr key={report.id}>
              <td>{fmtDate(report.created_at)}</td>
              <td data-no-translate="true">{LANGUAGE_NAME[report.language]}</td>
              <td>{status === "completed" ? <ScoreChip label="GEO" score={report.geo_score} /> : <span className="text-xs text-[var(--muted-foreground)]">—</span>}</td>
              <td className={status === "failed" ? "text-rose-700" : ""}>{statusText[status]}</td>
              <td className="text-right"><Link href={`/project/${projectId}/technical-audit/${report.id}`} className="platform-btn">Open</Link></td>
            </tr>;
          })}</tbody>
        </table></div>}
    </section>
    {earlier.length > 0 && <section className="mt-6 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 sm:p-5">
      <div className="mb-2 flex items-center justify-between"><h2 className="font-bold">Earlier reports</h2><span className="text-xs text-[var(--muted-foreground)]">{earlier.length} saved</span></div>
      <p className="mb-3 text-xs text-[var(--muted-foreground)]">Reports made before the website-only format. They include AI visibility data and stay available to open.</p>
      <div className="overflow-x-auto"><table className="platform-table min-w-[640px]">
        <thead><tr><th className="text-left">Created</th><th className="text-left">Period</th><th className="text-left">Status</th><th /></tr></thead>
        <tbody>{earlier.map((report) => {
          const status = effectiveStatus(report);
          return <tr key={report.id}>
            <td>{fmtDate(report.created_at)}</td>
            <td>{report.period_label ?? "Custom"}<div className="text-xs text-[var(--muted-foreground)]">{fmtDate(report.period_start)} – {fmtDate(report.period_end)}</div></td>
            <td className={status === "failed" ? "text-rose-700" : ""}>{statusText[status]}</td>
            <td className="text-right"><Link href={`/project/${projectId}/old-reports/${report.id}`} className="platform-btn">Open</Link></td>
          </tr>;
        })}</tbody>
      </table></div>
    </section>}
  </>;
}
