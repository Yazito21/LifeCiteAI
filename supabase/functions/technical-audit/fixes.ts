import type { ChatMessage, OpenRouterResult } from "../_shared/openrouter.ts";
import { crawlSite } from "../site-audit/crawl.ts";
import { analyzeLlmsTxt } from "../site-audit/llms-txt.ts";
import { mergeSchema, extractSchema } from "../site-audit/schema.ts";
import { type Candidate, extractCandidates, judgeMessages, parseVerdicts, ruleBasedContradictions } from "./contradictions.ts";
import type { Contradiction, Fixes, Rewrite } from "./fixes-types.ts";
import { detectBusinessType } from "./content-checks.ts";
import { draftJsonLd } from "./jsonld.ts";
import { draftLlmsTxt } from "./llmstxt.ts";
import { parseRewrites, pickPassages, rewriteMessages } from "./rewrites.ts";
import type { Lang } from "./types.ts";

export type FixesContext = { reportId: string; companyName: string; website: string | null; language: Lang; previousCostUsd: number };

export type FixesDeps = {
  fetch: typeof fetch;
  callAi: (messages: ChatMessage[], maxTokens: number, timeoutMs: number, retry: boolean) => Promise<OpenRouterResult>;
  save: (patch: Record<string, unknown>) => Promise<void>;
  logUsage: (action: "audit_narrative", result: OpenRouterResult) => Promise<void>;
  now: () => number;
};

// Supabase Free plan stops a function after 150 s; keep 15 s in reserve.
const TOTAL_BUDGET_MS = 135_000;
const CRAWL_BUDGET_MS = 45_000;
const AI_TIMEOUT_MS = 35_000;
const MIN_AI_WINDOW_MS = 12_000;
const MAX_PAGES = 12;

const NOTICE: Record<string, Record<Lang, string>> = {
  contradictions: { en: "The AI check for contradictions could not run, so only clear-cut differences are listed.", zh: "无法运行 AI 矛盾检查，因此仅列出明确的不一致。" },
  rewrites: { en: "Suggested rewrites could not be written this time.", zh: "这次未能生成改写建议。" },
  unreachable: { en: "The website could not be reached, so no fixes were drafted.", zh: "无法访问网站，因此未生成修复草稿。" },
};

async function ask<T>(deps: FixesDeps, start: number, messages: ChatMessage[], maxTokens: number, parse: (text: string) => T): Promise<{ value: T; cost: number }> {
  let cost = 0;
  for (let attempt = 0; ; attempt++) {
    const left = TOTAL_BUDGET_MS - (deps.now() - start);
    if (left < MIN_AI_WINDOW_MS) throw new Error("AI_TIME_BUDGET");
    const result = await deps.callAi(messages, maxTokens, Math.min(AI_TIMEOUT_MS, left - 5_000), false);
    cost += result.cost ?? 0;
    await deps.logUsage("audit_narrative", result);
    try {
      return { value: parse(result.text), cost };
    } catch (error) {
      if (attempt >= 1 || !(error instanceof Error) || error.message !== "MODEL_JSON_INVALID") throw error;
    }
  }
}

/** Re-reads the site and drafts ready-to-use fixes: contradictions, rewrites, JSON-LD and an llms.txt. Saved on the report row. */
export async function runFixes(ctx: FixesContext, deps: FixesDeps): Promise<void> {
  try {
    const start = deps.now();
    const lang = ctx.language;
    const notices: string[] = [];
    let cost = 0;

    const crawl = ctx.website
      ? await crawlSite(ctx.website, { fetch: deps.fetch, deadline: Date.now() + CRAWL_BUDGET_MS, maxPages: MAX_PAGES })
      : null;
    const pages = crawl?.reachable && crawl.homepage ? [crawl.homepage, ...crawl.pages] : [];
    if (!crawl || !crawl.reachable || !pages.length) {
      const empty: Fixes = {
        version: 1, language: lang, generatedAt: new Date().toISOString(), contradictions: { checked: false, items: [] }, rewrites: [],
        jsonld: [], llmsTxt: { state: "ok", content: "", pages: 0 }, notices: [NOTICE.unreachable[lang]],
      };
      await deps.save({ fixes: empty, fixes_status: "completed", fixes_error: null });
      return;
    }

    const schema = mergeSchema(pages.map((p) => extractSchema(p.html)));
    const jsonld = draftJsonLd(ctx.companyName, crawl.origin, pages, schema, lang, detectBusinessType(pages));
    const llmsTxt = draftLlmsTxt(ctx.companyName, pages, analyzeLlmsTxt(crawl.llmsText), lang);

    const candidates: Candidate[] = extractCandidates(pages);
    const passages = pickPassages(pages);

    const [contradictionResult, rewriteResult] = await Promise.allSettled([
      candidates.length
        ? ask(deps, start, judgeMessages(candidates, lang), 900, (text) => parseVerdicts(text, candidates, lang))
        : Promise.resolve({ value: [] as Contradiction[], cost: 0 }),
      passages.length
        ? ask(deps, start, rewriteMessages(ctx.companyName, passages, lang), 1800, (text) => parseRewrites(text, passages))
        : Promise.resolve({ value: [] as Rewrite[], cost: 0 }),
    ]);

    let checked = true;
    let contradictions: Contradiction[];
    if (contradictionResult.status === "fulfilled") {
      contradictions = contradictionResult.value.value;
      cost += contradictionResult.value.cost;
    } else {
      checked = false;
      contradictions = ruleBasedContradictions(candidates, lang);
      notices.push(NOTICE.contradictions[lang]);
    }
    let rewrites: Rewrite[] = [];
    if (rewriteResult.status === "fulfilled") {
      rewrites = rewriteResult.value.value;
      cost += rewriteResult.value.cost;
      if (!rewrites.length && passages.length) {
        // Every rewrite was rejected by the guards: ask once more, with the reasons.
        try {
          const again = await ask(deps, start, [...rewriteMessages(ctx.companyName, passages, lang), { role: "user", content: "Your earlier rewrites were rejected: each must keep every number from the original, add nothing new, and be clearly more specific and self-contained. Try again, merging any repeated sentences into one." }], 1800, (text) => parseRewrites(text, passages));
          rewrites = again.value;
          cost += again.cost;
        } catch { /* keep the empty list; the report says nothing could be improved */ }
      }
    } else {
      notices.push(NOTICE.rewrites[lang]);
    }

    const fixes: Fixes = {
      version: 1, language: lang, generatedAt: new Date().toISOString(), contradictions: { checked, items: contradictions },
      rewrites, jsonld, llmsTxt, notices,
    };
    await deps.save({ fixes, fixes_status: "completed", fixes_error: null, ai_cost_usd: Math.round((ctx.previousCostUsd + cost) * 1e6) / 1e6 });
  } catch (error) {
    console.error("TECHNICAL_FIXES_FAILED", error);
    await deps.save({ fixes_status: "failed", fixes_error: "The fixes could not be generated. Try again." }).catch(() => {});
  }
}
