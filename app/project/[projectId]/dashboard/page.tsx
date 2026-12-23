"use client";

import { useEffect, useMemo, useState } from "react";
import { providers } from "@/lib/llm-providers";
import { CalendarDays, ExternalLink, RefreshCw, Play } from "lucide-react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { trackingErrorHint } from "@/lib/tracking-errors";
import { MetricChart } from "@/components/metric-chart";
import { supabase } from "@/lib/supabase";
import { clearRequestCache } from "@/lib/request-cache";
import { MIN_TRACKING_DATE, malaysiaDateString, shiftDateString, reportingDateRange, REPORTING_PERIODS } from "@/lib/reporting-date";
import { chartSeries, latestSnapshots, rankDisplay, type DailyMetric } from "@/lib/rank-snapshot";
import { loadOwnStandings, type OwnStanding } from "@/lib/leaderboard";
import { MetricInfo } from "@/components/metric-info";

type Metric = DailyMetric;
type AggregatedCitation = { url: string; page_name: string | null; company_name: string | null; frequency: number };

const periods = REPORTING_PERIODS;
const ENGINES: Array<[string, string]> = [["chatgpt", "ChatGPT"], ["gemini", "Gemini"], ["perplexity", "Perplexity"], ["claude", "Claude"], ["deepseek", "DeepSeek"], ["doubao", "Doubao"], ["kimi", "Kimi"], ["qwen", "Qwen"]];

/** Up arrow = improvement (green), down arrow = decline (red). Rank change is in positions, score change in percentage points. */
function ChangeBadge({ value, decimals = 0, suffix = "" }: { value: number | null; decimals?: number; suffix?: string }) {
  if (value === null) return null;
  const size = Number(Math.abs(value).toFixed(decimals));
  if (size === 0) return <span className="text-xs font-semibold text-[var(--muted-foreground)]">No change</span>;
  return <span className={"inline-flex items-center gap-0.5 text-sm font-semibold " + (value > 0 ? "text-[var(--primary)]" : "text-[var(--danger)]")}>{value > 0 ? "↑" : "↓"} {size.toFixed(decimals)}{suffix}</span>;
}
function dateStart(period: string, customStart: string, customEnd = "") { return reportingDateRange(period, customStart, customEnd).start; }



export default function DashboardPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [trackingLocation, setTrackingLocation] = useState("MY");
  const [projectName, setProjectName] = useState("Project");
  const [citationsByCategory, setCitationsByCategory] = useState<Record<string, AggregatedCitation[]>>({});
  const [categories, setCategories] = useState<string[]>([]);
  const [period, setPeriod] = useState("Last 7 Days");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState(malaysiaDateString());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tracking, setTracking] = useState(false);
  const [canRunTracking, setCanRunTracking] = useState(false);
  const [isSuperadmin, setIsSuperadmin] = useState(false);
  const [trackingMessage, setTrackingMessage] = useState("");
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [resumableBatch, setResumableBatch] = useState<any | null>(null);
  const [engine, setEngine] = useState("chatgpt");
  // The rank cards are ranked like the Leaderboards page, for the engines chosen here (ChatGPT by default).
  // "period": ranked over the whole period like the Leaderboards (default). "latest": the stored rank of the latest tracked day.
  const [rankMode, setRankMode] = useState<"period" | "latest">("period");
  const [rankEngines, setRankEngines] = useState<string[]>(["chatgpt"]);
  // Latest Rank: all engines = the stored latest-day rank; a subset re-ranks the latest tracked day for those engines only.
  const [latestEngines, setLatestEngines] = useState<string[]>(ENGINES.map(([id]) => id));
  const [companyDomains, setCompanyDomains] = useState<string[]>([]);
  const [standings, setStandings] = useState<Map<string, OwnStanding>>(new Map());
  const [standingsLoading, setStandingsLoading] = useState(true);
  const [dataTick, setDataTick] = useState(0);

  async function load() {
    setLoading(true); setError("");
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("company_name,company_domains,categories,tracking_market")
      .eq("id", projectId)
      .single();
    const location = project?.tracking_market ?? "MY";
    const dataLocation = location;
    setTrackingLocation(location);
    setProjectName(project?.company_name || "Project");
    setCompanyDomains(Array.isArray(project?.company_domains) ? project.company_domains.filter((value: unknown): value is string => typeof value === "string") : []);
    const categoryList: string[] = Array.isArray(project?.categories)
      ? project.categories.filter((category: unknown): category is string => typeof category === "string")
      : [];
    setCategories(categoryList);
    const start = dateStart(period, customStart, customEnd);
    const end = period === "Custom" ? customEnd : malaysiaDateString();
    const chartQuery = supabase.from("visibility_daily")
      .select("metric_date,category,visibility_score,visibility_rank,rank_population_count,rank_population_status")
      .eq("project_id", projectId).eq("llm_provider", "Overall").eq("tracking_location", dataLocation)
      .gte("metric_date", start).lte("metric_date", end).order("metric_date");

    // Aggregate citations in Postgres, using the same RPC and company-related filter as the Citations page.
    // Fetching raw citation rows can silently truncate at the API row limit, leaving later categories blank.
    const citationQueries = Promise.all(
      categoryList.filter((category) => category !== "Overall").map(async (category) => {
        const { data, error } = await supabase.rpc("get_cumulative_citations", {
          p_project_id: projectId,
          p_start_date: start,
          p_end_date: end,
          p_category: category,
          p_engines: [],
          p_company_related_only: true,
          p_tracking_location: dataLocation,
        }).range(0, 4); // only the five most cited pages are shown
        return { category, data, error };
      })
    );
    const [{ data: chartRows, error: metricsError }, citationResults] = await Promise.all([chartQuery, citationQueries]);
    const citations: Record<string, AggregatedCitation[]> = {};
    for (const result of citationResults) {
      if (result.error) {
        setError(result.error.message || "Unable to load cited pages for " + result.category + ".");
      } else {
        citations[result.category] = ((result.data ?? []) as AggregatedCitation[]).slice(0, 5);
      }
    }

    const firstError = projectError || metricsError;
    if (firstError) setError(firstError.message || "Unable to load dashboard data.");
    setMetrics(chartRows ?? []); setCitationsByCategory(citations);
    // Rank and population size are persisted together by the tracking pipeline
    // for this exact reporting scope; the UI does not reconstruct either value.
    setLoading(false);
    setDataTick((tick) => tick + 1);
  }

  function openCategoryPicker() {
    setSelectedCategories(categories.filter((category) => category !== "Overall"));
    setShowCategoryPicker(true);
    setError("");
    setTrackingMessage("");
  }

  async function runTracking() {
    const requestedCategories = [...selectedCategories];
    if (!requestedCategories.length && !resumableBatch) {
      setError("Select at least one category to run tracking.");
      return;
    }
    setTracking(true); setShowCategoryPicker(false); setTrackingMessage(""); setError("");
    const outcomes: Array<{ category: string; status: string; completed: number; total: number; message?: string }> = [];
    let batchId: string | undefined = resumableBatch?.id;
    // A resumed batch keeps the engine it started with.
    const batchEngine: string = resumableBatch?.provider ?? engine;
    try {
      if (!batchId) {
        const { data: authData } = await supabase.auth.getUser();
        const { data: batch, error: batchError } = await supabase.from("tracking_batches").insert({
          project_id: projectId, requested_by: authData.user?.id, status: "running",
          category_order: requestedCategories, provider: batchEngine, started_at: new Date().toISOString(),
        }).select("*").single();
        if (batchError || !batch) throw new Error(batchError?.message || "Unable to create tracking batch.");
        batchId = batch.id;
        const { error: insertCategoriesError } = await supabase.from("tracking_batch_categories").insert(requestedCategories.map((category, ordinal) => ({
          batch_id: batchId, category, ordinal, status: "queued",
        })));
        if (insertCategoriesError) {
          await supabase.from("tracking_batches").update({status:"failed",last_error:insertCategoriesError.message,completed_at:new Date().toISOString()}).eq("id",batchId);
          throw new Error(insertCategoriesError.message);
        }
      }
      const { data: batchCategories, error: readCategoriesError } = await supabase.from("tracking_batch_categories")
        .select("*").eq("batch_id", batchId).order("ordinal");
      if (readCategoriesError || !batchCategories?.length) throw new Error(readCategoriesError?.message || "No saved batch categories found.");
      const orderedCategories = batchCategories as Array<{id:string;category:string;status:string;tracking_run_id:string|null;ordinal:number}>;
      await supabase.from("tracking_batches").update({
        status:"running",last_error:null,completed_at:null,updated_at:new Date().toISOString(),
      }).eq("id",batchId);
      for (const item of orderedCategories) {
        const category = item.category;
        if (item.status === "completed") {
          outcomes.push({category,status:"completed",completed:0,total:0});
          continue;
        }
        await supabase.from("tracking_batch_categories").update({
          status:"running",attempt_count:undefined,started_at:new Date().toISOString(),last_error:null,updated_at:new Date().toISOString(),
        }).eq("id",item.id);
        setTrackingMessage("Tracking category " + (outcomes.length + 1) + " of " + orderedCategories.length + ": " + category + "…");
        const { data, error } = await supabase.functions.invoke("visibility-tracking", {
          body: {
            mode: "persistent",
            project_id: projectId,
            providers: [batchEngine],
            category,
            ...(!isSuperadmin && batchId ? { tracking_batch_id: batchId } : {}),
          },
        });
        if (error) {
          let message = error.message;
          let failedRunId = data?.run_id ?? null;
          if (error.context instanceof Response) {
            try {
              const body = await error.context.clone().json();
              message = body?.message || body?.error || message;
              failedRunId = body?.run_id ?? failedRunId;
            } catch { /* use SDK message */ }
          }
          await supabase.from("tracking_batch_categories").update({status:"failed",tracking_run_id:failedRunId,last_error:message,updated_at:new Date().toISOString()}).eq("id",item.id);
          await supabase.from("tracking_batches").update({status:"failed",last_error:message,updated_at:new Date().toISOString()}).eq("id",batchId);
          throw new Error(category + ": " + message);
        }
        if (data?.error) {
          const message = String(data.message || data.error);
          await supabase.from("tracking_batch_categories").update({status:"failed",tracking_run_id:data?.run_id ?? null,last_error:message,updated_at:new Date().toISOString()}).eq("id",item.id);
          await supabase.from("tracking_batches").update({status:"failed",last_error:message,updated_at:new Date().toISOString()}).eq("id",batchId);
          throw new Error(category + ": " + message);
        }
        const successful = data.status === "completed" && Number(data.failed_prompts ?? 0) === 0 &&
          Number(data.classification_failures?.length ?? 0) === 0;
        if (!successful) {
          await supabase.from("tracking_batch_categories").update({status:"failed",tracking_run_id:data.run_id ?? null,last_error:data.message || "Category did not complete successfully.",updated_at:new Date().toISOString()}).eq("id",item.id);
          await supabase.from("tracking_batches").update({status:"failed",last_error:data.message || "Category did not complete successfully.",updated_at:new Date().toISOString()}).eq("id",batchId);
          outcomes.push({
            category,
            status: String(data.status ?? "partial"),
            completed: Number(data.completed_prompts ?? 0),
            total: Number(data.total_prompts ?? 0),
            message: data.message || "Category did not complete successfully.",
          });
          throw new Error(category + " finished with status " + data.status + ". Remaining categories were not started to avoid masking an incomplete run.");
        }
        await supabase.from("tracking_batch_categories").update({
          status:"completed",tracking_run_id:data.run_id ?? null,completed_at:new Date().toISOString(),last_error:null,updated_at:new Date().toISOString(),
        }).eq("id",item.id);
        outcomes.push({
          category,
          status: "completed",
          completed: Number(data.completed_prompts ?? 0),
          total: Number(data.total_prompts ?? 0),
        });
      }
      await supabase.from("tracking_batches").update({status:"completed",completed_at:new Date().toISOString(),last_error:null,updated_at:new Date().toISOString()}).eq("id",batchId);
      setResumableBatch(null);
      setTrackingMessage("Tracking completed successfully for " + outcomes.length + " category(s): " +
        outcomes.map((item) => item.category + (item.total ? " (" + item.completed + "/" + item.total + " prompts)" : " (already completed)")).join("; ") + ".");
      await load();
    } catch (e) {
      const summary = outcomes.length
        ? " Completed: " + outcomes.map((item) => item.category).join(", ") + "."
        : "";
      setError((e instanceof Error ? e.message : String(e)) + summary);
      if (batchId) {
        const { data: savedBatch } = await supabase.from("tracking_batches").select("*").eq("id",batchId).maybeSingle();
        if (savedBatch) setResumableBatch(savedBatch);
      }
      await load();
    } finally {
      setTracking(false);
    }
  }

  async function findResumableBatch() {
    const { data } = await supabase.from("tracking_batches").select("*").eq("project_id",projectId)
      .in("status",["queued","running","failed"]).order("created_at",{ascending:false}).limit(1);
    setResumableBatch(data?.[0] ?? null);
  }

  useEffect(() => {
    let alive = true;
    async function loadPermissions() {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) return;
      const [{ data: profile }, { data: member }] = await Promise.all([
        supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
        supabase.from("project_members").select("role").eq("project_id", projectId).eq("user_id", user.id).maybeSingle(),
      ]);
      if (alive) {
        setIsSuperadmin(profile?.role === "superadmin");
        setCanRunTracking(
          profile?.role === "superadmin" || profile?.role === "admin" ||
          member?.role === "superadmin" || member?.role === "admin"
        );
      }
    }
    void loadPermissions();
    return () => { alive = false; };
  }, [projectId]);

  useEffect(() => { void load(); void findResumableBatch(); }, [projectId, period, customStart, customEnd]);

  // Period and previous period, built exactly as the Leaderboards page builds them.
  const standingRanges = useMemo(() => {
    const start = dateStart(period, customStart, customEnd);
    const end = period === "Custom" ? customEnd : malaysiaDateString();
    let previous: { start: string; end: string } | null = null;
    if (period !== "All Time" && start && end && end >= start) {
      const days = Math.round((Date.parse(end + "T00:00:00Z") - Date.parse(start + "T00:00:00Z")) / 86400000) + 1;
      const previousEnd = shiftDateString(start, -1);
      previous = { start: shiftDateString(previousEnd, -days + 1), end: previousEnd };
    }
    return { current: { start, end }, previous };
  }, [period, customStart, customEnd]);

  const cardCategories = useMemo(() => ["Overall", ...categories.filter((category) => category !== "Overall")], [categories]);
  const chartDateRange = useMemo(() => {
    const trackedDates = metrics.map((row) => row.metric_date).sort();
    const firstTrackedDate = trackedDates[0];
    const requestedStart = period === "All Time" ? (firstTrackedDate ?? dateStart(period, customStart)) : dateStart(period, customStart);
    return {
      start: firstTrackedDate && firstTrackedDate > requestedStart ? firstTrackedDate : requestedStart,
      end: period === "Custom" ? customEnd : malaysiaDateString(),
    };
  }, [period, customStart, customEnd, metrics]);
  // The charts plot the stored daily rows (see lib/rank-snapshot.ts); the cards are ranked for the whole period.

  const latestSubset = rankMode === "latest" && latestEngines.length > 0 && latestEngines.length < ENGINES.length;
  const trackedBounds = useMemo(() => {
    const dates = metrics.map((row) => row.metric_date).sort();
    return { first: dates[0] ?? null, last: dates[dates.length - 1] ?? null };
  }, [metrics]);
  const latestByCategory = useMemo(() => latestSnapshots(metrics, cardCategories), [metrics, cardCategories]);

  // Re-rank whenever the data reloads (period change, Refresh, finished tracking) or the engines change.
  useEffect(() => {
    const usePeriod = rankMode === "period";
    if ((!usePeriod && !latestSubset) || !categories.length || (!usePeriod && (!trackedBounds.first || !trackedBounds.last))) { setStandings(new Map()); setStandingsLoading(false); return; }
    let cancelled = false;
    setStandingsLoading(true);
    void loadOwnStandings(supabase, {
      projectId, categories: cardCategories.map((category) => category === "Overall" ? "Overall" : category), engines: usePeriod ? rankEngines : latestEngines,
      range: usePeriod ? standingRanges.current : { start: trackedBounds.last!, end: trackedBounds.last! },
      previousRange: usePeriod ? standingRanges.previous : (trackedBounds.first !== trackedBounds.last ? { start: trackedBounds.first!, end: trackedBounds.first! } : null), location: trackingLocation,
      companyName: projectName, companyDomains,
    }).then((result) => { if (!cancelled) { setStandings(result); setStandingsLoading(false); } })
      .catch((cause) => { if (!cancelled) { setStandings(new Map()); setStandingsLoading(false); setError(cause instanceof Error ? cause.message : "Unable to rank the company for the selected filters."); } });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataTick, rankEngines, latestEngines, rankMode, trackedBounds.first, trackedBounds.last]);

  function chart(category: string, key: "visibility_score" | "visibility_rank") {
    return chartSeries(metrics, category, key);
  }

  return (
    <>
      <div className="ops-page space-y-8">
        <section className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div className="min-w-[min(100%,18rem)] flex-1">
            <p className="page-eyebrow">Project Overview</p>
            <h2 className="page-title mt-1">Dashboard</h2>
            <p className="page-description mt-2">This page brings together the main results of your AI visibility tracking. Select a reporting period to review the latest visibility score and rank for each category, along with daily trends and the pages most frequently cited from your website. Use Run Tracking to collect new results, or Refresh to reload the displayed data. To download this data as Excel files or raw responses, go to the Reports page.</p>
          </div>
          <div className="dash-actions">
            <button type="button" onClick={() => { clearRequestCache(); void load(); }} disabled={tracking || loading} className="dash-action"><RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh</button>
            {canRunTracking && <button type="button" onClick={openCategoryPicker} disabled={tracking || categories.filter((category) => category !== "Overall").length === 0} className="dash-action dash-action-run">{tracking ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />}{tracking ? "Tracking…" : "Run Tracking"}</button>}
          </div>
        </section>


        <section className="ops-filter-panel">
          <div className="ops-filter-row is-equal">
            <span className="ops-filter-label">Period</span>
            {periods.map((item) => <button key={item} onClick={() => setPeriod(item)} className={"ops-filter-btn " + (period === item ? "is-active" : "")}>{item}</button>)}
            {period === "Custom" && <><label className="sr-only" htmlFor="dashboard-start">Start date</label><input id="dashboard-start" type="date" value={customStart} min={MIN_TRACKING_DATE} max={customEnd} onChange={(event) => setCustomStart(event.target.value)} className="platform-input max-w-[180px] text-xs" /><span className="text-xs font-semibold text-[var(--muted-foreground)]">to</span><label className="sr-only" htmlFor="dashboard-end">End date</label><input id="dashboard-end" type="date" value={customEnd} min={customStart || MIN_TRACKING_DATE} onChange={(event) => setCustomEnd(event.target.value)} className="platform-input max-w-[180px] text-xs" /></>}
          </div>
          <div className="ops-filter-row is-equal"><span className="ops-filter-label">Rank</span>{([["period", "Period Average"], ["latest", "Latest Rank"]] as const).map(([id, label]) => <button key={id} type="button" onClick={() => setRankMode(id)} aria-pressed={rankMode === id} className={"ops-filter-btn " + (rankMode === id ? "is-active" : "")}>{label}</button>)}</div>
          <div className="ops-filter-row is-equal"><span className="ops-filter-label">Engines</span>{ENGINES.map(([id, label]) => { const list = rankMode === "period" ? rankEngines : latestEngines; const setList = rankMode === "period" ? setRankEngines : setLatestEngines; return <button key={id} type="button" onClick={() => setList((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])} className={"ops-filter-pill " + (list.includes(id) ? "is-active" : "")}>{label}</button>; })}</div>
        </section>

        {showCategoryPicker && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="presentation">
          <div role="dialog" aria-modal="true" aria-labelledby="category-picker-title" className="w-full max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="page-eyebrow">{isSuperadmin ? "Tracking / Superadmin rerun" : "Tracking"}</p>
                <h3 id="category-picker-title" className="mt-1 text-xl font-semibold tracking-tight">Select categories to run</h3>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">Categories are processed sequentially. A category starts only after the previous category has completed successfully.</p>
              </div>
              <button type="button" onClick={() => setShowCategoryPicker(false)} className="platform-btn" aria-label="Close category picker">Close</button>
            </div>
            <label className="mt-5 block text-xs font-semibold">AI answer engine
              <select value={engine} onChange={(event) => setEngine(event.target.value)} className="platform-input mt-1 w-full text-sm">
                {providers.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
              <span className="mt-1 block text-xs font-normal text-[var(--muted-foreground)]">Each run collects results from one engine. Its API key must be set in Settings, and a ChatGPT key is also needed to read the companies named in each answer.</span>
            </label>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <p className="text-sm font-semibold">{selectedCategories.length} of {categories.filter((category) => category !== "Overall").length} selected</p>
              <div className="flex gap-2">
                <button type="button" className="platform-btn" onClick={() => setSelectedCategories(categories.filter((category) => category !== "Overall"))}>Select all</button>
                <button type="button" className="platform-btn" onClick={() => setSelectedCategories([])}>Clear</button>
              </div>
            </div>
            <div className="mt-3 max-h-72 space-y-1 overflow-y-auto">
              {categories.filter((category) => category !== "Overall").map((category) => <label key={category} className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-3 text-sm hover:bg-[var(--soft)]">
                <input type="checkbox" checked={selectedCategories.includes(category)} onChange={(event) => setSelectedCategories((current) => event.target.checked ? [...current, category] : current.filter((value) => value !== category))} className="h-4 w-4 accent-[var(--primary)]" />
                <span className="font-medium">{category}</span>
              </label>)}
              {!categories.filter((category) => category !== "Overall").length && <p className="px-3 py-6 text-sm text-[var(--muted-foreground)]">No categories are configured for this project.</p>}
            </div>
            <div className="mt-5 flex justify-end gap-2 border-t border-[var(--border)] pt-4">
              <button type="button" className="platform-btn" onClick={() => setShowCategoryPicker(false)}>Cancel</button>
              <button type="button" className="platform-btn platform-btn-primary disabled:opacity-50" disabled={!selectedCategories.length || tracking} onClick={() => void runTracking()}>
                <Play size={14} /> Run {selectedCategories.length || ""} {selectedCategories.length === 1 ? "Category" : "Categories"}
              </button>
            </div>
          </div>
        </div>}

        {resumableBatch && canRunTracking && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <div><p className="font-semibold">An interrupted tracking batch can be resumed.</p><p className="mt-1">Categories that have already completed will be skipped. The remaining categories will continue in their saved order.</p>
            {resumableBatch.last_error && <p className="mt-2 break-words text-xs"><span className="font-semibold">Last error:</span> {String(resumableBatch.last_error)}</p>}
            {(() => { const hint = trackingErrorHint(resumableBatch.last_error); return hint ? <p className="mt-1 font-semibold">{hint.en}{hint.settings && <> <Link href={"/project/" + projectId + "/settings"} className="underline">Open Settings</Link></>}</p> : null; })()}
          </div>
          <button type="button" className="platform-btn platform-btn-primary" disabled={tracking} onClick={() => {
            setSelectedCategories([]);
            setTracking(true);
            setShowCategoryPicker(false);
            void (async () => {
              const { data: rows } = await supabase.from("tracking_batch_categories").select("category").eq("batch_id",resumableBatch.id).order("ordinal");
              setSelectedCategories((rows ?? []).map((row: {category:string}) => row.category));
              // runTracking reads the saved batch directly; state update is deferred, so use the saved batch state.
              await runTracking();
            })();
          }}><Play size={14} /> Resume batch</button>
        </div>}
        {trackingMessage && <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{trackingMessage}</div>}
        {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {!loading && metrics.length === 0 && <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <p className="font-semibold">No results are available for the selected period and tracking location.</p>
          <p className="mt-1">Run tracking for the selected location to collect results for this reporting period.</p>
        </div>}


        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><p className="page-eyebrow">{rankMode === "period" ? "Period Performance" : "Latest Performance"}</p><h3 className="mt-1 text-xl font-semibold tracking-tight">Visibility Rank</h3>{rankMode === "period" ? <p className="mt-1 text-sm text-[var(--muted-foreground)]">Each card ranks the company against its registered direct competitors for the selected period, category and AI answer engines, using the same method as the Leaderboards page. The arrow shows the change from the previous period of the same length. Rank 1 represents the highest position, and an upward arrow indicates an improvement. The Overall card combines results across all categories.</p> : <p className="mt-1 text-sm text-[var(--muted-foreground)]">{latestSubset ? "Each card ranks the company against its registered direct competitors on the latest tracked day, using only the selected AI answer engines, and shows the change since the first tracked day in the selected period. Rank 1 represents the highest position. An upward arrow indicates an improvement. The Overall card combines results across all categories." : "Each card shows the latest visibility rank and score for a category, together with the change since the first tracked day in the selected period. Rank 1 represents the highest position. An upward arrow indicates an improvement. The Overall card combines results across all categories."}</p>}</div>
          </div>
          {trackingMessage && <div className="mb-3 rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm text-[var(--green)]">{trackingMessage}</div>}
          {rankMode === "latest" && !latestSubset && !loading && cardCategories.some((category) => rankDisplay(latestByCategory.get(category)).note) && <div className="mb-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">Some ranks may not have a verified population because they come from older runs without verified tracking history, or because no eligible competitor observations are available. The displayed rank matches the value shown in the charts; a population is not inferred when it cannot be verified.</div>}
          {(loading || ((rankMode === "period" || latestSubset) && standingsLoading)) ? <div className="flex gap-4 overflow-hidden pb-1">{cardCategories.map((category) => <div key={category} className="h-40 min-w-[235px] flex-1 animate-pulse rounded-2xl bg-[var(--card)]" />)}</div> :
            <div className="flex gap-4 overflow-x-auto pb-2">
              {cardCategories.map((category) => {
                const standing = standings.get(category);
                const snapshot = latestByCategory.get(category); const display = rankDisplay(snapshot);
                const latest = rankMode === "latest" && !latestSubset;
                const latestRerank = latestSubset;
                const rankText = latest ? display.text : standing?.rank != null ? standing.rank + "/" + standing.population : "N/A";
                const rankChange = latest ? (snapshot?.rankChange ?? null) : standing?.rank != null && standing.previousRank != null ? standing.previousRank - standing.rank : null;
                const scoreValue = latest ? (snapshot?.visibility_score ?? null) : (standing?.score ?? null);
                const scoreChange = latest ? (snapshot?.scoreChange ?? null) : standing?.score != null && standing.previousScore != null ? standing.score - standing.previousScore : null;
                const prevRank = latest ? (snapshot?.startRank ?? null) : (standing?.previousRank ?? null);
                const prevScore = latest ? (snapshot?.startScore ?? null) : (standing?.previousScore ?? null);
                const previousLabel = latestRerank ? (trackedBounds.first && trackedBounds.first !== trackedBounds.last ? "on " + trackedBounds.first : null) : standingRanges.previous ? standingRanges.previous.start + " to " + standingRanges.previous.end : null;
                const prevRankNote = latest ? (snapshot?.startRankDate ? "on " + snapshot.startRankDate + (snapshot.startRank !== null && !snapshot.startRankVerified ? " (population unverified)" : "") : null) : (prevRank != null ? previousLabel : null);
                const prevScoreNote = latest ? (snapshot?.startScoreDate ? "on " + snapshot.startScoreDate : null) : (prevScore != null ? previousLabel : null);
                const overall = category === "Overall";
                const label = "text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--muted-foreground)]";
                const fromText = (range: string | null) => range ? <p className="mt-0.5 text-[10px] text-[var(--muted-foreground)]">{range}</p> : null;
                return <article key={category} className={"platform-card min-w-[235px] flex-1 p-5 " + (overall ? "platform-card-overall" : "")}>
                  <div className="flex items-center justify-between gap-3"><span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">{category}</span><span className={"rounded-full px-2.5 py-1 text-[10px] font-bold " + (overall ? "platform-overall-pill" : "bg-[var(--soft)] text-[var(--primary)]")}>{latestRerank ? (trackedBounds.last ?? "No data") : latest ? (snapshot?.metric_date ?? "No data") : period === "Custom" ? standingRanges.current.start + " to " + standingRanges.current.end : period}</span></div>
                  <div className="mt-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
                    <div><p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">Rank<MetricInfo metric="visibility_rank" /></p><div className="mt-1 flex flex-wrap items-baseline gap-x-2"><p className={"text-4xl font-semibold tracking-tight " + (overall ? "platform-overall-value" : "")}>{rankText}</p><ChangeBadge value={rankChange} /></div>{latest && display.note && <p className="mt-1 text-[10px] font-medium text-amber-700">{display.note}</p>}</div>
                    <div className="text-right"><p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">Score<MetricInfo metric="visibility_score" /></p><div className="mt-1 flex flex-wrap items-baseline justify-end gap-x-2"><p className={"text-lg font-semibold " + (overall ? "platform-overall-value" : "")}>{scoreValue != null ? scoreValue.toFixed(1) + "%" : "N/A"}</p><ChangeBadge value={scoreChange} decimals={1} suffix="%" /></div></div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[color-mix(in_srgb,var(--border)_35%,transparent)] pt-3">
                    <div><p className={label}>Previous Rank</p><p className="mt-1 text-sm font-semibold">{prevRank ?? "N/A"}</p>{fromText(prevRankNote)}</div>
                    <div><p className={label}>Previous Score</p><p className="mt-1 text-sm font-semibold">{prevScore != null ? prevScore.toFixed(1) + "%" : "N/A"}</p>{fromText(prevScoreNote)}</div>
                  </div>
                </article>;
              })}
            </div>}
        </section>

        <section className="space-y-4">
          <div><p className="page-eyebrow">Performance</p><h3 className="mt-1 text-xl font-semibold tracking-tight">Daily Trends</h3><p className="mt-1 text-sm text-[var(--muted-foreground)]">The charts show each category’s daily visibility score and rank. The score appears on the left axis and rank on the right. Hover over a data point to see its exact value. A date without a point indicates that no tracking result was recorded. The charts plot each day’s stored result across all engines, so they can differ from the period ranks shown in the cards above.</p></div>
          <div className="space-y-5">
            {cardCategories.map((category) => <div key={category} className="grid min-w-0 gap-5 xl:grid-cols-2"><MetricChart data={chart(category, "visibility_score")} title={category + " Daily Visibility Score"} description="The charts show the company’s daily visibility score for each category. A higher score means the company appeared in a larger share of valid AI responses. Dates are shown along the horizontal axis and the score is shown as a percentage." format="percent" dateRange={chartDateRange} tone={category === "Overall" ? "overall" : "default"} /><MetricChart data={chart(category, "visibility_rank")} title={category + " Daily Visibility Rank"} description="The charts show the company’s daily position relative to competitors. Rank 1 is the highest position. The rank axis is arranged so that better positions appear higher on the chart." invert dateRange={chartDateRange} tone={category === "Overall" ? "overall" : "default"} /></div>)}
          </div>
        </section>

        <section className="space-y-5">
          <div><p className="page-eyebrow">Citations</p><h3 className="mt-1 text-xl font-semibold tracking-tight">Top Cited Company Pages</h3><p className="mt-1 text-sm text-[var(--muted-foreground)]">These are pages from your website that AI answer engines cited most often during the selected period, grouped by category. Use this information to identify which pages are most frequently used as sources in AI-generated answers.</p></div>
          {cardCategories.filter((category) => category !== "Overall").map((category) => {
            const rows = citationsByCategory[category] ?? [];
            return <div key={category} className="platform-card p-5 sm:p-6">
              <div className="flex items-center gap-2"><span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--soft)] text-[var(--primary)]"><CalendarDays size={16} /></span><h4 className="text-base font-semibold">{category}</h4></div>
              <div className="mt-4 overflow-x-auto"><table className="platform-table min-w-[760px]"><thead><tr><th>No.</th><th>Page</th><th>Page Name</th><th>Company Name</th><th>Citation Occurrences<MetricInfo metric="citation_occurrences" /></th></tr></thead><tbody>
                {rows.map((row, index) => <tr key={row.url}><td>{index + 1}</td><td className="max-w-[380px]"><a href={row.url} target="_blank" rel="noreferrer" className="inline-flex max-w-[360px] items-center gap-1 truncate font-semibold text-[var(--green)] hover:underline">{row.url}<ExternalLink size={13} /></a></td><td>{row.page_name || "N/A"}</td><td>{row.company_name || "N/A"}</td><td className="font-semibold">{row.frequency}</td></tr>)}
                {!rows.length && <tr><td colSpan={5} className="py-8 text-center text-sm text-[var(--muted-foreground)]">No citations recorded for this category and period.</td></tr>}
              </tbody></table></div>
            </div>;
          })}
        </section>
      </div>
    </>
  );
}