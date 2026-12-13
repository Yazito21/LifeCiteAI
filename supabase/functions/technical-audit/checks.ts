import { fetchPublic } from "../_shared/safe-fetch.ts";
import { htmlToText } from "../_shared/html-text.ts";
import { decodeNumericEntities } from "../_shared/text-metrics.ts";
import type { FetchedHtml } from "../site-audit/types.ts";
import type { PageCheck } from "../site-audit/technical.ts";

/** Extra website checks for the Technical Audit Report. Everything here is read from pages and headers the crawler already fetched. */

export type PageExtras = {
  url: string;
  noindex: boolean;
  images: { total: number; missingAlt: number; noDimensions: number; lazy: number; responsive: number; sources: string[] };
  ogImage: string | null;
  twitterCard: string | null;
  blockingScripts: number;
  stylesheets: number;
  htmlBytes: number;
  hreflang: number;
  mixedContent: number;
  headings: number;
};

const attr = (tag: string, name: string): string | null =>
  tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"))?.slice(1).find((v) => v !== undefined) ?? null;

function metaTag(html: string, key: "name" | "property", value: string): string | null {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    if ((attr(tag, key) ?? "").toLowerCase() === value) return attr(tag, "content");
  }
  return null;
}

/** Page-level facts that the standard page check does not cover. */
export function extraPageFacts(page: FetchedHtml): PageExtras {
  const { html } = page;
  const head = html.match(/<head[\s\S]*?<\/head>/i)?.[0] ?? "";
  const robotsMeta = (metaTag(html, "name", "robots") ?? "").toLowerCase();
  const xRobots = (page.headers?.["x-robots-tag"] ?? "").toLowerCase();
  const imgTags = html.match(/<img\b[^>]*>/gi) ?? [];
  const sources: string[] = [];
  let missingAlt = 0, noDimensions = 0, lazy = 0, responsive = 0;
  for (const tag of imgTags) {
    if (attr(tag, "alt") === null) missingAlt++;
    if (!(attr(tag, "width") && attr(tag, "height"))) noDimensions++;
    if ((attr(tag, "loading") ?? "").toLowerCase() === "lazy") lazy++;
    if (attr(tag, "srcset")) responsive++;
    const src = attr(tag, "src");
    if (src && !src.startsWith("data:")) sources.push(src);
  }
  const scripts = head.match(/<script\b[^>]*>/gi) ?? [];
  const blockingScripts = scripts.filter((tag) =>
    attr(tag, "src") !== null && !/\s(async|defer)(\s|=|>)/i.test(tag) && (attr(tag, "type") ?? "").toLowerCase() !== "module"
  ).length;
  const pageIsHttps = page.url.startsWith("https://");
  const mixed = pageIsHttps
    ? (html.match(/<(?:img|script|iframe|source)\b[^>]*\ssrc\s*=\s*["']http:\/\/[^"']+/gi) ?? []).length
    : 0;
  return {
    url: page.url,
    noindex: /noindex/.test(robotsMeta) || /noindex/.test(xRobots),
    images: { total: imgTags.length, missingAlt, noDimensions, lazy, responsive, sources },
    ogImage: metaTag(html, "property", "og:image"),
    twitterCard: metaTag(html, "name", "twitter:card"),
    blockingScripts,
    stylesheets: (head.match(/<link\b[^>]*rel\s*=\s*["']stylesheet["'][^>]*>/gi) ?? []).length,
    htmlBytes: html.length,
    hreflang: (html.match(/<link\b[^>]*hreflang\s*=/gi) ?? []).length,
    mixedContent: mixed,
    headings: (html.match(/<h[1-6][\s>]/gi) ?? []).length,
  };
}

// ---------- headers ----------

export type SecurityHeaders = {
  hsts: boolean;
  csp: boolean;
  xContentTypeOptions: boolean;
  frameProtection: boolean;
  referrerPolicy: boolean;
  permissionsPolicy: boolean;
  poweredBy: string | null;
  cacheControl: string | null;
  htmlNeverCached: boolean;
  missing: string[];
};

export function securityHeaders(headers: Record<string, string> | undefined, isHttps: boolean): SecurityHeaders {
  const h = headers ?? {};
  const csp = h["content-security-policy"] ?? "";
  const result = {
    hsts: Boolean(h["strict-transport-security"]),
    // A policy made only of `upgrade-insecure-requests` does not restrict anything else.
    csp: Boolean(csp) && csp.split(";").some((part) => part.trim() && !/^upgrade-insecure-requests$/i.test(part.trim())),
    xContentTypeOptions: /nosniff/i.test(h["x-content-type-options"] ?? ""),
    frameProtection: Boolean(h["x-frame-options"]) || /frame-ancestors/i.test(csp),
    referrerPolicy: Boolean(h["referrer-policy"]),
    permissionsPolicy: Boolean(h["permissions-policy"]),
  };
  const cacheControl = h["cache-control"] ?? null;
  const missing: string[] = [];
  if (isHttps && !result.hsts) missing.push("Strict-Transport-Security");
  if (!result.csp) missing.push("Content-Security-Policy");
  if (!result.xContentTypeOptions) missing.push("X-Content-Type-Options");
  if (!result.frameProtection) missing.push("X-Frame-Options");
  if (!result.referrerPolicy) missing.push("Referrer-Policy");
  if (!result.permissionsPolicy) missing.push("Permissions-Policy");
  return {
    ...result,
    poweredBy: h["x-powered-by"] ?? null,
    cacheControl,
    htmlNeverCached: cacheControl !== null && /no-store|no-cache|private|max-age=0/i.test(cacheControl),
    missing,
  };
}

// ---------- duplicates and repeated copy ----------

export type DuplicateGroup = { value: string; pages: string[] };

/** Titles (or meta descriptions) used by more than one page. */
export function duplicateValues(pages: { url: string; value: string | null }[]): DuplicateGroup[] {
  const groups = new Map<string, string[]>();
  for (const { url, value } of pages) {
    const key = (value ?? "").trim();
    if (!key) continue;
    groups.set(key, [...(groups.get(key) ?? []), url]);
  }
  return [...groups.entries()].filter(([, urls]) => urls.length > 1).map(([value, urls]) => ({ value, pages: urls }))
    .sort((a, b) => b.pages.length - a.pages.length);
}

export type RepeatedSentence = { sentence: string; pages: number; times: number };

const SENTENCE_MIN_WORDS = 7;
const CJK = /[㐀-鿿]/;

// Legal and medical disclaimers, cookie notices and copyright lines are meant to repeat on every page.
const BOILERPLATE = /(for (general )?(educational|informational) purposes|not a substitute for|all rights reserved|copyright|cookies?|privacy policy|terms (of|and) (use|service|conditions)|disclaimer|consult (a|your|our) (\\w+ )?(doctor|physician|healthcare|team|clinic)|varies (by|from) (individual|person|patient)|results may vary|individual results|please (contact|call|email|book)|talk to (a|your|our)|book (a|an|your|now)|get in touch|contact us|sign up|subscribe|learn more|read more|whatsapp|follow us|connect with us|预约|立即咨询|联系我们|联络我们|了解更多|关注我们|免责|仅供参考|版权所有|隐私政策|因人而异)/i;

function sentencesOf(text: string): string[] {
  return text.split(/(?<=[.!?。！？])\s*|\n+/).map((s) => s.replace(/\s+/g, " ").trim()).filter((s) => {
    // Only whole sentences: they end with punctuation. Long unpunctuated runs are menus and navigation, not copy.
    if (!/[.!?。！？]$/.test(s)) return false;
    if (BOILERPLATE.test(s)) return false;
    if (CJK.test(s)) return s.length >= 16 && s.length <= 140;
    const parts = s.split(" ");
    if (parts.length < SENTENCE_MIN_WORDS || parts.length > 45) return false;
    // Menus and footers read like Title Case word lists; real copy is mostly lower case.
    const capitalised = parts.filter((w) => /^[A-Z]/.test(w)).length;
    return capitalised / parts.length <= 0.5;
  });
}

/** Sentences of 7+ words (16+ characters in Chinese) that appear on at least `minPages` different pages: placeholder or copied text. */
export function repeatedSentences(pages: { url: string; html: string }[], minPages = 3): RepeatedSentence[] {
  const seen = new Map<string, { sentence: string; urls: Set<string>; times: number }>();
  for (const page of pages) {
    const all = sentencesOf(htmlToText(page.html, 20_000) ?? "");
    for (const sentence of all) {
      const key = sentence.toLowerCase();
      const entry = seen.get(key) ?? { sentence, urls: new Set<string>(), times: 0 };
      entry.urls.add(page.url);
      entry.times++;
      seen.set(key, entry);
    }
  }
  return [...seen.values()].filter((entry) => entry.urls.size >= minPages)
    .map((entry) => ({ sentence: entry.sentence.slice(0, 160), pages: entry.urls.size, times: entry.times }))
    .sort((a, b) => b.pages - a.pages).slice(0, 5);
}

// ---------- exposed secrets ----------

export type SecretFinding = { field: string; valueLength: number; page: string; confidence: "high" | "possible" };

const HIGH_NAMES = /^(secret|secret[_-]?key|client[_-]?secret|private[_-]?key|access[_-]?token|auth[_-]?token|api[_-]?secret|password|passwd|bearer)$/i;
const POSSIBLE_NAMES = /^(api[_-]?key|apikey|[a-z]+[_-]api[_-]?key|app[_-]?secret|service[_-]?key)$/i;
const PLACEHOLDER = /^(your|xxx|test|example|changeme|placeholder|null|undefined|true|false|none|\*+|0+|\.\.\.)/i;
const KNOWN_TOKENS: { name: string; pattern: RegExp }[] = [
  { name: "AWS access key", pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "Stripe secret key", pattern: /\bsk_live_[0-9a-zA-Z]{16,}\b/ },
  { name: "GitHub token", pattern: /\bgh[pousr]_[0-9A-Za-z]{30,}\b/ },
  { name: "Slack token", pattern: /\bxox[abprs]-[0-9A-Za-z-]{10,}\b/ },
  { name: "Private key", pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
];

/**
 * Looks for credential-like fields in inline scripts. Only the field name and the length of the value are kept:
 * the value itself is never stored or reported.
 */
export function findExposedSecrets(pages: { url: string; html: string }[]): SecretFinding[] {
  const found = new Map<string, SecretFinding>();
  for (const page of pages) {
    const blocks = [...page.html.matchAll(/<script\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => decodeNumericEntities(m[1]));
    for (const block of blocks) {
      for (const m of block.matchAll(/["']?([A-Za-z][A-Za-z0-9_-]{2,40})["']?\s*[:=]\s*["']([^"'\s]{8,200})["']/g)) {
        const [, name, value] = m;
        if (PLACEHOLDER.test(value) || /^https?:\/\//i.test(value) || /^[./#]/.test(value)) continue;
        let confidence: "high" | "possible" | null = HIGH_NAMES.test(name) ? "high" : POSSIBLE_NAMES.test(name) ? "possible" : null;
        // A Shopify storefront access token is meant to be public: a 32-character hex value on a Shopify page.
        if (confidence === "high" && /^(?:storefront[_-]?)?access[_-]?token$/i.test(name) && /^[a-f0-9]{32}$/i.test(value) && /cdn\.shopify\.com|Shopify\./.test(page.html)) confidence = "possible";
        if (!confidence) continue;
        const key = `${name.toLowerCase()}|${page.url}`;
        if (!found.has(key)) found.set(key, { field: name, valueLength: value.length, page: page.url, confidence });
      }
      for (const token of KNOWN_TOKENS) {
        const match = block.match(token.pattern);
        if (match) {
          const key = `${token.name}|${page.url}`;
          if (!found.has(key)) found.set(key, { field: token.name, valueLength: match[0].length, page: page.url, confidence: "high" });
        }
      }
    }
  }
  return [...found.values()];
}

// ---------- verification and network checks ----------

export type SiteSignals = {
  bingVerified: boolean;
  googleVerified: boolean;
  /** "ok" = the other host redirects to the main one; "duplicate" = it serves the site on its own address; "none" = it does not respond. */
  alternateHost: "ok" | "duplicate" | "none";
  httpRedirectsToHttps: boolean | null;
  trailingSlash: "ok" | "broken" | "unchecked";
  trailingSlashDetail: string | null;
};

type FetchOpts = { fetch?: typeof fetch };

function sameHost(a: string, b: string): boolean {
  try {
    return new URL(a).hostname.toLowerCase() === new URL(b).hostname.toLowerCase();
  } catch {
    return false;
  }
}

/** Host, http and trailing-slash behaviour, plus Bing and Google verification. A handful of small requests. */
export async function siteSignals(
  homepage: FetchedHtml,
  pages: FetchedHtml[],
  opts: FetchOpts = {},
): Promise<SiteSignals> {
  const home = new URL(homepage.url);
  const alt = new URL(home.origin);
  alt.hostname = home.hostname.startsWith("www.") ? home.hostname.slice(4) : "www." + home.hostname;
  const httpUrl = "http://" + home.host + "/";
  const sample = pages.find((p) => {
    const u = new URL(p.url);
    return u.hostname === home.hostname && u.pathname.length > 1 && !u.pathname.endsWith("/") && !u.search;
  });
  const slashUrl = sample ? sample.url + "/" : null;

  const [altResult, httpResult, slashResult, bingFile] = await Promise.all([
    fetchPublic(alt.origin + "/", { accept: "text/html", fetch: opts.fetch, timeoutMs: 6000, maxBytes: 20_000 }),
    home.protocol === "https:" ? fetchPublic(httpUrl, { accept: "text/html", fetch: opts.fetch, timeoutMs: 6000, maxBytes: 5_000 }) : Promise.resolve(null),
    slashUrl ? fetchPublic(slashUrl, { accept: "text/html", fetch: opts.fetch, timeoutMs: 6000, maxBytes: 5_000 }) : Promise.resolve(null),
    fetchPublic(home.origin + "/BingSiteAuth.xml", { accept: "application/xml,text/xml", fetch: opts.fetch, timeoutMs: 5000, maxBytes: 5_000 }),
  ]);

  let alternateHost: SiteSignals["alternateHost"] = "none";
  if (altResult.ok) alternateHost = sameHost(altResult.url, home.origin) ? "ok" : "duplicate";

  const httpRedirectsToHttps = httpResult === null ? null : httpResult.ok ? httpResult.url.startsWith("https://") : true;

  let trailingSlash: SiteSignals["trailingSlash"] = "unchecked";
  let trailingSlashDetail: string | null = null;
  if (sample && slashResult) {
    const wanted = new URL(sample.url).pathname;
    if (!slashResult.ok) {
      trailingSlash = "broken";
      trailingSlashDetail = slashResult.status ? `HTTP ${slashResult.status}` : slashResult.reason;
    } else {
      const path = new URL(slashResult.url).pathname;
      if (path === wanted || path === wanted + "/") trailingSlash = "ok";
      else {
        trailingSlash = "broken";
        trailingSlashDetail = path;
      }
    }
  }

  const homeHtml = homepage.html;
  return {
    bingVerified: metaTag(homeHtml, "name", "msvalidate.01") !== null || (bingFile.ok && /<user>/i.test(bingFile.body)),
    googleVerified: metaTag(homeHtml, "name", "google-site-verification") !== null,
    alternateHost,
    httpRedirectsToHttps,
    trailingSlash,
    trailingSlashDetail,
  };
}

export type ImageWeight = { url: string; bytes: number };

/** Sizes of up to `limit` homepage images, read from the Content-Length header. The image body is not downloaded. */
export async function imageWeights(homepage: FetchedHtml, sources: string[], limit = 6, opts: FetchOpts = {}): Promise<ImageWeight[]> {
  const urls = [...new Set(sources.map((src) => {
    try {
      return new URL(src, homepage.url).toString();
    } catch {
      return null;
    }
  }).filter((u): u is string => u !== null))].slice(0, limit);
  const results = await Promise.all(urls.map(async (url) => {
    const res = await fetchPublic(url, { accept: "image/*", fetch: opts.fetch, timeoutMs: 4000, maxBytes: 1024 });
    const length = res.ok ? Number(res.headers.get("content-length")) : NaN;
    return Number.isFinite(length) && length > 0 ? { url, bytes: length } : null;
  }));
  return results.filter((r): r is ImageWeight => r !== null);
}

export type PageFlags = {
  url: string;
  status: number;
  flags: string[];
};

/** Short per-page flags for the appendix table. Codes are translated by the report. */
export function pageFlags(check: PageCheck, extras: PageExtras, duplicateTitle: boolean): PageFlags {
  const flags: string[] = [];
  if (!check.title) flags.push("no_title");
  else if (duplicateTitle) flags.push("duplicate_title");
  else if ((check.titleWidth ?? check.titleLength) > 65) flags.push("long_title");
  if (!check.metaDescription) flags.push("no_meta");
  if (check.h1Count === 0) flags.push("no_h1");
  else if (check.h1Count > 1) flags.push("many_h1");
  if (check.wordCount < 300) flags.push("thin");
  if (!check.canonical) flags.push("no_canonical");
  if (extras.noindex) flags.push("noindex");
  if (extras.images.missingAlt > 0) flags.push("alt_missing");
  if (check.jsDependent) flags.push("js_dependent");
  if (!check.hasSchema) flags.push("no_schema");
  return { url: check.url, status: check.status, flags };
}
