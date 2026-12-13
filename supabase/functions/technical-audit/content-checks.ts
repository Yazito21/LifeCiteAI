// Content-level checks a consultant makes by reading the site: what kind of business it is, whether copy is unfinished,
// whether claims have proof, whether links go anywhere, and which questions customers ask that the site never answers.
// Rules only; nothing here calls an AI model.

import { visibleText } from "./page-text.ts";

type Page = { url: string; html: string; headers?: Record<string, string> };

export type BusinessType = "food" | "healthcare" | "ecommerce" | "saas" | "publisher" | "agency" | "local" | "general";

export type ContentFacts = {
  businessType: BusinessType;
  platform: string | null;
  /** Template or lorem-ipsum text that was never filled in. */
  placeholders: { phrase: string; pages: string[] }[];
  /** "Coming soon", "No products available" and similar unfinished sections. */
  unfinished: { phrase: string; pages: string[] }[];
  /** Strong superlatives with no source nearby. */
  claims: { text: string; page: string }[];
  /** Social icons whose link goes nowhere. */
  deadSocial: { count: number; pages: string[] };
  /** Links whose address has stray spaces. */
  spacedLinks: { href: string; page: string }[];
  /** Both +country and local number styles are in use. */
  phoneStyles: { styles: string[]; examples: string[] } | null;
  /** The brand name written in different capitalisations. */
  brandCasing: string[] | null;
  /** Menu or product pages seen, and how many of them show a price. */
  pricing: { pages: number; priced: number };
  topics: { key: string; covered: boolean }[];
};

const text = (page: Page) => visibleText(page.html);
const pathOf = (url: string) => { try { return new URL(url).pathname.toLowerCase(); } catch { return ""; } };
const short = (value: string, max = 90) => value.length > max ? value.slice(0, max - 1).trimEnd() + "…" : value;

// ---------- business type ----------

const SIGNALS: Record<Exclude<BusinessType, "general">, { path: RegExp; text: RegExp }> = {
  food: { path: /\/(?:menu|drinks?|food|order|delivery)/, text: /\b(?:coffee|café|cafe|latte|espresso|restaurant|menu|barista|bakery|brunch|dine[- ]in|takeaway|咖啡|餐厅|菜单)\b|咖啡|餐厅|菜单/gi },
  healthcare: { path: /\/(?:doctors?|treatments?|clinics?|procedures?|specialists?)/, text: /\b(?:clinic|doctor|dr\.|physician|dental|dentist|treatment|patient|consultation|surgery|medical|aesthetic|therapy)\b|诊所|医生|治疗|患者|医疗|医美/gi },
  ecommerce: { path: /\/(?:cart|checkout|shop|products?|collections?|catalog)/, text: /\b(?:add to cart|add to bag|buy now|free shipping|checkout|in stock|shop now)\b|加入购物车|立即购买|包邮/gi },
  saas: { path: /\/(?:pricing|integrations?|docs|api|changelog|platform)/, text: /\b(?:free trial|sign up|get started|request a demo|book a demo|api|integrations?|dashboard|workflow|saas)\b|免费试用|预约演示/gi },
  publisher: { path: /\/(?:blog|news|articles?|stories|magazine|podcast)/, text: /\b(?:subscribe|newsletter|read more|latest posts|editor|published)\b|订阅|阅读更多/gi },
  agency: { path: /\/(?:case-stud(?:y|ies)|portfolio|our-work|work|clients)/, text: /\b(?:case stud(?:y|ies)|our work|portfolio|our clients|we help|consulting|agency)\b|案例|客户案例|咨询服务/gi },
  local: { path: /\/(?:locations?|stores?|visit|find-us|branch(?:es)?|outlets?)/, text: /\b(?:opening hours|open (?:daily|today)|find us|our location|directions|walk-?ins? welcome)\b|营业时间|门店/gi },
};

const SOFTWARE = /\b(?:software|saas|platform|ehr|emr|cloud[- ]based|api|integrations?|request a demo|book a demo|free trial|dashboard|workflow|solutions?|practice management)\b/gi;

export function detectBusinessType(pages: Page[]): BusinessType {
  const paths = pages.map((p) => pathOf(p.url));
  const body = pages.slice(0, 6).map(text).join("\n");
  const scores = (Object.keys(SIGNALS) as (keyof typeof SIGNALS)[]).map((type) => {
    const s = SIGNALS[type];
    const pathHits = paths.filter((p) => s.path.test(p)).length;
    // Distinct terms, so one repeated phrase cannot decide the type.
    const terms = new Set((body.match(new RegExp(s.text.source, s.text.flags)) ?? []).map((t) => t.toLowerCase()));
    return { type, score: pathHits * 4 + Math.min(terms.size, 5) * 2 };
  }).sort((a, b) => b.score - a.score);
  const top = scores[0];
  if (top.score < 6) return "general";
  // Software sold to clinics is software, not a clinic: several distinct software terms outweigh health words.
  if (top.type === "healthcare") {
    const software = new Set((body.match(SOFTWARE) ?? []).map((t) => t.toLowerCase()));
    if (software.size >= 3) return "saas";
  }
  return top.type;
}

// ---------- platform ----------

export function detectPlatform(homepage: Page | undefined): string | null {
  if (!homepage) return null;
  const h = homepage.html.slice(0, 200_000);
  const headers = homepage.headers ?? {};
  const generator = h.match(/<meta[^>]+name\s*=\s*["']generator["'][^>]*content\s*=\s*["']([^"']+)["']/i)?.[1] ?? h.match(/<meta[^>]+content\s*=\s*["']([^"']+)["'][^>]*name\s*=\s*["']generator["']/i)?.[1];
  const cookie = headers["set-cookie"] ?? "";
  let cms: string | null = null;
  if (/wp-content|wp-includes|wordpress/i.test(h) || /wordpress/i.test(generator ?? "")) cms = "WordPress";
  else if (/cdn\.shopify\.com|shopify\.theme/i.test(h)) cms = "Shopify";
  else if (/static\.wixstatic\.com|wix\.com/i.test(h)) cms = "Wix";
  else if (/squarespace/i.test(h)) cms = "Squarespace";
  else if (/webflow/i.test(h)) cms = "Webflow";
  else if (/__NEXT_DATA__|\/_next\/static/.test(h)) cms = "Next.js";
  else if (/__NUXT__|\/_nuxt\//.test(h)) cms = "Nuxt";
  else if (/laravel_session|XSRF-TOKEN/i.test(cookie) || /name\s*=\s*["']csrf-token["']/i.test(h)) cms = "Laravel";
  else if (generator) cms = generator.split(/[\s,]/)[0].slice(0, 30);
  else if (/php/i.test(headers["x-powered-by"] ?? "")) cms = "PHP";
  const cdn = /cloudflare/i.test(headers["server"] ?? "") || /cf-ray/i.test(Object.keys(headers).join(" ")) ? "Cloudflare" : null;
  return [cms, cdn && `behind ${cdn}`].filter(Boolean).join(" ") || null;
}

// ---------- unfinished copy ----------

const PLACEHOLDER = [
  /\[(?:your|insert|enter|add|company|business)[^\]\n]{2,40}\]/i,
  /lorem ipsum/i,
  /\{\{[^}\n]{2,40}\}\}/,
  /\b(?:your (?:company|business) name|insert (?:address|phone|email))\b/i,
  /待填写|占位文字|此处填写/,
];
const UNFINISHED = [/no products? (?:available|found)/i, /\bcoming soon\b/i, /under construction/i, /\b(?:TBD|TBC)\b/, /敬请期待|即将推出|建设中/];

function find(pages: Page[], patterns: RegExp[]): { phrase: string; pages: string[] }[] {
  const out = new Map<string, { phrase: string; pages: Set<string> }>();
  for (const page of pages) {
    const body = text(page);
    for (const pattern of patterns) {
      const m = body.match(pattern);
      if (!m) continue;
      const phrase = short(m[0].trim().replace(/\s+/g, " "), 60);
      const entry = out.get(phrase.toLowerCase()) ?? { phrase, pages: new Set<string>() };
      entry.pages.add(page.url);
      out.set(phrase.toLowerCase(), entry);
    }
  }
  return [...out.values()].map((e) => ({ phrase: e.phrase, pages: [...e.pages] }));
}

// ---------- unsupported superlatives ----------

const CLAIM = /\b(?:no\.?\s?1|number\s+one|#\s?1|world'?s\s+(?:first|best|largest|leading|finest)|best\s+(?:[a-z-]+\s+){0,3}(?:in|of)\s+(?:the\s+)?[A-Z][\w&. ]{2,30}|award[- ]winning|1st\s+[a-z-]+)\b|第一品牌|行业第一|行业领先|首家|全球首/gi;
const PROOF = /(?:according to|ranked|rated|awarded|voted|survey|source:|certified|recognised|recognized|by the|根据|评选|荣获|认证)/i;

/** A slice of text widened to whole words, so a quote never starts or ends mid-word. */
function wordSpan(source: string, from: number, to: number): string {
  let a = from, b = to;
  while (a > 0 && /\S/.test(source[a - 1] ?? " ") && /\S/.test(source[a] ?? " ")) a--;
  while (b < source.length && /\S/.test(source[b - 1] ?? " ") && /\S/.test(source[b] ?? " ")) b++;
  return source.slice(a, b).replace(/\s+/g, " ").trim();
}

function claimsIn(pages: Page[]): { text: string; page: string }[] {
  const out: { text: string; page: string }[] = [];
  const seen = new Set<string>();
  for (const page of pages.slice(0, 8)) {
    const body = text(page);
    const title = page.html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
    for (const source of [title.replace(/\s+/g, " "), body]) {
      for (const m of source.matchAll(new RegExp(CLAIM.source, CLAIM.flags))) {
        const index = m.index ?? 0;
        const around = source.slice(Math.max(0, index - 100), index + m[0].length + 100);
        if (PROOF.test(around)) continue;
        const claim = short(wordSpan(source, Math.max(0, index - 12), index + m[0].length + 24), 70);
        const key = m[0].toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ text: claim, page: page.url });
      }
    }
  }
  return out.slice(0, 4);
}

// ---------- links ----------

const SOCIAL = /(?:facebook|instagram|tiktok|linkedin|youtube|twitter|whatsapp|xiaohongshu|weibo|wechat|小红书|微博)/i;

function deadSocialLinks(pages: Page[]): ContentFacts["deadSocial"] {
  const hit = new Set<string>();
  let count = 0;
  for (const page of pages) {
    const seen = new Set<string>();
    for (const m of page.html.matchAll(/<a\b([^>]*)>([\s\S]{0,400}?)<\/a>/gi)) {
      const href = m[1].match(/\shref\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      const value = (href?.[1] ?? href?.[2] ?? "").trim();
      if (!/^(?:#\.?|javascript:.*|)$/i.test(value)) continue;
      if (!SOCIAL.test(m[1] + " " + m[2].slice(0, 300))) continue;
      const key = (m[1] + m[2]).slice(0, 120);
      if (seen.has(key)) continue;
      seen.add(key);
      count++;
      hit.add(page.url);
    }
  }
  return { count, pages: [...hit] };
}

function spacedLinks(pages: Page[]): ContentFacts["spacedLinks"] {
  const out: ContentFacts["spacedLinks"] = [];
  for (const page of pages) {
    for (const m of page.html.matchAll(/<a\b[^>]*\shref\s*=\s*"([^"]*)"/gi)) {
      const value = m[1];
      if (value === value.trim() || !/^(?:https?:\/\/|\/)/.test(value.trim()) || /[\r\n]/.test(value)) continue;
      out.push({ href: value, page: page.url });
      if (out.length >= 3) return out;
    }
  }
  return out;
}

// ---------- phone numbers, brand name ----------

function phoneStyles(pages: Page[]): ContentFacts["phoneStyles"] {
  const numbers = new Map<string, string>();
  for (const page of pages) {
    for (const m of page.html.matchAll(/href\s*=\s*["']tel:([^"']+)["']/gi)) numbers.set(m[1].replace(/\D/g, ""), decodeURIComponent(m[1]).trim());
    const body = text(page);
    for (const m of body.matchAll(/(?:tel|phone|call|whatsapp|mobile|contact|电话|致电|联系)[^\d+]{0,12}(\+?\d[\d\s()-]{7,16}\d)/gi)) numbers.set(m[1].replace(/\D/g, ""), m[1].trim());
    for (const m of body.matchAll(/(?<![\d.\-/])\+\d{1,3}[\s-]?\(?\d{1,4}\)?[\s-]?\d{3,5}[\s-]?\d{3,5}(?!\d)/g)) numbers.set(m[0].replace(/\D/g, ""), m[0].trim());
  }
  const intl: string[] = [];
  const local: string[] = [];
  for (const [digits, shown] of numbers) {
    if (digits.length < 8 || digits.length > 15) continue;
    (shown.startsWith("+") ? intl : local).push(shown);
  }
  if (!intl.length || !local.length) return null;
  return { styles: ["international (+country code)", "local (no country code)"], examples: [intl[0], local[0]] };
}

function brandCasing(pages: Page[], company: string): string[] | null {
  // Only a brand that starts with a distinctive word ("Lovns Coffee"), never a common word in the middle of a name ("Dr D Signature Clinic").
  const first = company.trim().split(/\s+/)[0]?.replace(/[^\p{L}]/gu, "") ?? "";
  const token = first.length >= 3 ? first : null;
  if (!token || /[一-鿿]/.test(token)) return null;
  const variants = new Map<string, number>();
  for (const page of pages) {
    for (const m of text(page).matchAll(new RegExp(`(?<![\\p{L}@./-])${token}(?![\\p{L}@./-])`, "giu"))) variants.set(m[0], (variants.get(m[0]) ?? 0) + 1);
  }
  // An all-lowercase spelling is usually a web address, handle or plain word, so only different capitalised spellings count.
  const real = [...variants].filter(([v, n]) => n >= 2 && v !== v.toLowerCase()).sort((a, b) => b[1] - a[1]).map(([v]) => v);
  return real.length >= 2 ? real.slice(0, 4) : null;
}

// ---------- prices ----------

const MONEY = /(?:RM|MYR|USD|US\$|S\$|SGD|HK\$|\$|£|€|¥|￥|RMB)\s?\d|\d\s?(?:元|RM)\b/i;

function pricing(pages: Page[], type: BusinessType): ContentFacts["pricing"] {
  if (type !== "food" && type !== "ecommerce") return { pages: 0, priced: 0 };
  const menu = pages.filter((p) => /\/(?:menu|shop|products?|catalog|collections?)(?:\/|$)/.test(pathOf(p.url)));
  return { pages: menu.length, priced: menu.filter((p) => MONEY.test(text(p))).length };
}

// ---------- topics customers ask about ----------

const TOPICS: Record<BusinessType, [string, RegExp][]> = {
  food: [
    ["halal", /halal|清真/i], ["prices", MONEY], ["allergens", /allerg|gluten|nut[- ]free|lactose|过敏/i], ["hours", /(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\W{0,6}\d{1,2}[:.]\d{2}|opening hours|营业时间/i],
    ["parking", /parking|transit|\b(?:mrt|lrt|monorail|ktm)\b|nearest station|停车|地铁/i], ["wifi", /wi-?fi|laptop|power sockets?/i], ["delivery", /delivery|grabfood|foodpanda|order online|takeaway|外卖/i],
    ["dairyfree", /vegan|oat milk|plant-based|dairy-free|soy milk|素食/i], ["origin", /single[- ]origin|roast|bean origin|tasting notes|产地|烘焙/i], ["membership", /member(?:ship)?\b|loyalty|rewards|会员/i],
  ],
  healthcare: [
    ["fees", MONEY], ["credentials", /\b(?:mbbs|md|mrcp|frcs|specialist registration|medical council|mmc|licensed|board[- ]certified)\b|执业|注册医生/i], ["risks", /side effects?|risks?|complications?|downtime|recovery|副作用|风险|恢复期/i],
    ["booking", /book (?:an? )?(?:appointment|consultation)|appointment|预约/i], ["hours", /opening hours|(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\W{0,6}\d{1,2}[:.]\d{2}|营业时间/i],
    ["payment", /insurance|payment (?:options|methods)|instal+ments?|保险|分期/i], ["faq", /frequently asked|\bfaqs?\b|常见问题/i], ["accreditation", /accredit|iso\s?\d|jci|ministry of health|认证/i],
  ],
  ecommerce: [
    ["shipping", /shipping|delivery (?:time|fee)|配送|运费/i], ["returns", /returns?|refunds?|exchange|退货|退款/i], ["warranty", /warranty|guarantee|保修/i], ["reviews", /reviews?|ratings?|testimonials?|评价/i],
    ["payment", /payment (?:options|methods)|credit card|paypal|支付/i], ["specs", /specifications?|dimensions|materials?|size guide|规格|尺寸/i], ["faq", /frequently asked|\bfaqs?\b|常见问题/i],
  ],
  saas: [
    ["pricing", /pricing|per (?:user|month|seat)|\/mo\b|价格/i], ["integrations", /integrations?|connects? with|集成/i], ["security", /soc ?2|gdpr|iso ?27001|encryption|data protection|安全合规/i],
    ["docs", /documentation|api reference|developer|文档/i], ["trial", /free trial|free plan|try (?:it )?free|免费试用/i], ["support", /support|help center|contact us|客服|支持/i], ["changelog", /changelog|release notes|what'?s new|更新日志/i],
  ],
  publisher: [
    ["authors", /\bby [A-Z][a-z]+ [A-Z][a-z]+|author|written by|作者/i], ["dates", /(?:published|updated)\s+(?:on\s+)?\w+|发布于|更新于/i], ["about", /about us|our (?:team|mission)|关于我们/i], ["contact", /contact|联系/i], ["corrections", /corrections?|editorial polic|更正/i],
  ],
  agency: [
    ["cases", /case stud(?:y|ies)|results?|案例/i], ["team", /our team|meet the team|leadership|团队/i], ["services", /our services|what we do|服务/i], ["pricing", /pricing|packages?|from (?:RM|\$)|价格/i],
    ["clients", /our clients|trusted by|testimonials?|客户/i], ["process", /our process|how we work|how it works|流程/i], ["faq", /frequently asked|\bfaqs?\b|常见问题/i],
  ],
  local: [
    ["hours", /opening hours|(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\W{0,6}\d{1,2}[:.]\d{2}|营业时间/i], ["address", /\b\d{1,5}[, ]+[A-Z][\w ]+(?:street|st\.|road|rd\.|jalan|avenue|lane)|地址/i], ["parking", /parking|transit|停车|地铁/i],
    ["prices", MONEY], ["reviews", /reviews?|testimonials?|评价/i], ["faq", /frequently asked|\bfaqs?\b|常见问题/i],
  ],
  general: [
    ["about", /about us|our (?:story|team|mission)|关于我们/i], ["contact", /contact|联系/i], ["faq", /frequently asked|\bfaqs?\b|常见问题/i], ["pricing", /pricing|prices?|价格/i], ["team", /our team|meet the team|团队/i],
  ],
};

function topicsFor(type: BusinessType, pages: Page[]): ContentFacts["topics"] {
  const body = pages.map(text).join("\n");
  return TOPICS[type].map(([key, pattern]) => ({ key, covered: new RegExp(pattern.source, pattern.flags.replace("g", "")).test(body) }));
}

export const TOPIC_KEYS: Record<BusinessType, string[]> = Object.fromEntries(Object.entries(TOPICS).map(([k, v]) => [k, v.map(([key]) => key)])) as Record<BusinessType, string[]>;

// ---------- schema checklist ----------

export type SchemaCheck = { type: string; present: boolean; impact: "critical" | "high" | "medium" | "low" };

const LOCAL_TYPES = /^(?:LocalBusiness|CafeOrCoffeeShop|Restaurant|FoodEstablishment|Store|MedicalClinic|MedicalBusiness|Physician|Dentist|HealthAndBeautyBusiness|BeautySalon|HealthClub|ProfessionalService|LodgingBusiness|AutoRepair)$/;
const typeSet = (types: string[]) => new Set(types);

/** The structured data types worth having for this kind of site, and whether each is present. */
export function schemaChecklist(type: BusinessType, types: string[], sameAs: number): SchemaCheck[] {
  const has = (...names: string[]) => names.some((n) => typeSet(types).has(n));
  const local = types.some((t) => LOCAL_TYPES.test(t));
  const org = has("Organization", "Corporation", "LocalBusiness") || local;
  const checks: SchemaCheck[] = [
    { type: "Organization + sameAs", present: org && sameAs >= 2, impact: "critical" },
  ];
  if (type === "food" || type === "healthcare" || type === "local") checks.push({ type: type === "food" ? "CafeOrCoffeeShop / Restaurant" : type === "healthcare" ? "MedicalClinic / Physician" : "LocalBusiness", present: local, impact: "critical" });
  if (type === "food") checks.push({ type: "Menu / MenuItem", present: has("Menu", "MenuItem", "MenuSection"), impact: "high" });
  if (type === "ecommerce") checks.push({ type: "Product + Offer", present: has("Product", "Offer"), impact: "critical" }, { type: "AggregateRating", present: has("AggregateRating", "Review"), impact: "medium" });
  if (type === "saas") checks.push({ type: "SoftwareApplication", present: has("SoftwareApplication", "WebApplication"), impact: "high" });
  if (type === "publisher") checks.push({ type: "Article + author (Person)", present: has("Article", "NewsArticle", "BlogPosting"), impact: "high" });
  if (type === "agency") checks.push({ type: "Service", present: has("Service", "ProfessionalService"), impact: "medium" });
  checks.push({ type: "FAQPage", present: has("FAQPage"), impact: type === "healthcare" || type === "general" ? "high" : "medium" });
  checks.push({ type: "BreadcrumbList", present: has("BreadcrumbList"), impact: "low" });
  checks.push({ type: "WebSite", present: has("WebSite"), impact: "low" });
  return checks;
}

// ---------- everything together ----------

export function contentFacts(pages: Page[], company: string, siteSchemaTypes: string[]): ContentFacts {
  const businessType = detectBusinessType(pages);
  return {
    businessType,
    platform: detectPlatform(pages[0]),
    placeholders: find(pages, PLACEHOLDER),
    unfinished: find(pages, UNFINISHED),
    claims: claimsIn(pages),
    deadSocial: deadSocialLinks(pages),
    spacedLinks: spacedLinks(pages),
    phoneStyles: phoneStyles(pages),
    brandCasing: brandCasing(pages, company),
    pricing: pricing(pages, businessType),
    topics: topicsFor(businessType, pages),
  };
}

// ---------- E-E-A-T guard ----------

type Eeat = Record<"experience" | "expertise" | "authoritativeness" | "trustworthiness", { score: number; evidence: string }>;

/** Marketing claims and unfinished pages are not proof: cap the dimensions they undermine. */
/** Drops sentences that wrongly call the current or an earlier copyright year a future date. */
export function stripFutureYearClaims(text: string, today: Date): string {
  const year = today.getUTCFullYear();
  return text.split(/(?<=[.!?。])\s+/).filter((sentence) => {
    if (!/future/i.test(sentence)) return true;
    const years = [...sentence.matchAll(/\b(20\d\d)\b/g)].map((m) => Number(m[1]));
    return !(years.length > 0 && years.every((y) => y <= year));
  }).join(" ").trim();
}

export function capEeat<T extends Eeat>(eeat: T, facts: Pick<ContentFacts, "placeholders" | "claims">, today: Date = new Date()): T {
  const out = structuredClone(eeat);
  for (const key of ["experience", "expertise", "authoritativeness", "trustworthiness"] as const) {
    out[key].evidence = stripFutureYearClaims(out[key].evidence, today) || out[key].evidence;
  }
  if (facts.placeholders.length) out.trustworthiness.score = Math.min(out.trustworthiness.score, 12);
  if (facts.claims.length >= 2) out.authoritativeness.score = Math.min(out.authoritativeness.score, 12);
  return out;
}
