import { KEY_CRAWLERS } from "../site-audit/crawlers.ts";
import { MISSING_TEXT, fill, renderIssue } from "./templates.ts";
import { TOPIC_TEXT } from "./templates.ts";
import type { AuditFacts, Category, Issue, Lang, Owner, Phase, Severity } from "./types.ts";
import { SEVERITIES } from "./types.ts";

type Draft = { id: string; severity: Severity; category: Category; phase: Phase; effort: Issue["effort"]; params?: Record<string, string | number>; pages?: string[] };

const path = (url: string): string => {
  try {
    const u = new URL(url);
    // Never the query string: it can carry tokens.
    return u.pathname || "/";
  } catch {
    return url;
  }
};

const list = (items: string[], lang: Lang) => items.length <= 2 ? items.join(lang === "zh" ? "和" : " and ") : (lang === "zh" ? items.join("、") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);

const kb = (bytes: number) => bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(2)} MB` : `${Math.round(bytes / 1000)} KB`;

const fileName = (url: string) => {
  try {
    return decodeURIComponent(new URL(url).pathname.split("/").filter(Boolean).pop() ?? url);
  } catch {
    return url;
  }
};

/** Decides which problems exist and how serious they are. Text comes from the bilingual templates. */
export function draftIssues(f: AuditFacts, lang: Lang): Draft[] {
  const out: Draft[] = [];
  const add = (d: Draft) => out.push(d);
  const total = f.pages.length;

  if (!f.reachable) {
    add({ id: "site_unreachable", severity: "critical", category: "access", phase: 1, effort: "quick", params: { error: f.error ?? "The website could not be reached." } });
    return out;
  }

  // Security
  if (f.secrets.length) {
    const high = f.secrets.filter((s) => s.confidence === "high");
    const use = high.length ? high : f.secrets;
    const first = use[0];
    add({
      id: high.length ? "secrets_exposed" : "secrets_possible",
      severity: high.length ? "critical" : "high",
      category: "security", phase: 1, effort: "quick",
      params: {
        page: path(first.page), count: use.length,
        fields: [...new Set(use.map((s) => `${s.field} (${s.valueLength} ${lang === "zh" ? "个字符" : "characters"})`))].slice(0, 6).join(", "),
      },
      pages: [...new Set(use.map((s) => s.page))],
    });
  }
  if (!f.https) add({ id: "no_https", severity: "critical", category: "security", phase: 1, effort: "medium" });

  // AI access
  const blocked = KEY_CRAWLERS.filter((name) => f.robots.crawlers[name] === "blocked");
  if (blocked.length) {
    add({ id: "crawlers_blocked", severity: blocked.length >= 3 ? "critical" : "high", category: "access", phase: 1, effort: "quick", params: { list: list([...blocked], lang) } });
  }
  const jsPages = f.pages.filter((p) => p.jsDependent);
  if (jsPages.length) {
    add({ id: "js_rendering", severity: jsPages.length >= Math.ceil(total / 2) ? "critical" : "high", category: "technical", phase: 2, effort: "project", params: { n: jsPages.length, total }, pages: jsPages.map((p) => p.url) });
  }
  const noindex = f.extras.filter((e) => e.noindex && !/login|signin|sign-in|account|cart|checkout|member|admin|thank/i.test(e.url));
  if (noindex.length) add({ id: "noindex_pages", severity: "high", category: "access", phase: 1, effort: "quick", params: { n: noindex.length, example: path(noindex[0].url) }, pages: noindex.map((e) => e.url) });

  // Structured data
  if (!f.schema.blocks) {
    add({ id: "no_schema", severity: "critical", category: "schema", phase: 2, effort: "medium", params: { total } });
  } else {
    if (!f.schema.hasOrganization) add({ id: "no_org_schema", severity: "high", category: "schema", phase: 2, effort: "quick" });
    if (f.schema.invalidBlocks) add({ id: "schema_invalid", severity: "medium", category: "schema", phase: 2, effort: "quick", params: { n: f.schema.invalidBlocks } });
    if (f.schema.hasOrganization && f.schema.sameAs.length < 2) add({ id: "no_sameas", severity: "medium", category: "schema", phase: 2, effort: "quick", params: { n: f.schema.sameAs.length } });
    if (!f.schema.hasWebSite) add({ id: "no_website_schema", severity: "low", category: "schema", phase: 2, effort: "quick" });
    if (total >= 8 && !f.schema.contentTypes.includes("BreadcrumbList")) add({ id: "no_breadcrumb", severity: "low", category: "schema", phase: 2, effort: "medium", params: { total } });
  }

  // Crawl foundations
  if (f.sitemapUrlCount === 0) add({ id: "no_sitemap", severity: "high", category: "technical", phase: 2, effort: "quick" });
  else if (f.robots.exists && f.robots.sitemaps.length === 0) add({ id: "robots_no_sitemap_line", severity: "low", category: "technical", phase: 2, effort: "quick" });
  if (!f.robots.exists) add({ id: "no_robots", severity: "low", category: "technical", phase: 2, effort: "quick" });
  if (!f.llms.exists) add({ id: "no_llms", severity: "medium", category: "technical", phase: 2, effort: "quick" });
  else if (!f.llms.valid) add({ id: "llms_incomplete", severity: "low", category: "technical", phase: 2, effort: "quick" });
  if (!f.signals.bingVerified) add({ id: "no_bing", severity: "medium", category: "technical", phase: 2, effort: "quick" });
  if (f.signals.alternateHost === "duplicate") {
    const home = new URL(f.origin);
    const other = home.hostname.startsWith("www.") ? home.hostname.slice(4) : "www." + home.hostname;
    add({ id: "alternate_host_duplicate", severity: "high", category: "technical", phase: 2, effort: "quick", params: { main: home.hostname, other } });
  }
  if (f.signals.httpRedirectsToHttps === false) add({ id: "http_not_redirected", severity: "high", category: "security", phase: 2, effort: "quick" });
  if (f.signals.trailingSlash === "broken") {
    add({ id: "trailing_slash_broken", severity: "medium", category: "technical", phase: 2, effort: "medium", params: { url: "…/page/", detail: f.signals.trailingSlashDetail ?? "" } });
  }

  // Titles, descriptions, headings
  const noTitle = f.pages.filter((p) => !p.title);
  if (noTitle.length) add({ id: "missing_titles", severity: "high", category: "seo", phase: 2, effort: "quick", params: { n: noTitle.length, total }, pages: noTitle.map((p) => p.url) });
  const dupTitle = f.duplicateTitles[0];
  if (dupTitle) {
    const n = f.duplicateTitles.reduce((sum, g) => sum + g.pages.length, 0);
    add({ id: "duplicate_titles", severity: n >= Math.ceil(total / 2) ? "high" : "medium", category: "seo", phase: 2, effort: "quick", params: { n, total, value: dupTitle.value.slice(0, 90) }, pages: f.duplicateTitles.flatMap((g) => g.pages) });
  }
  const noCanonical = f.pages.filter((p) => !p.canonical);
  if (noCanonical.length) add({ id: "no_canonical", severity: noCanonical.length === total ? "high" : "medium", category: "seo", phase: 2, effort: "quick", params: { n: noCanonical.length, total }, pages: noCanonical.map((p) => p.url) });
  const noMeta = f.pages.filter((p) => !p.metaDescription);
  if (noMeta.length) add({ id: "missing_meta", severity: noMeta.length >= Math.ceil(total / 2) ? "high" : "medium", category: "seo", phase: 2, effort: "quick", params: { n: noMeta.length, total }, pages: noMeta.map((p) => p.url) });
  if (f.duplicateMetas.length) {
    const n = f.duplicateMetas.reduce((sum, g) => sum + g.pages.length, 0);
    add({ id: "duplicate_metas", severity: "medium", category: "seo", phase: 2, effort: "quick", params: { n, total } });
  }
  const badLength = f.pages.filter((p) => p.title && ((p.titleWidth ?? p.titleLength) < 30 || (p.titleWidth ?? p.titleLength) > 65));
  if (badLength.length) add({ id: "title_length", severity: "low", category: "seo", phase: 2, effort: "quick", params: { n: badLength.length, total }, pages: badLength.map((p) => p.url) });
  const noH1 = f.pages.filter((p) => p.h1Count === 0).length;
  const manyH1 = f.pages.filter((p) => p.h1Count > 1).length;
  if (noH1 || manyH1) add({ id: "h1_issues", severity: "medium", category: "seo", phase: 3, effort: "quick", params: { none: noH1, many: manyH1, detail: lang === "zh" ? [noH1 ? `有 ${noH1} 个页面没有 H1 标题` : "", manyH1 ? `有 ${manyH1} 个页面有多个 H1` : ""].filter(Boolean).join("，") + "。" : [noH1 ? `${noH1} page(s) have no H1 heading` : "", manyH1 ? `${manyH1} page(s) have more than one` : ""].filter(Boolean).join(" and ") + "." } });
  const thin = f.pages.filter((p) => p.wordCount < 300);
  if (thin.length) add({ id: "thin_pages", severity: thin.length >= Math.ceil(total / 2) ? "medium" : "low", category: "content", phase: 3, effort: "project", params: { n: thin.length, total }, pages: thin.map((p) => p.url) });
  const noViewport = f.pages.filter((p) => !p.hasViewport);
  if (noViewport.length) add({ id: "no_viewport", severity: "high", category: "technical", phase: 2, effort: "quick", params: { n: noViewport.length, total }, pages: noViewport.map((p) => p.url) });

  // Headers, speed, images
  if (f.headers.missing.length >= 2) add({ id: "security_headers", severity: "medium", category: "security", phase: 2, effort: "quick", params: { list: f.headers.missing.join(", ") } });
  if (f.headers.poweredBy && /\d/.test(f.headers.poweredBy)) add({ id: "powered_by_leak", severity: "low", category: "security", phase: 2, effort: "quick", params: { value: f.headers.poweredBy.slice(0, 60) } });
  const heavy = f.heavyImages.filter((i) => i.bytes > 500_000).sort((a, b) => b.bytes - a.bytes);
  if (heavy.length) add({ id: "heavy_images", severity: "medium", category: "performance", phase: 2, effort: "quick", params: { n: heavy.length, name: fileName(heavy[0].url), size: kb(heavy[0].bytes) } });
  const imgTotal = f.extras.reduce((sum, e) => sum + e.images.total, 0);
  const noDim = f.extras.reduce((sum, e) => sum + e.images.noDimensions, 0);
  const noAlt = f.extras.reduce((sum, e) => sum + e.images.missingAlt, 0);
  if (imgTotal >= 5 && noDim / imgTotal > 0.5) add({ id: "images_no_dimensions", severity: "low", category: "performance", phase: 2, effort: "medium", params: { n: noDim, total: imgTotal } });
  if (noAlt > 0) add({ id: "alt_missing", severity: imgTotal && noAlt / imgTotal > 0.5 ? "medium" : "low", category: "content", phase: 3, effort: "medium", params: { n: noAlt, total: imgTotal } });
  const home = f.extras[0];
  if (home && (home.blockingScripts > 2 || home.stylesheets > 5)) add({ id: "blocking_resources", severity: "medium", category: "performance", phase: 2, effort: "medium", params: { scripts: home.blockingScripts, styles: home.stylesheets } });
  if (f.headers.htmlNeverCached && f.headers.cacheControl) add({ id: "html_not_cached", severity: "low", category: "performance", phase: 2, effort: "medium", params: { value: f.headers.cacheControl.slice(0, 80) } });
  const mixed = f.extras.reduce((sum, e) => sum + e.mixedContent, 0);
  if (mixed) add({ id: "mixed_content", severity: "medium", category: "security", phase: 2, effort: "quick", params: { n: mixed } });
  if (home && !home.ogImage) add({ id: "no_og_image", severity: "low", category: "seo", phase: 4, effort: "quick" });

  // Content
  const repeated = f.repeated[0];
  if (repeated) add({ id: "repeated_copy", severity: repeated.times >= 15 ? "medium" : "low", category: "content", phase: 3, effort: "project", params: { sentence: repeated.sentence, pages: repeated.pages, times: repeated.times } });
  const c = f.content;
  const pagesOf = (urls: string[]) => list([...new Set(urls.map(path))].slice(0, 3), lang);
  if (c.placeholders.length) {
    add({ id: "placeholder_text", severity: "high", category: "content", phase: 1, effort: "quick", params: { n: c.placeholders.length, phrase: c.placeholders[0].phrase, pages: pagesOf(c.placeholders.flatMap((p) => p.pages)) }, pages: c.placeholders.flatMap((p) => p.pages) });
  }
  if (c.unfinished.length) {
    add({ id: "unfinished_sections", severity: c.unfinished.every((u) => /coming soon|即将推出|敬请期待/i.test(u.phrase)) && new Set(c.unfinished.flatMap((u) => u.pages)).size <= 2 ? "low" : "medium", category: "content", phase: 1, effort: "quick", params: { phrase: c.unfinished[0].phrase, pages: pagesOf(c.unfinished.flatMap((p) => p.pages)) }, pages: c.unfinished.flatMap((p) => p.pages) });
  }
  if (c.claims.length) {
    add({ id: "unsupported_claims", severity: "medium", category: "content", phase: 3, effort: "medium", params: { claim: c.claims.slice(0, 2).map((x) => x.text).join("\" / \""), pages: pagesOf(c.claims.map((x) => x.page)) }, pages: [...new Set(c.claims.map((x) => x.page))] });
  }
  if (c.deadSocial.count) {
    add({ id: "dead_social_links", severity: "medium", category: "authority", phase: 2, effort: "quick", params: { n: c.deadSocial.count, pages: pagesOf(c.deadSocial.pages) }, pages: c.deadSocial.pages });
  }
  if (c.spacedLinks.length) add({ id: "spaced_link", severity: "low", category: "technical", phase: 1, effort: "quick", params: { href: c.spacedLinks[0].href.replace(/ /g, "␣"), page: path(c.spacedLinks[0].page) }, pages: c.spacedLinks.map((l) => l.page) });
  if (c.phoneStyles) add({ id: "phone_formats", severity: "low", category: "content", phase: 1, effort: "quick", params: { a: c.phoneStyles.examples[0], b: c.phoneStyles.examples[1] } });
  if (c.brandCasing) add({ id: "brand_casing", severity: "low", category: "content", phase: 3, effort: "quick", params: { variants: c.brandCasing.map((v) => `"${v}"`).join(", ") } });
  if (c.pricing.pages > 0 && c.pricing.priced === 0) add({ id: "no_prices", severity: "medium", category: "content", phase: 3, effort: "project", params: { pages: c.pricing.pages } });
  const missingTopics = c.topics.filter((t) => !t.covered);
  if (missingTopics.length >= 3) {
    add({ id: "missing_topics", severity: "medium", category: "content", phase: 3, effort: "project", params: { list: list(missingTopics.slice(0, 6).map((t) => TOPIC_TEXT[t.key]?.[lang] ?? t.key), lang) } });
  }
  const scored = f.citability.filter((p) => p.passages > 0);
  if (scored.length) {
    const average = Math.round(scored.reduce((sum, p) => sum + p.score, 0) / scored.length);
    if (average < 60) {
      const best = scored.flatMap((p) => p.best).sort((a, b) => b.score - a.score)[0];
      add({ id: "low_citability", severity: average < 40 ? "high" : "medium", category: "content", phase: 3, effort: "project", params: { score: average, n: scored.length, heading: best?.heading ?? (lang === "zh" ? "简介" : "Introduction") } });
    }
  }
  if (f.eeat) {
    const dims = [
      ["eeat_experience", f.eeat.experience], ["eeat_expertise", f.eeat.expertise],
      ["eeat_authority", f.eeat.authoritativeness], ["eeat_trust", f.eeat.trustworthiness],
    ] as const;
    for (const [id, dim] of dims) {
      if (dim.score <= 14) add({ id, severity: dim.score <= 8 ? "high" : "medium", category: "content", phase: 3, effort: "project", params: { score: dim.score, evidence: dim.evidence || "" } });
    }
  }
  if (f.resourcePages === 0 && total > 0) add({ id: "no_resources", severity: "medium", category: "content", phase: 3, effort: "project" });

  // Brand entity (checked from the website and public registries only)
  const social = Object.values(f.company.social).filter(Boolean).length;
  const missing: string[] = [];
  if (!f.company.wikipedia.found) missing.push(MISSING_TEXT.wikipedia[lang]);
  if (!f.company.wikidata.found) missing.push(MISSING_TEXT.wikidata[lang]);
  if (social === 0) missing.push(MISSING_TEXT.social[lang]);
  else if (social === 1) missing.push(fill(MISSING_TEXT.fewSocial[lang], { n: social }));
  if (missing.length) {
    const none = !f.company.wikipedia.found && !f.company.wikidata.found && social <= 1;
    add({ id: "entity_missing", severity: none ? "high" : "medium", category: "authority", phase: 4, effort: "project", params: { missing: (lang === "zh" ? missing.join("；") + "。" : missing.join("; ") + ".").replace(/^./, (c) => c.toUpperCase()) } });
  }
  return out;
}

const OWNER: Record<Category, Owner> = { security: "developer", technical: "developer", seo: "developer", schema: "developer", performance: "developer", access: "developer", content: "content", authority: "marketing" };
const OWNER_OVERRIDE: Record<string, Owner> = {
  placeholder_text: "operations", unfinished_sections: "content", unsupported_claims: "marketing", dead_social_links: "marketing", phone_formats: "operations",
  entity_missing: "marketing", no_resources: "content", brand_casing: "marketing", no_bing: "marketing", no_prices: "operations", missing_topics: "content",
};

const RANK: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

/** Issues in report order: most serious first, then quick fixes before larger projects. */
export function buildIssues(f: AuditFacts, lang: Lang): Issue[] {
  const effortRank = { quick: 0, medium: 1, project: 2 } as const;
  return draftIssues(f, lang)
    .map((d, index) => ({ d, index }))
    .sort((a, b) => RANK[a.d.severity] - RANK[b.d.severity] || effortRank[a.d.effort] - effortRank[b.d.effort] || a.index - b.index)
    .map(({ d }) => ({
      id: d.id, severity: d.severity, category: d.category, phase: d.phase, effort: d.effort, owner: OWNER_OVERRIDE[d.id] ?? OWNER[d.category],
      ...renderIssue(d.id, lang, d.params),
      pages: (d.pages ?? []).slice(0, 8).map(path),
    }));
}

export function countBySeverity(issues: Issue[]): Record<Severity, number> {
  const counts = Object.fromEntries(SEVERITIES.map((s) => [s, 0])) as Record<Severity, number>;
  for (const issue of issues) counts[issue.severity]++;
  return counts;
}
