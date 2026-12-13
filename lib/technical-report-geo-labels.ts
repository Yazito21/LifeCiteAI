// Labels for the sections added when the report was reshaped to follow the geo skill's structure.

import type { TechLang } from "@/lib/technical-report-types";

type G = {
  coverEyebrow: string;
  preparedBy: string;
  preparedByName: string;
  date: string;
  scope: string;
  scopeText: (pages: number) => string;
  businessType: string;
  platform: string;
  website: string;
  headline: {
    progress: (days: number, fixed: number, total: number) => string;
    scoreMoved: (from: number, to: number) => string;
    scoreSame: (score: number) => string;
    plain: (company: string, score: number, rating: string, critical: number, high: number, pages: number) => string;
  };
  sections: { summary: string; scores: string; progress: string; working: string; issues: string; deep: string; quick: string; plan: string; appendix: string; pages: string; methodology: string; starter: string };
  deep: { citability: string; brand: string; eeat: string; technical: string; schema: string; platform: string };
  securityTitle: string;
  owner: Record<"developer" | "marketing" | "content" | "operations", string>;
  mainDriver: string;
  driver: {
    citability: (passage: number | null, crawler: number, llms: number) => string;
    company: (wikipedia: boolean, wikidata: boolean, social: number) => string;
    eeat: (weakest: string, score: number) => string;
    technical: (weakest: string, score: number) => string;
    schema: (blocks: number, types: string) => string;
    platform: (weakest: string, score: number) => string;
  };
  progress: {
    intro: (days: number, previousScore: number | null, date: string) => string;
    head: [string, string, string, string];
    fixed: string;
    present: string;
    newTitle: string;
    moreOpen: (n: number) => string;
  };
  passages: {
    bestTitle: string;
    weakTitle: string;
    head: [string, string, string];
    strong: Record<string, string>;
    weak: Record<string, string>;
    intro: string;
  };
  brand: { head: [string, string, string]; linked: string; notLinked: string; found: string; notFound: string; social: string };
  topics: { title: (business: string) => string; generalLabel: string; intro: string; covered: string; missing: string };
  technical: { sitemap: string; llms: string; robots: string; sitemapFound: (n: number) => string; notFound: string; llmsOk: string; llmsInvalid: string; robotsOk: string; head: [string, string] };
  schema: { head: [string, string, string]; present: string; missing: string; impact: Record<"critical" | "high" | "medium" | "low", string>; intro: string };
  contradiction: { fix: string; impact: string; source: string };
  starterIntro: string;
};

const EN: G = {
  coverEyebrow: "GEO audit report",
  preparedBy: "Prepared by",
  preparedByName: "Lifewood Data Technology",
  date: "Date",
  scope: "Scope",
  scopeText: (n) => `${n} pages of the website were read and measured with fixed rules, plus robots.txt, the sitemap and llms.txt. The report uses only information from the website and public registries.`,
  businessType: "Business type",
  platform: "Platform",
  website: "Website",
  headline: {
    progress: (days, fixed, total) => `${days} day${days === 1 ? "" : "s"} after the previous audit, ${fixed} of ${total} findings ${fixed === 1 ? "has" : "have"} been fixed.`,
    scoreMoved: (from, to) => `The score moved from ${from} to ${to}.`,
    scoreSame: (score) => `The score stays at ${score}.`,
    plain: (company, score, rating, critical, high, pages) => `${company} scores ${score}/100 for AI search readiness (${rating}). ${critical} critical and ${high} high-priority issues were found across ${pages} pages.`,
  },
  sections: {
    summary: "Executive summary", scores: "Score breakdown", progress: "Progress since the previous audit", working: "What is working", issues: "Prioritized issues", deep: "Category deep dives",
    quick: "Quick wins", plan: "30-day action plan", appendix: "Appendix", pages: "Pages analysed", methodology: "Methodology and limitations", starter: "Starter JSON-LD and llms.txt",
  },
  deep: { citability: "AI citability", brand: "Brand authority", eeat: "Content E-E-A-T", technical: "Technical GEO", schema: "Schema and structured data", platform: "Platform optimization" },
  securityTitle: "Fix before anything else (security, not scored)",
  owner: { developer: "developer", marketing: "marketing", content: "content", operations: "operations" },
  mainDriver: "Main driver",
  driver: {
    citability: (p, c, l) => `Passages ${p ?? "—"}; crawler access ${c}; llms.txt ${l}`,
    company: (w, d, s) => `${w ? "Wikipedia found" : "No Wikipedia"}; ${d ? "Wikidata found" : "no Wikidata"}; ${s ? `${s} social profile(s) linked` : "no social profiles linked"}`,
    eeat: (weak, score) => `Weakest: ${weak} (${score}/25)`,
    technical: (weak, score) => `Weakest: ${weak} (${score})`,
    schema: (blocks, types) => blocks ? `${blocks} JSON-LD block(s): ${types}` : "No JSON-LD on any page checked",
    platform: (weak, score) => `Lowest: ${weak} (${score})`,
  },
  progress: {
    intro: (days, prev, date) => `Compared with the audit of ${date} (${days} day${days === 1 ? "" : "s"} ago${prev === null ? "" : `, score ${prev}`}). Each finding from that audit was checked again.`,
    head: ["#", "Finding", "Priority", "Status"],
    fixed: "Fixed",
    present: "Still present",
    newTitle: "New since the previous audit",
    moreOpen: (n) => `${n} more medium and low findings are still present. They are listed in section 2.0.`,
  },
  passages: {
    bestTitle: "Most quotable passages",
    weakTitle: "Least quotable passages",
    head: ["Passage", "Score", "Why"],
    strong: { answerBlock: "Answers a question up front", selfContainment: "Makes sense on its own", structure: "Clear structure", statistics: "Specific facts and figures", uniqueness: "Original detail" },
    weak: { answerBlock: "Does not answer a question early", selfContainment: "Depends on the text around it", structure: "Hard to scan", statistics: "No names, figures or dates", uniqueness: "Generic wording" },
    intro: "AI engines quote self-contained passages that answer a question with specific facts. These are the best and weakest examples found on the site.",
  },
  brand: { head: ["Platform", "Status", "Evidence"], linked: "Linked", notLinked: "Not linked", found: "Found", notFound: "Not found", social: "Social profile" },
  topics: {
    title: (b) => `Questions AI answers about ${b} that this site covers or misses`,
    generalLabel: "a business website",
    intro: "Checked across every page read. A topic counts as covered if any page mentions it.",
    covered: "Covered",
    missing: "Not covered",
  },
  technical: {
    sitemap: "XML sitemap", llms: "llms.txt", robots: "robots.txt", sitemapFound: (n) => `Found (${n} addresses)`, notFound: "Not found", llmsOk: "Found and complete", llmsInvalid: "Found but incomplete", robotsOk: "Found", head: ["Check", "Status"],
  },
  schema: {
    head: ["Schema", "Status", "GEO impact"], present: "Present", missing: "Missing",
    impact: { critical: "Critical", high: "High", medium: "Medium", low: "Low" },
    intro: "The structured data types worth having for this kind of site, and whether each was found on any page read.",
  },
  contradiction: { fix: "Make every page state this fact the same way, and match your business profiles to it.", impact: "Conflicting facts make AI engines quote either version, or neither.", source: "Found on" },
  starterIntro: "Drafts made from your own website's text and details. Nothing is invented, but a person should read each item before it goes live.",
};

const ZH: G = {
  coverEyebrow: "GEO 审计报告",
  preparedBy: "编制单位",
  preparedByName: "Lifewood Data Technology",
  date: "日期",
  scope: "范围",
  scopeText: (n) => `读取并按固定规则测量了网站的 ${n} 个页面，以及 robots.txt、站点地图和 llms.txt。本报告仅使用网站和公开登记信息。`,
  businessType: "业务类型",
  platform: "建站平台",
  website: "网站",
  headline: {
    progress: (days, fixed, total) => `距上次审计 ${days} 天，${total} 项发现中已修复 ${fixed} 项。`,
    scoreMoved: (from, to) => `得分从 ${from} 变为 ${to}。`,
    scoreSame: (score) => `得分保持 ${score}。`,
    plain: (company, score, rating, critical, high, pages) => `${company} 的 AI 搜索就绪度得分为 ${score}/100（${rating}）。在 ${pages} 个页面中发现 ${critical} 个严重问题和 ${high} 个高优先级问题。`,
  },
  sections: {
    summary: "执行摘要", scores: "得分明细", progress: "自上次审计以来的进展", working: "已经做得好的方面", issues: "按优先级排列的问题", deep: "分类详解",
    quick: "速赢事项", plan: "30 天行动计划", appendix: "附录", pages: "已分析的页面", methodology: "方法与局限", starter: "结构化数据与 llms.txt 示例",
  },
  deep: { citability: "AI 可引用性", brand: "品牌权威", eeat: "内容 E-E-A-T", technical: "技术 GEO", schema: "结构化数据", platform: "平台优化" },
  securityTitle: "请优先处理（安全问题，不计入评分）",
  owner: { developer: "开发人员", marketing: "市场团队", content: "内容团队", operations: "运营团队" },
  mainDriver: "主要原因",
  driver: {
    citability: (p, c, l) => `段落 ${p ?? "—"}；爬虫访问 ${c}；llms.txt ${l}`,
    company: (w, d, s) => `${w ? "有维基百科" : "无维基百科"}；${d ? "有维基数据" : "无维基数据"}；${s ? `已链接 ${s} 个社交资料` : "未链接社交资料"}`,
    eeat: (weak, score) => `最弱项：${weak}（${score}/25）`,
    technical: (weak, score) => `最弱项：${weak}（${score}）`,
    schema: (blocks, types) => blocks ? `${blocks} 个 JSON-LD 代码块：${types}` : "已检查的页面都没有 JSON-LD",
    platform: (weak, score) => `最低：${weak}（${score}）`,
  },
  progress: {
    intro: (days, prev, date) => `与 ${date} 的审计对比（${days} 天前${prev === null ? "" : `，得分 ${prev}`}）。上次审计的每项发现都已重新检查。`,
    head: ["#", "发现", "优先级", "状态"],
    fixed: "已修复",
    present: "仍然存在",
    newTitle: "自上次审计以来的新发现",
    moreOpen: (n) => `另有 ${n} 项中、低优先级的发现仍然存在，详见第 2.0 节。`,
  },
  passages: {
    bestTitle: "最易被引用的段落",
    weakTitle: "最难被引用的段落",
    head: ["段落", "得分", "原因"],
    strong: { answerBlock: "开头就回答了问题", selfContainment: "脱离上下文也能读懂", structure: "结构清晰", statistics: "有具体事实和数据", uniqueness: "有独特细节" },
    weak: { answerBlock: "没有尽早回答问题", selfContainment: "依赖前后文才能理解", structure: "难以快速浏览", statistics: "没有名称、数据或日期", uniqueness: "表述空泛" },
    intro: "AI 引擎更愿意引用能独立成文、用具体事实回答问题的段落。下面是网站上最好和最弱的例子。",
  },
  brand: { head: ["平台", "状态", "依据"], linked: "已链接", notLinked: "未链接", found: "已找到", notFound: "未找到", social: "社交资料" },
  topics: {
    title: (b) => `AI 回答“${b}”类问题时需要的内容：本网站已覆盖与缺失的部分`,
    generalLabel: "企业网站",
    intro: "已检查读取的所有页面。只要任一页面提到，就视为已覆盖。",
    covered: "已覆盖",
    missing: "未覆盖",
  },
  technical: {
    sitemap: "XML 站点地图", llms: "llms.txt", robots: "robots.txt", sitemapFound: (n) => `已找到（${n} 个地址）`, notFound: "未找到", llmsOk: "已找到且完整", llmsInvalid: "已找到但不完整", robotsOk: "已找到", head: ["检查项", "状态"],
  },
  schema: {
    head: ["结构化数据类型", "状态", "对 GEO 的影响"], present: "已有", missing: "缺失",
    impact: { critical: "严重", high: "高", medium: "中", low: "低" },
    intro: "这类网站值得拥有的结构化数据类型，以及在已读取的页面中是否找到。",
  },
  contradiction: { fix: "让每个页面用同样的方式陈述这项事实，并让商家资料与之一致。", impact: "事实相互矛盾时，AI 引擎可能引用其中任何一个版本，或都不引用。", source: "出现在" },
  starterIntro: "以下草稿根据您网站自身的文字和信息生成，没有凭空添加内容，但上线前应由专人逐项审阅。",
};

export const GEO_LABELS: Record<TechLang, G> = { en: EN, zh: ZH };

/** The report date as YYYY-MM-DD in the team's time zone, so the cover and the file name agree. */
export function reportDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
}
