// Loads the data behind the Dashboard, Analytics, Citations and Leaderboards pages for one set of filters
// (period, categories, answer engines) and turns it into Excel workbooks, zipped when there are several.
// The queries mirror the ones those pages run, so a workbook matches what the page would show.
import { zipSync } from "fflate";
import type { SupabaseClient } from "@supabase/supabase-js";
import { companyDisplayName } from "./company-display.ts";
import {
  comparisonRows, loadCompetitorRegistry, loadOwnStandings, loadPeriodScope, rankPeriod, rootWebsite, type DateRange,
} from "./leaderboard.ts";
import { safeFileName } from "./excel-report.ts";
import type { DailyMetric } from "./rank-snapshot.ts";
import {
  buildAnalyticsReport, buildCitationsReport, buildDashboardReport, buildLeaderboardReport,
  type AnalyticsRow, type CitationPageRow, type DashboardCitation, type LeaderboardRow, type ReportContext,
} from "./page-reports.ts";
import { shiftDateString } from "./reporting-date.ts";
import { trackingLocationLabel } from "./tracking-locations.ts";

import { DOWNLOAD_ENGINES, DOWNLOAD_FILES, type DownloadFileId } from "./download-options.ts";
export { DOWNLOAD_ENGINES, DOWNLOAD_FILES };
export type { DownloadFileId };

export type DataDownloadRequest = {
  projectId: string;
  period: string;
  start: string;
  end: string;
  /** Real categories only (never "Overall"). */
  categories: string[];
  engines: string[];
  files: DownloadFileId[];
  onProgress?: (message: string) => void;
};

type Project = { company_name: string; categories: string[]; tracking_market: string; company_domains: string[] };
const PAGE = 1000;

function fail(what: string, error: { message: string } | null): never {
  throw new Error("Unable to load " + what + (error ? ": " + error.message : "."));
}

/** Reads every row of a query, a page at a time, so nothing is cut off at the API row limit. */
async function readAll<T>(what: string, page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const all: T[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await page(offset, offset + PAGE - 1);
    if (error) fail(what, error);
    const rows = (data ?? []) as T[];
    all.push(...rows);
    if (rows.length < PAGE) break;
  }
  return all;
}

/* ------------------------------------------------------------------ Dashboard */

async function dashboardWorkbook(client: SupabaseClient, req: DataDownloadRequest, project: Project, ctx: ReportContext) {
  const cards = ["Overall", ...req.categories];
  const metrics = await readAll<DailyMetric>("the dashboard results", (from, to) => client.from("visibility_daily")
    .select("metric_date,category,visibility_score,visibility_rank,rank_population_count,rank_population_status")
    .eq("project_id", req.projectId).eq("llm_provider", "Overall").eq("tracking_location", project.tracking_market)
    .in("category", cards).gte("metric_date", req.start).lte("metric_date", req.end)
    .order("metric_date").order("category").range(from, to));
  const citationsByCategory: Record<string, DashboardCitation[]> = {};
  await Promise.all(req.categories.map(async (category) => {
    const { data, error } = await client.rpc("get_cumulative_citations", {
      p_project_id: req.projectId, p_start_date: req.start, p_end_date: req.end, p_category: category,
      p_engines: [], p_company_related_only: true, p_tracking_location: project.tracking_market,
    }).range(0, 4);
    if (error) fail("cited pages for " + category, error);
    citationsByCategory[category] = ((data ?? []) as DashboardCitation[]).slice(0, 5);
  }));
  const previousRange = previousRangeFor(req.period, req.start, req.end);
  req.onProgress?.("Ranking the dashboard categories…");
  const standings = await loadOwnStandings(client, {
    projectId: req.projectId, categories: cards, engines: req.engines, range: { start: req.start, end: req.end }, previousRange,
    location: project.tracking_market, companyName: project.company_name, companyDomains: project.company_domains,
  });
  const engineLabel = DOWNLOAD_ENGINES.filter((e) => req.engines.includes(e.id)).map((e) => e.label).join(", ");
  return buildDashboardReport({ ...ctx, categories: cards, metrics, citationsByCategory, standings, previousRange, engineLabel });
}

/* ------------------------------------------------------------------ Analytics */

async function analyticsWorkbook(client: SupabaseClient, req: DataDownloadRequest, project: Project, ctx: ReportContext) {
  const rows = await readAll<AnalyticsRow>("the analytics results", (from, to) => client.from("visibility_daily")
    .select("metric_date,category,llm_provider,visibility_score,visibility_rank,share_of_voice_score,share_of_voice_rank,average_position,average_position_rank")
    .eq("project_id", req.projectId).eq("tracking_location", project.tracking_market).neq("llm_provider", "Overall")
    .gte("metric_date", req.start).lte("metric_date", req.end)
    .order("metric_date").order("category").order("llm_provider").range(from, to));
  const filtered = rows.filter((row) => req.categories.includes(row.category) && req.engines.includes(row.llm_provider));
  return buildAnalyticsReport({
    ...ctx, allCategories: project.categories.filter((c) => c !== "Overall"), selectedCategories: req.categories,
    engines: DOWNLOAD_ENGINES, selectedEngineIds: req.engines, filtered, rows,
  });
}

/* ------------------------------------------------------------------ Citations */

async function citationRows(client: SupabaseClient, req: DataDownloadRequest, project: Project, category: string | null, companyOnly: boolean) {
  return readAll<CitationPageRow>("the citations", (from, to) => client.rpc("get_cumulative_citations", {
    p_project_id: req.projectId, p_start_date: req.start, p_end_date: req.end, p_category: category, p_engines: req.engines,
    p_company_related_only: companyOnly, p_tracking_location: project.tracking_market,
  }).range(from, to));
}
/** Adds the occurrences of the same page across categories. */
function mergePages(lists: CitationPageRow[][]) {
  const byUrl = new Map<string, CitationPageRow>();
  for (const row of lists.flat()) {
    const known = byUrl.get(row.url);
    if (known) byUrl.set(row.url, { ...known, frequency: Number(known.frequency || 0) + Number(row.frequency || 0), page_name: known.page_name ?? row.page_name, company_name: known.company_name ?? row.company_name });
    else byUrl.set(row.url, { ...row, frequency: Number(row.frequency || 0) });
  }
  return [...byUrl.values()].sort((a, b) => b.frequency - a.frequency || a.url.localeCompare(b.url));
}

async function citationsWorkbook(client: SupabaseClient, req: DataDownloadRequest, project: Project, ctx: ReportContext) {
  const everyCategory = project.categories.filter((c) => c !== "Overall");
  const all = req.categories.length === everyCategory.length;
  // All categories is one query (as on the Citations page); a subset is queried per category and combined.
  const scopes: Array<string | null> = all ? [null] : req.categories;
  const [companyLists, pageLists] = await Promise.all([
    Promise.all(scopes.map((category) => citationRows(client, req, project, category, true))),
    Promise.all(scopes.map((category) => citationRows(client, req, project, category, false))),
  ]);
  return buildCitationsReport({
    ...ctx, categoryLabel: all ? "All categories" : req.categories.join(", "),
    engineLabels: DOWNLOAD_ENGINES.filter((e) => req.engines.includes(e.id)).map((e) => e.label), totalEngines: DOWNLOAD_ENGINES.length,
    companyPages: mergePages(companyLists), allPages: mergePages(pageLists),
  });
}

/* ---------------------------------------------------------------- Leaderboards */

function previousRangeFor(period: string, start: string, end: string): DateRange | null {
  if (period === "All Time" || !start || !end || end < start) return null;
  const days = Math.round((Date.parse(end + "T00:00:00Z") - Date.parse(start + "T00:00:00Z")) / 86400000) + 1;
  const previousEnd = shiftDateString(start, -1);
  return { start: shiftDateString(previousEnd, -days + 1), end: previousEnd };
}

async function rankedRows(client: SupabaseClient, req: DataDownloadRequest, project: Project, category: string, previousRange: DateRange | null) {
  const registry = await loadCompetitorRegistry(client, req.projectId, category, project.company_name, project.company_domains);
  const scopeArgs = { projectId: req.projectId, competitorIds: registry.map((row) => row.id), location: project.tracking_market, category, engines: req.engines };
  const website = rootWebsite(project.company_domains[0] ?? null);
  const [current, previous] = await Promise.all([
    loadPeriodScope(client, { ...scopeArgs, range: { start: req.start, end: req.end } }),
    previousRange ? loadPeriodScope(client, { ...scopeArgs, range: previousRange }) : { observations: [], own: [] },
  ]);
  const ranking = rankPeriod(registry, current, project.company_name, website);
  const previousByKey = new Map(comparisonRows(registry, previous, project.company_name, website).map((row) => [row.key, row]));
  const rows: LeaderboardRow[] = ranking.rows.map((row) => {
    const before = previousByKey.get(row.key);
    return {
      rank: row.rank, company_name: companyDisplayName(row.company_name, row.website), website: row.website, isTracked: row.key === "__tracked_company__",
      visibility_score: row.visibility_score, citations: row.citations,
      previousRank: before?.rank ?? null, previousVisibility: before?.visibility_score ?? null, previousCitations: before?.citations ?? null,
    };
  });
  const coverageNote = ranking.active.length < registry.length
    ? "Competitor coverage: " + ranking.active.length + " of " + registry.length + " registered direct competitors have verified results for the selected scope. Competitors with missing or outdated observations are excluded."
    : undefined;
  return { rows, coverageNote };
}

async function leaderboardsWorkbook(client: SupabaseClient, req: DataDownloadRequest, project: Project, ctx: ReportContext) {
  const previousRange = previousRangeFor(req.period, req.start, req.end);
  const overall = await rankedRows(client, req, project, "Overall", previousRange);
  const categorySections = [];
  for (const category of req.categories) {
    req.onProgress?.("Ranking " + category + "…");
    categorySections.push({ category, ...(await rankedRows(client, req, project, category, previousRange)) });
  }
  return buildLeaderboardReport({
    ...ctx, categoryLabel: "All categories", engineLabels: DOWNLOAD_ENGINES.filter((e) => req.engines.includes(e.id)).map((e) => e.label),
    totalEngines: DOWNLOAD_ENGINES.length, previousRange, rows: overall.rows, coverageNote: overall.coverageNote, categorySections,
  });
}

/* ---------------------------------------------------------------------- Zip */

const BUILDERS: Record<DownloadFileId, (client: SupabaseClient, req: DataDownloadRequest, project: Project, ctx: ReportContext) => Promise<{ buffer: Uint8Array; filename: string }>> = {
  dashboard: dashboardWorkbook, analytics: analyticsWorkbook, citations: citationsWorkbook, leaderboards: leaderboardsWorkbook,
};
const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** One workbook downloads as an .xlsx file; several are bundled into a .zip. */
export async function buildDataDownload(client: SupabaseClient, req: DataDownloadRequest) {
  if (!req.files.length) throw new Error("Select at least one Excel file to download.");
  if (!req.categories.length) throw new Error("Select at least one category.");
  if (!req.engines.length) throw new Error("Select at least one AI answer engine.");
  if (!req.start || !req.end || req.start > req.end) throw new Error("Select a valid date range.");

  const { data, error } = await client.from("projects").select("company_name,categories,tracking_market,company_domains").eq("id", req.projectId).single();
  if (error || !data) fail("the project", error);
  const project: Project = {
    company_name: data.company_name || "Project", categories: data.categories ?? [], tracking_market: data.tracking_market ?? "MY", company_domains: data.company_domains ?? [],
  };
  const ctx: ReportContext = {
    projectName: project.company_name, locationLabel: trackingLocationLabel(project.tracking_market), period: req.period, start: req.start, end: req.end,
  };

  const built: Array<{ buffer: Uint8Array; filename: string }> = [];
  for (const file of DOWNLOAD_FILES.filter((f) => req.files.includes(f.id))) {
    req.onProgress?.("Preparing the " + file.label + " workbook…");
    built.push(await BUILDERS[file.id](client, req, project, ctx));
  }
  if (built.length === 1) return { blob: new Blob([built[0].buffer as BlobPart], { type: XLSX_TYPE }), filename: built[0].filename, count: 1 };

  req.onProgress?.("Creating the zip folder…");
  const entries: Record<string, Uint8Array> = {};
  for (const item of built) entries[item.filename] = item.buffer;
  // The workbooks are already compressed, so the zip only stores them.
  const zipped = zipSync(entries, { level: 0 });
  return {
    blob: new Blob([zipped as BlobPart], { type: "application/zip" }),
    filename: "lifewood-data-" + safeFileName(project.company_name) + "-" + req.start + "-to-" + req.end + ".zip",
    count: built.length,
  };
}
