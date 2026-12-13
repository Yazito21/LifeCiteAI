import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { type Chunk, createIndex, tokenize } from "./search.ts";
import { knowledge } from "./knowledge.generated.ts";

const chunks: Chunk[] = knowledge;
const search = createIndex(chunks);

Deno.test("English words are split, stop words dropped and plurals folded", () => {
  const tokens = tokenize("How are mentions calculated?");
  for (const expected of ["mentions", "mention", "calculated", "calculate"]) assert(tokens.includes(expected), expected);
  assert(!tokens.includes("how") && !tokens.includes("are"));
});

Deno.test("Chinese text becomes overlapping two-character pieces", () => {
  assertEquals(tokenize("可见度得分"), ["可见", "见度", "度得", "得分"]);
});

Deno.test("the knowledge file has every kind of source", () => {
  const sources = new Set(chunks.map((c) => c.source));
  for (const kind of ["guide", "metric", "ui", "error", "navigation"]) assert(sources.has(kind as Chunk["source"]), kind);
});

Deno.test("a question about visibility score finds its definition", () => {
  const hits = search("How is the visibility score calculated?", 5);
  assert(hits.some((h) => h.chunk.id === "metric/visibility_score"), hits.map((h) => h.chunk.id).join(", "));
});

Deno.test("a question about share of voice finds its definition", () => {
  const hits = search("what is share of voice", 5);
  assert(hits.some((h) => h.chunk.id === "metric/share_of_voice" || h.chunk.title.toLowerCase().includes("share of voice")));
});

Deno.test("an error message finds the error catalogue", () => {
  const hits = search("A full tracking run has already been started for this project today", 3);
  assert(hits.some((h) => h.chunk.source === "error"), hits.map((h) => h.chunk.id).join(", "));
});

Deno.test("an error code finds its message", () => {
  const hits = search("DAILY_TRACKING_LIMIT_REACHED", 3);
  assert(hits.some((h) => h.chunk.text.includes("DAILY_TRACKING_LIMIT_REACHED")));
});

Deno.test("a Chinese question prefers Chinese guide text", () => {
  const hits = search("可见度得分是如何计算的", 3);
  assert(hits.length > 0);
  assert(hits[0].chunk.lang === "zh" || hits[0].chunk.lang === "both", hits[0].chunk.id);
});

Deno.test("a question about a page finds the navigation or workspace tour", () => {
  const hits = search("what can I do on the Citations page", 5);
  assert(hits.some((h) => h.chunk.url?.includes("using-the-workspace") || h.chunk.id.includes("citations")), hits.map((h) => h.chunk.id).join(", "));
});

Deno.test("nonsense returns nothing", () => {
  assertEquals(search("zzzqqq xxyyzz", 5), []);
  assertEquals(search("", 5), []);
});
