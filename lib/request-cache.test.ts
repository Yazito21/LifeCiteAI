import test from "node:test";
import assert from "node:assert/strict";
import { CACHE_TTL_MS, classifyRequest, clearRequestCache, createCachingFetch } from "./request-cache.ts";

const base = "https://x.supabase.co";
const table = `${base}/rest/v1/projects?select=id`;
const as = (token: string) => ({ method: "GET", headers: { authorization: `Bearer ${token}` } });

function setup() {
  clearRequestCache();
  const calls: string[] = [];
  const clock = { now: 0 };
  let status = 200;
  const fetcher = createCachingFetch(async (input, init) => {
    calls.push(`${init?.method ?? "GET"} ${String(input)}`);
    return new Response(JSON.stringify({ n: calls.length }), { status });
  }, () => clock.now);
  const read = async (url = table, token = "a") => (await (await fetcher(url, as(token))).json()).n as number;
  return { fetcher, calls, clock, read, setStatus: (next: number) => { status = next; } };
}

test("classifies requests", () => {
  assert.equal(classifyRequest("GET", table), "cache");
  assert.equal(classifyRequest("POST", `${base}/rest/v1/rpc/get_cumulative_citations`), "cache");
  assert.equal(classifyRequest("POST", `${base}/rest/v1/rpc/save_competitors`), "write");
  for (const name of ["profiles", "project_members", "ai_responses", "competitor_recompute_jobs", "tracking_batches"]) {
    assert.equal(classifyRequest("GET", `${base}/rest/v1/${name}`), "pass");
  }
  assert.equal(classifyRequest("GET", `${base}/auth/v1/user`), "pass");
  assert.equal(classifyRequest("PATCH", table), "write");
  assert.equal(classifyRequest("POST", `${base}/storage/v1/object/list/client-report-templates`), "pass");
  assert.equal(classifyRequest("POST", `${base}/storage/v1/object/project-logos/a.png`), "write");
  assert.equal(classifyRequest("POST", `${base}/functions/v1/visibility-tracking`), "write");
});

test("reuses a read, separately for each signed-in user", async () => {
  const { read, calls } = setup();
  assert.equal(await read(), 1);
  assert.equal(await read(), 1);
  assert.equal(await read(table, "b"), 2);
  assert.equal(calls.length, 2);
});

test("identical reads in progress share one request", async () => {
  const { read, calls } = setup();
  assert.deepEqual(await Promise.all([read(), read()]), [1, 1]);
  assert.equal(calls.length, 1);
});

test("a write empties the cache", async () => {
  const { read, fetcher } = setup();
  await read();
  await fetcher(table, { method: "PATCH", body: "{}" });
  assert.equal(await read(), 3);
});

test("entries expire, and errors are not kept", async () => {
  const { read, clock, setStatus } = setup();
  await read();
  clock.now = CACHE_TTL_MS;
  assert.equal(await read(), 2);
  clearRequestCache();
  setStatus(500);
  assert.equal(await read(), 3);
  assert.equal(await read(), 4);
});
