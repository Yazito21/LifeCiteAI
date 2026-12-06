// Answer-engine clients for every provider except ChatGPT (which stays in index.ts).
// Each client returns the same shape as callChatGPT so citation extraction, mention detection and scoring are unchanged.
// Engines with built-in web search return their sources; engines without it (DeepSeek) return an answer with no citations.

export type Source = { url: string; title: string; source: string };
export type ProviderAnswer = {
  text: string;
  raw: unknown;
  model: string;
  citations: Source[];
  researchSources: Source[];
  providerError?: string;
};
export type SearchMarketLike = { type: "approximate"; country: string; timezone?: string } | null;
type Fetcher = typeof fetch;

export const ANSWER_PROVIDERS = ["chatgpt", "gemini", "perplexity", "claude", "deepseek", "doubao", "kimi", "qwen"] as const;
export type AnswerProvider = (typeof ANSWER_PROVIDERS)[number];

const TIMEOUT_MS = 65_000;

function httpUrl(value: unknown): value is string {
  return typeof value === "string" && (value.startsWith("http://") || value.startsWith("https://"));
}
function dedupe(items: Source[]): Source[] {
  return [...new Map(items.filter((item) => httpUrl(item.url)).map((item) => [item.url, item])).values()];
}
function failure(status: number, payload: any, fallback: string, model: string): ProviderAnswer {
  const message = String(payload?.error?.message ?? payload?.message ?? payload?.error ?? fallback).slice(0, 500);
  return {
    text: "", raw: { http_status: status, error: payload?.error ?? payload }, model: String(payload?.model ?? model),
    citations: [], researchSources: [], providerError: "PROVIDER_HTTP_" + status + ": " + message,
  };
}

async function post(url: string, headers: Record<string, string>, body: unknown, fetcher: Fetcher) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetcher(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, signal: controller.signal, body: JSON.stringify(body) });
    const payload = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, payload };
  } finally { clearTimeout(timeout); }
}

/** OpenAI-style Responses payload (used by Doubao and Qwen): message text, url_citation annotations and web_search sources. */
export function parseResponsesPayload(payload: any, model: string): ProviderAnswer {
  const textParts: string[] = [];
  const citations: Source[] = [];
  const researchSources: Source[] = [];
  for (const item of (Array.isArray(payload?.output) ? payload.output : [])) {
    if (item?.type === "message" && Array.isArray(item.content)) {
      for (const content of item.content) {
        if (content?.type === "output_text" && typeof content.text === "string") textParts.push(content.text);
        for (const annotation of (Array.isArray(content?.annotations) ? content.annotations : [])) {
          if (annotation?.type === "url_citation" && typeof annotation.url === "string") citations.push({ url: annotation.url, title: String(annotation.title ?? ""), source: "url_citation" });
        }
      }
    }
    if (item?.type === "web_search_call" && Array.isArray(item?.action?.sources)) {
      for (const source of item.action.sources) if (typeof source?.url === "string") researchSources.push({ url: source.url, title: String(source.title ?? ""), source: "web_search_source" });
    }
  }
  const providerError = payload?.status && payload.status !== "completed"
    ? "PROVIDER_RESPONSE_" + String(payload.status).toUpperCase() + ": response was not completed."
    : undefined;
  return { text: textParts.join("\n\n"), raw: payload, model: String(payload?.model ?? model), citations: dedupe(citations), researchSources: dedupe(researchSources), providerError };
}

async function callResponsesEngine(url: string, apiKey: string, prompt: string, modelId: string, systemPrompt: string, fetcher: Fetcher): Promise<ProviderAnswer> {
  const { ok, status, payload } = await post(url, { Authorization: "Bearer " + apiKey }, {
    model: modelId,
    tools: [{ type: "web_search" }],
    input: [
      { role: "system", content: [{ type: "input_text", text: systemPrompt }] },
      { role: "user", content: [{ type: "input_text", text: prompt }] },
    ],
  }, fetcher);
  if (!ok) return failure(status, payload, "Responses API request failed (" + status + ")", modelId);
  return parseResponsesPayload(payload, modelId);
}

/** Gemini returns grounding links through a Google redirect host; follow it once so citations carry the real site. */
async function resolveGroundingUrl(uri: string, title: string, fetcher: Fetcher): Promise<string> {
  try {
    if (new URL(uri).hostname !== "vertexaisearch.cloud.google.com") return uri;
    const response = await fetcher(uri, { method: "GET", redirect: "manual" });
    const location = response.headers.get("location");
    if (httpUrl(location)) return location;
  } catch { /* fall through to the title */ }
  return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(title) ? "https://" + title : uri;
}

export function parseGemini(payload: any, model: string): { text: string; chunks: Array<{ uri: string; title: string }>; error?: string } {
  const candidate = payload?.candidates?.[0];
  const text = (Array.isArray(candidate?.content?.parts) ? candidate.content.parts : []).map((part: any) => typeof part?.text === "string" ? part.text : "").filter(Boolean).join("\n\n");
  const chunks = (Array.isArray(candidate?.groundingMetadata?.groundingChunks) ? candidate.groundingMetadata.groundingChunks : [])
    .map((chunk: any) => ({ uri: String(chunk?.web?.uri ?? ""), title: String(chunk?.web?.title ?? "") })).filter((chunk: { uri: string }) => chunk.uri);
  const finish = candidate?.finishReason;
  const error = !candidate ? "PROVIDER_RESPONSE_EMPTY: no candidates returned." : finish && finish !== "STOP" && finish !== "MAX_TOKENS" ? "PROVIDER_RESPONSE_" + String(finish).toUpperCase() + ": response was not completed." : undefined;
  void model;
  return { text, chunks, error };
}

async function callGemini(apiKey: string, prompt: string, modelId: string, systemPrompt: string, fetcher: Fetcher): Promise<ProviderAnswer> {
  const { ok, status, payload } = await post(
    "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(modelId) + ":generateContent",
    { "x-goog-api-key": apiKey },
    { systemInstruction: { parts: [{ text: systemPrompt }] }, contents: [{ role: "user", parts: [{ text: prompt }] }], tools: [{ google_search: {} }], generationConfig: { temperature: 0.2 } },
    fetcher,
  );
  if (!ok) return failure(status, payload, "Gemini API request failed (" + status + ")", modelId);
  const parsed = parseGemini(payload, modelId);
  const sources: Source[] = [];
  for (const chunk of parsed.chunks) sources.push({ url: await resolveGroundingUrl(chunk.uri, chunk.title, fetcher), title: chunk.title, source: "grounding_chunk" });
  const unique = dedupe(sources);
  return { text: parsed.text, raw: payload, model: String(payload?.modelVersion ?? modelId), citations: unique, researchSources: unique, providerError: parsed.error };
}

export function parsePerplexity(payload: any, model: string): ProviderAnswer {
  const text = String(payload?.choices?.[0]?.message?.content ?? "");
  const sources: Source[] = [];
  for (const result of (Array.isArray(payload?.search_results) ? payload.search_results : [])) if (typeof result?.url === "string") sources.push({ url: result.url, title: String(result.title ?? ""), source: "search_result" });
  for (const url of (Array.isArray(payload?.citations) ? payload.citations : [])) if (typeof url === "string") sources.push({ url, title: "", source: "citation" });
  const unique = dedupe(sources);
  return { text, raw: payload, model: String(payload?.model ?? model), citations: unique, researchSources: unique, providerError: text ? undefined : "PROVIDER_RESPONSE_EMPTY: no answer returned." };
}

async function callPerplexity(apiKey: string, prompt: string, modelId: string, systemPrompt: string, market: SearchMarketLike, fetcher: Fetcher): Promise<ProviderAnswer> {
  const { ok, status, payload } = await post("https://api.perplexity.ai/chat/completions", { Authorization: "Bearer " + apiKey }, {
    model: modelId, temperature: 0.2,
    messages: [{ role: "system", content: systemPrompt }, { role: "user", content: prompt }],
    ...(market ? { web_search_options: { user_location: { country: market.country } } } : {}),
  }, fetcher);
  if (!ok) return failure(status, payload, "Perplexity API request failed (" + status + ")", modelId);
  return parsePerplexity(payload, modelId);
}

export function parseClaude(payload: any, model: string): ProviderAnswer {
  const textParts: string[] = [];
  const citations: Source[] = [];
  const researchSources: Source[] = [];
  for (const block of (Array.isArray(payload?.content) ? payload.content : [])) {
    if (block?.type === "text" && typeof block.text === "string") {
      textParts.push(block.text);
      for (const citation of (Array.isArray(block.citations) ? block.citations : [])) if (typeof citation?.url === "string") citations.push({ url: citation.url, title: String(citation.title ?? ""), source: "url_citation" });
    }
    if (block?.type === "web_search_tool_result" && Array.isArray(block.content)) {
      for (const result of block.content) if (typeof result?.url === "string") researchSources.push({ url: result.url, title: String(result.title ?? ""), source: "web_search_source" });
    }
  }
  const stop = payload?.stop_reason;
  const providerError = stop && stop !== "end_turn" && stop !== "max_tokens" && stop !== "stop_sequence" && stop !== "pause_turn"
    ? "PROVIDER_RESPONSE_" + String(stop).toUpperCase() + ": response was not completed." : undefined;
  return { text: textParts.join(""), raw: payload, model: String(payload?.model ?? model), citations: dedupe(citations), researchSources: dedupe(researchSources), providerError };
}

async function callClaude(apiKey: string, prompt: string, modelId: string, systemPrompt: string, market: SearchMarketLike, fetcher: Fetcher): Promise<ProviderAnswer> {
  const { ok, status, payload } = await post("https://api.anthropic.com/v1/messages", { "x-api-key": apiKey, "anthropic-version": "2023-06-01" }, {
    model: modelId, max_tokens: 4096, temperature: 0.2, system: systemPrompt,
    tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 5, ...(market ? { user_location: market } : {}) }],
    messages: [{ role: "user", content: prompt }],
  }, fetcher);
  if (!ok) return failure(status, payload, "Anthropic API request failed (" + status + ")", modelId);
  return parseClaude(payload, modelId);
}

/** Plain OpenAI-compatible chat completion. DeepSeek has no built-in web search, so its answers carry no citations. */
async function callDeepSeek(apiKey: string, prompt: string, modelId: string, systemPrompt: string, fetcher: Fetcher): Promise<ProviderAnswer> {
  const { ok, status, payload } = await post("https://api.deepseek.com/chat/completions", { Authorization: "Bearer " + apiKey }, {
    model: modelId, temperature: 0.2, stream: false,
    messages: [{ role: "system", content: systemPrompt }, { role: "user", content: prompt }],
  }, fetcher);
  if (!ok) return failure(status, payload, "DeepSeek API request failed (" + status + ")", modelId);
  const text = String(payload?.choices?.[0]?.message?.content ?? "");
  return { text, raw: payload, model: String(payload?.model ?? modelId), citations: [], researchSources: [], providerError: text ? undefined : "PROVIDER_RESPONSE_EMPTY: no answer returned." };
}

/** Kimi's built-in $web_search: the model asks for a search, the arguments are echoed back, and Moonshot runs it. */
async function callKimi(apiKey: string, prompt: string, modelId: string, systemPrompt: string, fetcher: Fetcher): Promise<ProviderAnswer> {
  const messages: any[] = [{ role: "system", content: systemPrompt }, { role: "user", content: prompt }];
  const tools = [{ type: "builtin_function", function: { name: "$web_search" } }];
  const trace: unknown[] = [];
  for (let round = 0; round < 6; round++) {
    const { ok, status, payload } = await post("https://api.moonshot.ai/v1/chat/completions", { Authorization: "Bearer " + apiKey }, {
      model: modelId, messages, tools, thinking: { type: "disabled" }, max_tokens: 8192,
    }, fetcher);
    if (!ok) return failure(status, payload, "Moonshot API request failed (" + status + ")", modelId);
    trace.push(payload);
    const choice = payload?.choices?.[0];
    if (choice?.finish_reason === "tool_calls" && Array.isArray(choice.message?.tool_calls)) {
      messages.push(choice.message);
      for (const call of choice.message.tool_calls) {
        messages.push({ role: "tool", tool_call_id: call.id, name: call.function?.name, content: String(call.function?.arguments ?? "{}") });
      }
      continue;
    }
    const text = String(choice?.message?.content ?? "");
    return { text, raw: { rounds: trace }, model: String(payload?.model ?? modelId), citations: [], researchSources: [], providerError: text ? undefined : "PROVIDER_RESPONSE_EMPTY: no answer returned." };
  }
  return { text: "", raw: { rounds: trace }, model: modelId, citations: [], researchSources: [], providerError: "PROVIDER_RESPONSE_INCOMPLETE: search did not finish." };
}

export function callAnswerProvider(
  provider: Exclude<AnswerProvider, "chatgpt">,
  apiKey: string, prompt: string, modelId: string, systemPrompt: string, market: SearchMarketLike, fetcher: Fetcher = fetch,
): Promise<ProviderAnswer> {
  switch (provider) {
    case "gemini": return callGemini(apiKey, prompt, modelId, systemPrompt, fetcher);
    case "perplexity": return callPerplexity(apiKey, prompt, modelId, systemPrompt, market, fetcher);
    case "claude": return callClaude(apiKey, prompt, modelId, systemPrompt, market, fetcher);
    case "deepseek": return callDeepSeek(apiKey, prompt, modelId, systemPrompt, fetcher);
    case "kimi": return callKimi(apiKey, prompt, modelId, systemPrompt, fetcher);
    case "doubao": return callResponsesEngine("https://ark.cn-beijing.volces.com/api/v3/responses", apiKey, prompt, modelId, systemPrompt, fetcher);
    case "qwen": return callResponsesEngine("https://dashscope-intl.aliyuncs.com/api/v2/apps/protocols/compatible-mode/v1/responses", apiKey, prompt, modelId, systemPrompt, fetcher);
  }
}
