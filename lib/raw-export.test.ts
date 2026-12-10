import test from "node:test";
import assert from "node:assert/strict";
import { unzipSync, strFromU8 } from "fflate";
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildRawExport } from "./raw-export.ts";
import { linkTarget, safeSheetText, splitText, MAX_SHEET_LINKS } from "./raw-export-xlsx.ts";
import { fitCell, EXCEL_CELL_LIMIT } from "./excel-cell.ts";

type Row = Record<string, unknown>;

/** Just enough of the Supabase query builder: results are served in the order the rows are given. */
function fakeClient(responses: Row[], options: { failAfter?: number; pageCap?: number; count?: number } = {}) {
  let served = 0;
  return {
    from(table: string) {
      let head = false, afterId = "", limit = Infinity;
      const query = {
        select(_: string, opts?: { head?: boolean }) { head = Boolean(opts?.head); return query; },
        eq: () => query, in: () => query, gte: () => query, lt: () => query, order: () => query, single: () => query, range: () => query,
        or(filter: string) { afterId = /id\.gt\.([^)]+)\)/.exec(filter)![1]; return query; },
        limit(n: number) { limit = n; return query; },
        then(resolve: (value: unknown) => unknown) {
          if (table === "projects") return resolve({ data: { company_name: "Dr D Signature Clinic" }, error: null });
          if (table === "prompts") return resolve({ data: [{ id: "p1", prompt_number: 1, prompt: "Best clinic?", category: "Overall", language: "English" }], error: null });
          if (head) return resolve({ data: null, error: null, count: options.count ?? responses.length });
          if (options.failAfter !== undefined && served >= options.failAfter) return resolve({ data: null, error: { message: "boom" } });
          const start = afterId ? responses.findIndex((row) => row.id === afterId) + 1 : 0;
          const rows = responses.slice(start, start + Math.min(limit, options.pageCap ?? Infinity));
          served += rows.length;
          return resolve({ data: rows, error: null });
        },
      };
      return query;
    },
  } as unknown as SupabaseClient;
}

const makeResponses = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({
  id: "r" + String(i).padStart(5, "0"), prompt_id: "p1", llm_provider: "openai", captured_at: "2026-11-01T00:00:00+00:00",
  response_status: "completed", response_text: "See https://example.com/page-" + i, raw_response: { n: i }, tracking_location: "MY",
}));

const request = { projectId: "x", trackingLocation: "MY", startDate: "2026-10-01", endDate: "2026-12-04" };

async function open(blob: Blob) {
  const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
  return (name: string) => strFromU8(files[name]);
}

const rowCount = (xml: string) => xml.split("<row ").length - 1;

test("a large export is a complete workbook with every response", async () => {
  const progress: number[] = [];
  const result = await buildRawExport(fakeClient(makeResponses(4113)), { ...request, onProgress: (done) => progress.push(done) });
  const read = await open(result.blob);
  assert.equal(result.total, 4113);
  assert.equal(rowCount(read("xl/worksheets/sheet2.xml")), 4114);
  assert.equal(rowCount(read("xl/worksheets/sheet3.xml")), 4114);
  assert.match(read("xl/workbook.xml"), /Raw JSON Chunks/);
  assert.equal(progress.at(-1), 4113);
  assert.equal(result.filename, "dr-d-signature-clinic-raw-responses-2026-10-01-to-2026-12-04.xlsx");
});

test("a server page cap smaller than the page size does not shorten the export", async () => {
  const result = await buildRawExport(fakeClient(makeResponses(250), { pageCap: 90 }), request);
  assert.equal(result.total, 250);
});

test("a failed or short read produces an error instead of a file", async () => {
  await assert.rejects(buildRawExport(fakeClient(makeResponses(600), { failAfter: 200 }), request), /boom/);
  await assert.rejects(buildRawExport(fakeClient(makeResponses(10), { count: 20 }), request), /only 10 of 20/);
});

test("oversized values are chunked without splitting characters and reassemble exactly", async () => {
  const long = "a" + "😀中".repeat(30000);
  assert.equal(splitText(long).join(""), long);
  for (const part of [...splitText(long), safeSheetText(long)]) assert.doesNotMatch(part, /\p{Surrogate}/u);
  assert.doesNotMatch(fitCell(long), /\p{Surrogate}/u);
  assert.ok(fitCell(long).length <= EXCEL_CELL_LIMIT);
  const [row] = makeResponses(1);
  const read = await open((await buildRawExport(fakeClient([{ ...row, response_text: long, raw_response: { long } }]), request)).blob);
  assert.ok(rowCount(read("xl/worksheets/sheet4.xml")) > 2);
  assert.ok(rowCount(read("xl/worksheets/sheet5.xml")) > 2);
});

test("hyperlinks stay within what Excel accepts", async () => {
  assert.equal(linkTarget("https://[broken"), null);
  assert.equal(linkTarget("https://example.com/" + "a".repeat(3000)), null);
  assert.equal(linkTarget("https://example.com/中"), "https://example.com/%E4%B8%AD");
  const urls = Array.from({ length: MAX_SHEET_LINKS + 5 }, (_, i) => "https://e.com/" + i).join(" ");
  const [row] = makeResponses(1);
  const read = await open((await buildRawExport(fakeClient([{ ...row, response_text: urls }]), request)).blob);
  assert.equal(read("xl/worksheets/sheet3.xml").split("<hyperlink ").length - 1, MAX_SHEET_LINKS);
});
