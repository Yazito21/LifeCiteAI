import { extractJson } from "../_shared/json-extract.ts";
import type { ChatMessage } from "../_shared/openrouter.ts";
import { allowedNumbers, numbersIn, stripUnknownNumbers } from "../site-audit/narrative.ts";
import { fill } from "./templates.ts";
import type { Issue, Lang, ScoreSet } from "./types.ts";

export { allowedNumbers, stripUnknownNumbers };

const LANGUAGE_NAME: Record<Lang, string> = { en: "English", zh: "Simplified Chinese" };

/** E-E-A-T scoring prompt. Evidence quotes stay in the page's own language; the reply language is set by the report. */
export function eeatMessages(company: string, pages: { url: string; text: string }[], lang: Lang, today: string = new Date().toISOString().slice(0, 10)): ChatMessage[] {
  const chosen = pages.slice(0, 8);
  const perPage = Math.floor(8000 / Math.max(1, chosen.length));
  const body = chosen.map((page) => `URL: ${page.url}\n${page.text.split(/\s+/).filter(Boolean).slice(0, perPage).join(" ")}`).join("\n\n");
  return [
    {
      role: "system",
      content: "You assess website content quality for Google's E-E-A-T guidelines (Experience, Expertise, Authoritativeness, " +
        "Trustworthiness) the way a strict consultant would. Today's date is ${today}; a copyright year up to the current year is normal, so never call it a future date. Score each dimension from 0 to 25 using only the page text given. " +
        "Marketing claims are NOT evidence: words such as best, premium, world-class, No.1 or award-winning prove nothing unless the text names the source, the person, the date, the figure or the credential behind them. " +
        "Scale: 0-5 nothing shown; 6-10 only unsupported claims; 11-15 some named, checkable evidence; 16-20 solid and verifiable; 21-25 outstanding. " +
        "Experience needs first-hand detail from named people. Expertise needs accurate, specific explanations and credentials. Authoritativeness needs outside recognition (press, awards, partners, certifications) that is named. " +
        "Trustworthiness needs real contact and company details, complete policies and facts that agree across pages; placeholder text, missing details or contradictions lower it. " +
        `Write each evidence in ${LANGUAGE_NAME[lang]}, as one short observation (under 25 words). Reply with JSON only: ` +
        '{"experience":{"score":number,"evidence":string},"expertise":{"score":number,"evidence":string},' +
        '"authoritativeness":{"score":number,"evidence":string},"trustworthiness":{"score":number,"evidence":string}}.',
    },
    { role: "user", content: `Company: ${company}\n\n${body}` },
  ];
}

export type Summary = { paragraphs: string[]; working: string[]; fallback?: true };

export type SummaryInput = { company: string; facts: Record<string, unknown> };

/** Writes the executive summary and "what is working" in the report language. Numbers must come from the facts. */
export function summaryMessages(input: SummaryInput, lang: Lang): ChatMessage[] {
  return [
    {
      role: "system",
      content: [
        `You write two parts of a client-facing website audit report about AI search readiness, in ${LANGUAGE_NAME[lang]}. Lifewood produces the report.`,
        "Use only the measurements in the input. Use only numbers that appear in the input; never invent numbers, percentages or dates.",
        'Say "AI search readiness" or "GEO", never "AEO". Do not name an author. Do not mention AI visibility tracking, rankings or competitors.',
        "Do not describe services or offers. Be specific, plain and confident.",
        'Reply with JSON only: {"paragraphs":[2 or 3 strings, each 1 to 3 sentences],"working":[2 to 5 strings, each one sentence under 30 words about things that are already good]}.',
        '"paragraphs" says (1) what the site already has going for it, using the business type and strengths in the measurements, (2) what holds it back most and, if "progress" is present, how much of the previous audit has been fixed, and (3) what to do first; if an exposed-credential issue exists, name it as the first fix. "working" lists genuine strengths found in the measurements; if there are none, return an empty list.',
      ].join("\n"),
    },
    { role: "user", content: `Company: ${input.company}\nMeasurements (JSON):\n${JSON.stringify(input.facts)}` },
  ];
}

export function parseSummary(text: string, allowed: Set<string>): Summary {
  const data = extractJson(text) as { paragraphs?: unknown; working?: unknown } | null;
  if (!data || typeof data !== "object") throw new Error("MODEL_JSON_INVALID");
  let generated = 0;
  let kept = 0;
  const clean = (list: unknown, max: number) =>
    (Array.isArray(list) ? list.slice(0, max) : []).map((value) => {
      if (typeof value !== "string" || !value.trim()) return "";
      generated++;
      const out = stripUnknownNumbers(value.trim(), allowed);
      if (out) kept++;
      return out;
    }).filter(Boolean);
  const summary: Summary = { paragraphs: clean(data.paragraphs, 3), working: clean(data.working, 5) };
  if (!summary.paragraphs.length || kept * 2 < generated) throw new Error("MODEL_JSON_INVALID");
  return summary;
}

const FALLBACK: Record<string, Record<Lang, string>> = {
  score: {
    en: "{company}'s website scores {geo}/100 for AI search readiness ({rating}). {critical} critical and {high} high-priority issues were found across {pages} {pageWord}.",
    zh: "{company} 网站的 AI 搜索就绪度得分为 {geo}/100（{rating}）。在 {pages} 个页面中共发现 {critical} 个严重问题和 {high} 个高优先级问题。",
  },
  first: {
    en: "The most important first step: {title}.",
    zh: "最重要的第一步：{title}。",
  },
  strong: {
    en: "{label} scores {score}/100.",
    zh: "{label}得分为 {score}/100。",
  },
};

const RATING_ZH: Record<string, string> = { Excellent: "优秀", Good: "良好", Fair: "一般", Poor: "较差", Critical: "严重" };

export const CATEGORY_LABELS: Record<Exclude<keyof ScoreSet, "geo">, Record<Lang, string>> = {
  citability: { en: "AI citability and brand mentions", zh: "AI 可引用性" },
  company: { en: "Brand and entity authority", zh: "品牌与实体权威" },
  eeat: { en: "Content quality (E-E-A-T)", zh: "内容质量（E-E-A-T）" },
  technical: { en: "Technical GEO", zh: "技术 GEO" },
  schema: { en: "Structured data", zh: "结构化数据" },
  platform: { en: "Platform readiness", zh: "平台就绪度" },
};

/** Plain text used when the AI call fails; every figure comes straight from the measurements. */
export function fallbackSummary(company: string, scores: ScoreSet, ratingText: string, counts: { critical: number; high: number }, pages: number, issues: Issue[], lang: Lang): Summary {
  const ratingShown = lang === "zh" ? RATING_ZH[ratingText] ?? ratingText : ratingText;
  const paragraphs = [fill(FALLBACK.score[lang], { company, geo: scores.geo ?? 0, rating: ratingShown, critical: counts.critical, high: counts.high, pages, pageWord: pages === 1 ? "page" : "pages" })];
  if (issues[0]) paragraphs.push(fill(FALLBACK.first[lang], { title: issues[0].title }));
  const working = (Object.keys(CATEGORY_LABELS) as (keyof typeof CATEGORY_LABELS)[])
    .filter((key) => (scores[key] ?? 0) >= 70)
    .map((key) => fill(FALLBACK.strong[lang], { label: CATEGORY_LABELS[key][lang], score: scores[key] as number }));
  return { paragraphs, working: working.slice(0, 5), fallback: true };
}

export { numbersIn };
