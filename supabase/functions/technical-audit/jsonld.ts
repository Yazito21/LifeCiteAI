import { findSocialProfiles } from "../site-audit/company-authority.ts";
import { extractSchema, type SchemaResult } from "../site-audit/schema.ts";
import { checkPage } from "../site-audit/technical.ts";
import type { FetchedHtml } from "../site-audit/types.ts";
import type { JsonLdDraft } from "./fixes-types.ts";
import { firstH1, metaContent, trimTo } from "./page-text.ts";
import type { Lang } from "./types.ts";

const MAX_DRAFTS = 6;
const DOCTOR_SEGMENT = /^(?:doctors?|physicians?|dentists?|specialists?|team|our-team|our-doctors|staff|practitioners?)$/i;
const ARTICLE_SEGMENT = /^(?:blog|news|articles?|insights?|knowledge|knowledge-centre|knowledge-center|resources|stories)$/i;
const NAME_SUFFIX = /\s+[|–—·-]\s+[^|–—·-]*$/;

const REASON: Record<string, Record<Lang, string>> = {
  WebSite: { en: "The site has no WebSite markup. It names the site and its address for search and AI engines.", zh: "网站缺少 WebSite 标记。它向搜索和 AI 引擎说明网站名称和网址。" },
  Physician: { en: "This profile page has no Person or Physician markup, so engines cannot tell it describes a named practitioner.", zh: "该个人介绍页没有 Person 或 Physician 标记，引擎无法确认它介绍的是一位具名的执业人员。" },
  Person: { en: "This profile page has no Person markup, so engines cannot tell it describes a named person.", zh: "该个人介绍页没有 Person 标记，引擎无法确认它介绍的是一位具名的人员。" },
  Article: { en: "This article page has no Article markup, so engines miss its headline, date and publisher.", zh: "这篇文章页面没有 Article 标记，引擎无法获取其标题、日期和发布者。" },
};

/** The more specific schema.org type worth switching to, by detected business type. */
const SPECIFIC_TYPE: Record<string, string> = { food: "CafeOrCoffeeShop or Restaurant", healthcare: "MedicalClinic", local: "LocalBusiness", ecommerce: "OnlineStore", saas: "SoftwareApplication", publisher: "NewsMediaOrganization", agency: "ProfessionalService" };
const orgReason = (lang: Lang, businessType?: string): string => {
  const type = businessType ? SPECIFIC_TYPE[businessType] : undefined;
  if (lang === "zh") return `未发现组织标记。${type ? `如有更贴切的类型（例如 ${type}），请改用，` : ""}并补充地址和联系方式。`;
  return type
    ? `No organization markup was found. Change the type to a more specific one (for example ${type}) if it fits, and add the address and contact details.`
    : "No organization markup was found. Add the address and contact details to it.";
};

const wrap = (data: Record<string, unknown>) => `<script type="application/ld+json">\n${JSON.stringify({ "@context": "https://schema.org", ...data }, null, 2)}\n</script>`;
const clean = <T extends Record<string, unknown>>(data: T): T => Object.fromEntries(Object.entries(data).filter(([, v]) => v !== null && v !== undefined && v !== "" && !(Array.isArray(v) && !v.length))) as T;

function segments(url: string): string[] {
  try { return new URL(url).pathname.split("/").filter(Boolean); } catch { return []; }
}
const absolute = (value: string | null, base: string): string | null => {
  if (!value) return null;
  try { return new URL(value, base).toString(); } catch { return null; }
};
const brandless = (title: string | null, company: string): string | null => {
  if (!title) return null;
  let out = title.trim();
  const suffix = out.match(NAME_SUFFIX)?.[0];
  if (suffix && (suffix.toLowerCase().includes(company.toLowerCase()) || suffix.length < 28)) out = out.replace(NAME_SUFFIX, "");
  return out.trim() || null;
};
const isProfile = (segs: string[]) => segs.length >= 2 && segs.slice(0, -1).some((s) => DOCTOR_SEGMENT.test(s)) || /^dr[-.]/i.test(segs[segs.length - 1] ?? "");
const isArticle = (segs: string[]) => segs.length >= 2 && segs.slice(0, -1).some((s) => ARTICLE_SEGMENT.test(s));

/** Markup for what the site lacks, built only from facts on its own pages. Nothing is guessed. */
export function draftJsonLd(company: string, origin: string, pages: FetchedHtml[], schema: SchemaResult, lang: Lang, businessType?: string): JsonLdDraft[] {
  const out: JsonLdDraft[] = [];
  const home = pages[0];
  if (!home) return out;
  const homeCheck = checkPage(home);
  const homeLang = homeCheck.lang ?? undefined;

  if (!schema.hasWebSite) {
    out.push({ id: "website", type: "WebSite", url: home.url, reason: REASON.WebSite[lang], code: wrap(clean({ "@type": "WebSite", name: company, url: origin + "/", inLanguage: homeLang })) });
  }
  if (!schema.hasOrganization) {
    const tels = [...new Set([...home.html.matchAll(/href\s*=\s*["']tel:([^"']+)["']/gi)].map((m) => decodeURIComponent(m[1]).trim()))];
    const mails = [...new Set([...home.html.matchAll(/href\s*=\s*["']mailto:([^"'?]+)/gi)].map((m) => m[1].trim()))];
    const sameAs = Object.values(findSocialProfiles(home.html, schema.sameAs)).filter((u): u is string => !!u);
    out.push({
      id: "organization", type: "Organization", url: home.url, reason: orgReason(lang, businessType),
      code: wrap(clean({
        "@type": "Organization", name: company, url: origin + "/", description: homeCheck.metaDescription ? trimTo(homeCheck.metaDescription, 300) : null,
        telephone: tels.length === 1 ? tels[0] : null, email: mails.length === 1 ? mails[0] : null, sameAs,
      })),
    });
  }

  let profiles = 0;
  let articles = 0;
  for (const page of pages.slice(1)) {
    if (out.length >= MAX_DRAFTS) break;
    const segs = segments(page.url);
    const types = extractSchema(page.html).types;
    const check = checkPage(page);
    if (isProfile(segs) && profiles < 2 && !types.some((t) => t === "Person" || t === "Physician")) {
      const name = firstH1(page.html) ?? brandless(check.title, company);
      if (!name || name.length > 80) continue;
      const type = /^(?:dr\.?|doctor|prof\.?)\s/i.test(name) || /医生|医师/.test(name) ? "Physician" : "Person";
      profiles++;
      out.push({
        id: `profile-${profiles}`, type, url: page.url, reason: REASON[type][lang],
        code: wrap(clean({
          "@type": type, name, url: page.url, image: absolute(metaContent(page.html, "property", "og:image"), page.url),
          description: check.metaDescription ? trimTo(check.metaDescription, 300) : null, worksFor: { "@type": "Organization", name: company },
        })),
      });
    } else if (isArticle(segs) && articles < 1 && !types.some((t) => t === "Article" || t === "BlogPosting")) {
      const headline = firstH1(page.html) ?? brandless(check.title, company);
      if (!headline) continue;
      articles++;
      const published = metaContent(page.html, "property", "article:published_time") ?? page.html.match(/<time\b[^>]*datetime\s*=\s*["']([^"']+)["']/i)?.[1] ?? null;
      out.push({
        id: "article", type: "Article", url: page.url, reason: REASON.Article[lang],
        code: wrap(clean({
          "@type": "Article", headline: trimTo(headline, 110), url: page.url, image: absolute(metaContent(page.html, "property", "og:image"), page.url),
          description: check.metaDescription ? trimTo(check.metaDescription, 300) : null, datePublished: published,
          publisher: { "@type": "Organization", name: company },
        })),
      });
    }
  }
  return out.slice(0, MAX_DRAFTS);
}
