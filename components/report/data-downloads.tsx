"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Download, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { ReportNotes } from "@/components/report/report-notes";
import { DOWNLOAD_ENGINES, DOWNLOAD_FILES, type DownloadFileId } from "@/lib/download-options";
import { MIN_TRACKING_DATE, malaysiaDateString, reportingDateRange, REPORTING_PERIODS } from "@/lib/reporting-date";

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

/** Excel and raw-response downloads for creating a report outside the platform. */
export function DataDownloads({ projectId }: { projectId: string }) {
  const [allCategories, setAllCategories] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [engines, setEngines] = useState<string[]>(["chatgpt"]);
  const [files, setFiles] = useState<DownloadFileId[]>(DOWNLOAD_FILES.map((file) => file.id));
  const [period, setPeriod] = useState("Last 7 Days");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState(malaysiaDateString());
  const [busy, setBusy] = useState<"" | "excel" | "raw">("");
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const { start, end } = useMemo(() => reportingDateRange(period, customStart, customEnd), [period, customStart, customEnd]);

  useEffect(() => {
    let alive = true;
    void supabase.from("projects").select("categories").eq("id", projectId).single().then(({ data }) => {
      if (!alive) return;
      const list = ((data?.categories ?? []) as string[]).filter((category) => category && category !== "Overall");
      setAllCategories(list);
      setCategories(list);
    });
    return () => { alive = false; };
  }, [projectId]);

  function validate() {
    if (!start || !end || start > end) return "Select a valid date range.";
    if (!categories.length) return "Select at least one category.";
    if (!engines.length) return "Select at least one AI answer engine.";
    return "";
  }

  async function downloadExcel() {
    const problem = files.length ? validate() : "Select at least one Excel file to download.";
    if (problem) { setError(problem); setDone(""); return; }
    setBusy("excel"); setError(""); setDone(""); setProgress("Preparing…");
    try {
      const { buildDataDownload } = await import("@/lib/data-downloads");
      const { blob, filename, count } = await buildDataDownload(supabase, {
        projectId, period, start, end, categories: allCategories.filter((c) => categories.includes(c)), engines, files, onProgress: setProgress,
      });
      saveBlob(blob, filename);
      setDone(count === 1 ? "Downloaded " + filename + "." : "Downloaded " + filename + " with " + count + " Excel files.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The download could not be prepared.");
    } finally {
      setBusy(""); setProgress("");
    }
  }

  async function downloadRaw() {
    const problem = validate();
    if (problem) { setError(problem); setDone(""); return; }
    setBusy("raw"); setError(""); setDone(""); setProgress("Preparing raw responses…");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Your session has expired. Please sign in again.");
      const { data: project, error: projectError } = await supabase.from("projects").select("tracking_market").eq("id", projectId).single();
      if (projectError) throw new Error(projectError.message);
      // Loaded on demand so the compression library is not part of the initial Reports bundle.
      const { buildRawExport } = await import("@/lib/raw-export");
      const { blob, filename, total } = await buildRawExport(supabase, {
        projectId, trackingLocation: project?.tracking_market ?? "MY", startDate: start, endDate: end, engines,
        categories: categories.length === allCategories.length ? undefined : categories,
        onProgress: (read, count) => setProgress("Preparing raw responses: " + read.toLocaleString("en-US") + " / " + count.toLocaleString("en-US") + " read"),
      });
      saveBlob(blob, filename);
      setDone("Downloaded " + total.toLocaleString("en-US") + " raw responses for " + start + " to " + end + ".");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The raw responses could not be prepared.");
    } finally {
      setBusy(""); setProgress("");
    }
  }

  const label = files.length > 1 ? "Download " + files.length + " Excel files (zip)" : "Download Excel";
  return <section className="mt-6 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 sm:p-5" aria-labelledby="data-downloads-title">
    <div>
      <p className="page-eyebrow">Data Downloads</p>
      <h2 id="data-downloads-title" className="mt-1 text-xl font-semibold tracking-tight">Download data for your own report</h2>
      <p className="mt-1 max-w-4xl text-sm text-[var(--muted-foreground)]">Choose the reporting period, categories and AI answer engines, then pick the Excel files you need. Several files download together in one zip folder. Raw responses are downloaded separately.</p>
    </div>

    <div className="ops-filter-panel mt-4">
      <div className="ops-filter-row is-equal">
        <span className="ops-filter-label">Period</span>
        {REPORTING_PERIODS.map((value) => <button key={value} type="button" onClick={() => setPeriod(value)} className={"ops-filter-btn " + (period === value ? "is-active" : "")}>{value}</button>)}
        {period === "Custom" && <>
          <label className="sr-only" htmlFor="download-start">Start date</label>
          <input id="download-start" type="date" value={customStart} min={MIN_TRACKING_DATE} max={customEnd} onChange={(e) => setCustomStart(e.target.value)} className="platform-input max-w-[180px] text-xs" />
          <span className="text-xs font-semibold text-[var(--muted-foreground)]">to</span>
          <label className="sr-only" htmlFor="download-end">End date</label>
          <input id="download-end" type="date" value={customEnd} min={customStart || MIN_TRACKING_DATE} onChange={(e) => setCustomEnd(e.target.value)} className="platform-input max-w-[180px] text-xs" />
        </>}
      </div>
      <div className="ops-filter-row">
        <span className="ops-filter-label">Categories</span>
        {allCategories.length ? allCategories.map((category) => <button key={category} type="button" onClick={() => setCategories((v) => toggle(v, category))} className={"ops-filter-pill " + (categories.includes(category) ? "is-active" : "")}>{category}</button>)
          : <span className="text-xs text-[var(--muted-foreground)]">No categories configured.</span>}
      </div>
      <div className="ops-filter-row is-equal">
        <span className="ops-filter-label">Engines</span>
        {DOWNLOAD_ENGINES.map((engine) => <button key={engine.id} type="button" onClick={() => setEngines((v) => toggle(v, engine.id))} className={"ops-filter-pill " + (engines.includes(engine.id) ? "is-active" : "")}>{engine.label}</button>)}
      </div>
    </div>

    <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="rounded-xl border border-[var(--line)] p-4">
        <div className="flex items-center gap-2"><FileSpreadsheet size={17} className="text-[var(--primary)]" aria-hidden="true" /><h3 className="font-semibold">Excel files</h3></div>
        <p className="mt-1 text-xs text-[var(--muted-foreground)]">The same workbooks the pages produce, now in one place.</p>
        <ul className="mt-3 space-y-2">
          {DOWNLOAD_FILES.map((file) => {
            const on = files.includes(file.id);
            return <li key={file.id}>
              <button type="button" role="checkbox" aria-checked={on} onClick={() => setFiles((v) => toggle(v, file.id))} className={"flex w-full items-start gap-3 rounded-xl border p-3 text-left transition " + (on ? "border-[var(--primary)] bg-[var(--accent)]" : "border-[var(--line)] hover:bg-[var(--accent)]")}>
                <span className={"mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border " + (on ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]" : "border-[var(--line)] bg-[var(--card)]")}>{on && <Check size={13} aria-hidden="true" />}</span>
                <span><span className="block text-sm font-semibold">{file.label}</span><span className="block text-xs text-[var(--muted-foreground)]">{file.description}</span></span>
              </button>
            </li>;
          })}
        </ul>
        <button type="button" onClick={() => void downloadExcel()} disabled={Boolean(busy) || !files.length} className="platform-btn platform-btn-primary mt-4 disabled:opacity-50">
          {busy === "excel" ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} {busy === "excel" ? "Preparing…" : label}
        </button>
      </div>

      <div className="relative">
        <div className="flex flex-col gap-3 lg:absolute lg:inset-0">
          <div className="flex flex-col justify-center gap-3 rounded-xl border border-[var(--line)] p-4 sm:flex-row sm:items-center sm:justify-between lg:flex-[1_1_0] lg:min-h-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2"><FileText size={17} className="text-[var(--primary)]" aria-hidden="true" /><h3 className="font-semibold">Raw responses</h3></div>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">Every collected answer with its prompt, category, engine and cited sources, for the filters above.</p>
            </div>
            <button type="button" onClick={() => void downloadRaw()} disabled={Boolean(busy)} className="platform-btn shrink-0 disabled:opacity-50">
              {busy === "raw" ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} {busy === "raw" ? "Preparing…" : "Download raw responses"}
            </button>
          </div>
          <ReportNotes projectId={projectId} />
        </div>
      </div>
    </div>

    <p className="mt-4 text-xs text-[var(--muted-foreground)]">The Dashboard workbook ranks its cards for the selected period and engines, like the Dashboard's Period Average view; its daily trends combine all engines. Leaderboards use the same direct competitors as the Leaderboards page.</p>
    <div aria-live="polite">
      {busy && progress && <p className="mt-3 text-sm text-[var(--muted-foreground)]">{progress}</p>}
      {error && <div role="alert" className="sample-error mt-3 rounded-xl p-3 text-sm">{error}</div>}
      {done && !busy && <div className="platform-notice-success mt-3 rounded-xl p-3 text-sm">{done}</div>}
    </div>
  </section>;
}
