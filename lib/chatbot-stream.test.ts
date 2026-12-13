import test from "node:test";
import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { CHAT_TEXT, errorText, failureMessage, readEvents, statusText, type ChatEvent } from "./chatbot-stream.ts";
import { parseBlocks, safeLinks } from "./chatbot-text.ts";

function body(text: string, size = 7) {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (let i = 0; i < text.length; i += size) controller.enqueue(encoder.encode(text.slice(i, i + size)));
      controller.close();
    },
  });
}
async function collect(stream: ReadableStream<Uint8Array>) {
  const events: ChatEvent[] = [];
  for await (const event of readEvents(stream)) events.push(event);
  return events;
}

test("events split across reads are rejoined and unreadable ones skipped", async () => {
  const text = 'data: {"type":"status","tool":"search_knowledge"}\n\ndata: nonsense\n\ndata: {"type":"delta","text":"Hi 你好"}\n\ndata: {"type":"done","sources":[],"unverified_numbers":[],"remaining":5}\n\n';
  const events = await collect(body(text));
  deepStrictEqual(events.map((e) => e.type), ["status", "delta", "done"]);
  strictEqual((events[1] as { text: string }).text, "Hi 你好");
});

test("a final event without a closing blank line is still read", async () => {
  const events = await collect(body('data: {"type":"error","code":"X","message":"m"}\n'));
  strictEqual(events.length, 1);
});

test("both languages have the same suggestion counts and every text key", () => {
  deepStrictEqual(Object.keys(CHAT_TEXT.en).sort(), Object.keys(CHAT_TEXT.zh).sort());
  strictEqual(CHAT_TEXT.en.suggestions.project.length, CHAT_TEXT.zh.suggestions.project.length);
  strictEqual(CHAT_TEXT.zh.left(3).includes("3"), true);
});

test("status text depends on the tool", () => {
  strictEqual(statusText("en", "search_knowledge"), CHAT_TEXT.en.searching);
  strictEqual(statusText("zh", "get_visibility_metrics"), CHAT_TEXT.zh.lookingAtData);
});

test("refusals become readable messages", () => {
  strictEqual(failureMessage("en", 429, { message: "You have reached today's limit of 60 questions." }), "You have reached today's limit of 60 questions.");
  strictEqual(failureMessage("en", 401, null), CHAT_TEXT.en.signedOut);
  strictEqual(failureMessage("zh", 403, { message: "English text" }), "您的账户无法访问此项目。");
  strictEqual(failureMessage("en", 500, null), CHAT_TEXT.en.failed);
});

test("links to other sites over http or script addresses are reduced to their label", () => {
  strictEqual(safeLinks("[a](javascript:alert(1)) [b](http://x.test) [c](https://x.test/p) [d](/user-guide/faq#q) [e](/admin)"), "a b [c](https://x.test/p) [d](/user-guide/faq#q) e");
});

test("lists and paragraphs are recognised", () => {
  deepStrictEqual(parseBlocks("Intro line\ncontinues.\n\n- one\n- two\n\n1. first\n2. second\n\n### Heading"), [
    { kind: "p", text: "Intro line continues." },
    { kind: "ul", items: ["one", "two"] },
    { kind: "ol", items: ["first", "second"] },
    { kind: "p", text: "Heading" },
  ]);
});

test("errors inside the stream are shown in the user's language", () => {
  strictEqual(errorText("en", "AI_UNAVAILABLE", "The assistant didn't respond. Please try again."), "The assistant didn't respond. Please try again.");
  strictEqual(errorText("en", "X", "  "), CHAT_TEXT.en.failed);
  strictEqual(errorText("zh", "AI_CREDIT_EXHAUSTED", "English"), "AI 额度已用完，CiteBot 暂不可用。请联系管理员为 OpenRouter 充值。");
  strictEqual(errorText("zh", "CHATBOT_FAILED", "English"), CHAT_TEXT.zh.failed);
});
