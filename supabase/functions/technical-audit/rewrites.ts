import { extractJson } from "../_shared/json-extract.ts";
import type { ChatMessage } from "../_shared/openrouter.ts";
import { countWords } from "../_shared/text-metrics.ts";
import { scorePassage, scoredPassages } from "../site-audit/citability.ts";
import type { Rewrite } from "./fixes-types.ts";
import type { Lang } from "./types.ts";

type Page = { url: string; html: string };
export type PassageCandidate = { id: string; url: string; heading: string | null; text: string; score: number; language: "en" | "zh" };

const MAX_PASSAGES = 3;
const GOOD_ENOUGH = 60;

const longEnough = (text: string, language: "en" | "zh") => language === "zh" ? text.length >= 60 && text.length <= 400 : countWords(text) >= 30 && countWords(text) <= 140;

/** Menus, link lists and product grids are not prose: they have no sentences to rewrite. */
export function looksLikeNavigation(text: string): boolean {
  if (/→|»|>>|view all|select your (?:country|region)|add to cart|shop by/i.test(text)) return true;
  const sentences = text.split(/[.!?。！？]+\s*/).filter((s) => s.trim().length > 0).length;
  const words = text.split(/\s+/).filter(Boolean).length;
  // Long runs of words with no sentence break are a list of labels, not a paragraph.
  return !/[.!?。！？]/.test(text) && words > 12 || (sentences > 0 && words / sentences > 60);
}

/** The weakest quotable passages: one per page, homepage first, only ones that are the right size to rewrite. */
export function pickPassages(pages: Page[], max = MAX_PASSAGES): PassageCandidate[] {
  const picked: Omit<PassageCandidate, "id">[] = [];
  for (const page of pages) {
    const options = scoredPassages(page.html).passages
      .filter((p): p is typeof p & { language: "en" | "zh" } => p.language !== "other" && p.score < GOOD_ENOUGH && longEnough(p.text, p.language as "en" | "zh") && !looksLikeNavigation(p.text))
      .sort((a, b) => a.score - b.score);
    const worst = options[0];
    if (worst) picked.push({ url: page.url, heading: worst.heading, text: worst.text, score: worst.score, language: worst.language });
  }
  const [home, ...rest] = picked;
  const ordered = home ? [home, ...rest.sort((a, b) => a.score - b.score)] : rest.sort((a, b) => a.score - b.score);
  return ordered.slice(0, max).map((p, i) => ({ ...p, id: `p${i + 1}` }));
}

export function rewriteMessages(company: string, passages: PassageCandidate[], lang: Lang): ChatMessage[] {
  const reportLanguage = lang === "zh" ? "Simplified Chinese" : "English";
  return [
    {
      role: "system",
      content: "You rewrite website passages so AI assistants can quote them. For each passage: begin with one sentence that directly states what the passage is about " +
        "(a clear answer or definition); make it self-contained by naming the organisation instead of saying we or our; keep it factual and specific; " +
        "length 40 to 90 words (or 80 to 220 characters for Chinese). " +
        "Use ONLY facts, names, numbers and claims that are in the original passage. Never add a new fact, number, year, award, credential, price or promise. " +
        "If the passage repeats the same sentence several times, say it once. Name the organisation and the topic in the first sentence. " +
        "Keep each rewrite in the same language as its original passage. " +
        `Write each "why" in ${reportLanguage}: one sentence under 25 words on what makes the rewrite easier to quote. ` +
        'Reply with JSON only: {"rewrites":[{"id":string,"after":string,"why":string}]}.',
    },
    { role: "user", content: `Organisation: ${company}\n` + JSON.stringify(passages.map((p) => ({ id: p.id, language: p.language, heading: p.heading, passage: p.text }))) },
  ];
}

const numberTokens = (text: string): string[] => (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replace(/,/g, ""));

/** Keeps a rewrite only if it adds no number the original lacked and measurably scores higher. */
export function parseRewrites(text: string, passages: PassageCandidate[]): Rewrite[] {
  const data = extractJson(text) as { rewrites?: unknown } | null;
  if (!data || !Array.isArray(data.rewrites)) throw new Error("MODEL_JSON_INVALID");
  const byId = new Map(passages.map((p) => [p.id, p]));
  const out: Rewrite[] = [];
  for (const item of data.rewrites) {
    const r = item as { id?: unknown; after?: unknown; why?: unknown };
    const source = typeof r.id === "string" ? byId.get(r.id) : undefined;
    if (!source || typeof r.after !== "string" || typeof r.why !== "string") continue;
    const after = r.after.trim();
    if (!after || after === source.text || !longEnough(after, source.language) && after.length < 40) continue;
    const known = new Set(numberTokens(source.text));
    if (numberTokens(after).some((n) => !known.has(n))) continue;
    // Facts must not be dropped or swapped either: every number in the original (address unit, phone, hours) must survive.
    const kept = new Set(numberTokens(after));
    if ([...known].some((n) => !kept.has(n))) continue;
    // The rewrite must stay in the passage's own language.
    const cjk = (after.match(/[\u4e00-\u9fff]/g) ?? []).length;
    const letters = (after.match(/[A-Za-z]/g) ?? []).length;
    if (source.language === "zh" ? cjk < letters : cjk > letters) continue;
    const afterScore = scorePassage(after, source.heading, source.language).total;
    if (afterScore <= source.score) continue;
    out.push({ url: source.url, heading: source.heading, language: source.language, before: source.text, after, why: r.why.trim(), beforeScore: source.score, afterScore });
  }
  return out;
}
