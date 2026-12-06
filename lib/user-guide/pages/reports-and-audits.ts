import type { GuidePage } from "../types";

export const reportsAndAudits: GuidePage = {
  slug: "reports-and-audits",
  title: { en: "Reports and Audits", zh: "报告与审计" },
  summary: {
    en: "How the monthly report is prepared, and how the technical audit scores a company's website for AI readiness.",
    zh: "月度报告如何编制，以及技术审计如何评估公司网站对 AI 的友好程度。",
  },
  minutes: 7,
  blocks: [
    { t: "p", text: {
      en: "Tracking tells you **how the engines treat the company today**. The audit asks a complementary question: **how well is the company's website prepared to be found, understood and cited by AI engines?** Both appear on the Reports page, which offers five report types. Two are available now; the rest are marked as coming soon.",
      zh: "追踪告诉您**引擎目前如何对待公司**；审计则提出一个互补的问题：**公司的网站在多大程度上做好了被 AI 引擎发现、理解和引用的准备？**两者都出现在报告页面，该页面提供五种报告类型，目前有两种可用，其余标为即将推出。",
    } },
    { t: "table", head: [{ en: "Report", zh: "报告" }, { en: "Status", zh: "状态" }, { en: "Contents", zh: "内容" }], rows: [
      [{ en: "Monthly Report", zh: "月度报告" }, { en: "Available", zh: "可用" }, { en: "AI visibility progress, citations, competitor benchmarking and plans for the next month.", zh: "AI 可见度进展、引用情况、竞争对手对标，以及下月计划。" }],
      [{ en: "Technical Audit Report", zh: "技术审计报告" }, { en: "Available", zh: "可用" }, { en: "Findings from the technical SEO, GEO and website audit.", zh: "技术 SEO、GEO 和网站审计的发现。" }],
      [{ en: "Simple, Introductory, Competitor Comparison", zh: "简明报告、入门报告、竞争对手对比报告" }, { en: "Coming soon", zh: "即将推出" }, { en: "Shown on the page but not yet generated.", zh: "页面上可见，但尚不能生成。" }],
    ] },

    { t: "h2", id: "monthly", text: { en: "The monthly report", zh: "月度报告" } },
    { t: "p", text: {
      en: "The monthly report is assembled from the project's own tracking results for the reporting month and is designed to be completed by a person before it is shared. The figures (scores, ranks, citations and competitor comparison) are filled in from the stored data; the commentary sections, such as what was done, what the focus will be next and the planned actions by week, are written by you. The report can then be downloaded as a PowerPoint presentation.",
      zh: "月度报告由项目在报告月份的追踪结果汇编而成，设计上需要有人在分享之前补充完成。数据部分（得分、排名、引用和竞争对手对比）由已存数据自动填入；评述部分，如已完成的工作、下一阶段的重点和按周安排的行动，则由您撰写。随后可以把报告下载为 PowerPoint 演示文稿。",
    } },
    { t: "p", text: {
      en: "Its action plan is organised under five working areas: website content and structure, knowledge assets and resources, branding and authority, community engagement, and monitoring and research.",
      zh: "其行动计划按五个工作领域组织：网站内容与结构、知识资产与资源、品牌与权威、社区互动，以及监测与研究。",
    } },

    { t: "h2", id: "audit", text: { en: "The technical audit", zh: "技术审计" } },
    { t: "p", text: {
      en: "The technical audit combines two sources: a snapshot of the project's AI visibility results, and a **fresh examination of the company's website** and of selected competitors' websites. Generating it usually takes one to two minutes, and you may leave the page while it is prepared. A report that has been stuck for more than ten minutes is marked failed so that a new one can be started.",
      zh: "技术审计结合了两个来源：项目 AI 可见度结果的快照，以及对**公司网站**和所选竞争对手网站的**全新检查**。生成通常需要一到两分钟，期间可以离开页面。如果某份报告卡住超过十分钟，会被标记为失败，以便重新发起。",
    } },
    { t: "p", text: {
      en: "The audit is a related but different instrument from the tracking figures. Tracking measures **outcomes** (what engines say). The audit measures **inputs** (properties of the website that are believed to help engines find and use it). A good audit score does not guarantee good visibility, and the reverse is also true.",
      zh: "审计与追踪数据相关，但属于不同的工具。追踪衡量的是**结果**（引擎说了什么）；审计衡量的是**输入**（据信有助于引擎发现和使用网站的网站特性）。审计得分高并不保证可见度高，反过来也一样。",
    } },

    { t: "h3", text: { en: "The GEO score", zh: "GEO 得分" } },
    { t: "p", text: {
      en: "The headline **GEO score** (Generative Engine Optimisation) is a weighted mean of six category scores, each from 0 to 100.",
      zh: "核心指标 **GEO 得分**（生成式引擎优化）是六个类别得分的加权平均，每个类别得分为 0 到 100。",
    } },
    { t: "table", head: [{ en: "Category", zh: "类别" }, { en: "Weight", zh: "权重" }, { en: "What it looks at", zh: "考察内容" }], rows: [
      [{ en: "AI citability", zh: "AI 可引用性" }, { en: "25", zh: "25" }, { en: "How suitable passages on the site are for being quoted by an engine: self-contained, factual, well-sized.", zh: "网站上的段落有多适合被引擎引用：自成一体、基于事实、篇幅适当。" }],
      [{ en: "Company authority", zh: "公司权威性" }, { en: "20", zh: "20" }, { en: "Presence on Wikipedia and Wikidata and on LinkedIn, YouTube, X, Facebook and Instagram. Wikipedia 30, Wikidata 20, LinkedIn 10, YouTube 10 and the other three 5 each, scaled from 85 points to 100.", zh: "在维基百科和维基数据，以及 LinkedIn、YouTube、X、Facebook、Instagram 上的存在情况。维基百科 30 分、维基数据 20 分、LinkedIn 10 分、YouTube 10 分，其余三项各 5 分，由 85 分折算为 100 分。" }],
      [{ en: "Content E-E-A-T", zh: "内容 E-E-A-T" }, { en: "20", zh: "20" }, { en: "Experience, expertise, authoritativeness and trustworthiness of the content, assessed by an AI model against the pages crawled.", zh: "内容的经验、专业性、权威性和可信度，由 AI 模型依据所抓取的页面评估。" }],
      [{ en: "Technical GEO", zh: "技术 GEO" }, { en: "15", zh: "15" }, { en: "Whether AI crawlers are allowed in `robots.txt` (40 points), an `llms.txt` file that exists (12) and is valid (8), server-rendered content (20), HTTPS (10) and a sitemap (10).", zh: "`robots.txt` 是否允许 AI 爬虫（40 分）、是否存在 `llms.txt` 文件（12 分）且有效（8 分）、服务端渲染内容（20 分）、HTTPS（10 分）和站点地图（10 分）。" }],
      [{ en: "Schema and structured data", zh: "结构化数据", }, { en: "10", zh: "10" }, { en: "Organisation and website markup, links to the company's other profiles, content-type markup, and the absence of invalid blocks.", zh: "组织和网站标记、指向公司其他档案的链接、内容类型标记，以及没有无效数据块。" }],
      [{ en: "Platform visibility", zh: "平台可见度" }, { en: "10", zh: "10" }, { en: "The platform's own measured AI visibility: the mean visibility score across the tracked engines.", zh: "平台自身测得的 AI 可见度：各被追踪引擎的平均可见度得分。" }],
    ] },
    { t: "figure", id: "geo-weights", caption: {
      en: "The six GEO categories and their weights.",
      zh: "GEO 得分的六个类别及其权重。",
    } },

    { t: "formula", name: { en: "GEO score", zh: "GEO 得分" }, expr: "GEO = Σ (category score × weight) ÷ Σ weight of the categories measured", where: [
      { en: "If a category could not be measured, its weight is **redistributed** among the others instead of counting as zero. If the website itself could not be examined, no GEO score is given.", zh: "如果某个类别无法测量，其权重会**重新分配**给其他类别，而不是按零计算。如果网站本身无法被检查，则不给出 GEO 得分。" },
    ] },
    { t: "p", text: {
      en: "The report also gives an **SEO health** score, which blends site-wide checks (HTTPS, `robots.txt`, sitemap, canonical tags, mobile viewport and server rendering) with per-page checks. Findings are summarised in plain language, with a list of what to fix first, and the report includes a comparison with the selected competitors.",
      zh: "报告还会给出一个 **SEO 健康度**得分，它把全站检查（HTTPS、`robots.txt`、站点地图、规范标签、移动端视口和服务端渲染）与逐页检查相结合。发现的问题以通俗语言汇总，并列出应优先修复的事项，报告中还包含与所选竞争对手的对比。",
    } },

    { t: "h2", id: "editing", text: { en: "Editing and sharing", zh: "编辑与分享" } },
    { t: "p", text: {
      en: "Reports are saved on the page. Users with editing rights can adjust the wording before sharing. Audit reports can be downloaded as PDFs, and the monthly report as a PowerPoint presentation. Treat the automatically generated commentary as a first draft: it summarises the numbers, but you know the company's priorities.",
      zh: "报告会保存在页面上。有编辑权限的用户可以在分享前调整措辞。审计报告可下载为 PDF，月度报告可下载为 PowerPoint 演示文稿。请把自动生成的评述视为初稿：它总结了数字，而您更了解公司的优先事项。",
    } },
    { t: "callout", kind: "note", text: {
      en: "The audit is automated. Passage scoring was designed with English text in mind and is not calibrated for Chinese, and some page-type detection relies on English words in addresses. For Chinese-language sites, read the findings as indications rather than precise measurements.",
      zh: "审计是自动化的。段落评分是按英文文本设计的，尚未针对中文校准，部分页面类型的识别也依赖地址中的英文词。对于中文网站，请把审计结果看作参考性的提示，而不是精确的测量。",
    } },
  ],
};
