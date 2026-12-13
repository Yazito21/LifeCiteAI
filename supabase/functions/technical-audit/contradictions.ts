import { extractJson } from "../_shared/json-extract.ts";
import type { ChatMessage } from "../_shared/openrouter.ts";
import type { Contradiction, Evidence } from "./fixes-types.ts";
import { around, visibleText } from "./page-text.ts";
import type { Lang } from "./types.ts";

type Page = { url: string; html: string };
export type Candidate = { id: string; kind: Contradiction["kind"]; key: string; values: { value: string; evidence: Evidence[] }[] };

const YEAR = "(?:19|20)\\d{2}";
const FOUNDED: RegExp[] = [
  new RegExp(`\\b(?:established|founded|opened|incorporated)\\s+(?:in\\s+)?(${YEAR})\\b`, "gi"),
  // "since 2011" counts only when it is about the business, not a person's career ("practising since 2011").
  new RegExp(`\\b(?:in business|operating|operated|serving|trading|family[- ]owned|proudly serving[^.]{0,40})\\s+since\\s+(${YEAR})\\b`, "gi"),
  new RegExp(`(?:成立于|创立于|创办于|始于|开业于)\\s*(${YEAR})`, "g"),
  new RegExp(`(${YEAR})\\s*年(?:成立|创立|创办|开业)`, "g"),
];
const COUNT_EN = /\b(\d{1,3}(?:,\d{3})+|\d{1,6})\s*\+?\s*(patients|clients|customers|treatments|procedures|reviews|clinics|branches|locations|doctors|specialists)\b/gi;
const COUNT_ZH = /(\d{1,6})\s*\+?\s*(?:位|名|家|间|个)?\s*(医生|专家|患者|客户|诊所|分店|门店)/g;
const HOURS_EN = /\b(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\b[^.|\n]{0,45}?\d{1,2}(?:[:.]\d{2})?\s*(?:am|pm)?\s*(?:-|–|—|to)\s*\d{1,2}(?:[:.]\d{2})?\s*(?:am|pm)?/gi;
const HOURS_ZH = /(?:周[一二三四五六日天]|星期[一二三四五六日天])[^。\n]{0,30}?\d{1,2}[:：]\d{2}\s*(?:-|–|—|至|到)\s*\d{1,2}[:：]\d{2}/g;

/** Pages for a single outlet or clinic (/stores/x, /locations/x) legitimately differ from each other. */
const LOCATION_PAGE = /\/(?:locations?|stores?|outlets?|branch(?:es)?|clinics?)\/[^/]+/i;

const MAX_EVIDENCE = 4;
const MAX_CANDIDATES = 10;

function addValue(map: Map<string, Map<string, Evidence[]>>, key: string, value: string, evidence: Evidence) {
  const values = map.get(key) ?? new Map<string, Evidence[]>();
  const list = values.get(value) ?? [];
  if (!list.some((e) => e.url === evidence.url)) list.push(evidence);
  values.set(value, list);
  map.set(key, values);
}

function schemaPhones(html: string): string[] {
  const phones: string[] = [];
  for (const match of html.matchAll(/<script[^>]+type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    for (const found of match[1].matchAll(/"telephone"\s*:\s*"([^"]+)"/g)) phones.push(found[1]);
  }
  return phones;
}

const digits = (value: string) => value.replace(/\D/g, "");
const tail = (value: string) => digits(value).slice(-8);

function visiblePhones(html: string, text: string): string[] {
  const phones = [...html.matchAll(/href\s*=\s*["']tel:([^"']+)["']/gi)].map((m) => decodeURIComponent(m[1]));
  for (const m of text.matchAll(/\+\d[\d\s().-]{7,16}\d/g)) phones.push(m[0]);
  return phones.filter((p) => digits(p).length >= 8 && digits(p).length <= 15);
}

/** Facts that two pages state differently. Rules only; the AI judges whether a difference is a real conflict. */
export function extractCandidates(pages: Page[]): Candidate[] {
  const founded = new Map<string, Map<string, Evidence[]>>();
  const counts = new Map<string, Map<string, Evidence[]>>();
  const hours = new Map<string, Map<string, Evidence[]>>();
  const schemaSet = new Map<string, Evidence>();
  const visibleSet = new Set<string>();
  let visibleExample: Evidence | null = null;

  for (const page of pages) {
    const text = visibleText(page.html);
    for (const re of FOUNDED) {
      for (const m of text.matchAll(new RegExp(re.source, re.flags))) addValue(founded, "founded", m[1], { url: page.url, text: around(text, m.index ?? 0, m[0].length) });
    }
    for (const re of [COUNT_EN, COUNT_ZH]) {
      for (const m of text.matchAll(new RegExp(re.source, re.flags))) {
        addValue(counts, m[2].toLowerCase(), m[1].replace(/,/g, ""), { url: page.url, text: around(text, m.index ?? 0, m[0].length) });
      }
    }
    // Opening hours: compare the same day label across pages. A page that lists different hours for one day carries several
    // locations (outlets, clinics), so its hours are not comparable and are skipped.
    if (!LOCATION_PAGE.test(new URL(page.url).pathname)) {
      const found = new Map<string, Map<string, Evidence>>();
      for (const re of [HOURS_EN, HOURS_ZH]) {
        for (const m of text.matchAll(new RegExp(re.source, re.flags))) {
          const split = m[0].search(/\d/);
          const day = m[0].slice(0, split).toLowerCase().replace(/[^a-z\u4e00-\u9fff]+/g, " ").trim();
          const time = m[0].slice(split).toLowerCase().replace(/\s+/g, " ").trim();
          if (!day) continue;
          const times = found.get(day) ?? new Map<string, Evidence>();
          if (!times.has(time)) times.set(time, { url: page.url, text: around(text, m.index ?? 0, m[0].length, 25) });
          found.set(day, times);
        }
      }
      for (const [day, times] of found) {
        if (times.size > 1) continue;
        const [[time, evidence]] = [...times];
        addValue(hours, day, time, evidence);
      }
    }
    for (const phone of schemaPhones(page.html)) if (!schemaSet.has(tail(phone))) schemaSet.set(tail(phone), { url: page.url, text: `telephone: ${phone}` });
    for (const phone of visiblePhones(page.html, text)) {
      visibleSet.add(tail(phone));
      visibleExample ??= { url: page.url, text: `phone on page: ${phone}` };
    }
  }

  const out: Candidate[] = [];
  const emit = (kind: Candidate["kind"], key: string, values: Map<string, Evidence[]>) => {
    if (values.size < 2) return;
    out.push({ id: `c${out.length + 1}`, kind, key, values: [...values].map(([value, evidence]) => ({ value, evidence: evidence.slice(0, 2) })) });
  };
  for (const [key, values] of founded) emit("founded", key, values);
  for (const [key, values] of counts) emit("count", key, values);
  for (const [key, values] of hours) emit("hours", key, values);
  if (schemaSet.size && visibleSet.size && ![...schemaSet.keys()].some((t) => visibleSet.has(t))) {
    const values = new Map<string, Evidence[]>([["structured data", [...schemaSet.values()].slice(0, 2)], ["page", visibleExample ? [visibleExample] : []]]);
    emit("phone_schema", "phone", values);
  }
  return out.slice(0, MAX_CANDIDATES).map((c, i) => ({ ...c, id: `c${i + 1}` }));
}

const TITLES: Record<Contradiction["kind"], Record<Lang, (key: string) => string>> = {
  founded: { en: () => "Different founding years", zh: () => "成立年份不一致" },
  count: { en: (key) => `Different numbers for “${key}”`, zh: (key) => `“${key}”的数字不一致` },
  hours: { en: () => "Different opening hours", zh: () => "营业时间不一致" },
  phone_schema: { en: () => "Phone number in structured data does not match the page", zh: () => "结构化数据中的电话与页面不一致" },
};

function templateSummary(c: Candidate, lang: Lang): string {
  const values = c.values.map((v) => v.value).join(" / ");
  return lang === "zh" ? `不同页面给出了不同的信息：${values}。` : `Pages state different values: ${values}.`;
}

const toContradiction = (c: Candidate, summary: string, lang: Lang): Contradiction => ({
  id: c.id, kind: c.kind, title: TITLES[c.kind][lang](c.key), summary,
  evidence: c.values.flatMap((v) => v.evidence).slice(0, MAX_EVIDENCE),
});

/** Founding years and schema/page phone mismatches are clear enough to report without the AI. */
export function ruleBasedContradictions(candidates: Candidate[], lang: Lang): Contradiction[] {
  return candidates.filter((c) => c.kind === "founded" || c.kind === "phone_schema").map((c) => toContradiction(c, templateSummary(c, lang), lang));
}

export function judgeMessages(candidates: Candidate[], lang: Lang): ChatMessage[] {
  const language = lang === "zh" ? "Simplified Chinese" : "English";
  return [
    {
      role: "system",
      content: "You check a website for facts that contradict each other. For each candidate below, decide whether the pages truly state different values " +
        "for the SAME fact about the SAME thing. Different formats of the same value (9am-6pm and 09:00-18:00), different branches, different doctors, " +
        "a person's career or practice start year (a doctor practising since 2011) versus the organisation's founding year, " +
        "or different things that share a word are NOT contradictions. When unsure, answer false. " +
        `Write each summary in ${language}, one plain sentence under 30 words, using only the values given. ` +
        'Reply with JSON only: {"verdicts":[{"id":string,"conflict":boolean,"summary":string}]}.',
    },
    { role: "user", content: JSON.stringify(candidates.map((c) => ({ id: c.id, kind: c.kind, about: c.key, values: c.values.map((v) => ({ value: v.value, found: v.evidence.map((e) => `${e.url}: ${e.text}`) })) }))) },
  ];
}

export function parseVerdicts(text: string, candidates: Candidate[], lang: Lang): Contradiction[] {
  const data = extractJson(text) as { verdicts?: unknown } | null;
  if (!data || !Array.isArray(data.verdicts)) throw new Error("MODEL_JSON_INVALID");
  const byId = new Map(candidates.map((c) => [c.id, c]));
  const out: Contradiction[] = [];
  for (const verdict of data.verdicts) {
    const v = verdict as { id?: unknown; conflict?: unknown; summary?: unknown };
    const candidate = typeof v.id === "string" ? byId.get(v.id) : undefined;
    if (!candidate || v.conflict !== true) continue;
    const summary = typeof v.summary === "string" && v.summary.trim() ? v.summary.trim() : templateSummary(candidate, lang);
    out.push(toContradiction(candidate, summary, lang));
  }
  return out;
}
