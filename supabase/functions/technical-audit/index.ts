import { createClient } from "npm:@supabase/supabase-js@2";
import { htmlToText } from "../_shared/html-text.ts";
import { callOpenRouter, type ChatMessage, type OpenRouterResult } from "../_shared/openrouter.ts";
import { findSocialProfiles, lookupWikidata, lookupWikipedia, manualCheckLinks } from "../site-audit/company-authority.ts";
import { type PageCitability, scorePageCitability } from "../site-audit/citability.ts";
import { crawlSite } from "../site-audit/crawl.ts";
import { parseRobots } from "../site-audit/crawlers.ts";
import { countKnowledgeAssets } from "../site-audit/knowledge-assets.ts";
import { analyzeLlmsTxt } from "../site-audit/llms-txt.ts";
import { parseEeat } from "../site-audit/narrative.ts";
import { extractSchema, mergeSchema } from "../site-audit/schema.ts";
import { rating } from "../site-audit/scoring.ts";
import { checkPage } from "../site-audit/technical.ts";
import type { EeatResult } from "../site-audit/types.ts";
import {
  duplicateValues, extraPageFacts, findExposedSecrets, type ImageWeight, imageWeights, pageFlags, repeatedSentences, securityHeaders, siteSignals,
} from "./checks.ts";
import { capEeat, contentFacts, schemaChecklist } from "./content-checks.ts";
import { type FixesContext, type FixesDeps, runFixes } from "./fixes.ts";
import { buildIssues, countBySeverity } from "./issues.ts";
import { allowedNumbers, eeatMessages, fallbackSummary, parseSummary, summaryMessages, type Summary } from "./narrative.ts";
import { actionPlan, quickWins } from "./plan.ts";
import { buildProgress, passageTables, type PreviousReport } from "./report-extras.ts";
import { GEO_WEIGHTS, scoreWebsite } from "./scoring.ts";
import { BUSINESS_TEXT, SCHEMA_NOTE, TOPIC_TEXT } from "./templates.ts";
import { type AuditFacts, type Lang, LANGS } from "./types.ts";

export type AuditContext = { reportId: string; companyName: string; website: string | null; language: Lang };

/** Hosts that belong to a marketplace or social network, never to the company's own website. */
const THIRD_PARTY = /(?:^|\.)(?:grab\.com|grabfood\.com|foodpanda\.[a-z.]+|shopee\.[a-z.]+|lazada\.[a-z.]+|taobao\.com|tmall\.com|jd\.com|amazon\.[a-z.]+|facebook\.com|instagram\.com|linkedin\.com|tiktok\.com|youtube\.com|x\.com|twitter\.com|weibo\.com|xiaohongshu\.com|wikipedia\.org|github\.com|google\.com|linktr\.ee)$/i;

/** The company's own website: the first listed domain that is not a marketplace or social profile. */
export function pickWebsite(domains: string[] | null | undefined): string | null {
  const list = (domains ?? []).map((d) => d.trim()).filter(Boolean);
  const host = (d: string) => d.replace(/^https?:\/\//i, "").replace(/[/?#].*$/, "").replace(/^www\./i, "");
  return list.find((d) => !THIRD_PARTY.test(host(d))) ?? list[0] ?? null;
}

export type AuditDeps = {
  fetch: typeof fetch;
  callAi: (messages: ChatMessage[], maxTokens: number, timeoutMs: number, retry: boolean) => Promise<OpenRouterResult>;
  save: (patch: Record<string, unknown>) => Promise<void>;
  logUsage: (action: "audit_eeat" | "audit_narrative", result: OpenRouterResult) => Promise<void>;
  now: () => number;
  /** The latest finished report for the same project, for the progress table. */
  previous?: () => Promise<PreviousReport | null>;
};

export type HandlerDeps = {
  userIdForToken: (token: string) => Promise<string | null>;
  roles: (userId: string, projectId: string) => Promise<{ profileRole: string | null; memberRole: string | null }>;
  project: (projectId: string) => Promise<{ id: string; company_name: string; company_domains: string[] | null; created_by: string | null } | null>;
  expireStale: (projectId: string) => Promise<void>;
  insertReport: (row: Record<string, unknown>) => Promise<{ id: string } | { conflict: true } | { error: string }>;
  startAudit: (ctx: AuditContext) => void;
  report: (reportId: string) => Promise<{ id: string; project_id: string; status: string; language: Lang; website: string | null; ai_cost_usd: number | null } | null>;
  claimFixes: (reportId: string) => Promise<boolean>;
  startFixes: (ctx: FixesContext, projectId: string) => void;
};

// Supabase Free plan stops a function after 150 s; the job keeps 15 s in reserve.
const TOTAL_BUDGET_MS = 135_000;
const CRAWL_BUDGET_MS = 60_000;
const MIN_AI_WINDOW_MS = 20_000;
const AI_TIMEOUT_MS = 30_000;
const SAFETY_MS = 5_000;
const MAX_PAGES = 12;

const NOTICE: Record<string, Record<Lang, string>> = {
  AI_NOT_CONFIGURED: { en: "The AI text could not be written because the OpenRouter key is not set up. Scores and issues are complete.", zh: "由于未配置 OpenRouter 密钥，无法生成 AI 文字。评分和问题清单是完整的。" },
  AI_CREDIT_EXHAUSTED: { en: "The AI text could not be written because AI credit has run out. Scores and issues are complete.", zh: "由于 AI 额度已用完，无法生成 AI 文字。评分和问题清单是完整的。" },
  AI_UNAVAILABLE: { en: "The AI did not respond, so some text is plain findings. Scores and issues are complete.", zh: "AI 没有响应，部分文字为简要结论。评分和问题清单是完整的。" },
  MODEL_JSON_INVALID: { en: "The AI returned an unreadable answer, so some text is plain findings. Scores and issues are complete.", zh: "AI 返回的内容无法读取，部分文字为简要结论。评分和问题清单是完整的。" },
};
const SKIPPED: Record<string, Record<Lang, string>> = {
  eeat: { en: "Content quality (E-E-A-T) scoring was skipped because the time limit was reached.", zh: "因达到时间限制，已跳过内容质量（E-E-A-T）评分。" },
  summary: { en: "The AI-written summary was skipped because the time limit was reached.", zh: "因达到时间限制，已跳过 AI 撰写的摘要。" },
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

async function askJson<T>(deps: AuditDeps, remaining: () => number, action: "audit_eeat" | "audit_narrative", messages: ChatMessage[], maxTokens: number, parse: (text: string) => T): Promise<{ value: T; cost: number }> {
  let cost = 0;
  for (let attempt = 0; ; attempt++) {
    const left = remaining();
    if (left < MIN_AI_WINDOW_MS) throw new Error("AI_TIME_BUDGET");
    const timeout = Math.min(AI_TIMEOUT_MS, left - SAFETY_MS);
    const result = await deps.callAi(messages, maxTokens, timeout, left > 2 * timeout + SAFETY_MS);
    cost += result.cost ?? 0;
    await deps.logUsage(action, result);
    try {
      return { value: parse(result.text), cost };
    } catch (error) {
      if (attempt >= 1 || !(error instanceof Error) || error.message !== "MODEL_JSON_INVALID" || remaining() < MIN_AI_WINDOW_MS) throw error;
    }
  }
}

const aiCode = (error: unknown): string => {
  const code = error instanceof Error ? error.message : "";
  return code in NOTICE ? code : "AI_UNAVAILABLE";
};

/** Crawl → measure → score → AI text → save. The report holds website measurements only, never AI visibility tracking data. */
export async function runAudit(ctx: AuditContext, deps: AuditDeps): Promise<void> {
  try {
    const start = deps.now();
    const remaining = () => TOTAL_BUDGET_MS - (deps.now() - start);
    const lang = ctx.language;
    const notices: string[] = [];
    let aiCost = 0;

    await deps.save({ status: "running", step: "crawling" });
    const crawl = ctx.website
      ? await crawlSite(ctx.website, { fetch: deps.fetch, deadline: Date.now() + CRAWL_BUDGET_MS, maxPages: MAX_PAGES })
      : { origin: "", reachable: false, error: "No website is set for this project.", homepage: null, pages: [], robotsText: null, llmsText: null, sitemapUrls: [] };

    await deps.save({ step: "checking" });
    const htmlPages = crawl.homepage ? [crawl.homepage, ...crawl.pages] : [];
    const pages = htmlPages.map(checkPage);
    const extras = htmlPages.map(extraPageFacts);
    const robots = parseRobots(crawl.robotsText);
    const llms = analyzeLlmsTxt(crawl.llmsText);
    const schema = mergeSchema(htmlPages.map((page) => extractSchema(page.html)));
    const citability: (PageCitability & { url: string })[] = htmlPages.map((page) => ({ url: page.url, ...scorePageCitability(page.html) }));
    const assets = countKnowledgeAssets(crawl.sitemapUrls);
    const resourcePages = Object.values(assets).reduce((sum, n) => sum + n, 0);

    const homepage = crawl.homepage;
    const [wikipedia, wikidata, signals, heavyImages] = crawl.reachable && homepage
      ? await Promise.all([
        lookupWikipedia(ctx.companyName, { fetch: deps.fetch }),
        lookupWikidata(ctx.companyName, { fetch: deps.fetch }),
        siteSignals(homepage, crawl.pages, { fetch: deps.fetch }),
        imageWeights(homepage, extras[0]?.images.sources ?? [], 6, { fetch: deps.fetch }),
      ])
      : [{ found: false, title: null, url: null }, { found: false, id: null }, null, [] as ImageWeight[]] as const;
    const company = { wikipedia, wikidata, social: findSocialProfiles(homepage?.html ?? "", schema.sameAs) };

    await deps.save({ step: "scoring_content" });
    const content = contentFacts(htmlPages.map((page) => ({ url: page.url, html: page.html, headers: page.headers })), ctx.companyName, schema.types);
    let eeat: EeatResult | null = null;
    let aiFailure: string | null = null;
    const pageTexts = htmlPages.slice(0, 8).map((page) => ({ url: page.url, text: htmlToText(page.html, 8000) ?? "" })).filter((p) => p.text);
    if (pageTexts.length) {
      try {
        const result = await askJson(deps, remaining, "audit_eeat", eeatMessages(ctx.companyName, pageTexts, lang, new Date(deps.now()).toISOString().slice(0, 10)), 700, parseEeat);
        eeat = capEeat(result.value, content, new Date(deps.now()));
        aiCost += result.cost;
      } catch (error) {
        if (error instanceof Error && error.message === "AI_TIME_BUDGET") notices.push(SKIPPED.eeat[lang]);
        else aiFailure = aiCode(error);
      }
    }

    const facts: AuditFacts = {
      origin: crawl.origin, reachable: crawl.reachable, error: crawl.error, https: crawl.origin.startsWith("https://"),
      robots, llms, sitemapUrlCount: crawl.sitemapUrls.length, pages, extras, schema, company, resourcePages, eeat, citability,
      headers: securityHeaders(homepage?.headers, crawl.origin.startsWith("https://")),
      signals: signals ?? { bingVerified: false, googleVerified: false, alternateHost: "none", httpRedirectsToHttps: null, trailingSlash: "unchecked", trailingSlashDetail: null },
      duplicateTitles: duplicateValues(pages.map((p) => ({ url: p.url, value: p.title }))),
      duplicateMetas: duplicateValues(pages.map((p) => ({ url: p.url, value: p.metaDescription }))),
      repeated: repeatedSentences(htmlPages),
      secrets: findExposedSecrets(htmlPages),
      heavyImages,
      content,
    };
    const issues = buildIssues(facts, lang);
    const scored = scoreWebsite(facts, lang);
    const counts = countBySeverity(issues);
    const ratingText = scored.scores.geo === null ? "" : rating(scored.scores.geo);
    const previous = await (deps.previous?.() ?? Promise.resolve(null)).catch(() => null);
    const progress = crawl.reachable ? buildProgress(previous, issues, deps.now()) : null;

    await deps.save({ step: "writing" });
    const input = {
      company: ctx.companyName,
      facts: {
        website: crawl.reachable ? { address: crawl.origin, pagesAudited: pages.length } : { notAudited: crawl.error },
        businessType: BUSINESS_TEXT[content.businessType][lang], platform: content.platform,
        ...(progress ? { progress: { daysSincePreviousAudit: progress.daysSince, previousScore: progress.previousScore, findingsFixed: progress.fixed, findingsStillPresent: progress.remaining, newFindings: progress.newIssues.length } } : {}),
        scores: scored.scores, rating: ratingText, issueCounts: counts,
        topIssues: issues.slice(0, 8).map((i) => ({ severity: i.severity, title: i.title, evidence: i.evidence })),
        technicalAreas: scored.areas.map((a) => ({ area: a.key, score: a.score })),
        platformReadiness: scored.readiness.map((r) => ({ platform: r.key, score: r.score })),
      },
    };
    let summary: Summary;
    if (!crawl.reachable) {
      summary = { paragraphs: [issues[0]?.evidence ?? ""], working: [] };
    } else if (remaining() < MIN_AI_WINDOW_MS) {
      notices.push(SKIPPED.summary[lang]);
      summary = fallbackSummary(ctx.companyName, scored.scores, ratingText, counts, pages.length, issues, lang);
    } else if (aiFailure && aiFailure !== "MODEL_JSON_INVALID") {
      summary = fallbackSummary(ctx.companyName, scored.scores, ratingText, counts, pages.length, issues, lang);
    } else {
      try {
        const allowed = allowedNumbers(input);
        const result = await askJson(deps, remaining, "audit_narrative", summaryMessages(input, lang), 900, (text) => parseSummary(text, allowed));
        summary = result.value;
        aiCost += result.cost;
      } catch (error) {
        if (error instanceof Error && error.message === "AI_TIME_BUDGET") notices.push(SKIPPED.summary[lang]);
        else aiFailure = aiCode(error);
        summary = fallbackSummary(ctx.companyName, scored.scores, ratingText, counts, pages.length, issues, lang);
      }
    }
    if (aiFailure) notices.push(NOTICE[aiFailure][lang]);

    await deps.save({ step: "saving" });
    const duplicateTitleUrls = new Set(facts.duplicateTitles.flatMap((g) => g.pages));
    const report = {
      version: 1,
      language: lang,
      company: ctx.companyName,
      website: crawl.origin || ctx.website,
      generatedAt: new Date().toISOString(),
      reachable: crawl.reachable,
      ...(crawl.error ? { error: crawl.error } : {}),
      pagesAudited: pages.length,
      scores: scored.scores,
      weights: GEO_WEIGHTS,
      rating: ratingText,
      citability: scored.citability,
      areas: scored.areas,
      readiness: scored.readiness,
      issues,
      issueCounts: counts,
      quickWins: quickWins(issues),
      plan: actionPlan(issues),
      summary,
      eeat,
      schema: { blocks: schema.blocks, types: schema.types, sameAs: schema.sameAs, hasOrganization: schema.hasOrganization, hasWebSite: schema.hasWebSite, contentTypes: schema.contentTypes },
      crawlers: robots.crawlers,
      robotsExists: robots.exists,
      llms: { exists: llms.exists, valid: llms.valid },
      sitemapUrlCount: crawl.sitemapUrls.length,
      companyAuthority: company,
      manualCheckLinks: manualCheckLinks(ctx.companyName),
      profile: { businessType: content.businessType, businessLabel: BUSINESS_TEXT[content.businessType][lang], platform: content.platform },
      topics: content.topics.map((t) => ({ key: t.key, label: TOPIC_TEXT[t.key]?.[lang] ?? t.key, covered: t.covered })),
      schemaChecks: schemaChecklist(content.businessType, schema.types, schema.sameAs.length).map((c) => ({ ...c, note: SCHEMA_NOTE[c.type]?.[lang] ?? "" })),
      passages: passageTables(citability),
      progress,
      pages: htmlPages.map((page, i) => ({
        url: page.url.replace(/[?#].*$/, ""), status: page.status, title: pages[i].title, wordCount: pages[i].wordCount,
        flags: pageFlags(pages[i], extras[i], duplicateTitleUrls.has(page.url)).flags,
      })),
      notices,
    };
    await deps.save({
      status: "completed", step: "saving", report, geo_score: scored.scores.geo,
      ai_cost_usd: Math.round(aiCost * 1e6) / 1e6, completed_at: new Date().toISOString(),
      fixes_status: crawl.reachable ? "pending" : null,
    });
  } catch (error) {
    console.error("TECHNICAL_AUDIT_FAILED", error);
    await deps.save({ status: "failed", error: "The report could not be generated. Try again." }).catch(() => {});
  }
}

function canEditProject(roles: { profileRole: string | null; memberRole: string | null }, createdBy: string | null | undefined, userId: string): boolean {
  return roles.profileRole === "superadmin" || ["superadmin", "admin"].includes(roles.memberRole ?? "") || (roles.profileRole === "admin" && createdBy === userId);
}

/** Starts the second stage (ready-to-use fixes) for a finished report. */
async function handleFixes(reportId: string, userId: string, deps: HandlerDeps): Promise<Response> {
  if (!reportId) return json({ error: "INVALID_REQUEST", message: "Missing report." }, 400);
  const row = await deps.report(reportId);
  if (!row) return json({ error: "REPORT_NOT_FOUND" }, 404);
  const [roles, project] = await Promise.all([deps.roles(userId, row.project_id), deps.project(row.project_id)]);
  if (!canEditProject(roles, project?.created_by, userId)) return json({ error: "Not authorized." }, 403);
  if (row.status !== "completed") return json({ error: "REPORT_NOT_READY", message: "The report is not finished yet." }, 409);
  if (!(await deps.claimFixes(reportId))) return json({ error: "FIXES_RUNNING", message: "The fixes are already being prepared or are done." }, 409);
  deps.startFixes({ reportId, companyName: project?.company_name ?? "", website: row.website, language: row.language, previousCostUsd: Number(row.ai_cost_usd ?? 0) }, row.project_id);
  return json({ report_id: reportId });
}

export async function handleRequest(req: Request, deps: HandlerDeps): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
    if (!token) return json({ error: "AUTHORIZATION_TOKEN_MISSING" }, 401);
    const userId = await deps.userIdForToken(token);
    if (!userId) return json({ error: "AUTH_VALIDATION_FAILED" }, 401);

    let body: Record<string, unknown>;
    try {
      body = JSON.parse(await req.text());
    } catch {
      return json({ error: "INVALID_REQUEST", message: "The request is not valid JSON." }, 400);
    }
    if (body?.action === "fixes") return await handleFixes(String(body.report_id ?? ""), userId, deps);
    const projectId = String(body?.project_id ?? "");
    if (body?.action !== "start" || !projectId) return json({ error: "INVALID_REQUEST", message: "Missing project or action." }, 400);
    const language = body.language as Lang;
    if (!LANGS.includes(language)) return json({ error: "INVALID_REQUEST", message: "Choose English or Chinese." }, 400);

    const [roles, project] = await Promise.all([deps.roles(userId, projectId), deps.project(projectId)]);
    if (!canEditProject(roles, project?.created_by, userId)) return json({ error: "Not authorized." }, 403);
    if (!project) return json({ error: "PROJECT_NOT_FOUND" }, 404);

    await deps.expireStale(projectId);
    const website = pickWebsite(project.company_domains);
    const inserted = await deps.insertReport({
      project_id: projectId, requested_by: userId, language, website, status: "running", step: "crawling",
    });
    if ("conflict" in inserted) return json({ error: "REPORT_RUNNING", message: "A report is already being generated for this project." }, 409);
    if ("error" in inserted) return json({ error: "REPORT_CREATE_FAILED", message: "The report could not be started. Try again." }, 500);

    deps.startAudit({ reportId: inserted.id, companyName: project.company_name, website, language });
    return json({ report_id: inserted.id });
  } catch (error) {
    console.error("TECHNICAL_AUDIT_REQUEST_FAILED", error);
    return json({ error: "TECHNICAL_AUDIT_FAILED", message: "Something went wrong. Try again." }, 500);
  }
}

function getConfiguredKey(primary: string, jsonEnv: string) {
  const direct = Deno.env.get(primary);
  if (direct) return direct;
  const raw = Deno.env.get(jsonEnv);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed?.default ? (Deno.env.get(parsed.default) ?? null) : null;
  } catch {
    return null;
  }
}

declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void } | undefined;

function liveDeps(): HandlerDeps {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableKey = getConfiguredKey("SUPABASE_PUBLISHABLE_KEY", "SUPABASE_PUBLISHABLE_KEYS") ?? Deno.env.get("SUPABASE_ANON_KEY");
  const secretKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? getConfiguredKey("SUPABASE_SECRET_KEY", "SUPABASE_SECRET_KEYS");
  if (!supabaseUrl || !publishableKey || !secretKey) throw new Error("SUPABASE_CLIENT_CONFIG_MISSING");
  const admin = createClient(supabaseUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  let requester: { userId: string; projectId: string } | null = null;

  return {
    userIdForToken: async (token) => {
      const response = await fetch(supabaseUrl + "/auth/v1/user", { headers: { apikey: publishableKey, Authorization: "Bearer " + token } });
      if (!response.ok) return null;
      return (await response.json())?.id ?? null;
    },
    roles: async (userId, projectId) => {
      requester = { userId, projectId };
      const [{ data: profile }, { data: member }] = await Promise.all([
        admin.from("profiles").select("role").eq("id", userId).maybeSingle(),
        admin.from("project_members").select("role").eq("project_id", projectId).eq("user_id", userId).maybeSingle(),
      ]);
      return { profileRole: profile?.role ?? null, memberRole: member?.role ?? null };
    },
    project: async (projectId) => {
      const { data } = await admin.from("projects").select("id,company_name,company_domains,created_by").eq("id", projectId).maybeSingle();
      return data ?? null;
    },
    expireStale: async (projectId) => {
      const cutoff = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const { error } = await admin.from("technical_audit_reports")
        .update({ status: "failed", error: "The report stopped making progress. Generate it again." })
        .eq("project_id", projectId).in("status", ["queued", "running"]).lt("updated_at", cutoff);
      if (error) console.error("EXPIRE_STALE_FAILED", error.message);
    },
    insertReport: async (row) => {
      const { data, error } = await admin.from("technical_audit_reports").insert(row).select("id").single();
      if (error?.code === "23505") return { conflict: true };
      if (error || !data) return { error: error?.message ?? "insert failed" };
      return { id: data.id };
    },
    report: async (reportId) => {
      const { data } = await admin.from("technical_audit_reports").select("id,project_id,status,language,website,ai_cost_usd").eq("id", reportId).maybeSingle();
      return data ?? null;
    },
    claimFixes: async (reportId) => {
      const cutoff = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const { data, error } = await admin.from("technical_audit_reports")
        .update({ fixes_status: "running", fixes_error: null })
        .eq("id", reportId).eq("status", "completed")
        .or(`fixes_status.is.null,fixes_status.in.(pending,failed),and(fixes_status.eq.running,updated_at.lt.${cutoff})`)
        .select("id");
      if (error) console.error("CLAIM_FIXES_FAILED", error.message);
      return !error && (data?.length ?? 0) > 0;
    },
    startFixes: (ctx, projectId) => {
      const who = requester;
      const deps: FixesDeps = {
        fetch,
        callAi: (messages, maxTokens, timeoutMs, retry) => callOpenRouter(messages, maxTokens, { timeoutMs, retry, temperature: 0.1 }),
        save: async (patch) => {
          const { error } = await admin.from("technical_audit_reports").update(patch).eq("id", ctx.reportId);
          if (error) throw new Error("REPORT_SAVE_FAILED: " + error.message);
        },
        logUsage: async (action, result) => {
          const { error } = await admin.from("ai_usage_log").insert({
            project_id: projectId, user_id: who?.userId, action, model: result.model,
            prompt_tokens: result.promptTokens, completion_tokens: result.completionTokens, cost_usd: result.cost,
          });
          if (error) console.error("AI_USAGE_LOG_FAILED", error.message);
        },
        now: () => Date.now(),
      };
      const job = runFixes(ctx, deps);
      if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(job);
    },
    startAudit: (ctx) => {
      const who = requester;
      const job = runAudit(ctx, {
        fetch,
        callAi: (messages, maxTokens, timeoutMs, retry) => callOpenRouter(messages, maxTokens, { timeoutMs, retry, temperature: 0.1 }),
        save: async (patch) => {
          const { error } = await admin.from("technical_audit_reports").update(patch).eq("id", ctx.reportId);
          if (error) throw new Error("REPORT_SAVE_FAILED: " + error.message);
        },
        logUsage: async (action, result) => {
          const { error } = await admin.from("ai_usage_log").insert({
            project_id: who?.projectId, user_id: who?.userId, action, model: result.model,
            prompt_tokens: result.promptTokens, completion_tokens: result.completionTokens, cost_usd: result.cost,
          });
          if (error) console.error("AI_USAGE_LOG_FAILED", error.message);
        },
        now: () => Date.now(),
        previous: async () => {
          if (!who?.projectId) return null;
          const { data } = await admin.from("technical_audit_reports").select("report, completed_at, geo_score")
            .eq("project_id", who.projectId).eq("status", "completed").neq("id", ctx.reportId)
            .order("completed_at", { ascending: false }).limit(1).maybeSingle();
          const report = data?.report as { generatedAt?: string; reachable?: boolean; issues?: { id: string; title: string; severity: "critical" | "high" | "medium" | "low" }[] } | null;
          if (!data || !report?.reachable || !report.issues?.length) return null;
          return { generatedAt: report.generatedAt ?? data.completed_at, geo: data.geo_score, issues: report.issues.map(({ id, title, severity }) => ({ id, title, severity })) };
        },
      });
      if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(job);
    },
  };
}

if (import.meta.main) {
  Deno.serve((req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
    try {
      return handleRequest(req, liveDeps());
    } catch (error) {
      console.error("TECHNICAL_AUDIT_CONFIG", error);
      return json({ error: "SUPABASE_CLIENT_CONFIG_MISSING" }, 500);
    }
  });
}
