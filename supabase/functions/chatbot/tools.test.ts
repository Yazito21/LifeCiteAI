import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { clampDays, DATA_TOOLS, type Db, runDataTool } from "./tools.ts";

type Call = { table: string; filters: [string, ...unknown[]][] };

/** A tiny stand-in for the Supabase client: records the filters and returns canned rows per table. */
function fakeDb(tables: Record<string, unknown[] | { error: true }>, rpcRows: unknown[] = []) {
  const calls: Call[] = [];
  const builder = (table: string, rows: unknown[] | { error: true }) => {
    const call: Call = { table, filters: [] };
    calls.push(call);
    const result = () => (Array.isArray(rows) ? { data: rows, error: null } : { data: null, error: { message: "boom" } });
    const chain: Record<string, unknown> = {};
    for (const name of ["select", "eq", "gte", "order", "limit", "range"]) {
      chain[name] = (...args: unknown[]) => { call.filters.push([name, ...args]); return chain; };
    }
    chain.maybeSingle = () => Promise.resolve(Array.isArray(rows) ? { data: rows[0] ?? null, error: null } : result());
    chain.then = (resolve: (v: unknown) => unknown) => resolve(result());
    return chain;
  };
  const db: Db = {
    from: (table: string) => builder(table, tables[table] ?? []),
    rpc: (fn: string, args: Record<string, unknown>) => { const c = builder("rpc:" + fn, rpcRows); (c as { args?: unknown }).args = args; calls[calls.length - 1].filters.push(["args", args]); return c; },
  };
  return { db, calls };
}
const NOW = new Date("2026-12-13T02:00:00Z");
const ctx = (db: Db) => ({ db, projectId: "p1", now: NOW });

Deno.test("every tool has a name, a description and an object schema", () => {
  const names = DATA_TOOLS.map((t) => t.function.name);
  assertEquals(new Set(names).size, names.length);
  for (const tool of DATA_TOOLS) {
    assert(tool.function.description.length > 20);
    assertEquals(tool.function.parameters.type, "object");
  }
});

Deno.test("days are limited to 1-90", () => {
  assertEquals([clampDays(undefined, 14), clampDays(0, 14), clampDays(500, 14), clampDays("7", 14), clampDays(3.6, 14)], [14, 14, 90, 7, 4]);
});

Deno.test("visibility is read for the fixed project and period, and summarised per series", async () => {
  const { db, calls } = fakeDb({
    visibility_daily: [
      { metric_date: "2026-12-01", category: "Brand", llm_provider: "chatgpt", tracking_location: "MY", visibility_score: "40", visibility_rank: 3, rank_population_count: 5, share_of_voice_score: 20, share_of_voice_rank: 2, average_position: 2.345, citation_count: 4, presence_count: 8, response_count: 20 },
      { metric_date: "2026-12-12", category: "Brand", llm_provider: "chatgpt", tracking_location: "MY", visibility_score: 32.46, visibility_rank: 4, rank_population_count: 5, share_of_voice_score: 18, share_of_voice_rank: 3, average_position: 2.5, citation_count: 2, presence_count: 6, response_count: 20 },
    ],
  });
  const result = await runDataTool("get_visibility_metrics", { days: 14, engine: "chatgpt", category: "Brand" }, ctx(db)) as { series: { latest: Record<string, unknown>; visibility_score_change_points: number }[] };
  const filters = calls[0].filters;
  assert(filters.some((f) => f[0] === "eq" && f[1] === "project_id" && f[2] === "p1"));
  assert(filters.some((f) => f[0] === "gte" && f[1] === "metric_date" && f[2] === "2026-11-29"));
  assert(filters.some((f) => f[0] === "eq" && f[1] === "llm_provider" && f[2] === "chatgpt"));
  assertEquals(result.series.length, 1);
  assertEquals(result.series[0].latest.visibility_score_percent, 32.5);
  assertEquals(result.series[0].visibility_score_change_points, -7.5);
  assertEquals(result.series[0].latest.average_position, 2.5);
});

Deno.test("an unknown engine is ignored instead of passed to the database", async () => {
  const { db, calls } = fakeDb({ visibility_daily: [] });
  await runDataTool("get_visibility_metrics", { engine: "x'; drop table", category: "  " }, ctx(db));
  assert(!calls[0].filters.some((f) => f[1] === "llm_provider" || f[1] === "category"));
});

Deno.test("competitors are pooled and the tracked company is marked", async () => {
  const { db } = fakeDb({
    category_company_observations: [
      { company_id: "a", presence_count: 5, response_count: 10, mention_count: 6, citation_count: 1, average_position: 2 },
      { company_id: "a", presence_count: 5, response_count: 10, mention_count: 4, citation_count: 2, average_position: 4 },
      { company_id: "b", presence_count: 10, response_count: 20, mention_count: 10, citation_count: 0, average_position: null },
    ],
    company_registry: [{ id: "a", canonical_name: "Acme", is_tracked_company: true }, { id: "b", canonical_name: "Rival", is_tracked_company: false }],
  });
  const result = await runDataTool("get_competitor_comparison", {}, ctx(db)) as { companies: Record<string, unknown>[] };
  assertEquals(result.companies.length, 2);
  const acme = result.companies.find((c) => c.company === "Acme")!;
  assertEquals([acme.is_tracked_company, acme.visibility_percent, acme.share_of_voice_percent, acme.citations, acme.average_position], [true, 50, 50, 3, 3]);
});

Deno.test("prompts are returned with their text shortened", async () => {
  const { db } = fakeDb({ prompts: [{ prompt_number: 1, prompt: "x".repeat(500), category: "Brand", language: "English", active: true }] });
  const result = await runDataTool("list_prompts", {}, ctx(db)) as { prompts: { prompt: string }[] };
  assertEquals(result.prompts[0].prompt.length, 300);
});

Deno.test("tracking status counts answers per engine and groups the failures", async () => {
  const { db } = fakeDb({
    tracking_batches: [{ status: "completed", provider: "chatgpt", started_at: "a", completed_at: "b", last_error: null }],
    ai_responses: [
      { llm_provider: "kimi", response_status: "failed", error_message: "rate limited" },
      { llm_provider: "kimi", response_status: "failed", error_message: "rate limited" },
      { llm_provider: "kimi", response_status: "completed", error_message: null },
    ],
  });
  const result = await runDataTool("get_tracking_status", {}, ctx(db)) as { answers_last_7_days_per_engine: Record<string, Record<string, number>>; failure_messages: { message: string; count: number }[] };
  assertEquals(result.answers_last_7_days_per_engine.kimi, { failed: 2, completed: 1 });
  assertEquals(result.failure_messages, [{ message: "kimi: rate limited", count: 2 }]);
});

Deno.test("citations are requested for this project with the chosen engine", async () => {
  const { db, calls } = fakeDb({ projects: [{ tracking_locations: ["MY"], tracking_market: "MY" }] }, [
    { url: "https://a.test/1", page_name: "One", company_name: "Acme", frequency: 2 },
    { url: "https://a.test/2", page_name: "Two", company_name: "Acme", frequency: 9 },
  ]);
  const result = await runDataTool("get_top_citations", { engine: "gemini", days: 7 }, ctx(db)) as { pages: { times_cited: number }[] };
  const rpc = calls.find((c) => c.table === "rpc:get_cumulative_citations")!;
  const args = rpc.filters.find((f) => f[0] === "args")![1] as Record<string, unknown>;
  assertEquals([args.p_project_id, args.p_engines, args.p_tracking_location], ["p1", ["gemini"], "MY"]);
  assertEquals(result.pages[0].times_cited, 9);
});

Deno.test("a database error becomes a plain message, never a thrown error", async () => {
  const { db } = fakeDb({ visibility_daily: { error: true }, prompts: { error: true } });
  assertEquals(await runDataTool("get_visibility_metrics", {}, ctx(db)), { error: "Visibility data could not be read." });
  assertEquals(await runDataTool("list_prompts", {}, ctx(db)), { error: "Prompts could not be read." });
  assertEquals(await runDataTool("nope", {}, ctx(db)), { error: "Unknown tool nope." });
});

Deno.test("the overview groups prompts by category and lists competitors without the tracked company", async () => {
  const { db } = fakeDb({
    projects: [{ company_name: "Acme", company_description: "d", categories: ["Brand"], tracking_market: "MY", tracking_locations: ["MY"], company_domains: ["acme.test"] }],
    prompts: [{ category: "Brand", active: true }, { category: "Brand", active: false }, { category: "Brand", active: true }],
    visibility_daily: [{ metric_date: "2026-12-12" }],
    company_registry: [{ canonical_name: "Acme", is_tracked_company: true, is_active: true }, { canonical_name: "Rival", is_tracked_company: false, is_active: true }],
  });
  const result = await runDataTool("get_project_overview", {}, ctx(db)) as Record<string, unknown>;
  assertEquals(result.prompts_per_category, { Brand: { active: 2, inactive: 1 } });
  assertEquals(result.competitors, ["Rival"]);
  assertEquals(result.latest_visibility_date, "2026-12-12");
});
