import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { type AgentEvent, KNOWLEDGE_TOOL, runAgent } from "./agent.ts";
import type { ChatMsg, StreamEvent, ToolSpec } from "../_shared/openrouter-chat.ts";
import type { Hit } from "./search.ts";

type Script = (StreamEvent | { type: "text"; delta: string })[];
function scripted(rounds: Script[]) {
  const seen: { messages: ChatMsg[]; tools: ToolSpec[] }[] = [];
  let index = 0;
  const stream = async function* (messages: ChatMsg[], tools: ToolSpec[]) {
    seen.push({ messages: structuredClone(messages), tools });
    for (const event of rounds[index++] ?? []) yield event as StreamEvent;
  };
  return { stream: stream as never, seen };
}
const done = (calls: { id: string; name: string; arguments: string }[] = [], tokens = 10): StreamEvent => ({ type: "done", toolCalls: calls, usage: { promptTokens: tokens, completionTokens: 5, cost: 0.001 }, model: "m" });
const hit = (text: string, url = "/user-guide/data-analysis#visibility"): Hit => ({ score: 1, chunk: { id: "x", source: "guide", lang: "en", title: "Visibility score", url, text } });

Deno.test("a plain answer streams through and reports usage", async () => {
  const { stream } = scripted([[{ type: "text", delta: "Hello " }, { type: "text", delta: "there." }, done()]]);
  const events: AgentEvent[] = [];
  const result = await runAgent([{ role: "user", content: "hi" }], [], { stream, search: () => [], runDataTool: () => Promise.resolve({}), send: (e) => events.push(e) });
  assertEquals(result.text, "Hello there.");
  assertEquals(events.map((e) => e.type), ["delta", "delta"]);
  assertEquals([result.usage.promptTokens, result.usage.cost, result.toolsUsed], [10, 0.001, []]);
});

Deno.test("a knowledge search is run, its results go back to the model, and links are kept as sources", async () => {
  const { stream, seen } = scripted([
    [done([{ id: "c1", name: "search_knowledge", arguments: '{"query":"visibility score"}' }])],
    [{ type: "text", delta: "It is the share of answers that mention you." }, done()],
  ]);
  const queries: string[] = [];
  const events: AgentEvent[] = [];
  const result = await runAgent([{ role: "user", content: "what is visibility" }], [KNOWLEDGE_TOOL], {
    stream, send: (e) => events.push(e), runDataTool: () => Promise.resolve({}),
    search: (q) => { queries.push(q); return [hit("The percentage of valid AI responses that mention the company.")]; },
  });
  assertEquals(queries, ["visibility score"]);
  assertEquals(events[0], { type: "status", tool: "search_knowledge" });
  const second = seen[1].messages;
  assertEquals(second.at(-2)?.role, "assistant");
  const tool = second.at(-1) as { role: string; tool_call_id: string; content: string };
  assertEquals([tool.role, tool.tool_call_id], ["tool", "c1"]);
  assert(tool.content.includes("Link: /user-guide/data-analysis#visibility"));
  assertEquals(result.sources, [{ title: "Visibility score", url: "/user-guide/data-analysis#visibility" }]);
});

Deno.test("a data tool result is passed on as JSON and numbers from it are accepted", async () => {
  const { stream } = scripted([
    [done([{ id: "c1", name: "get_visibility_metrics", arguments: "{}" }])],
    [{ type: "text", delta: "Your visibility is 32.5% across 20 responses." }, done()],
  ]);
  const result = await runAgent([{ role: "user", content: "why" }], [], {
    stream, send: () => {}, search: () => [],
    runDataTool: () => Promise.resolve({ series: [{ visibility_score_percent: 32.5, valid_responses: 20 }] }),
  });
  assertEquals(result.toolsUsed, ["get_visibility_metrics"]);
  assertEquals(result.unverifiedNumbers, []);
});

Deno.test("a figure that is in neither the data nor the documentation is flagged", async () => {
  const { stream } = scripted([
    [done([{ id: "c1", name: "get_visibility_metrics", arguments: "{}" }])],
    [{ type: "text", delta: "Visibility is 32.5% and rose 17.3 points. Rank 3 of 5." }, done()],
  ]);
  const result = await runAgent([{ role: "user", content: "why" }], [], {
    stream, send: () => {}, search: () => [], runDataTool: () => Promise.resolve({ visibility_score_percent: 32.5 }),
  });
  assertEquals(result.unverifiedNumbers, ["17.3"]);
});

Deno.test("numbers the user typed are not flagged", async () => {
  const { stream } = scripted([[{ type: "text", delta: "Yes, 1234 is fine." }, done()]]);
  const result = await runAgent([{ role: "user", content: "is 1234 ok" }], [], { stream, send: () => {}, search: () => [], runDataTool: () => Promise.resolve({}) }, { userText: "is 1234 ok" });
  assertEquals(result.unverifiedNumbers, []);
});

Deno.test("the last round offers no tools so the model must answer", async () => {
  const looping = Array.from({ length: 3 }, () => [done([{ id: "c", name: "search_knowledge", arguments: '{"query":"x"}' }])] as Script);
  const { stream, seen } = scripted([...looping, [{ type: "text", delta: "Final." }, done()]]);
  const result = await runAgent([{ role: "user", content: "q" }], [KNOWLEDGE_TOOL], { stream, send: () => {}, search: () => [], runDataTool: () => Promise.resolve({}) }, { maxRounds: 4 });
  assertEquals(seen.map((s) => s.tools.length), [1, 1, 1, 0]);
  assertEquals(result.text, "Final.");
});

Deno.test("at most four tool calls run per round and bad arguments become an empty object", async () => {
  const calls = Array.from({ length: 6 }, (_, i) => ({ id: "c" + i, name: "list_prompts", arguments: i === 0 ? "{not json" : "{}" }));
  const { stream } = scripted([[done(calls)], [{ type: "text", delta: "ok" }, done()]]);
  const ran: unknown[] = [];
  await runAgent([{ role: "user", content: "q" }], [], { stream, send: () => {}, search: () => [], runDataTool: (_n, args) => { ran.push(args); return Promise.resolve({}); } });
  assertEquals(ran.length, 4);
  assertEquals(ran[0], {});
});

Deno.test("long tool output is shortened before it goes back to the model", async () => {
  const { stream, seen } = scripted([[done([{ id: "c1", name: "list_prompts", arguments: "{}" }])], [{ type: "text", delta: "ok" }, done()]]);
  await runAgent([{ role: "user", content: "q" }], [], { stream, send: () => {}, search: () => [], runDataTool: () => Promise.resolve({ big: "x".repeat(20000) }) });
  const tool = seen[1].messages.at(-1) as { content: string };
  assert(tool.content.length < 7100 && tool.content.endsWith("[output shortened]"));
});
