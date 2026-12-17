// Leaderboard loading and ranking, shared by the Leaderboards page and the audit report.
// Moved from app/project/[projectId]/competitors/page.tsx without behaviour changes.
import type { SupabaseClient } from "@supabase/supabase-js";

export type DirectCompetitor = {
  id: string;
  category: string;
  normalized_domain: string;
  company_name: string;
  website: string | null;
};
export type DirectObservation = {
  company_id: string;
  metric_date: string;
  llm_provider: string;
  presence_count: number;
  response_count: number;
  citation_count: number;
  tracking_location: string;
  run_id: string | null;
};
export type OwnMetric = {
  metric_date: string;
  category: string;
  llm_provider: string;
  visibility_score: number | string | null;
  citation_count: number | null;
  run_id: string | null;
};
export type CompanyMetric = {
  key: string;
  company_name: string;
  website: string | null;
  visibility_score: number;
  citations: number;
};
export type RankedCompanyMetric = CompanyMetric & { rank: number };
export type DateRange = { start: string; end: string };
export type PeriodScope = { observations: DirectObservation[]; own: OwnMetric[] };

export const TRACKED_COMPANY_KEY = "__tracked_company__";

export function hostFromUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    return new URL(value.includes("://") ? value : "https://" + value).hostname.toLowerCase().replace(/^www\./, "").replace(/\.$/, "") || null;
  } catch { return null; }
}
export function rootWebsite(value: string | null | undefined) {
  const host = hostFromUrl(value);
  return host ? "https://" + host : null;
}
export function numberValue(value: number | string | null | undefined) {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}
const scopeKey = (row: { metric_date: string; llm_provider: string; run_id: string | null }) => `${row.metric_date}::${row.llm_provider}::${row.run_id}`;

export function aggregateCompetitorRows(directCompetitors: DirectCompetitor[], observations: DirectObservation[], ownMetrics: OwnMetric[]): CompanyMetric[] {
  const byId = new Map<string, DirectObservation[]>();
  const ownScopeKeys = new Set(ownMetrics.filter((row) => row.visibility_score !== null && row.run_id).map(scopeKey));
  for (const observation of observations) {
    const bucket = byId.get(observation.company_id) ?? [];
    bucket.push(observation);
    byId.set(observation.company_id, bucket);
  }
  return directCompetitors.map((competitor) => {
    const records = byId.get(competitor.id) ?? [];
    const matchedRecords = records.filter((row) => numberValue(row.response_count) > 0 && ownScopeKeys.has(scopeKey(row)));
    const scores = matchedRecords.map((row) => 100 * numberValue(row.presence_count) / numberValue(row.response_count));
    return {
      key: competitor.normalized_domain,
      company_name: competitor.company_name || competitor.normalized_domain,
      website: rootWebsite(competitor.website || competitor.normalized_domain),
      visibility_score: scores.length ? scores.reduce((sum, value) => sum + value, 0) / scores.length : 0,
      citations: matchedRecords.reduce((sum, row) => sum + numberValue(row.citation_count), 0),
    };
  });
}
export function aggregateOwnRow(metrics: OwnMetric[], projectName: string, projectWebsite: string | null): CompanyMetric {
  const scores = metrics.filter((row) => row.visibility_score !== null).map((row) => numberValue(row.visibility_score));
  return {
    key: TRACKED_COMPANY_KEY,
    company_name: projectName,
    website: projectWebsite,
    visibility_score: scores.length ? scores.reduce((sum, value) => sum + value, 0) / scores.length : 0,
    citations: metrics.reduce((sum, row) => sum + numberValue(row.citation_count), 0),
  };
}
export function competitorsObservedInPeriod(directCompetitors: DirectCompetitor[], observations: DirectObservation[], ownMetrics: OwnMetric[]) {
  // A competitor enters this period leaderboard only when its observation has
  // a valid response count and a tracked-company metric exists for the exact
  // same date and engine. Missing/stale scope rows are not zero-valued entries.
  const ownScopes = new Set(ownMetrics.filter((row) => row.visibility_score !== null && row.run_id).map(scopeKey));
  const eligibleIds = new Set(observations.filter((row) => numberValue(row.response_count) > 0 && ownScopes.has(scopeKey(row))).map((row) => row.company_id));
  return directCompetitors.filter((competitor) => eligibleIds.has(competitor.id));
}
export function rankCompanies(rows: CompanyMetric[]): RankedCompanyMetric[] {
  // Rank by (1) visibility score, (2) citations, (3) company name A to Z, and nothing else: the tracked company gets no tie priority.
  // Scores are compared as shown (one decimal): the tracked company's stored score is already rounded to one decimal while
  // competitors' are averaged, so comparing the raw values would let a hidden 0.02 gap decide a tie the table shows as equal.
  const tenth = (value: number) => Math.round(value * 10);
  return [...rows].sort((a, b) => tenth(b.visibility_score) - tenth(a.visibility_score) || b.citations - a.citations
      || a.company_name.localeCompare(b.company_name, undefined, { sensitivity: "base" }) || a.key.localeCompare(b.key))
    .map((row, index) => ({ ...row, rank: index + 1 }));
}

/** Ranked rows for one period: the tracked company plus competitors observed in that period. */
export function rankPeriod(registry: DirectCompetitor[], scope: PeriodScope, companyName: string, companyWebsite: string | null) {
  const active = competitorsObservedInPeriod(registry, scope.observations, scope.own);
  const rows = rankCompanies([aggregateOwnRow(scope.own, companyName, companyWebsite), ...aggregateCompetitorRows(active, scope.observations, scope.own)]);
  return { rows, active };
}

/**
 * The ranking a period is compared against. With no tracked result in that period there is nothing to
 * compare with, so it is empty: otherwise the tracked company would appear to have risen from zero.
 */
export function comparisonRows(registry: DirectCompetitor[], scope: PeriodScope, companyName: string, companyWebsite: string | null) {
  if (!scope.own.some((row) => row.visibility_score !== null && row.run_id)) return [];
  return rankPeriod(registry, scope, companyName, companyWebsite).rows;
}

function chunks<T>(items: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));
}

/**
 * Active competitors registered for the category ("Overall" = every category), excluding the tracked company
 * (matched by domain or name).
 */
export async function loadCompetitorRegistry(
  client: SupabaseClient, projectId: string, selectedCategory: string, companyName: string, companyDomains: string[],
): Promise<DirectCompetitor[]> {
  const assignmentRows: Array<{ category: string; company_id: string; role: string }> = [];
  for (let offset = 0; ; offset += 1000) {
    let query = client.from("category_company_assignments").select("category,company_id,role")
      .eq("project_id", projectId).eq("include_in_metrics", true).eq("role", "competitor")
      .order("category").range(offset, offset + 999);
    if (selectedCategory !== "Overall") query = query.eq("category", selectedCategory);
    const { data, error } = await query;
    if (error) throw error;
    const batch = (data ?? []) as Array<{ category: string; company_id: string; role: string }>;
    assignmentRows.push(...batch);
    if (batch.length < 1000) break;
  }
  const companyIds = [...new Set(assignmentRows.map((row) => row.company_id))];
  type CompanyRow = { id: string; canonical_name: string; normalized_key: string; primary_website: string | null; is_active: boolean };
  const companyRows = (await Promise.all(chunks(companyIds, 80).map(async (ids) => {
    const { data, error } = await client.from("company_registry")
      .select("id,canonical_name,normalized_key,primary_website,is_active")
      .eq("project_id", projectId).eq("is_active", true).in("id", ids);
    if (error) throw error;
    return (data ?? []) as CompanyRow[];
  }))).flat();
  const byId = new Map(companyRows.map((row) => [row.id, row]));
  const unique = new Map<string, DirectCompetitor>();
  for (const assignment of assignmentRows) {
    const company = byId.get(assignment.company_id);
    if (!company) continue;
    unique.set(company.id, {
      id: company.id, category: selectedCategory,
      normalized_domain: company.id,
      company_name: company.canonical_name,
      website: rootWebsite(company.primary_website),
    });
  }
  const domains = companyDomains.map((value) => hostFromUrl(value)).filter(Boolean);
  // Preserve registry identity and exclude the tracked company here. The rank population is filtered
  // later by response-backed observations that match the tracked company's date and engine.
  return [...unique.values()].filter((row) => {
    const domain = row.normalized_domain || hostFromUrl(row.website);
    return domain && !domains.includes(domain) && row.company_name.trim().toLocaleLowerCase() !== companyName.trim().toLocaleLowerCase();
  });
}

// Published run per date and engine: every selected engine has its own runs, so look each one up.
async function fetchPublishedRunIds(client: SupabaseClient, projectId: string, range: DateRange, location: string, selectedCategory: string, engines: string[]) {
  const published = new Map<string, string>();
  await Promise.all(engines.map(async (engine) => {
    const { data, error } = await client.rpc("get_published_run_ids_for_leaderboard", {
      p_project_id: projectId,
      p_start_date: range.start,
      p_end_date: range.end,
      p_category: selectedCategory,
      p_provider: engine,
      p_tracking_location: location,
    });
    if (error) throw error;
    for (const row of (data ?? []) as Array<{ metric_date: string; run_id: string }>) published.set(row.metric_date + "::" + engine, row.run_id);
  }));
  return published;
}

async function fetchObservations(client: SupabaseClient, projectId: string, ids: string[], range: DateRange, location: string, engines: string[], selectedCategory: string) {
  if (!ids.length || !engines.length) return [] as DirectObservation[];
  const batches = await Promise.all(chunks(ids, 80).map(async (chunk) => {
    const rows: DirectObservation[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await client.from("category_company_observations")
        .select("company_id,metric_date,llm_provider,presence_count,response_count,citation_count,tracking_location,run_id")
        .eq("project_id", projectId).eq("category", selectedCategory).eq("tracking_location", location)
        .gte("metric_date", range.start).lte("metric_date", range.end)
        .in("company_id", chunk).in("llm_provider", engines)
        // The full key after the date keeps pages from overlapping.
        .order("metric_date", { ascending: true }).order("company_id").order("llm_provider")
        .range(offset, offset + 999);
      if (error) throw error;
      const batch = (data ?? []) as DirectObservation[];
      rows.push(...batch);
      if (batch.length < 1000) break;
    }
    return rows;
  }));
  return batches.flat();
}

async function fetchOwnMetrics(client: SupabaseClient, projectId: string, range: DateRange, location: string, selectedCategory: string, engines: string[]) {
  if (!engines.length) return [] as OwnMetric[];
  const all: OwnMetric[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await client.from("visibility_daily")
      .select("metric_date,category,llm_provider,visibility_score,citation_count,run_id")
      .eq("project_id", projectId).eq("tracking_location", location)
      .eq("category", selectedCategory).gte("metric_date", range.start).lte("metric_date", range.end)
      .in("llm_provider", engines).order("metric_date", { ascending: true }).range(offset, offset + 999);
    if (error) throw error;
    const batch = (data ?? []) as OwnMetric[];
    all.push(...batch);
    if (batch.length < 1000) break;
  }
  return all;
}

/** Published-run observations and tracked-company metrics for one period, limited to the given competitors. */
export async function loadPeriodScope(
  client: SupabaseClient,
  args: { projectId: string; competitorIds: string[]; range: DateRange; location: string; category: string; engines: string[] },
): Promise<PeriodScope> {
  const { projectId, competitorIds, range, location, category, engines } = args;
  const [observationsRaw, ownRaw, published] = await Promise.all([
    fetchObservations(client, projectId, competitorIds, range, location, engines, category),
    fetchOwnMetrics(client, projectId, range, location, category, engines),
    fetchPublishedRunIds(client, projectId, range, location, category, engines),
  ]);
  const isPublished = (row: { run_id: string | null; metric_date: string; llm_provider: string }) =>
    Boolean(row.run_id) && published.get(row.metric_date + "::" + row.llm_provider) === row.run_id;
  const eligible = new Set(competitorIds);
  return {
    observations: observationsRaw.filter((row) => isPublished(row) && eligible.has(row.company_id)),
    own: ownRaw.filter(isPublished),
  };
}

/** The leaderboard for one period, as the Leaderboards page computes it. */
export async function loadLeaderboard(
  client: SupabaseClient,
  args: { projectId: string; category: string; engines: string[]; start: string; end: string; location: string; companyName: string; companyDomains: string[] },
) {
  const registry = await loadCompetitorRegistry(client, args.projectId, args.category, args.companyName, args.companyDomains);
  const scope = await loadPeriodScope(client, {
    projectId: args.projectId, competitorIds: registry.map((row) => row.id), range: { start: args.start, end: args.end },
    location: args.location, category: args.category, engines: args.engines,
  });
  const { rows, active } = rankPeriod(registry, scope, args.companyName, rootWebsite(args.companyDomains[0] ?? null));
  return { rows, activeCompetitors: active.length, totalCompetitors: registry.length };
}

/** Where the tracked company stands in one category for a period, ranked exactly as the Leaderboards page ranks it. */
export type OwnStanding = {
  rank: number | null;
  /** Companies in the ranking, including the tracked company. */
  population: number;
  score: number | null;
  previousRank: number | null;
  previousScore: number | null;
};

/**
 * The tracked company's rank and score per category for a period, with the same figures for the previous period.
 * Each category is ranked from its own registered competitors, observed in the period, using the Leaderboards rules.
 */
export async function loadOwnStandings(
  client: SupabaseClient,
  args: {
    projectId: string; categories: string[]; engines: string[]; range: DateRange; previousRange: DateRange | null;
    location: string; companyName: string; companyDomains: string[];
  },
): Promise<Map<string, OwnStanding>> {
  const { projectId, categories, engines, range, previousRange, location, companyName, companyDomains } = args;
  const companyWebsite = rootWebsite(companyDomains[0] ?? null);
  const entries = await Promise.all(categories.map(async (category) => {
    const registry = await loadCompetitorRegistry(client, projectId, category, companyName, companyDomains);
    const scopeArgs = { projectId, competitorIds: registry.map((row) => row.id), location, category, engines };
    const [current, previous] = await Promise.all([
      loadPeriodScope(client, { ...scopeArgs, range }),
      previousRange ? loadPeriodScope(client, { ...scopeArgs, range: previousRange }) : Promise.resolve<PeriodScope>({ observations: [], own: [] }),
    ]);
    const hasResult = (scope: PeriodScope) => scope.own.some((row) => row.visibility_score !== null && row.run_id);
    const currentRows = hasResult(current) ? rankPeriod(registry, current, companyName, companyWebsite).rows : [];
    const previousRows = comparisonRows(registry, previous, companyName, companyWebsite);
    const own = currentRows.find((row) => row.key === TRACKED_COMPANY_KEY);
    const before = previousRows.find((row) => row.key === TRACKED_COMPANY_KEY);
    const standing: OwnStanding = {
      rank: own?.rank ?? null, population: currentRows.length, score: own?.visibility_score ?? null,
      previousRank: before?.rank ?? null, previousScore: before?.visibility_score ?? null,
    };
    return [category, standing] as const;
  }));
  return new Map(entries);
}
