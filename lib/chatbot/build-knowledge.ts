// Builds the chatbot's knowledge file from the platform's own sources, so the answers follow the real
// wording of the User Guide, the metric definitions, the on-screen text and the server error messages.
// The result is committed as supabase/functions/chatbot/knowledge.generated.json (run `npm run chatbot:knowledge`).

import type { Block, GuidePage, L } from "../user-guide/types.ts";

export type KnowledgeChunk = {
  id: string;
  /** Where the text comes from: the guide, metric definitions, interface text or error messages. */
  source: "guide" | "metric" | "ui" | "error" | "navigation";
  lang: "en" | "zh" | "both";
  title: string;
  /** Internal address the answer can link to. */
  url?: string;
  text: string;
};

export type KnowledgeInputs = {
  guidePages: GuidePage[];
  metrics: Record<string, { label: string; short: string; detail: string[] }>;
  /** Contents of components/language-provider.tsx (the English to Chinese dictionary). */
  languageProviderSource: string;
  /** Contents of every supabase/functions/<name>/index.ts, keyed by function name. */
  functionSources: Record<string, string>;
  /** Contents of components/project-shell.tsx (the tab list). */
  projectShellSource: string;
  /** Contents of app/project/[projectId]/settings/page.tsx (maps delete-project error codes to text). */
  settingsSource: string;
};

const MAX_CHUNK = 2600;

function pick(value: L, lang: "en" | "zh") {
  return value[lang];
}

function blockText(block: Block, lang: "en" | "zh"): string {
  const p = (v: L) => pick(v, lang);
  switch (block.t) {
    case "h2": return "";
    case "h3": return `### ${p(block.text)}`;
    case "p": return p(block.text);
    case "ul": return block.items.map((item) => `- ${p(item)}`).join("\n");
    case "ol": return block.items.map((item, i) => `${i + 1}. ${p(item)}`).join("\n");
    case "callout": return `${block.title ? p(block.title) + ": " : ""}${p(block.text)}`;
    case "formula": return `${p(block.name)}: ${block.expr}${block.where ? "\n" + block.where.map((w) => `- ${p(w)}`).join("\n") : ""}`;
    case "example": return `${p(block.title)}\n${block.lines.map((line) => `- ${p(line)}`).join("\n")}`;
    case "table": {
      const head = block.head.map(p);
      return block.rows.map((row) => row.map((cell, i) => (head[i] ? `${head[i]}: ` : "") + p(cell)).join(" | ")).join("\n");
    }
    case "pipeline": return block.steps.map((s, i) => `${i + 1}. ${p(s.title)}: ${p(s.text)}`).join("\n");
    case "cards": return block.items.map((c) => `- ${p(c.title)}: ${p(c.text)}`).join("\n");
    case "terms": return block.items.map((t) => `${p(t.term)}: ${p(t.def)}${t.how ? " How it is obtained: " + p(t.how) : ""}`).join("\n");
    case "faq": return block.items.map((f) => `Q: ${p(f.q)}\nA: ${p(f.a)}`).join("\n");
    case "figure": return p(block.caption);
  }
}

/** Splits long text at paragraph breaks so no chunk is much longer than MAX_CHUNK characters. */
export function splitText(text: string, max = MAX_CHUNK): string[] {
  if (text.length <= max) return [text];
  const out: string[] = [];
  let current = "";
  for (const paragraph of text.split(/\n(?=\S)/)) {
    if (current && current.length + paragraph.length + 1 > max) { out.push(current); current = ""; }
    if (paragraph.length > max) {
      // A single very long block: cut at sentence ends.
      for (const sentence of paragraph.split(/(?<=[.!?。！？])\s*/)) {
        if (current && current.length + sentence.length + 1 > max) { out.push(current); current = ""; }
        current += (current ? " " : "") + sentence;
      }
    } else current += (current ? "\n" : "") + paragraph;
  }
  if (current) out.push(current);
  return out;
}

function guideChunks(pages: GuidePage[]): KnowledgeChunk[] {
  const chunks: KnowledgeChunk[] = [];
  for (const page of pages) {
    for (const lang of ["en", "zh"] as const) {
      const base = page.slug ? `/user-guide/${page.slug}` : "/user-guide";
      let section = { id: "", title: pick(page.title, lang) };
      let parts: string[] = [`${pick(page.title, lang)}. ${pick(page.summary, lang)}`];
      const flush = () => {
        const text = parts.filter(Boolean).join("\n").trim();
        parts = [];
        if (!text) return;
        splitText(text).forEach((piece, index) => {
          chunks.push({
            id: `guide/${page.slug || "overview"}${section.id ? "#" + section.id : ""}/${lang}${index ? "/" + (index + 1) : ""}`,
            source: "guide",
            lang,
            title: section.title === pick(page.title, lang) ? section.title : `${pick(page.title, lang)}: ${section.title}`,
            url: section.id ? `${base}#${section.id}` : base,
            text: piece,
          });
        });
      };
      for (const block of page.blocks) {
        if (block.t === "h2") {
          flush();
          section = { id: block.id, title: pick(block.text, lang) };
          parts = [pick(block.text, lang)];
        } else parts.push(blockText(block, lang));
      }
      flush();
    }
  }
  return chunks;
}

function metricChunks(metrics: KnowledgeInputs["metrics"]): KnowledgeChunk[] {
  return Object.entries(metrics).map(([key, m]) => ({
    id: `metric/${key}`,
    source: "metric" as const,
    lang: "en" as const,
    title: `Metric definition: ${m.label}`,
    url: "/user-guide/data-analysis",
    text: [`${m.label} (${key}). ${m.short}`, ...m.detail.map((d) => `- ${d}`)].join("\n"),
  }));
}

const DICTIONARY_LINE = /^\s*"((?:[^"\\]|\\.)*)":\s*"((?:[^"\\]|\\.)*)",?\s*$/;

/** The English to Chinese pairs of the platform's interface text. */
export function readDictionary(source: string): [string, string][] {
  const start = source.indexOf("const zh: Record<string, string> = {");
  if (start < 0) return [];
  const pairs: [string, string][] = [];
  for (const line of source.slice(start).split("\n").slice(1)) {
    if (line.startsWith("};")) break;
    const match = line.match(DICTIONARY_LINE);
    if (!match) continue;
    try { pairs.push([JSON.parse(`"${match[1]}"`), JSON.parse(`"${match[2]}"`)]); } catch { /* skip an unreadable line */ }
  }
  return pairs;
}

const MESSAGE_WORDS = /\b(error|fail(?:ed|ure)?|could not|couldn't|unable|not available|try again|required|must|permission|no longer|expired|already|limit|invalid|missing|not found|cannot|can't|isn't|doesn't|won't|didn't|needs?|at least|at most|up to|paused|disabled|unavailable|not set up|not allowed|not enough)\b/i;

function uiChunks(source: string): KnowledgeChunk[] {
  const pairs = readDictionary(source).filter(([en]) => en.length >= 25 && MESSAGE_WORDS.test(en));
  const chunks: KnowledgeChunk[] = [];
  let current: string[] = [];
  let size = 0;
  const flush = () => {
    if (!current.length) return;
    chunks.push({
      id: `ui/messages/${chunks.length + 1}`,
      source: "ui",
      lang: "both",
      title: "Messages and notices shown in the platform",
      text: current.join("\n"),
    });
    current = []; size = 0;
  };
  for (const [en, zh] of pairs) {
    const line = `- ${en} / ${zh}`;
    if (size + line.length > MAX_CHUNK) flush();
    current.push(line); size += line.length;
  }
  flush();
  return chunks;
}

/** Reads a JavaScript string expression such as `"a " + name + " b"`; a variable part becomes <name>. */
function readStringExpression(source: string, start: number): string | null {
  let i = start;
  let out = "";
  let first = true;
  for (;;) {
    while (/\s/.test(source[i] ?? "")) i++;
    const quote = source[i];
    if (quote === '"' || quote === "'") {
      let j = i + 1;
      let literal = "";
      while (j < source.length && source[j] !== quote) {
        if (source[j] === "\\") { literal += source[j + 1] ?? ""; j += 2; continue; }
        if (source[j] === "\n") return null;
        literal += source[j++];
      }
      out += literal;
      i = j + 1;
    } else if (!first) {
      const ident = source.slice(i).match(/^[A-Za-z_][A-Za-z0-9_.]*/);
      if (!ident) break;
      out += `<${ident[0].split(".").pop()}>`;
      i += ident[0].length;
    } else return null;
    first = false;
    while (/\s/.test(source[i] ?? "")) i++;
    if (source[i] === "+") { i++; continue; }
    break;
  }
  return out.trim() || null;
}

/** Error codes returned by the Edge Functions together with the message shown to the user. */
export function readErrorMessages(sources: Record<string, string>): { fn: string; code: string; message: string }[] {
  const found = new Map<string, { fn: string; code: string; message: string }>();
  const pattern = /error:\s*"([A-Z][A-Z0-9_]{3,})"[^}]{0,200}?message:\s*/g;
  for (const [fn, source] of Object.entries(sources)) {
    for (const match of source.matchAll(pattern)) {
      const message = readStringExpression(source, (match.index ?? 0) + match[0].length);
      if (!message || message.length < 8) continue;
      const key = `${fn}:${match[1]}`;
      if (!found.has(key)) found.set(key, { fn, code: match[1], message });
    }
  }
  return [...found.values()];
}

function errorChunks(functionSources: Record<string, string>, settingsSource: string): KnowledgeChunk[] {
  const lines: string[] = [];
  for (const { fn, code, message } of readErrorMessages(functionSources)) lines.push(`- ${code} (${fn}): ${message}`);
  const deleteMap = settingsSource.match(/messages:Record<string,string>=\{([^}]*)\}/);
  if (deleteMap) {
    for (const entry of deleteMap[1].matchAll(/([A-Z_]{6,}):"((?:[^"\\]|\\.)*)"/g)) lines.push(`- ${entry[1]} (delete-project): ${entry[2]}`);
  }
  if (!lines.length) return [];
  const chunks: KnowledgeChunk[] = [];
  let current: string[] = [];
  let size = 0;
  const flush = () => {
    if (!current.length) return;
    chunks.push({
      id: `error/codes/${chunks.length + 1}`,
      source: "error",
      lang: "en",
      title: "Error codes and messages the platform can return",
      url: "/user-guide/limitations",
      text: current.join("\n"),
    });
    current = []; size = 0;
  };
  for (const line of lines.sort()) {
    if (size + line.length > MAX_CHUNK) flush();
    current.push(line); size += line.length;
  }
  flush();
  return chunks;
}

function navigationChunk(shellSource: string): KnowledgeChunk[] {
  const tabs = [...shellSource.matchAll(/\["([A-Za-z ]+)",\s*"([^"]*)",\s*[A-Za-z0-9]+\]/g)].map((m) => ({ label: m[1], segment: m[2] }));
  if (!tabs.length) return [];
  const lines = tabs.map((t) => `- ${t.label}: /project/<project id>${t.segment}`);
  const extras = [
    "- Accounts tab: only shown to administrators and superadministrators; view-only users do not see it.",
    "- User Guide: /user-guide (header button on every project page).",
    "- All projects: /home lists every project the signed-in user can open.",
    "- Technical Audit report: opened from the Reports page at /project/<project id>/technical-audit/<report id>.",
    "- Roles: superadmin (everything, including deleting projects), admin (edit prompts, competitors, settings, run tracking) and viewer (read only).",
  ];
  return [{
    id: "navigation/tabs",
    source: "navigation",
    lang: "en",
    title: "Pages and navigation of the platform",
    url: "/user-guide/using-the-workspace",
    text: ["The project workspace has these tabs:", ...lines, ...extras].join("\n"),
  }];
}

export function buildKnowledge(inputs: KnowledgeInputs): KnowledgeChunk[] {
  return [
    ...navigationChunk(inputs.projectShellSource),
    ...guideChunks(inputs.guidePages),
    ...metricChunks(inputs.metrics),
    ...errorChunks(inputs.functionSources, inputs.settingsSource),
    ...uiChunks(inputs.languageProviderSource),
  ];
}
