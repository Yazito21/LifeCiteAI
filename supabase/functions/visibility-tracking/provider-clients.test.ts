import assert from "node:assert/strict";
import test from "node:test";
import { callAnswerProvider, parseClaude, parseGemini, parsePerplexity, parseResponsesPayload } from "./provider-clients.ts";

function mock(responses: unknown[], status = 200) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  let index = 0;
  const fetcher = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    const body = responses[Math.min(index++, responses.length - 1)];
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  return { fetcher, calls };
}

test("Doubao and Qwen read Responses-style answers and url citations", async () => {
  const payload = { status: "completed", model: "m", output: [{ type: "message", content: [{ type: "output_text", text: "Answer", annotations: [{ type: "url_citation", url: "https://a.com/x", title: "A" }] }] }] };
  for (const [provider, host] of [["doubao", "ark.cn-beijing.volces.com"], ["qwen", "dashscope-intl.aliyuncs.com"]] as const) {
    const { fetcher, calls } = mock([payload]);
    const answer = await callAnswerProvider(provider, "key", "q", "model-x", "system", null, fetcher);
    assert.equal(answer.text, "Answer");
    assert.deepEqual(answer.citations.map((c) => c.url), ["https://a.com/x"]);
    assert.ok(calls[0].url.includes(host));
    assert.equal((calls[0].init.headers as Record<string, string>).Authorization, "Bearer key");
    assert.equal(JSON.parse(String(calls[0].init.body)).tools[0].type, "web_search");
  }
});

test("Gemini grounding chunks become citations; redirect links fall back to the site title", async () => {
  const payload = { modelVersion: "gemini-x", candidates: [{ finishReason: "STOP", content: { parts: [{ text: "Hello" }] }, groundingMetadata: { groundingChunks: [{ web: { uri: "https://example.org/p", title: "example.org" } }] } }] };
  const { fetcher, calls } = mock([payload]);
  const answer = await callAnswerProvider("gemini", "k", "q", "gemini-3.5-flash-lite", "sys", null, fetcher);
  assert.equal(answer.text, "Hello");
  assert.deepEqual(answer.citations.map((c) => c.url), ["https://example.org/p"]);
  assert.equal((calls[0].init.headers as Record<string, string>)["x-goog-api-key"], "k");
  const parsed = parseGemini({ candidates: [] }, "m");
  assert.match(parsed.error ?? "", /EMPTY/);
});

test("Perplexity returns citations from search_results and citations", () => {
  const answer = parsePerplexity({ model: "sonar", choices: [{ message: { content: "Text" } }], search_results: [{ url: "https://a.com", title: "A" }], citations: ["https://a.com", "https://b.com"] }, "sonar");
  assert.deepEqual(answer.citations.map((c) => c.url), ["https://a.com", "https://b.com"]);
  assert.equal(parsePerplexity({ choices: [] }, "sonar").providerError?.startsWith("PROVIDER_RESPONSE_EMPTY"), true);
});

test("Claude joins text blocks and collects cited and searched sources", () => {
  const answer = parseClaude({ model: "c", stop_reason: "end_turn", content: [
    { type: "web_search_tool_result", content: [{ url: "https://s.com", title: "S" }] },
    { type: "text", text: "One ", citations: [{ type: "web_search_result_location", url: "https://s.com", title: "S" }] },
    { type: "text", text: "two" },
  ] }, "c");
  assert.equal(answer.text, "One two");
  assert.deepEqual(answer.citations.map((c) => c.url), ["https://s.com"]);
  assert.deepEqual(answer.researchSources.map((c) => c.url), ["https://s.com"]);
  assert.equal(parseClaude({ stop_reason: "refusal", content: [] }, "c").providerError?.startsWith("PROVIDER_RESPONSE_REFUSAL"), true);
});

test("DeepSeek answers have no citations because it has no built-in search", async () => {
  const { fetcher } = mock([{ model: "deepseek-flash", choices: [{ message: { content: "Plain answer" } }] }]);
  const answer = await callAnswerProvider("deepseek", "k", "q", "deepseek-flash", "sys", null, fetcher);
  assert.equal(answer.text, "Plain answer");
  assert.deepEqual(answer.citations, []);
});

test("Kimi echoes the $web_search arguments until the model gives a final answer", async () => {
  const { fetcher, calls } = mock([
    { choices: [{ finish_reason: "tool_calls", message: { role: "assistant", content: "", tool_calls: [{ id: "t1", function: { name: "$web_search", arguments: "{\"q\":1}" } }] } }] },
    { model: "kimi-k2.6", choices: [{ finish_reason: "stop", message: { role: "assistant", content: "Final" } }] },
  ]);
  const answer = await callAnswerProvider("kimi", "k", "q", "kimi-k2.6", "sys", null, fetcher);
  assert.equal(answer.text, "Final");
  assert.equal(calls.length, 2);
  const second = JSON.parse(String(calls[1].init.body)).messages;
  assert.equal(second.at(-1).role, "tool");
  assert.equal(second.at(-1).content, "{\"q\":1}");
});

test("HTTP errors keep the PROVIDER_HTTP prefix the retry logic reads", async () => {
  const { fetcher } = mock([{ error: { message: "Insufficient balance" } }], 429);
  const answer = await callAnswerProvider("qwen", "k", "q", "m", "sys", null, fetcher);
  assert.equal(answer.text, "");
  assert.match(answer.providerError ?? "", /^PROVIDER_HTTP_429: Insufficient balance/);
});

test("incomplete Responses payloads are reported", () => {
  assert.match(parseResponsesPayload({ status: "incomplete", output: [] }, "m").providerError ?? "", /^PROVIDER_RESPONSE_INCOMPLETE/);
});
