import type { CrawlerAccess, ScoreKey, Severity, TechLang, TechReport } from "@/lib/technical-report-types";

type Labels = {
  coverTitle: string; coverSub: string; generated: string; website: string; pagesAudited: string; overall: string; outOf: string;
  contents: string; summary: string; scoreBreakdown: string; working: string; issues: string; deepDive: string; quickWins: string; plan: string; appendix: string; methodology: string;
  category: string; score: string; weight: string; weighted: string; notMeasured: string; total: string;
  evidence: string; fix: string; impact: string; affected: string; effort: Record<"quick" | "medium" | "project", string>;
  severity: Record<Severity, string>; severityShort: Record<Severity, string>;
  categories: Record<string, string>; scoreNames: Record<ScoreKey, string>;
  rating: Record<string, string>;
  areas: Record<string, string>; areaHead: [string, string, string, string];
  technicalAreas: string; platformReadiness: string; platforms: Record<string, string>; gap: string;
  crawlerAccess: string; crawler: string; access: string; crawlerState: Record<CrawlerAccess | "unknown", string>;
  eeat: string; eeatDims: Record<string, string>; entity: string; wikipedia: string; wikidata: string; social: string; found: string; notFound: string;
  structuredData: string; blocks: string; types: string; none: string; manualChecks: string; manualNote: string;
  rescaled: string; citabilityFormula: string; citabilityParts: [string, string, string];
  quickIntro: string; noQuick: string; planIntro: string; phases: Record<number, { title: string; goal: string }>;
  pagesTable: [string, string, string, string, string]; flags: Record<string, string>;
  methodologyText: string[]; limitations: string[]; noIssues: string; fallbackNotice: string; page: string;
  language: string; generate: string; status: Record<string, string>; steps: Record<string, string>;
  unreachableTitle: string;
  fx: {
    title: string; intro: string; review: string; where: string;
    contradictions: { title: string; intro: string; none: string; unchecked: string; evidence: string };
    rewrites: { title: string; intro: string; none: string; before: string; after: string; score: string; why: string };
    jsonld: { title: string; intro: string; none: string; placeOn: string };
    llms: { title: string; intro: string; ok: string; invalid: string; missing: string; saveAs: string; basedOn: string };
  };
};

const EN: Labels = {
  coverTitle: "GEO Technical Audit Report", coverSub: "How ready this website is to be found, read and cited by AI search", generated: "Generated", website: "Website", pagesAudited: "Pages analysed", overall: "Overall GEO score", outOf: "out of 100",
  contents: "Contents", summary: "Executive Summary", scoreBreakdown: "Score Breakdown", working: "What Is Working", issues: "Prioritized Issues", deepDive: "Category Deep Dives", quickWins: "Quick Wins", plan: "30-Day Action Plan", appendix: "Appendix: Pages Analyzed", methodology: "Methodology and Limitations",
  category: "Category", score: "Score", weight: "Weight", weighted: "Weighted", notMeasured: "Not measured", total: "Overall",
  evidence: "Evidence", fix: "Fix", impact: "Expected impact", affected: "Affected pages", effort: { quick: "Quick fix", medium: "Medium effort", project: "Larger project" },
  severity: { critical: "Critical", high: "High", medium: "Medium", low: "Low" }, severityShort: { critical: "Critical", high: "High", medium: "Medium", low: "Low" },
  categories: { security: "Security", technical: "Technical", seo: "SEO", schema: "Structured data", content: "Content", authority: "Authority", performance: "Performance", access: "AI access" },
  scoreNames: { citability: "AI citability and brand mentions", company: "Brand and entity authority", eeat: "Content quality (E-E-A-T)", technical: "Technical GEO", schema: "Structured data", platform: "Platform readiness" },
  rating: { Excellent: "Excellent", Good: "Good", Fair: "Fair", Poor: "Poor", Critical: "Critical" },
  areas: { ssr: "Server-side rendering", indexability: "Indexability", crawlability: "Crawlability", security: "Security headers", performance: "Performance (static estimate)", mobile: "Mobile readiness" },
  areaHead: ["Area", "Score", "Weight", "Finding"],
  technicalAreas: "Technical GEO", platformReadiness: "Platform readiness", platforms: { chatgpt: "ChatGPT Search", perplexity: "Perplexity", bing: "Bing Copilot", google_ai: "Google AI Overviews", gemini: "Gemini" }, gap: "Main gaps",
  crawlerAccess: "AI crawler access (robots.txt)", crawler: "Crawler", access: "Access", crawlerState: { allowed: "Allowed", blocked: "Blocked", partial: "Allowed (some paths excluded)", unknown: "Unknown" },
  eeat: "Content quality (E-E-A-T)", eeatDims: { experience: "Experience", expertise: "Expertise", authoritativeness: "Authoritativeness", trustworthiness: "Trustworthiness" }, entity: "Brand and entity authority",
  wikipedia: "Wikipedia article", wikidata: "Wikidata entry", social: "Social profiles linked from the site", found: "Found", notFound: "Not found",
  structuredData: "Structured data", blocks: "JSON-LD blocks", types: "Types found", none: "None", manualChecks: "Check these yourself", manualNote: "These sources cannot be checked automatically. Open each link to see what appears for the brand.",
  rescaled: "A category that could not be measured is left out, and the other weights are scaled up to make 100%.", citabilityFormula: "AI citability combines passage quotability (60%), AI crawler access (20%) and llms.txt (20%).", citabilityParts: ["Passage quotability", "AI crawler access", "llms.txt"],
  quickIntro: "Fixes that take little effort and cover the most serious problems first.", noQuick: "No quick fixes were found.", planIntro: "The same issues, grouped into four weeks so the most important work comes first.",
  phases: {
    1: { title: "Week 1: Fix what is wrong or unsafe", goal: "Close security exposures, unblock crawlers and remove misleading content." },
    2: { title: "Week 2: Make the site machine-readable", goal: "Structured data, sitemap, titles, descriptions and technical foundations." },
    3: { title: "Week 3: Make content worth quoting", goal: "Specific facts, clear answers and proof of expertise on key pages." },
    4: { title: "Week 4: Build the brand off-site", goal: "Entity profiles, public records and polish." },
  },
  pagesTable: ["Page", "Status", "Title", "Words", "Flags"],
  flags: { no_title: "No title", duplicate_title: "Duplicate title", long_title: "Long title", no_meta: "No description", no_h1: "No H1", many_h1: "Several H1", thin: "Thin content", no_canonical: "No canonical", noindex: "noindex", alt_missing: "Images without alt", js_dependent: "Needs JavaScript", no_schema: "No structured data" },
  methodologyText: [
    "The audit visits the homepage, robots.txt, llms.txt, the sitemap and up to twelve key pages of the website, then measures each one with fixed rules. Every issue shows the evidence behind it.",
    "The overall GEO score weights six categories: AI citability 25%, brand and entity authority 20%, content quality 20%, technical GEO 15%, structured data 10% and platform readiness 10%. A category that could not be measured is left out and the remaining weights are rescaled.",
    "Content quality (E-E-A-T) is scored by an AI model from the text of up to eight pages. Everything else is measured by fixed rules. This report uses only information from the website and public registries; it contains no AI visibility tracking data.",
  ],
  limitations: [
    "Only a sample of key pages was analysed, not every page of the site.",
    "Performance is a static estimate from page code and image sizes, not a measured Core Web Vitals result.",
    "Platform readiness shows how well the website meets each platform's requirements. It does not show whether the brand actually appears in that platform's answers.",
    "Off-site signals such as backlinks, news coverage and Reddit or Quora discussions are not measured; use the manual links in the entity section.",
    "Pages that need a login, or sites that block automated visitors, cannot be audited.",
    "Ready-to-use fixes are drafts written from the website's own text and details. They need a person's review before they are published.",
    "Business type, platform and topic coverage are detected from page text with fixed rules, so unusual wording can be missed. The progress table compares findings with the previous report for the same project.",
  ],
  noIssues: "No issues were found.", fallbackNotice: "Some text in this report is a plain list of findings because AI-written text was not available.", page: "Page",
  language: "Report language", generate: "Generate report",
  status: { queued: "Queued", running: "Generating…", completed: "Ready", failed: "Failed" },
  steps: { crawling: "Crawling the website", checking: "Running technical checks", scoring_content: "Scoring content quality (E-E-A-T)", writing: "Writing the summary", saving: "Saving the report" },
  unreachableTitle: "The website could not be audited",
  fx: {
    title: "Ready-to-Use Fixes", intro: "Drafts made from your own website's text and details. Nothing here is invented, but a person should read each item before it goes live.",
    review: "Draft for review", where: "Where",
    contradictions: { title: "Contradictions", intro: "Places where your pages state the same fact differently. AI engines that see both versions may quote either, or neither.", none: "No contradicting facts were found in the pages checked.", unchecked: "The AI check could not run, so only clear-cut differences are listed.", evidence: "Found on" },
    rewrites: { title: "Suggested Rewrites", intro: "The weakest passages, rewritten to be easier for AI to quote. Each rewrite uses only the facts already in the original. The score uses the same passage check as the report.", none: "No rewrite is offered. The weakest passages are generic or repeated wording, and a rewrite cannot improve them without real facts, such as names, prices, hours or dates. Add those facts to the page first.", before: "Before", after: "Suggested", score: "Quotability score", why: "Why it is better" },
    jsonld: { title: "Structured Data (JSON-LD)", intro: "Markup for what is missing. Paste each block into the page shown. Add details the site does not state yet, such as the address and opening hours.", none: "No structured data is missing from the pages checked.", placeOn: "Add to" },
    llms: { title: "llms.txt Draft", intro: "A short guide to your most important pages for AI tools.", ok: "The site already has a complete llms.txt, so no draft is needed.", invalid: "The site has an llms.txt that is incomplete. Replace it with this draft or merge the missing parts.", missing: "The site has no llms.txt. Save this draft as llms.txt at the top level of the website.", saveAs: "Save as", basedOn: "pages listed" },
  },
};

const ZH: Labels = {
  coverTitle: "GEO 技术审计报告", coverSub: "该网站被 AI 搜索发现、读取和引用的就绪程度", generated: "生成日期", website: "网站", pagesAudited: "已分析页面", overall: "GEO 总分", outOf: "满分 100",
  contents: "目录", summary: "执行摘要", scoreBreakdown: "评分明细", working: "已做得好的方面", issues: "按优先级排序的问题", deepDive: "分类详细分析", quickWins: "快速见效项", plan: "30 天行动计划", appendix: "附录：已分析页面", methodology: "方法与局限",
  category: "类别", score: "得分", weight: "权重", weighted: "加权得分", notMeasured: "未测量", total: "总分",
  evidence: "依据", fix: "修复方法", impact: "预期效果", affected: "受影响页面", effort: { quick: "快速修复", medium: "中等工作量", project: "较大项目" },
  severity: { critical: "严重", high: "高", medium: "中", low: "低" }, severityShort: { critical: "严重", high: "高", medium: "中", low: "低" },
  categories: { security: "安全", technical: "技术", seo: "SEO", schema: "结构化数据", content: "内容", authority: "权威", performance: "性能", access: "AI 访问" },
  scoreNames: { citability: "AI 可引用性", company: "品牌与实体权威", eeat: "内容质量（E-E-A-T）", technical: "技术 GEO", schema: "结构化数据", platform: "平台就绪度" },
  rating: { Excellent: "优秀", Good: "良好", Fair: "一般", Poor: "较差", Critical: "严重" },
  areas: { ssr: "服务端渲染", indexability: "可收录性", crawlability: "可抓取性", security: "安全响应头", performance: "性能（静态估计）", mobile: "移动端就绪度" },
  areaHead: ["项目", "得分", "权重", "发现"],
  technicalAreas: "技术 GEO", platformReadiness: "平台就绪度", platforms: { chatgpt: "ChatGPT 搜索", perplexity: "Perplexity", bing: "Bing Copilot", google_ai: "Google AI 概览", gemini: "Gemini" }, gap: "主要缺口",
  crawlerAccess: "AI 爬虫访问（robots.txt）", crawler: "爬虫", access: "访问状态", crawlerState: { allowed: "允许", blocked: "已屏蔽", partial: "允许（部分路径除外）", unknown: "未知" },
  eeat: "内容质量（E-E-A-T）", eeatDims: { experience: "经验", expertise: "专业性", authoritativeness: "权威性", trustworthiness: "可信度" }, entity: "品牌与实体权威",
  wikipedia: "维基百科词条", wikidata: "维基数据条目", social: "网站上链接的社交媒体资料", found: "已找到", notFound: "未找到",
  structuredData: "结构化数据", blocks: "JSON-LD 代码块", types: "发现的类型", none: "无", manualChecks: "请自行检查", manualNote: "这些来源无法自动检查。请打开每个链接，查看品牌的显示情况。",
  rescaled: "无法测量的类别不计入，其余类别的权重按比例放大到 100%。", citabilityFormula: "AI 可引用性由段落可引用性（60%）、AI 爬虫访问（20%）和 llms.txt（20%）组成。", citabilityParts: ["段落可引用性", "AI 爬虫访问", "llms.txt"],
  quickIntro: "这些修复工作量小，并优先解决最严重的问题。", noQuick: "没有发现可快速修复的问题。", planIntro: "同样的问题按四周分组，最重要的工作排在最前。",
  phases: {
    1: { title: "第 1 周：修复错误与安全问题", goal: "消除安全隐患，解除对爬虫的屏蔽，并清理有误导性的内容。" },
    2: { title: "第 2 周：让网站便于机器读取", goal: "结构化数据、站点地图、标题、描述和技术基础。" },
    3: { title: "第 3 周：让内容值得被引用", goal: "在重点页面加入具体事实、清晰的答案和专业性证明。" },
    4: { title: "第 4 周：建设站外品牌", goal: "实体资料、公开记录和细节优化。" },
  },
  pagesTable: ["页面", "状态", "标题", "字数", "标记"],
  flags: { no_title: "无标题", duplicate_title: "标题重复", long_title: "标题过长", no_meta: "无描述", no_h1: "无 H1", many_h1: "多个 H1", thin: "内容单薄", no_canonical: "无 canonical", noindex: "noindex", alt_missing: "图片缺 alt", js_dependent: "需要 JavaScript", no_schema: "无结构化数据" },
  methodologyText: [
    "审计会访问网站首页、robots.txt、llms.txt、站点地图以及最多十二个重点页面，并用固定规则逐项测量。每个问题都附有依据。",
    "GEO 总分对六个类别加权：AI 可引用性 25%，品牌与实体权威 20%，内容质量 20%，技术 GEO 15%，结构化数据 10%，平台就绪度 10%。无法测量的类别会被排除，其余权重按比例重新计算。",
    "内容质量（E-E-A-T）由 AI 模型根据最多八个页面的文字评分，其余项目均由固定规则测量。本报告只使用网站和公开资料库中的信息，不包含任何 AI 可见度追踪数据。",
  ],
  limitations: [
    "只分析了部分重点页面，并非网站的每一个页面。",
    "性能是根据页面代码和图片大小得出的静态估计，不是实测的核心网页指标。",
    "平台就绪度反映网站满足各平台要求的程度，并不表示品牌是否真的出现在该平台的回答中。",
    "反向链接、新闻报道以及 Reddit、Quora 讨论等站外信号未被测量；请使用实体部分的人工检查链接。",
    "需要登录的页面或屏蔽自动访问的网站无法审计。",
    "可直接使用的修复方案是根据网站自身文字和信息撰写的草稿，发布前需要专人审阅。",
    "业务类型、建站平台和主题覆盖是按固定规则从页面文字中识别的，措辞特殊时可能漏判。进展表会与同一项目上一份报告的发现进行对比。",
  ],
  noIssues: "未发现问题。", fallbackNotice: "由于无法生成 AI 文字，本报告部分内容为简要结论列表。", page: "页",
  language: "报告语言", generate: "生成报告",
  status: { queued: "排队中", running: "生成中…", completed: "已完成", failed: "失败" },
  steps: { crawling: "正在抓取网站", checking: "正在运行技术检查", scoring_content: "正在评估内容质量（E-E-A-T）", writing: "正在撰写摘要", saving: "正在保存报告" },
  unreachableTitle: "无法审计该网站",
  fx: {
    title: "可直接使用的修复方案", intro: "以下草稿均根据贵网站自身的文字和信息生成，没有凭空添加内容；但上线前仍应由专人逐项审阅。",
    review: "草稿，待审阅", where: "位置",
    contradictions: { title: "信息矛盾", intro: "不同页面对同一事实的说法不一致。AI 引擎看到两种说法时，可能引用其中一个，也可能都不引用。", none: "在已检查的页面中未发现相互矛盾的信息。", unchecked: "未能运行 AI 检查，因此仅列出明确的差异。", evidence: "出现在" },
    rewrites: { title: "改写建议", intro: "对最薄弱的段落进行改写，使其更便于 AI 引用。每条改写只使用原文中已有的事实。评分采用与报告相同的段落检测方法。", none: "未提供改写建议。最薄弱的段落多为泛泛或重复的措辞，没有真实信息（如名称、价格、营业时间、日期）就无法改进。请先在页面中补充这些事实。", before: "原文", after: "建议改写", score: "可引用性评分", why: "改进之处" },
    jsonld: { title: "结构化数据（JSON-LD）", intro: "为缺失的部分提供标记。请将每段代码粘贴到所示页面。网站尚未说明的信息（例如地址和营业时间）请自行补充。", none: "在已检查的页面中没有缺失的结构化数据。", placeOn: "添加到" },
    llms: { title: "llms.txt 草稿", intro: "面向 AI 工具的简明导览，列出最重要的页面。", ok: "网站已有完整的 llms.txt，无需草稿。", invalid: "网站的 llms.txt 内容不完整。请用此草稿替换，或补全缺失的部分。", missing: "网站没有 llms.txt。请将此草稿保存为网站根目录下的 llms.txt。", saveAs: "保存为", basedOn: "个页面已列出" },
  },
};

export const TECH_LABELS: Record<TechLang, Labels> = { en: EN, zh: ZH };
export const TECH_STEP_ORDER = ["crawling", "checking", "scoring_content", "writing", "saving"] as const;
export const SCORE_ORDER: ScoreKey[] = ["citability", "company", "eeat", "technical", "schema", "platform"];

export function techDate(iso: string, lang: TechLang): string {
  return new Date(iso).toLocaleDateString(lang === "zh" ? "zh-CN" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kuala_Lumpur" });
}

export function techRatingTone(score: number | null): "good" | "fair" | "poor" {
  if (score === null) return "fair";
  return score >= 75 ? "good" : score >= 60 ? "fair" : "poor";
}

export type { TechReport };
