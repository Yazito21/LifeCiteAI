import { assert, assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { parseStream, streamChat, type StreamEvent } from "./openrouter-chat.ts";

function body(lines: string[]) {
  const encoder = new TextEncoder();
  // Deliver the text in awkward pieces to prove that events split across reads are rejoined.
  const text = lines.join("\n") + "\n";
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (let i = 0; i < text.length; i += 17) controller.enqueue(encoder.encode(text.slice(i, i + 17)));
      controller.close();
    },
  });
}
async function collect(stream: AsyncGenerator<StreamEvent>) {
  const events: StreamEvent[] = [];
  for await (const event of stream) events.push(event);
  return events;
}

Deno.test("text pieces are yielded in order and usage is read from the last chunk", async () => {
  const events = await collect(parseStream(body([
    ": OPENROUTER PROCESSING",
    'data: {"model":"m1","choices":[{"delta":{"content":"Hel"}}]}',
    "",
    'data: {"choices":[{"delta":{"content":"lo"}}]}',
    'data: {"choices":[],"usage":{"prompt_tokens":12,"completion_tokens":3,"cost":0.0004}}',
    "data: [DONE]",
  ]), "fallback"));
  assertEquals(events.filter((e) => e.type === "text").map((e) => (e as { delta: string }).delta).join(""), "Hello");
  const done = events.at(-1) as Extract<StreamEvent, { type: "done" }>;
  assertEquals([done.usage.promptTokens, done.usage.completionTokens, done.usage.cost, done.model], [12, 3, 0.0004, "m1"]);
  assertEquals(done.toolCalls, []);
});

Deno.test("tool calls arrive in fragments and are put back together", async () => {
  const events = await collect(parseStream(body([
    'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"c1","function":{"name":"get_visi","arguments":"{\\"da"}}]}}]}',
    'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"name":"bility","arguments":"ys\\":7}"}}]}}]}',
    'data: {"choices":[{"delta":{"tool_calls":[{"index":1,"id":"c2","function":{"name":"list_prompts","arguments":"{}"}}]}}]}',
    "data: [DONE]",
  ]), "m"));
  const done = events.at(-1) as Extract<StreamEvent, { type: "done" }>;
  assertEquals(done.toolCalls, [
    { id: "c1", name: "get_visibility", arguments: '{"days":7}' },
    { id: "c2", name: "list_prompts", arguments: "{}" },
  ]);
});

Deno.test("garbage lines are ignored", async () => {
  const events = await collect(parseStream(body(["data: not json", 'data: {"choices":[{"delta":{"content":"ok"}}]}', "data: [DONE]"]), "m"));
  assertEquals(events.filter((e) => e.type === "text").length, 1);
});

Deno.test("a missing key is reported before any request", async () => {
  Deno.env.delete("OPENROUTER_API_KEY");
  await assertRejects(() => collect(streamChat([], [], 10)), Error, "AI_NOT_CONFIGURED");
});

Deno.test("credit exhaustion and outages become plain error codes", async () => {
  const make = (status: number) => (() => Promise.resolve(new Response("x", { status }))) as unknown as typeof fetch;
  await assertRejects(() => collect(streamChat([], [], 10, { apiKey: "k", fetch: make(402) })), Error, "AI_CREDIT_EXHAUSTED");
  await assertRejects(() => collect(streamChat([], [], 10, { apiKey: "k", fetch: make(503) })), Error, "AI_UNAVAILABLE");
  await assertRejects(() => collect(streamChat([], [], 10, { apiKey: "k", fetch: make(400) })), Error, "AI_UNAVAILABLE");
});

Deno.test("one retry after a rate limit succeeds", async () => {
  let calls = 0;
  const fetcher = (() => {
    calls++;
    return Promise.resolve(calls === 1 ? new Response("x", { status: 429 }) : new Response(body(['data: {"choices":[{"delta":{"content":"hi"}}]}', "data: [DONE]"])));
  }) as unknown as typeof fetch;
  const events = await collect(streamChat([], [], 10, { apiKey: "k", fetch: fetcher }));
  assertEquals(calls, 2);
  assert(events.some((e) => e.type === "text"));
});

Deno.test("the request asks for a stream with usage and passes the tools", async () => {
  let sent: Record<string, unknown> = {};
  const fetcher = ((_: unknown, init: RequestInit) => {
    sent = JSON.parse(String(init.body));
    return Promise.resolve(new Response(body(["data: [DONE]"])));
  }) as unknown as typeof fetch;
  await collect(streamChat([{ role: "user", content: "x" }], [{ type: "function", function: { name: "t", description: "d", parameters: { type: "object" } } }], 99, { apiKey: "k", fetch: fetcher, model: "some/model" }));
  assertEquals([sent.stream, sent.model, sent.max_tokens, sent.tool_choice], [true, "some/model", 99, "auto"]);
  assertEquals((sent.usage as { include: boolean }).include, true);
});
