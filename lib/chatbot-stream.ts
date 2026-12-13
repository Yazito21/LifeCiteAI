// Reads the chatbot's event stream and turns failures into plain messages.

export type ChatSource = { title: string; url: string };
export type ChatEvent =
  | { type: "status"; tool: string }
  | { type: "delta"; text: string }
  | { type: "done"; sources: ChatSource[]; unverified_numbers: string[]; remaining: number }
  | { type: "error"; code: string; message: string };

/** Parses a server-sent event stream. Pieces may be split anywhere, and unreadable events are skipped. */
export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<ChatEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const parse = (block: string): ChatEvent | null => {
    const data = block.split("\n").filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim()).join("");
    if (!data) return null;
    try {
      const value = JSON.parse(data);
      return value && typeof value.type === "string" ? value as ChatEvent : null;
    } catch { return null; }
  };
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let split: number;
      while ((split = buffer.search(/\r?\n\r?\n/)) >= 0) {
        const block = buffer.slice(0, split);
        buffer = buffer.slice(split).replace(/^\r?\n\r?\n/, "");
        const event = parse(block);
        if (event) yield event;
      }
    }
    const last = parse(buffer);
    if (last) yield last;
  } finally {
    try { await reader.cancel(); } catch { /* already closed */ }
  }
}

export type Language = "en" | "zh";

export const CHAT_TEXT = {
  en: {
    title: "CiteBot",
    subtitle: "Ask about any page, number or message",
    open: "Open CiteBot",
    close: "Close",
    clear: "Clear chat",
    placeholder: "Ask a question…",
    send: "Send",
    stop: "Stop",
    welcome: "Hi, I'm CiteBot! I can explain how any page works, where a number comes from, what an error message means, and what your project's data shows.",
    working: "Thinking…",
    searching: "Searching the documentation…",
    lookingAtData: "Looking at your project's data…",
    learnMore: "Learn more",
    unverified: "Some figures could not be checked against the platform's data. Please confirm them on the page.",
    disclaimer: "AI can make mistakes. Check important figures on the page.",
    left: (n: number) => `${n} questions left today`,
    failed: "CiteBot could not answer. Please try again.",
    offline: "Could not reach CiteBot. Check your connection and try again.",
    signedOut: "Your session has expired. Sign in again to use CiteBot.",
    suggestions: {
      project: ["What does this page show?", "How is the visibility score calculated?", "Why might tracking fail?"],
      general: ["What can I do in this platform?", "What is share of voice?", "What does visibility rank mean?"],
    },
  },
  zh: {
    title: "CiteBot",
    subtitle: "可询问任何页面、数据或提示信息",
    open: "打开 CiteBot",
    close: "关闭",
    clear: "清空对话",
    placeholder: "请输入问题…",
    send: "发送",
    stop: "停止",
    welcome: "你好，我是 CiteBot！我可以解释各个页面的功能、数据的来源与算法、错误提示的含义，以及你的项目数据反映的情况。",
    working: "思考中…",
    searching: "正在查阅文档…",
    lookingAtData: "正在查看项目数据…",
    learnMore: "了解更多",
    unverified: "部分数字无法与平台数据核对，请在页面上确认。",
    disclaimer: "AI 可能出错，重要数据请以页面为准。",
    left: (n: number) => `今天还可提问 ${n} 次`,
    failed: "CiteBot 暂时无法回答，请重试。",
    offline: "无法连接到 CiteBot，请检查网络后重试。",
    signedOut: "登录已过期，请重新登录后使用 CiteBot。",
    suggestions: {
      project: ["这个页面显示什么？", "可见度得分是如何计算的？", "追踪为什么会失败？"],
      general: ["我可以在平台上做什么？", "什么是声量份额？", "可见度排名是什么意思？"],
    },
  },
} as const;

export function statusText(language: Language, tool: string): string {
  const text = CHAT_TEXT[language];
  if (tool === "search_knowledge") return text.searching;
  return tool ? text.lookingAtData : text.working;
}

/** A message for a request the server refused before streaming. */
export function failureMessage(language: Language, status: number, payload: { message?: unknown; error?: unknown } | null): string {
  const text = CHAT_TEXT[language];
  if (status === 401) return text.signedOut;
  const message = typeof payload?.message === "string" ? payload.message.trim() : "";
  // Server messages are written in English; keep them for limits and access problems, which need exact words.
  if (message && language === "en") return message;
  if (status === 429) return language === "zh" ? "今天的提问次数已用完，请明天再试，或查阅用户指南。" : message || text.failed;
  if (status === 403) return language === "zh" ? "您的账户无法访问此项目。" : message || text.failed;
  return text.failed;
}

/** The message for an error that arrives inside the stream. English keeps the server's words; Chinese has its own. */
export function errorText(language: Language, code: string, message: string): string {
  const text = CHAT_TEXT[language];
  if (language === "en") return message.trim() || text.failed;
  if (code === "AI_NOT_CONFIGURED") return "CiteBot 尚未设置，请管理员添加 OpenRouter 密钥。";
  if (code === "AI_CREDIT_EXHAUSTED") return "AI 额度已用完，CiteBot 暂不可用。请联系管理员为 OpenRouter 充值。";
  return text.failed;
}
