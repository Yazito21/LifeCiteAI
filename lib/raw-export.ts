// Builds the "Export Raw Data" workbook in the browser. Responses are read page by page under the signed-in
// user's own row-level security, and the file is only offered for download once it is complete.
import { Zip, ZipDeflate, strToU8 } from "fflate";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchResponseCategories } from "./response-categories.ts";
import { streamWorkbook, type PromptRow, type ResponseRow } from "./raw-export-xlsx.ts";

export const MAX_EXPORT_RESPONSES = 20000;
const PAGE_SIZE = 200;
const ATTEMPTS = 3;
const COLUMNS = "id,project_id,prompt_id,llm_provider,captured_at,prompt_snapshot,raw_response,response_text,response_status,error_message,run_id,company_name_snapshot,tracking_location";

export type RawExportRequest = {
  projectId: string;
  trackingLocation: string;
  /** Reporting dates in Malaysia time, YYYY-MM-DD, both inclusive. */
  startDate: string;
  endDate: string;
  /** Only these answer engines (llm_provider ids). Omit for every engine. */
  engines?: string[];
  /** Only answers in these categories. Omit for every category. */
  categories?: string[];
  onProgress?: (done: number, total: number) => void;
};

type QueryResult = { data: unknown; error: { message: string } | null; count?: number | null };

async function withRetry(what: string, run: () => PromiseLike<QueryResult>) {
  let message = "";
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    const result = await run();
    if (!result.error) return result;
    message = result.error.message;
    if (attempt < ATTEMPTS) await new Promise((resolve) => setTimeout(resolve, attempt * 500));
  }
  throw new Error("Unable to export raw data (" + what + "): " + message);
}

export function rawExportFilename(companyName: string, startDate: string, endDate: string) {
  const company = companyName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "project";
  return company + "-raw-responses-" + startDate + "-to-" + endDate + ".xlsx";
}

export async function buildRawExport(client: SupabaseClient, request: RawExportRequest) {
  const { projectId, trackingLocation, startDate, endDate, engines, categories, onProgress } = request;
  const startIso = new Date(startDate + "T00:00:00+08:00").toISOString();
  const endExclusiveIso = new Date(new Date(endDate + "T00:00:00+08:00").getTime() + 86400000).toISOString();

  const project = (await withRetry("project", () => client.from("projects").select("company_name").eq("id", projectId).single())).data as { company_name?: string };
  const total = (await withRetry("count", () => {
    const query = client.from("ai_responses")
      .select("id", { count: "exact", head: true })
      .eq("project_id", projectId).eq("tracking_location", trackingLocation)
      .gte("captured_at", startIso).lt("captured_at", endExclusiveIso);
    return engines ? query.in("llm_provider", engines) : query;
  })).count ?? 0;
  if (total > MAX_EXPORT_RESPONSES) {
    throw new Error("This export has more than " + MAX_EXPORT_RESPONSES.toLocaleString("en-US") + " responses. Choose a shorter date range.");
  }

  const prompts = new Map<string, PromptRow>();
  for (let offset = 0; ; offset += 500) {
    const rows = (await withRetry("prompts", () => client.from("prompts")
      .select("id,prompt_number,prompt,category,language").eq("project_id", projectId)
      .order("prompt_number", { ascending: true }).order("id", { ascending: true })
      .range(offset, offset + 499))).data as Array<PromptRow & { id: string }>;
    for (const row of rows) prompts.set(row.id, row);
    if (rows.length < 500) break;
  }

  let done = 0;   // responses written to the workbook
  let read = 0;   // responses read from the database (more than `done` when a category filter drops some)
  const wanted = categories ? new Set(categories) : null;
  async function* pages(): AsyncGenerator<ResponseRow[]> {
    // Each page continues after the last row of the previous one, so later pages are as quick as the first.
    let last: { captured_at: string; id: string } | null = null;
    onProgress?.(0, total);
    for (;;) {
      const after = last;
      const rows = (await withRetry("responses", () => {
        let query = client.from("ai_responses").select(COLUMNS)
          .eq("project_id", projectId).eq("tracking_location", trackingLocation)
          .gte("captured_at", after ? after.captured_at : startIso).lt("captured_at", endExclusiveIso);
        if (engines) query = query.in("llm_provider", engines);
        if (after) query = query.or(`captured_at.gt."${after.captured_at}",and(captured_at.eq."${after.captured_at}",id.gt.${after.id})`);
        return query.order("captured_at", { ascending: true }).order("id", { ascending: true }).limit(PAGE_SIZE);
      })).data as Array<ResponseRow & { captured_at: string; id: string }>;
      // An empty page ends the export; a short one may only mean the server caps the page size.
      if (!rows.length) break;
      read += rows.length;
      let keep = rows;
      if (wanted) {
        // The database resolves each answer's category (prompts can be replaced after an answer was stored).
        const found = await fetchResponseCategories(client as never, projectId, rows.map((row) => row.id));
        keep = rows.filter((row) => wanted.has(found.get(row.id) ?? ""));
      }
      if (keep.length) yield keep;
      done += keep.length;
      onProgress?.(read, Math.max(total, read));
      last = rows[rows.length - 1];
    }
    if (read < total) throw new Error("Unable to export raw data: only " + read + " of " + total + " responses could be read. Please try again.");
  }

  const stream = streamWorkbook({ Zip, ZipDeflate, strToU8 }, { pages, prompts }, {
    companyName: String(project.company_name ?? "Project"), projectId, trackingLocation, startDate, endDate,
  });
  // A failure anywhere rejects here, so an incomplete workbook is never saved.
  const bytes = await new Response(stream).arrayBuffer();
  return {
    blob: new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    filename: rawExportFilename(String(project.company_name ?? "project"), startDate, endDate),
    total: done,
  };
}
