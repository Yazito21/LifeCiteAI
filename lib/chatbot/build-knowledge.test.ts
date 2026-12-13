import test from "node:test";
import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildKnowledge, readDictionary, readErrorMessages, splitText } from "./build-knowledge.ts";
import { OUTPUT, readInputs, renderKnowledge } from "../../scripts/build-chatbot-knowledge.ts";

test("the committed knowledge file is up to date (run `npm run chatbot:knowledge` after changing the guide, metrics, interface text or error messages)", () => {
  strictEqual(readFileSync(OUTPUT, "utf8"), renderKnowledge());
});

test("the knowledge covers the guide in both languages, metrics, errors, messages and navigation", () => {
  const chunks = buildKnowledge(readInputs());
  const kinds = new Set(chunks.map((c) => `${c.source}:${c.lang}`));
  for (const kind of ["guide:en", "guide:zh", "metric:en", "error:en", "ui:both", "navigation:en"]) ok(kinds.has(kind), kind);
  ok(chunks.every((c) => c.text.trim().length > 0 && c.text.length < 3200), "chunk sizes");
  strictEqual(new Set(chunks.map((c) => c.id)).size, chunks.length, "ids are unique");
});

test("every project tab is described in the navigation chunk", () => {
  const nav = buildKnowledge(readInputs()).find((c) => c.id === "navigation/tabs")!;
  for (const tab of ["Dashboard", "Analytics", "Citations", "Leaderboards", "Competitors", "Prompts", "Responses", "Samples", "Reports", "Settings", "Accounts"]) ok(nav.text.includes(`${tab}:`), tab);
});

test("every metric definition is included with its formula text", () => {
  const chunks = buildKnowledge(readInputs());
  const visibility = chunks.find((c) => c.id === "metric/visibility_score")!;
  ok(visibility.text.includes("Numerator"));
});

test("error messages are read with their codes, joined strings and variable parts", () => {
  const source = `
    return json({ error: "ONE_ENGINE_PER_RUN", message: "Start one tracking run per answer engine.", supported: [] }, 400);
    return json({ error: "API_KEY_NOT_CONFIGURED", provider: p, message: "No API key is configured for " + runProvider + ". Add it in Settings." }, 400);
    return json({ error: "LOOKUP_FAILED", message: error.message }, 500);
    return json({ error: "SHORT", message: "x" }, 500);`;
  deepStrictEqual(readErrorMessages({ fn: source }).map((e) => [e.code, e.message]), [
    ["ONE_ENGINE_PER_RUN", "Start one tracking run per answer engine."],
    ["API_KEY_NOT_CONFIGURED", "No API key is configured for <runProvider>. Add it in Settings."],
  ]);
});

test("the interface dictionary is read line by line", () => {
  const source = 'const zh: Record<string, string> = {\n  "Hello": "你好",\n  "Say \\"hi\\"": "说“嗨”",\n  not a line\n};\nconst other = {\n  "No": "no",\n};';
  deepStrictEqual(readDictionary(source), [["Hello", "你好"], ['Say "hi"', "说“嗨”"]]);
});

test("long text is split at paragraph breaks without losing anything", () => {
  const text = Array.from({ length: 40 }, (_, i) => `Paragraph ${i} ` + "word ".repeat(40)).join("\n");
  const parts = splitText(text, 1000);
  ok(parts.length > 3);
  ok(parts.every((p) => p.length <= 1100));
  strictEqual(parts.join("\n").replace(/\s+/g, " ").trim(), text.replace(/\s+/g, " ").trim());
});
