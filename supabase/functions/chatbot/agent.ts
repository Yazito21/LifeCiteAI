import { allowedNumbers, numbersIn } from "../site-audit/narrative.ts";
import { type ChatMsg, streamChat, type ToolCall, type ToolSpec, type Usage } from "../_shared/openrouter-chat.ts";
import type { Hit } from "./search.ts";

export type AgentEvent =
  | { type: "status"; tool: string }
  | { type: "delta"; text: string };

export const KNOWLEDGE_TOOL: ToolSpec = {
  type: "function",
  function: {
    name: "search_knowledge",
    description: "Searches the platform's documentation: every feature and page, how each metric is calculated, the glossary, limits, FAQ, and the meaning of error codes and on-screen messages. Search in the user's language; if few results, search again in English.",
    parameters: { type: "object", properties: { query: { type: "string", description: "A few distinctive words, a metric name, an error code or an error message." } }, required: ["query"] },
  },
};

const MAX_TOOL_OUTPUT = 7000;
const MAX_CALLS_PER_ROUND = 4;
const SMALL_NUMBERS = new Set(Array.from({ length: 11 }, (_, i) => String(i)));

type Deps = {
  stream?: typeof streamChat;
  search: (query: string) => Hit[];
  runDataTool: (name: string, args: Record<string, unknown>) => Promise<unknown>;
  send: (event: AgentEvent) => void;
};

export type AgentResult = {
  text: string;
  usage: Usage;
  model: string;
  toolsUsed: string[];
  sources: { title: string; url: string }[];
  /** Numbers in the answer that are not in the data the model was given. */
  unverifiedNumbers: string[];
};

function parseArgs(raw: string): Record<string, unknown> {
  try {
    const value = JSON.parse(raw || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}

function limit(text: string): string {
  return text.length > MAX_TOOL_OUTPUT ? text.slice(0, MAX_TOOL_OUTPUT) + "\n[output shortened]" : text;
}

export async function runAgent(messages: ChatMsg[], tools: ToolSpec[], deps: Deps, options: { maxRounds?: number; maxTokens?: number; userText?: string } = {}): Promise<AgentResult> {
  const stream = deps.stream ?? streamChat;
  const maxRounds = options.maxRounds ?? 4;
  const conversation = [...messages];
  const usage: Usage = { promptTokens: 0, completionTokens: 0, cost: null };
  const toolsUsed: string[] = [];
  const sources = new Map<string, { title: string; url: string }>();
  const toolFacts: unknown[] = [];
  const groundText: string[] = [options.userText ?? ""];
  let model = "";
  let answer = "";

  for (let round = 0; round < maxRounds; round++) {
    // On the last round no tools are offered, so the model has to answer with what it has.
    const offered = round === maxRounds - 1 ? [] : tools;
    let calls: ToolCall[] = [];
    let roundText = "";
    for await (const event of stream(conversation, offered, options.maxTokens ?? 900)) {
      if (event.type === "text") {
        roundText += event.delta;
        deps.send({ type: "delta", text: event.delta });
      } else {
        calls = event.toolCalls;
        usage.promptTokens += event.usage.promptTokens;
        usage.completionTokens += event.usage.completionTokens;
        if (event.usage.cost !== null) usage.cost = (usage.cost ?? 0) + event.usage.cost;
        model = event.model;
      }
    }
    answer += roundText;
    if (!calls.length) break;

    const used = calls.slice(0, MAX_CALLS_PER_ROUND);
    const ids = used.map((call) => call.id || crypto.randomUUID());
    conversation.push({
      role: "assistant",
      content: roundText || null,
      tool_calls: used.map((call, index) => ({ id: ids[index], type: "function" as const, function: { name: call.name, arguments: call.arguments || "{}" } })),
    });
    for (const [index, call] of used.entries()) {
      const id = ids[index];
      const args = parseArgs(call.arguments);
      deps.send({ type: "status", tool: call.name });
      toolsUsed.push(call.name);
      let output: string;
      if (call.name === "search_knowledge") {
        const hits = deps.search(String(args.query ?? "").slice(0, 300));
        for (const hit of hits) {
          groundText.push(hit.chunk.text);
          if (hit.chunk.url) sources.set(hit.chunk.url, { title: hit.chunk.title, url: hit.chunk.url });
        }
        output = hits.length
          ? hits.map((hit) => `### ${hit.chunk.title}${hit.chunk.url ? `\nLink: ${hit.chunk.url}` : ""}\n${hit.chunk.text}`).join("\n\n")
          : "No matching documentation was found. Try different words.";
      } else {
        const result = await deps.runDataTool(call.name, args);
        toolFacts.push(result);
        output = JSON.stringify(result);
      }
      conversation.push({ role: "tool", tool_call_id: id, content: limit(output) });
    }
  }

  const allowed = allowedNumbers({ company: "", facts: { values: toolFacts } });
  for (const text of groundText) for (const n of numbersIn(text)) allowed.add(n);
  const unverified = [...numbersIn(answer)].filter((n) => !allowed.has(n) && !SMALL_NUMBERS.has(n) && !/^20[2-3]\d$/.test(n));
  return { text: answer, usage, model, toolsUsed, sources: [...sources.values()].slice(0, 5), unverifiedNumbers: unverified.slice(0, 8) };
}
