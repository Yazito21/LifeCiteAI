// Streaming chat completion through OpenRouter, with tool calling. Text is yielded as it arrives;
// tool calls are collected and returned once the reply has finished.

export type ToolCall = { id: string; name: string; arguments: string };
export type ChatMsg =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: { id: string; type: "function"; function: { name: string; arguments: string } }[] }
  | { role: "tool"; tool_call_id: string; content: string };
export type ToolSpec = { type: "function"; function: { name: string; description: string; parameters: Record<string, unknown> } };
export type Usage = { promptTokens: number; completionTokens: number; cost: number | null };
export type StreamEvent =
  | { type: "text"; delta: string }
  | { type: "done"; toolCalls: ToolCall[]; usage: Usage; model: string };

type Deps = { apiKey?: string; model?: string; fetch?: typeof fetch; timeoutMs?: number; temperature?: number };

const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
export const CHAT_MODEL = "anthropic/claude-haiku-5.5";

/** Parses one OpenRouter event stream into text pieces and, at the end, the tool calls and token use. */
export async function* parseStream(body: ReadableStream<Uint8Array>, model: string): AsyncGenerator<StreamEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const calls = new Map<number, ToolCall>();
  const usage: Usage = { promptTokens: 0, completionTokens: 0, cost: null };
  let finished = false;
  let usedModel = model;

  const handle = function* (data: string): Generator<StreamEvent> {
    if (data === "[DONE]") { finished = true; return; }
    let payload: Record<string, unknown>;
    try { payload = JSON.parse(data); } catch { return; }
    if (typeof payload.model === "string") usedModel = payload.model;
    const u = payload.usage as { prompt_tokens?: number; completion_tokens?: number; cost?: number } | undefined;
    if (u) {
      usage.promptTokens = Number(u.prompt_tokens) || usage.promptTokens;
      usage.completionTokens = Number(u.completion_tokens) || usage.completionTokens;
      if (typeof u.cost === "number") usage.cost = u.cost;
    }
    const choice = (payload.choices as { delta?: Record<string, unknown> }[] | undefined)?.[0];
    const delta = choice?.delta;
    if (!delta) return;
    if (typeof delta.content === "string" && delta.content) yield { type: "text", delta: delta.content };
    for (const part of (delta.tool_calls as { index?: number; id?: string; function?: { name?: string; arguments?: string } }[] | undefined) ?? []) {
      const index = part.index ?? 0;
      const call = calls.get(index) ?? { id: "", name: "", arguments: "" };
      if (part.id) call.id = part.id;
      if (part.function?.name) call.name += part.function.name;
      if (part.function?.arguments) call.arguments += part.function.arguments;
      calls.set(index, call);
    }
  };

  try {
    while (!finished) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline: number;
      while ((newline = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, newline).replace(/\r$/, "");
        buffer = buffer.slice(newline + 1);
        if (line.startsWith("data:")) yield* handle(line.slice(5).trim());
      }
    }
    if (buffer.startsWith("data:")) yield* handle(buffer.slice(5).trim());
  } finally {
    try { await reader.cancel(); } catch { /* already closed */ }
  }
  const toolCalls = [...calls.entries()].sort((a, b) => a[0] - b[0]).map(([, call]) => call).filter((call) => call.name);
  yield { type: "done", toolCalls, usage, model: usedModel };
}

export async function* streamChat(messages: ChatMsg[], tools: ToolSpec[], maxTokens: number, deps: Deps = {}): AsyncGenerator<StreamEvent> {
  const apiKey = deps.apiKey ?? Deno.env.get("OPENROUTER_API_KEY") ?? "";
  if (!apiKey) throw new Error("AI_NOT_CONFIGURED");
  const model = deps.model || Deno.env.get("OPENROUTER_CHAT_MODEL") || CHAT_MODEL;
  const doFetch = deps.fetch ?? fetch;
  const request = () => doFetch(ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + apiKey,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://lifewood-ai-visibility.vercel.app",
      "X-Title": "Lifewood AI Visibility",
    },
    body: JSON.stringify({
      model, messages, max_tokens: maxTokens, temperature: deps.temperature ?? 0.2, stream: true,
      ...(tools.length ? { tools, tool_choice: "auto" } : {}),
      usage: { include: true },
    }),
    signal: AbortSignal.timeout(Math.min(deps.timeoutMs ?? 40_000, 60_000)),
  });

  let response: Response | null = null;
  for (let attempt = 0; attempt < 2 && !response; attempt++) {
    try {
      const candidate = await request();
      if (candidate.status === 402) throw new Error("AI_CREDIT_EXHAUSTED");
      if (candidate.status === 429 || candidate.status >= 500) { await candidate.body?.cancel(); continue; }
      if (!candidate.ok) {
        console.error("OPENROUTER_CHAT_FAILED", candidate.status, (await candidate.text()).slice(0, 300));
        throw new Error("AI_UNAVAILABLE");
      }
      response = candidate;
    } catch (error) {
      if (error instanceof Error && (error.message === "AI_CREDIT_EXHAUSTED" || error.message === "AI_UNAVAILABLE")) throw error;
      // A network error or timeout: try once more.
    }
  }
  if (!response?.body) throw new Error("AI_UNAVAILABLE");
  yield* parseStream(response.body, model);
}
