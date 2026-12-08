"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { clearRequestCache } from "@/lib/request-cache";
import { usePlatformLanguage } from "@/components/language-provider";

type Job = {
  id: string;
  status: "queued" | "running" | "completed" | "failed";
  requested_at: string;
  started_at: string | null;
  completed_at: string | null;
  error_message: string | null;
  summary: { competitors?: number; units_finalized?: number } | null;
};

function when(value: string | null, language: "en" | "zh") {
  return value ? new Date(value).toLocaleString(language === "zh" ? "zh-CN" : "en-MY") : "N/A";
}

/** Shows whether past results reflect the saved competitor list, and recalculates them on request. */
export function CompetitorRecomputeStatus({ projectId, canRequest, version }: { projectId: string; canRequest: boolean; version: number }) {
  const [job, setJob] = useState<Job | null>(null);
  const [outdated, setOutdated] = useState(false);
  const [changedAt, setChangedAt] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const { language } = usePlatformLanguage();

  const seenCompleted = useRef<string | null | undefined>(undefined);

  const load = useCallback(async () => {
    const columns = "id,status,requested_at,started_at,completed_at,error_message,summary";
    const [{ data: latest }, { data: done }, { data: project }] = await Promise.all([
      supabase.from("competitor_recompute_jobs").select(columns).eq("project_id", projectId).order("requested_at", { ascending: false }).limit(1),
      supabase.from("competitor_recompute_jobs").select("started_at").eq("project_id", projectId).eq("status", "completed").order("started_at", { ascending: false }).limit(1),
      supabase.from("projects").select("competitors_changed_at").eq("id", projectId).single(),
    ]);
    const changed = (project?.competitors_changed_at as string | null | undefined) ?? null;
    const covered = (done?.[0]?.started_at as string | undefined) ?? null;
    // A recalculation finishes on the server, so saved figures are out of date when it does.
    if (seenCompleted.current !== undefined && seenCompleted.current !== covered) clearRequestCache();
    seenCompleted.current = covered;
    setJob((latest?.[0] as Job | undefined) ?? null);
    setChangedAt(changed);
    setOutdated(Boolean(changed && (!covered || Date.parse(changed) > Date.parse(covered))));
  }, [projectId]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => { void load(); }, 10000);
    return () => window.clearInterval(timer);
  }, [load, version]);

  async function request() {
    setBusy(true); setMessage("");
    const { error } = await supabase.rpc("request_competitor_recompute", { p_project_id: projectId });
    if (error) setMessage(error.message); else setMessage("Recalculation queued. It starts within about a minute.");
    setBusy(false);
    void load();
  }

  const active = job?.status === "queued" || job?.status === "running";
  const failed = job?.status === "failed";
  const pending = !active && !failed && outdated;
  return (
    <section className={"mt-6 platform-card p-5 text-sm " + (pending ? "border-amber-400" : "")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">Historical competitor statistics</h3>
          <p className="mt-1 text-[var(--muted-foreground)]">
            Changing the competitor list does not automatically update historical results. After completing your edits, select Recalculate now to refresh visibility, rank and citation statistics for all tracked dates.
          </p>
        </div>
        {canRequest && (
          <button type="button" onClick={() => void request()} disabled={busy || active} className={"inline-flex items-center gap-2 platform-btn disabled:opacity-50 " + (pending ? "platform-btn-primary" : "")}>
            <RefreshCw size={15} className={active ? "animate-spin" : ""} />Recalculate now
          </button>
        )}
      </div>
      <p role="status" className={"mt-3 font-medium " + (failed ? "text-red-700" : active || pending ? "text-amber-700" : "text-emerald-700")}>
        {pending && "The competitor list changed on " + when(changedAt, language) + ". Past results have not been recalculated yet."}
        {!pending && !job && "No recalculation has run for this project yet."}
        {job?.status === "queued" && "Queued on " + when(job.requested_at, language) + ". It will start with the next scheduled run."}
        {job?.status === "running" && "Recalculating since " + when(job.requested_at, language) + "…"}
        {!pending && job?.status === "completed" && "Up to date. Last recalculated on " + when(job.completed_at, language) +
          (job.summary?.competitors != null ? " (" + job.summary.competitors + " competitors, " + (job.summary.units_finalized ?? 0) + " category-days)" : "") + "."}
        {failed && "Last recalculation failed: " + (job?.error_message ?? "unknown error") + ". Use Recalculate now to retry."}
      </p>
      {message && <p className="mt-1 text-[var(--muted-foreground)]">{message}</p>}
    </section>
  );
}
