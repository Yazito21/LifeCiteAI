// Port of score_passage / analyze_page_citability from geo-seo-claude scripts/citability_scorer.py (MIT).
// Point values, thresholds and the English patterns are kept identical to the Python original.
// The Chinese patterns are this project's own equivalents and are not calibrated against it.

import { countWords, decodeNumericEntities, splitWords } from "../_shared/text-metrics.ts";

export type PassageScore = {
  total: number;
  answerBlock: number;
  selfContainment: number;
  structure: number;
  statistics: number;
  uniqueness: number;
};

export type CitablePassage = { heading: string | null; text: string; score: number };

export type PageCitability = {
  score: number;
  passages: number;
  best: CitablePassage[];
  worst: CitablePassage[];
  /** Passages in a language the checks do not cover; they are left out of the score. */
  unmeasured?: number;
};

export type PassageLanguage = "en" | "zh" | "other";

type Rules = {
  definition: RegExp[];
  earlyAnswer: RegExp[];
  early: (text: string, wordList: string[]) => string;
  sentenceEnd: RegExp;
  research: RegExp;
  pronouns: RegExp;
  properNouns: RegExp;
  transitions: RegExp;
  steps: RegExp;
  percent: RegExp;
  money: RegExp;
  quantities: RegExp;
  sources: RegExp[];
  ownEvidence: RegExp;
  examples: RegExp;
  named: RegExp;
};

const ENGLISH: Rules = {
  definition: [
    /\b\w+\s+is\s+(?:a|an|the)\s/i,
    /\b\w+\s+refers?\s+to\s/i,
    /\b\w+\s+means?\s/i,
    /\b\w+\s+(?:can be |are )?defined\s+as\s/i,
    /\bin\s+(?:simple|other)\s+(?:terms|words)\s*,/i,
  ],
  earlyAnswer: [/\b(?:is|are|was|were|means?|refers?)\b/i, /\d+%/i, /\$[\d,]+/i, /\d+\s+(?:million|billion|thousand)/i],
  early: (_text, wordList) => wordList.slice(0, 60).join(" "),
  sentenceEnd: /[.!?]+/,
  research: /(?:according to|research shows|studies? (?:show|indicate|suggest|found)|data (?:shows|indicates|suggests))/i,
  pronouns: /\b(?:it|they|them|their|this|that|these|those|he|she|his|her)\b/gi,
  properNouns: /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b/g,
  transitions: /(?:first|second|third|finally|additionally|moreover|furthermore)/i,
  steps: /(?:\d+[.)]\s|\b(?:step|tip|point)\s+\d+)/i,
  percent: /\d+(?:\.\d+)?%/g,
  money: /\$[\d,]+(?:\.\d+)?(?:\s*(?:million|billion|M|B|K))?/g,
  quantities: /\b\d+(?:,\d{3})*(?:\.\d+)?\s+(?:users|customers|pages|sites|companies|businesses|people|percent|times|x\b)/gi,
  sources: [
    /(?:according to|per|from|by)\s+[A-Z]/,
    /(?:Gartner|Forrester|McKinsey|Harvard|Stanford|MIT|Google|Microsoft|OpenAI|Anthropic)/,
    /\([A-Z][a-z]+(?:\s+\d{4})?\)/,
  ],
  ownEvidence: /(?:our (?:research|study|data|analysis|survey|findings)|we (?:found|discovered|analyzed|surveyed|measured))/i,
  examples: /(?:case study|for example|for instance|in practice|real-world|hands-on)/i,
  named: /(?:using|with|via|through)\s+[A-Z][a-z]+/,
};

// The same signals as ENGLISH, for Simplified and Traditional Chinese.
const CHINESE: Rules = {
  definition: [/是(?:一[种種个個家款项項套类類]|指)/, /指的是|定义为|定義為|是指|所谓|所謂/, /(?:简单|簡單|换句话|換句話)(?:来说|來說|说|說)/],
  earlyAnswer: [/是|指|为|為|即/, /\d+(?:\.\d+)?[%％]/, /[¥￥$]\s?[\d,]+/, /\d+(?:\.\d+)?\s*(?:万|萬|亿|億)/],
  early: (text) => text.slice(0, 100),
  sentenceEnd: /[。！？!?]+|\.(?=\s|$)/,
  research: /根据|根據|研究(?:表明|显示|顯示|发现|發現)|(?:数据|數據|调查|調查)(?:显示|顯示|表明)/,
  pronouns: /它们|它們|他们|他們|她们|她們|它|他(?!们|們)|她(?!们|們)|这些|這些|那些|这个|這個|那个|那個|此/g,
  properNouns: /[A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)*|公司|集团|集團|大学|大學|研究院|协会|協會/g,
  transitions: /首先|其次|第三|最后|最後|此外|另外|同时|同時|而且/,
  steps: /步骤\s*\d|步驟\s*\d|第[一二三四五六七八九十\d]+步|\d+(?:、|[)）]|\.(?!\d))/,
  percent: /\d+(?:\.\d+)?[%％]/g,
  money: /(?:[¥￥$]|HK\$|RMB\s?)\s?[\d,]+(?:\.\d+)?|\d+(?:\.\d+)?\s*(?:万|萬|亿|億)?(?:元|美元|港元)/g,
  quantities: /\d+(?:,\d{3})*(?:\.\d+)?\s*(?:万|萬|亿|億)?\+?\s*(?:家|名|位|人|个|個|台|臺|件|套|倍|次|平方米|吨|噸|用户|用戶|客户|客戶)/g,
  sources: [
    /根据|根據|据[^，。]{0,20}(?:报道|報道|统计|統計|数据|數據)|引用|来源|來源/,
    /ISO\s?\d{4,5}|IATF\s?\d{5}|Gartner|Forrester|McKinsey|麦肯锡|麥肯錫|清华|清華|中科院/,
    /[（(][^（()）]{0,20}\d{4}\s*年?[）)]/,
  ],
  ownEvidence: /我们(?:的)?(?:研究|数据|分析|调查|发现|测试|实测)|我們(?:的)?(?:研究|數據|分析|調查|發現|測試|實測)/,
  examples: /案例|例如|比如|举例|舉例|实践中|實踐中|实际应用|實際應用/,
  named: /(?:使用|采用|採用|通过|通過|借助|藉助)\s*(?:了\s*)?[A-Z][A-Za-z]+/,
};

const RULES: Record<"en" | "zh", Rules> = { en: ENGLISH, zh: CHINESE };

const ENGLISH_COMMON = /\b(?:the|and|of|to|is|are|in|for|with|that|on|our|we|you|it|as|be|by|from|this)\b/gi;

const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/** The language a passage is written in, as far as the checks need to know it. */
export function passageLanguage(text: string, pageLang: string | null = null): PassageLanguage {
  const letters = count(text, /\p{L}/gu);
  if (!letters) return "en";
  const han = count(text, /\p{Script=Han}/gu);
  const latinWords = count(text, /\p{Script=Latin}+/gu);
  if (count(text, /[\p{Script=Hiragana}\p{Script=Katakana}]/gu) > letters * 0.05) return "other";
  if (han > latinWords) return "zh";
  if (letters - han - count(text, /\p{Script=Latin}/gu) > letters * 0.5) return "other";
  // Latin letters: English unless the page declares another language and the text bears that out.
  if (pageLang && !/^(?:en|zh)\b/i.test(pageLang)) {
    const total = splitWords(text).length;
    if (count(text, ENGLISH_COMMON) < total * 0.08) return "other";
  }
  return "en";
}

export function scorePassage(text: string, heading: string | null = null, language: "en" | "zh" = passageLanguage(text) === "zh" ? "zh" : "en"): PassageScore {
  const rules = RULES[language];
  const wordList = splitWords(text);
  const wordCount = wordList.length;

  // 1. Answer block quality (max 30)
  let abq = 0;
  if (rules.definition.some((p) => p.test(text))) abq += 15;
  const opening = rules.early(text, wordList);
  if (rules.earlyAnswer.some((p) => p.test(opening))) abq += 15;
  if (heading && /[?？]$/.test(heading)) abq += 10;
  const sentences = text.split(rules.sentenceEnd);
  const shortClear = sentences.filter((s) => {
    const n = countWords(s);
    return n >= 5 && n <= 25;
  }).length;
  if (sentences.length) abq += Math.floor((shortClear / sentences.length) * 10);
  if (rules.research.test(text)) abq += 10;
  const answerBlock = Math.min(abq, 30);

  // 2. Self-containment (max 25)
  let sc = 0;
  if (wordCount >= 134 && wordCount <= 167) sc += 10;
  else if (wordCount >= 100 && wordCount <= 200) sc += 7;
  else if (wordCount >= 80 && wordCount <= 250) sc += 4;
  else if (wordCount < 30 || wordCount > 400) sc += 0;
  else sc += 2;
  const pronouns = count(text, rules.pronouns);
  if (wordCount > 0) {
    const ratio = pronouns / wordCount;
    if (ratio < 0.02) sc += 8;
    else if (ratio < 0.04) sc += 5;
    else if (ratio < 0.06) sc += 3;
  }
  const properNouns = count(text, rules.properNouns);
  if (properNouns >= 3) sc += 7;
  else if (properNouns >= 1) sc += 4;
  const selfContainment = Math.min(sc, 25);

  // 3. Structural readability (max 20)
  let sr = 0;
  if (sentences.length) {
    const avg = wordCount / sentences.length;
    if (avg >= 10 && avg <= 20) sr += 8;
    else if (avg >= 8 && avg <= 25) sr += 5;
    else sr += 2;
  }
  if (rules.transitions.test(text)) sr += 4;
  if (rules.steps.test(text)) sr += 4;
  if (text.includes("\n")) sr += 4;
  const structure = Math.min(sr, 20);

  // 4. Statistical density (max 15)
  let sd = 0;
  sd += Math.min(count(text, rules.percent) * 3, 6);
  sd += Math.min(count(text, rules.money) * 3, 5);
  sd += Math.min(count(text, rules.quantities) * 2, 4);
  if (/\b20(?:2[3-6]|1\d)\b/.test(text)) sd += 2;
  for (const pattern of rules.sources) if (pattern.test(text)) sd += 2;
  const statistics = Math.min(sd, 15);

  // 5. Uniqueness signals (max 10)
  let us = 0;
  if (rules.ownEvidence.test(text)) us += 5;
  if (rules.examples.test(text)) us += 3;
  if (rules.named.test(text)) us += 2;
  const uniqueness = Math.min(us, 10);

  return { total: answerBlock + selfContainment + structure + statistics + uniqueness, answerBlock, selfContainment, structure, statistics, uniqueness };
}

function textOf(html: string): string {
  return decodeNumericEntities(html.replace(/<[^>]+>/g, " "))
    .replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, "\"")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

/** Content blocks under each heading (non-content elements removed), each scored for citability, with the full passage text. */
export function scoredPassages(html: string): { passages: (CitablePassage & { language: PassageLanguage })[]; skipped: number } {
  const cleaned = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|nav|footer|header|aside|form)\b[\s\S]*?<\/\1>/gi, " ");
  const blocks: { heading: string; content: string }[] = [];
  let heading = "Introduction";
  let paragraphs: string[] = [];
  const flush = () => {
    const combined = paragraphs.join(" ");
    if (paragraphs.length && countWords(combined) >= 20) blocks.push({ heading, content: combined });
    paragraphs = [];
  };
  for (const match of cleaned.matchAll(/<(h[1-4]|p|ul|ol|table)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const text = textOf(match[2]);
    if (match[1].toLowerCase().startsWith("h")) {
      flush();
      heading = text;
    } else if (text && countWords(text) >= 5) {
      paragraphs.push(text);
    }
  }
  flush();

  const pageLang = html.match(/<html[^>]+lang\s*=\s*["']([^"']+)["']/i)?.[1] ?? null;
  const passages: (CitablePassage & { language: PassageLanguage })[] = [];
  let skipped = 0;
  for (const block of blocks) {
    const language = passageLanguage(block.content, pageLang);
    if (language === "other") skipped++;
    else passages.push({ heading: block.heading, text: block.content, score: scorePassage(block.content, block.heading, language).total, language });
  }
  return { passages, skipped };
}

/** Content blocks under each heading (non-content elements removed), each scored for citability. */
export function scorePageCitability(html: string): PageCitability {
  const { passages, skipped } = scoredPassages(html);
  const scored: CitablePassage[] = passages.map(({ heading, text, score }) => ({ heading, text, score }));
  const unmeasured = skipped ? { unmeasured: skipped } : {};
  if (!scored.length) return { score: 0, passages: 0, best: [], worst: [], ...unmeasured };
  const trim = (p: CitablePassage): CitablePassage => ({ ...p, text: p.text.length > 300 ? p.text.slice(0, 297) + "..." : p.text });
  const byScore = [...scored].sort((a, b) => b.score - a.score);
  return {
    score: Math.round(scored.reduce((sum, p) => sum + p.score, 0) / scored.length),
    passages: scored.length,
    best: byScore.slice(0, 3).map(trim),
    worst: [...byScore].reverse().slice(0, 3).map(trim),
    ...unmeasured,
  };
}
