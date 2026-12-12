import { checkPage } from "../site-audit/technical.ts";
import type { FetchedHtml, LlmsTxtResult } from "../site-audit/types.ts";
import type { LlmsDraft } from "./fixes-types.ts";
import { trimTo } from "./page-text.ts";
import type { Lang } from "./types.ts";

type Group = "about" | "services" | "people" | "resources" | "other";
const ORDER: Group[] = ["about", "services", "people", "resources", "other"];
const LABEL: Record<Lang, Record<Group, string>> = {
  en: { about: "About", services: "Services", people: "People", resources: "Resources", other: "Other pages" },
  zh: { about: "关于", services: "服务", people: "团队", resources: "资源", other: "其他页面" },
};
const MAX_LINKS = 30;
const NAME_SUFFIX = /\s+[|–—·-]\s+[^|–—·-]*$/;

function groupOf(url: string): Group {
  let path = "";
  try { path = new URL(url).pathname.toLowerCase(); } catch { /* keep empty */ }
  if (/(about|contact|who-we-are|our-story|关于|联系)/.test(path)) return "about";
  if (/(doctor|physician|team|staff|specialist|practitioner)/.test(path)) return "people";
  if (/(blog|news|article|insight|knowledge|resource|faq|guide|learn)/.test(path)) return "resources";
  if (/(service|treatment|solution|product|procedure|program|package)/.test(path)) return "services";
  return "other";
}

/** Pages an AI guide should not point to: sign-in, carts and legal boilerplate. */
const UTILITY = /\/(?:login|log-in|signin|sign-in|signup|sign-up|register|member|account|cart|checkout|basket|thank-?you|privacy|privacy-policy|terms|terms-and-conditions|terms-of-service|cookie|cookies|search)(?:\/|$)/i;

/** "our-story" -> "Our story", for pages whose own title is shared with other pages. */
function nameFromPath(url: string): string {
  try {
    const last = decodeURIComponent(new URL(url).pathname.replace(/\/+$/, "").split("/").filter(Boolean).slice(-2).join(" ")).replace(/[-_]+/g, " ").trim();
    return last ? last.charAt(0).toUpperCase() + last.slice(1) : url;
  } catch {
    return url;
  }
}

function cleanTitle(title: string | null, company: string, url: string): string {
  let out = (title ?? "").trim();
  const suffix = out.match(NAME_SUFFIX)?.[0];
  if (suffix && (suffix.toLowerCase().includes(company.toLowerCase()) || suffix.length < 28)) out = out.replace(NAME_SUFFIX, "").trim();
  if (out) return out.replace(/[\[\]]/g, "");
  try { return new URL(url).pathname.replace(/\/+$/, "").split("/").pop() || url; } catch { return url; }
}

/** A starter /llms.txt built from the pages that were crawled. Descriptions are each page's own meta description. */
export function draftLlmsTxt(company: string, pages: FetchedHtml[], current: LlmsTxtResult, lang: Lang): LlmsDraft {
  const state: LlmsDraft["state"] = !current.exists ? "missing" : current.valid ? "ok" : "invalid";
  if (state === "ok" || !pages.length) return { state, content: "", pages: 0 };
  const home = pages[0];
  const homeCheck = checkPage(home);
  const summary = homeCheck.metaDescription ? trimTo(homeCheck.metaDescription.replace(/\s+/g, " "), 240) : cleanTitle(homeCheck.title, company, home.url);

  const checks = new Map(pages.map((page) => [page.url, checkPage(page)]));
  const sharedTitles = new Map<string, number>();
  const sharedMetas = new Map<string, number>();
  for (const c of checks.values()) {
    if (c.title) sharedTitles.set(c.title, (sharedTitles.get(c.title) ?? 0) + 1);
    if (c.metaDescription) sharedMetas.set(c.metaDescription, (sharedMetas.get(c.metaDescription) ?? 0) + 1);
  }

  const groups = new Map<Group, string[]>();
  const seen = new Set<string>();
  let count = 0;
  for (const page of pages.slice(1)) {
    let key = page.url;
    try { key = new URL(page.url).hostname.replace(/^www\./, "") + new URL(page.url).pathname.replace(/\/+$/, ""); } catch { /* keep url */ }
    if (count >= MAX_LINKS || page.status !== 200 || seen.has(key) || UTILITY.test(page.url)) continue;
    seen.add(key);
    const check = checks.get(page.url)!;
    // A title or description that every page shares says nothing about this page, so it is replaced or left out.
    const titleShared = !!check.title && (sharedTitles.get(check.title) ?? 0) > 1;
    const metaShared = !!check.metaDescription && (sharedMetas.get(check.metaDescription) ?? 0) > 1;
    const name = titleShared || !check.title ? nameFromPath(page.url) : cleanTitle(check.title, company, page.url);
    const description = check.metaDescription && !metaShared ? ": " + trimTo(check.metaDescription.replace(/\s+/g, " "), 160) : "";
    const list = groups.get(groupOf(page.url)) ?? [];
    list.push(`- [${name.replace(/[\[\]]/g, "")}](${page.url})${description}`);
    groups.set(groupOf(page.url), list);
    count++;
  }
  const lines = [`# ${company}`, "", `> ${summary}`];
  for (const group of ORDER) {
    const list = groups.get(group);
    if (list?.length) lines.push("", `## ${LABEL[lang][group]}`, ...list);
  }
  return { state, content: lines.join("\n") + "\n", pages: count };
}
