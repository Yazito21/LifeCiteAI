import type { GuidePage } from "../types";

export const overview: GuidePage = {
  slug: "",
  title: { en: "LifeCiteAI User Guide", zh: "LifeCiteAI 用户指南" },
  summary: {
    en: "A structured introduction to what LifeCiteAI measures, how every figure is produced, and how to turn the results into action.",
    zh: "系统介绍 LifeCiteAI 衡量什么、每一项数据如何产生，以及如何把结果转化为行动。",
  },
  minutes: 5,
  blocks: [
    { t: "h2", id: "what-it-does", text: { en: "Purpose of the Platform", zh: "平台的作用" } },
    { t: "p", text: {
      en: "A growing share of customer questions is no longer answered by a list of web links but by an AI answer engine such as ChatGPT, Gemini or DeepSeek. Whether such an engine names your company, how early it does so, and which of your web pages it cites as evidence now influence how a company is discovered. This is what we call **AI visibility**.",
      zh: "越来越多的客户提问不再通过一串网页链接得到解答，而是由 ChatGPT、Gemini、DeepSeek 等 AI 回答引擎直接回答。引擎是否提到您的公司、提到的先后顺序，以及引用了您的哪些网页作为依据，已经影响着公司被发现的方式。我们把这称为 **AI 可见度**。",
    } },
    { t: "p", text: {
      en: "LifeCiteAI measures AI visibility systematically rather than anecdotally. It puts a fixed set of questions (**prompts**) to the chosen AI answer engine under controlled conditions, stores every answer, detects which companies are named and which web pages are cited, and then computes comparable statistics for your company and its competitors: the **visibility score**, **rank**, **share of voice**, **average position** and **citation counts**.",
      zh: "LifeCiteAI 以系统化而非零散经验的方式衡量 AI 可见度。它在受控条件下向选定的 AI 回答引擎提出一组固定的问题（**提示词**），保存每一条回答，识别其中提到了哪些公司、引用了哪些网页，然后为您的公司及其竞争对手计算可比较的统计指标：**可见度得分**、**排名**、**声量份额**、**平均位置**和**引用统计**。",
    } },
    { t: "callout", kind: "note", text: {
      en: "The guide uses the word **company** for the organisation being tracked, as the platform does. In other settings the same thing is called a brand.",
      zh: "本指南与平台一致，用**公司**指代被追踪的组织。在其他场合，它也常被称为品牌。",
    } },

    { t: "h2", id: "pipeline", text: { en: "The Pipeline at a Glance", zh: "数据流程一览" } },
    { t: "p", text: {
      en: "Every figure on the platform is the end product of four stages. Understanding them in order is the quickest way to understand why a number looks the way it does.",
      zh: "平台上的每一项数据都是四个阶段的最终产物。按顺序理解这四个阶段，是弄清某个数字为何如此的最快途径。",
    } },

    { t: "figure", id: "pipeline", caption: {
      en: "The four stages that turn a prompt into a decision.",
      zh: "把一条提示词变成决策的四个阶段。",
    } },
    { t: "pipeline", steps: [
      { title: { en: "Collect", zh: "收集" }, href: "/user-guide/data-collection", text: {
        en: "Prompts are sent to an AI answer engine, with web search switched on wherever the engine supports it, for a chosen location. Each complete answer is stored.",
        zh: "提示词在引擎支持的情况下开启网络搜索，并针对选定地区发送给 AI 回答引擎，每条完整回答都会被保存。" } },
      { title: { en: "Process", zh: "处理" }, href: "/user-guide/data-processing", text: {
        en: "Each answer is checked for validity. Company names are matched in the text, and cited web pages are recorded and attributed to companies by website.",
        zh: "检查每条回答是否有效；在文本中匹配公司名称；记录被引用的网页，并按网站归属到相应公司。" } },
      { title: { en: "Analyse", zh: "分析" }, href: "/user-guide/data-analysis", text: {
        en: "The processed evidence is turned into scores, ranks, shares and positions for each category, engine, location and day.",
        zh: "把处理后的证据转化为每个类别、引擎、地区和每一天的得分、排名、份额与位置。" } },
      { title: { en: "Act", zh: "行动" }, href: "/user-guide/interpreting-results", text: {
        en: "Dashboards, leaderboards, citation tables and reports help you decide what to improve next.",
        zh: "仪表板、排行榜、引用表和报告帮助您决定下一步改进什么。" } },
    ] },

    { t: "h2", id: "key-ideas", text: { en: "Five Key Concepts", zh: "首先要了解的五个概念" } },
    { t: "ul", items: [
      { en: "A **prompt** is a question a potential customer might ask. Prompts are grouped into **categories**, such as the company's business lines.", zh: "**提示词**是潜在客户可能提出的问题。提示词按**类别**分组，例如公司的各条业务线。" },
      { en: "A **response** is the answer an engine gave to one prompt on one day. It is the basic unit of measurement.", zh: "**回答**是引擎在某一天对某条提示词给出的答案，是衡量的基本单位。" },
      { en: "A **mention** is the company being named in the text of a response. A **citation** is a web page the engine lists as a source. The two are different and are counted separately.", zh: "**提及**是公司名称出现在回答文本中；**引用**是引擎列为信息来源的网页。两者不同，分别统计。" },
      { en: "The **[visibility score](/user-guide/glossary#visibility-score)** is the percentage of valid responses that mention the company at least once.", zh: "**[可见度得分](/user-guide/glossary#visibility-score)**是至少提及公司一次的有效回答所占的百分比。" },
      { en: "Competitors are measured with exactly the same rules, so the company is always compared like for like.", zh: "竞争对手采用完全相同的规则衡量，因此公司始终是在同等条件下被比较。" },
    ] },

    { t: "h2", id: "how-to-read", text: { en: "How to Use This Guide", zh: "如何使用本指南" } },
    { t: "p", text: {
      en: "The pages are ordered so that each builds on the previous one, but they are also written to be read on their own. Choose the route that matches your role.",
      zh: "各页面按循序渐进的顺序排列，同时每页也可以独立阅读。请选择与您角色相符的阅读路线。",
    } },
    { t: "table", head: [{ en: "If You Are…", zh: "如果您是…" }, { en: "Start with", zh: "建议阅读" }], rows: [
      [{ en: "A new viewer who only reads results", zh: "只查看结果的新用户" }, { en: "[Getting started](/user-guide/getting-started), then [Using the Workspace](/user-guide/using-the-workspace) and [Interpreting Results](/user-guide/interpreting-results)", zh: "[快速入门](/user-guide/getting-started)，然后是[使用工作区](/user-guide/using-the-workspace)和[解读结果](/user-guide/interpreting-results)" }],
      [{ en: "An administrator who sets up and runs projects", zh: "负责设置和运行项目的管理员" }, { en: "[Getting started](/user-guide/getting-started), [Data Collection](/user-guide/data-collection), then the [FAQ](/user-guide/faq)", zh: "[快速入门](/user-guide/getting-started)、[数据收集](/user-guide/data-collection)，然后是[常见问题](/user-guide/faq)" }],
      [{ en: "An analyst who needs to defend the numbers", zh: "需要为数据结论负责的分析人员" }, { en: "[Data processing](/user-guide/data-processing), [Data Analysis](/user-guide/data-analysis) and [Limitations](/user-guide/limitations)", zh: "[数据处理](/user-guide/data-processing)、[数据分析](/user-guide/data-analysis)和[局限性](/user-guide/limitations)" }],
      [{ en: "Anyone meeting a term for the first time", zh: "初次遇到某个术语的任何人" }, { en: "The [Glossary](/user-guide/glossary)", zh: "[术语表](/user-guide/glossary)" }],
    ] },
    { t: "cards", items: [
      { title: { en: "AI Visibility, AEO and GEO", zh: "AI 可见度、AEO 与 GEO" }, text: { en: "Why answer engines matter, what AEO and GEO are, and the framework behind the work.", zh: "回答引擎为何重要、AEO 与 GEO 是什么，以及工作背后的框架。" }, href: "/user-guide/ai-visibility" },
      { title: { en: "Understanding the AI Engines", zh: "了解 AI 引擎" }, text: { en: "How each engine answers: stored knowledge, web search, or both.", zh: "各引擎如何作答：已存储的知识、网络搜索，还是两者兼用。" }, href: "/user-guide/ai-engines" },
      { title: { en: "Getting Started", zh: "快速入门" }, text: { en: "Roles, the Home page, creating a project and a map of the workspace.", zh: "角色、首页、创建项目，以及工作区导览。" }, href: "/user-guide/getting-started" },
      { title: { en: "Data Collection", zh: "数据收集" }, text: { en: "How prompts become stored AI answers.", zh: "提示词如何变成被保存的 AI 回答。" }, href: "/user-guide/data-collection" },
      { title: { en: "Data Processing", zh: "数据处理" }, text: { en: "How mentions and citations are extracted.", zh: "如何提取提及与引用。" }, href: "/user-guide/data-processing" },
      { title: { en: "Data Analysis", zh: "数据分析" }, text: { en: "Every formula, with worked examples.", zh: "每一个公式，附计算示例。" }, href: "/user-guide/data-analysis" },
      { title: { en: "Using the Workspace", zh: "使用工作区" }, text: { en: "A page-by-page tour of every tab.", zh: "逐页介绍每一个标签页。" }, href: "/user-guide/using-the-workspace" },
      { title: { en: "Reports and Audits", zh: "报告与审计" }, text: { en: "Data downloads, report notes, what each report type contains, and the website audit.", zh: "数据下载、报告备注、各报告类型包含的内容，以及网站审计。" }, href: "/user-guide/reports-and-audits" },
      { title: { en: "Interpreting Results", zh: "解读结果" }, text: { en: "How to read the numbers and what to do next.", zh: "如何读懂数据，以及下一步怎么做。" }, href: "/user-guide/interpreting-results" },
      { title: { en: "Limitations", zh: "局限性" }, text: { en: "What the figures can and cannot show.", zh: "这些数据能说明什么、不能说明什么。" }, href: "/user-guide/limitations" },
      { title: { en: "FAQ", zh: "常见问题" }, text: { en: "Answers to common questions and problems.", zh: "常见问题与故障排查。" }, href: "/user-guide/faq" },
      { title: { en: "Glossary", zh: "术语表" }, text: { en: "Every term, and how it is obtained.", zh: "所有术语及其获取方式。" }, href: "/user-guide/glossary" },
    ] },
    { t: "callout", kind: "tip", text: {
      en: "Use the **中文 / English** switch at the top of any page to change the language of the guide. Your choice is remembered and also applies to the rest of the platform.",
      zh: "使用任意页面顶部的 **中文 / English** 开关即可切换指南语言。您的选择会被记住，并同样适用于平台的其他页面。",
    } },
  ],
};
