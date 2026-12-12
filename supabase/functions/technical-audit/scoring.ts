import { KEY_CRAWLERS } from "../site-audit/crawlers.ts";
import { citabilityScore, companyScore, eeatScore, geoScore, GEO_WEIGHTS, schemaScore } from "../site-audit/scoring.ts";
import { fill } from "./templates.ts";
import type { AuditFacts, Lang, PlatformReadiness, ScoreSet, TechnicalArea } from "./types.ts";

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const share = (n: number, total: number) => (total ? n / total : 0);

function crawlerShare(f: AuditFacts): number {
  // "partial" only means some paths (such as /wp-admin/) are excluded; the crawler can still read the site.
  return KEY_CRAWLERS.filter((name) => f.robots.crawlers[name] !== "blocked").length / KEY_CRAWLERS.length;
}

const passageScore = (f: AuditFacts): number | null => citabilityScore(f.citability.filter((p) => p.passages > 0));

export type CitabilityBreakdown = { passage: number | null; crawler: number; llms: number; score: number | null };

/** AI citability = 0.6 × passage quotability + 0.2 × crawler access + 0.2 × llms.txt (the geo-audit skill's formula). */
export function citabilityBreakdown(f: AuditFacts): CitabilityBreakdown {
  const passage = passageScore(f);
  const crawler = clamp(100 * crawlerShare(f) - (f.sitemapUrlCount > 0 ? 0 : 10));
  const llms = f.llms.exists ? (f.llms.valid ? 100 : 60) : 0;
  return { passage, crawler, llms, score: passage === null ? null : clamp(0.6 * passage + 0.2 * crawler + 0.2 * llms) };
}

const AREA_WEIGHTS: Record<TechnicalArea["key"], number> = { ssr: 20, indexability: 20, crawlability: 25, security: 15, performance: 10, mobile: 10 };

const AREA_TEXT: Record<string, Record<Lang, string>> = {
  ssr_ok: { en: "All {total} pages show their content in the HTML sent by the server.", zh: "全部 {total} 个页面的内容都包含在服务器发送的 HTML 中。" },
  ssr_bad: { en: "{n} of {total} pages need JavaScript to show their content.", zh: "{total} 个页面中有 {n} 个需要 JavaScript 才能显示内容。" },
  index: { en: "{dup} page(s) share a title, {noCanonical} lack a canonical tag, {noindex} are noindex, {noMeta} lack a meta description.", zh: "{dup} 个页面标题重复，{noCanonical} 个缺少 canonical 标签，{noindex} 个设置了 noindex，{noMeta} 个缺少 meta 描述。" },
  crawl: { en: "Key AI crawlers allowed: {allowed} of {keys}. Sitemap: {sitemap}. llms.txt: {llms}.", zh: "允许的关键 AI 爬虫：{allowed}/{keys}。站点地图：{sitemap}。llms.txt：{llms}。" },
  security: { en: "{https} Missing headers: {missing}.", zh: "{https} 缺少的响应头：{missing}。" },
  security_https_ok: { en: "HTTPS is on.", zh: "已启用 HTTPS。" },
  security_https_bad: { en: "HTTPS is not on.", zh: "未启用 HTTPS。" },
  perf: { en: "{heavy} heavy image(s), {scripts} blocking script(s), {styles} stylesheet(s), {noDim} image(s) without dimensions.", zh: "{heavy} 张大图片、{scripts} 个阻塞脚本、{styles} 个样式表、{noDim} 张没有尺寸的图片。" },
  perf_note: { en: " Static estimate from page code; not a measured Core Web Vitals result.", zh: " 这是根据页面代码得出的静态估计，不是实测的核心网页指标。" },
  mobile: { en: "{viewport} of {total} pages have a viewport tag; {responsive} responsive image(s) on the homepage.", zh: "{total} 个页面中有 {viewport} 个设置了 viewport；首页有 {responsive} 张自适应图片。" },
  yes: { en: "found", zh: "有" },
  no: { en: "not found", zh: "无" },
  none: { en: "none", zh: "无" },
};

const tx = (key: string, lang: Lang, params?: Record<string, string | number>) => fill(AREA_TEXT[key][lang], params);

/** Six technical areas, each scored 0–100 and weighted into the Technical GEO score. */
export function technicalAreas(f: AuditFacts, lang: Lang): TechnicalArea[] {
  const total = f.pages.length;
  const jsPages = f.pages.filter((p) => p.jsDependent).length;
  const ssr = clamp(100 * (1 - share(jsPages, total)));

  const dup = f.duplicateTitles.reduce((sum, g) => sum + g.pages.length, 0);
  const noCanonical = f.pages.filter((p) => !p.canonical).length;
  const noMeta = f.pages.filter((p) => !p.metaDescription).length;
  const noindex = f.extras.filter((e) => e.noindex).length;
  const titled = f.pages.filter((p) => p.title).length;
  const indexability = total
    ? clamp(100 * (share(titled - dup, total) + share(total - noCanonical, total) + share(total - noMeta, total) + share(total - noindex, total)) / 4)
    : 0;

  const crawlability = clamp(
    40 * crawlerShare(f) + (f.sitemapUrlCount > 0 ? 20 : 0) + (f.llms.exists ? 12 : 0) + (f.llms.valid ? 8 : 0) +
      (f.signals.alternateHost === "duplicate" ? 0 : 10) + (f.signals.httpRedirectsToHttps === false ? 0 : 10),
  );

  const h = f.headers;
  const securityScore = clamp(
    (f.https ? 20 : 0) + [h.hsts, h.xContentTypeOptions, h.frameProtection, h.referrerPolicy, h.csp].filter(Boolean).length * 16 - (h.poweredBy && /\d/.test(h.poweredBy) ? 5 : 0),
  );

  const home = f.extras[0];
  const heavy = f.heavyImages.filter((i) => i.bytes > 500_000).length;
  const imgTotal = f.extras.reduce((sum, e) => sum + e.images.total, 0);
  const noDim = f.extras.reduce((sum, e) => sum + e.images.noDimensions, 0);
  let perf = 100;
  perf -= heavy ? 20 + 10 * Math.min(2, heavy - 1) : 0;
  perf -= home && home.blockingScripts > 2 ? 15 : 0;
  perf -= home && home.stylesheets > 5 ? 10 : 0;
  perf -= imgTotal >= 5 && noDim / imgTotal > 0.5 ? 15 : 0;
  perf -= home && home.images.total > 10 && home.images.lazy === 0 ? 10 : 0;
  const performance = clamp(perf);

  const viewport = f.pages.filter((p) => p.hasViewport).length;
  const responsive = home?.images.responsive ?? 0;
  const mobile = clamp(70 * share(viewport, total) + (responsive > 0 ? 30 : 0));

  const text: Record<TechnicalArea["key"], string> = {
    ssr: jsPages ? tx("ssr_bad", lang, { n: jsPages, total }) : tx("ssr_ok", lang, { total }),
    indexability: tx("index", lang, { dup, noCanonical, noindex, noMeta }),
    crawlability: tx("crawl", lang, {
      allowed: KEY_CRAWLERS.filter((name) => f.robots.crawlers[name] !== "blocked").length, keys: KEY_CRAWLERS.length,
      sitemap: tx(f.sitemapUrlCount > 0 ? "yes" : "no", lang), llms: tx(f.llms.exists ? "yes" : "no", lang),
    }),
    security: tx("security", lang, { https: tx(f.https ? "security_https_ok" : "security_https_bad", lang), missing: h.missing.length ? h.missing.join(", ") : tx("none", lang) }),
    performance: tx("perf", lang, { heavy, scripts: home?.blockingScripts ?? 0, styles: home?.stylesheets ?? 0, noDim }) + tx("perf_note", lang),
    mobile: tx("mobile", lang, { viewport, total, responsive }),
  };
  const scores: Record<TechnicalArea["key"], number> = { ssr, indexability, crawlability, security: securityScore, performance, mobile };
  return (Object.keys(AREA_WEIGHTS) as TechnicalArea["key"][]).map((key) => ({ key, score: scores[key], weight: AREA_WEIGHTS[key], finding: text[key] }));
}

export function technicalScoreFromAreas(areas: TechnicalArea[]): number {
  return clamp(areas.reduce((sum, a) => sum + (a.score * a.weight) / 100, 0));
}

// ---------- platform readiness (from the website itself; not tracking data) ----------

type Check = { pass: (f: AuditFacts) => boolean; gap: Record<Lang, string> };

const notBlocked = (name: string) => (f: AuditFacts) => f.robots.crawlers[name] !== "blocked";
const ssrOk = (f: AuditFacts) => f.pages.length > 0 && f.pages.every((p) => !p.jsDependent);
const hasSitemap = (f: AuditFacts) => f.sitemapUrlCount > 0;
const hasOrg = (f: AuditFacts) => f.schema.hasOrganization;
const ratioAtLeast = (pick: (f: AuditFacts) => number, min: number) => (f: AuditFacts) => f.pages.length > 0 && pick(f) / f.pages.length >= min;

const CHECKS: Record<PlatformReadiness["key"], Check[]> = {
  chatgpt: [
    { pass: notBlocked("OAI-SearchBot"), gap: { en: "OAI-SearchBot is blocked in robots.txt", zh: "robots.txt 屏蔽了 OAI-SearchBot" } },
    { pass: notBlocked("ChatGPT-User"), gap: { en: "ChatGPT-User is blocked in robots.txt", zh: "robots.txt 屏蔽了 ChatGPT-User" } },
    { pass: ssrOk, gap: { en: "Some content needs JavaScript to appear", zh: "部分内容需要 JavaScript 才能显示" } },
    { pass: hasSitemap, gap: { en: "No XML sitemap", zh: "没有 XML 站点地图" } },
    { pass: hasOrg, gap: { en: "No Organization structured data", zh: "没有 Organization 结构化数据" } },
  ],
  perplexity: [
    { pass: notBlocked("PerplexityBot"), gap: { en: "PerplexityBot is blocked in robots.txt", zh: "robots.txt 屏蔽了 PerplexityBot" } },
    { pass: ssrOk, gap: { en: "Some content needs JavaScript to appear", zh: "部分内容需要 JavaScript 才能显示" } },
    { pass: (f) => (passageScore(f) ?? 0) >= 50, gap: { en: "Passages are too general to quote", zh: "段落过于笼统，难以引用" } },
    { pass: (f) => f.schema.sameAs.length >= 2, gap: { en: "No sameAs links to other profiles", zh: "没有指向其他资料页的 sameAs 链接" } },
    { pass: hasSitemap, gap: { en: "No XML sitemap", zh: "没有 XML 站点地图" } },
  ],
  bing: [
    { pass: (f) => f.signals.bingVerified, gap: { en: "No Bing Webmaster Tools verification", zh: "没有 Bing 站长工具验证" } },
    { pass: hasSitemap, gap: { en: "No XML sitemap", zh: "没有 XML 站点地图" } },
    { pass: hasOrg, gap: { en: "No Organization structured data", zh: "没有 Organization 结构化数据" } },
    { pass: ratioAtLeast((f) => f.pages.filter((p) => p.canonical).length, 0.8), gap: { en: "Most pages have no canonical tag", zh: "大多数页面没有 canonical 标签" } },
    { pass: (f) => f.duplicateTitles.length === 0, gap: { en: "Pages share the same title", zh: "多个页面标题相同" } },
  ],
  google_ai: [
    { pass: notBlocked("Google-Extended"), gap: { en: "Google-Extended is blocked in robots.txt", zh: "robots.txt 屏蔽了 Google-Extended" } },
    { pass: hasSitemap, gap: { en: "No XML sitemap", zh: "没有 XML 站点地图" } },
    { pass: ratioAtLeast((f) => f.pages.filter((p) => p.canonical).length, 0.8), gap: { en: "Most pages have no canonical tag", zh: "大多数页面没有 canonical 标签" } },
    { pass: (f) => f.schema.blocks > 0, gap: { en: "No structured data", zh: "没有结构化数据" } },
    { pass: ratioAtLeast((f) => f.pages.filter((p) => p.metaDescription).length, 0.8), gap: { en: "Most pages have no meta description", zh: "大多数页面没有 meta 描述" } },
  ],
  gemini: [
    { pass: notBlocked("Google-Extended"), gap: { en: "Google-Extended is blocked in robots.txt", zh: "robots.txt 屏蔽了 Google-Extended" } },
    { pass: hasOrg, gap: { en: "No Organization structured data", zh: "没有 Organization 结构化数据" } },
    { pass: (f) => f.schema.sameAs.length >= 2, gap: { en: "No sameAs links to other profiles", zh: "没有指向其他资料页的 sameAs 链接" } },
    { pass: (f) => f.company.wikipedia.found || f.company.wikidata.found, gap: { en: "No Wikipedia or Wikidata entry found", zh: "未找到维基百科或维基数据条目" } },
    { pass: (f) => f.schema.contentTypes.length > 0, gap: { en: "No content markup (Article, Product, FAQ…)", zh: "没有内容类标记（Article、Product、FAQ 等）" } },
  ],
};

const NO_GAP: Record<Lang, string> = { en: "No gaps found in these checks", zh: "这些检查中未发现缺口" };

/** How ready the website is for each AI platform, from five checks each (20 points per check). */
export function platformReadiness(f: AuditFacts, lang: Lang): PlatformReadiness[] {
  return (Object.keys(CHECKS) as PlatformReadiness["key"][]).map((key) => {
    const results = CHECKS[key].map((check) => ({ ok: check.pass(f), gap: check.gap[lang] }));
    const failed = results.filter((r) => !r.ok);
    return { key, score: results.filter((r) => r.ok).length * 20, gap: failed.length ? failed.map((r) => r.gap).slice(0, 2).join("; ") : NO_GAP[lang] };
  });
}

export function platformScoreFromReadiness(rows: PlatformReadiness[]): number | null {
  return rows.length ? clamp(rows.reduce((sum, r) => sum + r.score, 0) / rows.length) : null;
}

/** All six GEO categories and the weighted total, from website measurements only. */
export function scoreWebsite(f: AuditFacts, lang: Lang): { scores: ScoreSet; areas: TechnicalArea[]; readiness: PlatformReadiness[]; citability: CitabilityBreakdown } {
  if (!f.reachable) {
    return {
      scores: { citability: null, company: null, eeat: null, technical: null, schema: null, platform: null, geo: null },
      areas: [], readiness: [], citability: { passage: null, crawler: 0, llms: 0, score: null },
    };
  }
  const areas = technicalAreas(f, lang);
  const readiness = platformReadiness(f, lang);
  const citability = citabilityBreakdown(f);
  const base = {
    citability: citability.score,
    company: companyScore(f.company),
    eeat: eeatScore(f.eeat),
    technical: technicalScoreFromAreas(areas),
    schema: schemaScore(f.schema),
    platform: platformScoreFromReadiness(readiness),
  };
  return { scores: { ...base, geo: geoScore(base) }, areas, readiness, citability };
}

export { GEO_WEIGHTS };
