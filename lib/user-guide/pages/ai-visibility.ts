import type { GuidePage } from "../types";

export const aiVisibility: GuidePage = {
  slug: "ai-visibility",
  title: { en: "AI Visibility, AEO and GEO", zh: "AI 可见度、AEO 与 GEO" },
  summary: {
    en: "Why AI answer engines matter, what AI visibility means, how answer engine optimisation (AEO) and generative engine optimisation (GEO) work, and the framework that connects them to the platform.",
    zh: "为什么 AI 回答引擎很重要、AI 可见度意味着什么、答案引擎优化（AEO）与生成式引擎优化（GEO）如何运作，以及把它们与平台联系起来的框架。",
  },
  minutes: 12,
  blocks: [
    { t: "p", text: {
      en: "The remainder of this guide explains how the platform **measures** AI visibility. This page explains the prior question: **what AI visibility is, why it matters, and how a company can improve it**. It introduces two disciplines, answer engine optimisation (AEO) and generative engine optimisation (GEO), and shows how they fit together with the measurements the platform produces. No technical background is assumed.",
      zh: "本指南的其余部分说明平台如何**衡量** AI 可见度；本页则回答更根本的问题：**AI 可见度是什么、为什么重要，以及公司如何提升它**。本页介绍两门学科，即答案引擎优化（AEO）和生成式引擎优化（GEO），并说明它们如何与平台产生的数据相互配合。阅读本页不需要任何技术背景。",
    } },

    { t: "h2", id: "shift", text: { en: "From a List of Links to a Single Answer", zh: "从链接列表到唯一答案" } },
    { t: "p", text: {
      en: "For about twenty-five years, a person with a question typed it into a search engine and received a ranked list of web pages. The reader chose among them, and the discipline of search engine optimisation (SEO) grew up around one aim: to place a company's page as high in that list as possible.",
      zh: "在大约二十五年里，人们遇到问题时会把它输入搜索引擎，得到一份按排名排列的网页列表，再从中自行挑选。围绕着一个目标，搜索引擎优化（SEO）逐渐发展成型：让公司的网页在这份列表中尽可能靠前。",
    } },
    { t: "p", text: {
      en: "AI answer engines such as ChatGPT, Gemini and Perplexity change the format of the result. Instead of a list, the reader receives **one written answer**, which typically names a small number of companies and lists the pages it relied on. A company that is absent from that answer is, from the reader's point of view, absent from the market. There is no second page of results to scroll to.",
      zh: "ChatGPT、Gemini、Perplexity 等 AI 回答引擎改变了结果的形式。读者得到的不再是列表，而是**一段文字回答**，其中通常只点名少数几家公司，并列出所依据的网页。从读者的角度看，没有出现在这段回答中的公司就等于不在市场中——因为没有第二页结果可供翻阅。",
    } },
    { t: "figure", id: "search-vs-answer", caption: {
      en: "The same question in two formats. Search returns many links for the reader to weigh; an answer engine returns one answer that names only a few companies.",
      zh: "同一个问题的两种呈现形式。搜索返回许多链接供读者权衡；回答引擎则只给出一段点名少数公司的答案。",
    } },
    { t: "callout", kind: "note", text: {
      en: "The change is one of **format and concentration**, not of replacement. Traditional search continues to exist, and a company still needs a website that search engines can read. What is new is that a second, more concentrated route to the customer has appeared beside it.",
      zh: "这一变化体现在**形式与集中度**上，而不是取代。传统搜索依然存在，公司仍然需要搜索引擎能读懂的网站。新的是：在它旁边出现了第二条更为集中的触达客户的途径。",
    } },

    { t: "h2", id: "what-is-ai-visibility", text: { en: "Defining AI Visibility", zh: "什么是 AI 可见度" } },
    { t: "p", text: {
      en: "In this guide, **AI visibility** means the degree to which a company is **found, understood, mentioned and cited** by AI answer engines when people ask questions that matter to the company's business. The four verbs form a ladder, and each level depends on the one beneath it.",
      zh: "在本指南中，**AI 可见度**指在人们提出与公司业务相关的问题时，公司被 AI 回答引擎**发现、理解、提及和引用**的程度。这四个动词构成一道阶梯，每一层都依赖于下一层。",
    } },
    { t: "figure", id: "visibility-ladder", caption: {
      en: "The four levels of AI visibility. The platform directly measures the upper two; the lower two are preconditions that the audit and the response text help you examine.",
      zh: "AI 可见度的四个层次。平台直接衡量上面两层；下面两层是前提条件，可借助审计和回答原文来检查。",
    } },
    { t: "ol", items: [
      { en: "**Found.** An engine cannot use what it cannot reach. If the company's pages are blocked, broken or hidden behind scripts that a crawler cannot run, they will not be read at all.", zh: "**被发现。** 引擎无法使用它够不着的内容。如果公司的网页被屏蔽、损坏，或藏在爬虫无法运行的脚本之后，就根本不会被读取。" },
      { en: "**Understood.** Reading is not the same as understanding. The engine must be able to tell what the company is, what it offers and for whom, and it should say so accurately. Vague or contradictory descriptions produce vague or wrong answers.", zh: "**被理解。** 读到并不等于读懂。引擎必须能够判断公司是什么、提供什么、面向谁，并且描述准确。含糊或相互矛盾的表述会带来含糊或错误的回答。" },
      { en: "**Mentioned.** The company is named in the text of the answer. This is the level at which the [Visibility Score](/user-guide/glossary#visibility-score), [Share of Voice](/user-guide/glossary#share-of-voice) and [Average Position](/user-guide/glossary#average-position) are calculated.", zh: "**被提及。** 公司在回答文本中被点名。[可见度得分](/user-guide/glossary#visibility-score)、[声量份额](/user-guide/glossary#share-of-voice)和[平均位置](/user-guide/glossary#average-position)都是在这一层计算的。" },
      { en: "**Cited.** The company's own pages are listed among the sources of the answer. A citation is the strongest signal, because it shows that the engine relied on the company's material and gives the reader a path to it. See [Data Processing](/user-guide/data-processing).", zh: "**被引用。** 公司自己的网页被列为答案的来源之一。引用是最强的信号，因为它表明引擎依据了公司的材料，并给读者提供了一条通往该材料的路径。参见[数据处理](/user-guide/data-processing)。" },
    ] },
    { t: "p", text: {
      en: "Two observations follow. First, **being mentioned and being cited are different achievements**: a company may be named from the engine's general knowledge without any of its pages being used, or its pages may be used as sources while a competitor is named in the text. The platform therefore reports both. Second, the lower levels are not directly counted, which is why the platform pairs tracking with a [Technical Audit](/user-guide/reports-and-audits#audit) of the website.",
      zh: "由此可得出两点观察。第一，**被提及与被引用是两种不同的成就**：公司可能凭引擎的一般知识被点名，却没有任何网页被使用；也可能网页被用作来源，而文本中点名的却是竞争对手。因此平台对两者都进行报告。第二，下面两层并不被直接计数，所以平台把追踪与网站的[技术审计](/user-guide/reports-and-audits#audit)结合起来使用。",
    } },

    { t: "h2", id: "how-engines-answer", text: { en: "How an Answer Engine Constructs an Answer", zh: "回答引擎如何生成答案" } },
    { t: "p", text: {
      en: "Optimisation is easier to reason about once the mechanism is understood. Most answer engines draw on **two sources of knowledge**. The first is what the underlying language model absorbed during training, which is broad but fixed at a point in time and prone to gaps and out-of-date facts. The second is **live web search**: when a question calls for current or specific information, the engine looks for pages, reads them and builds its answer partly from what it finds. The platform runs its questions with web search switched on wherever an engine supports it; see [Data Collection](/user-guide/data-collection) and [Understanding the AI Engines](/user-guide/ai-engines).",
      zh: "理解了机制，优化就更容易推理。大多数回答引擎依靠**两种知识来源**。其一是底层语言模型在训练期间吸收的内容，范围广，但停留在某个时间点，容易有空白或过时的事实。其二是**实时网络搜索**：当问题需要最新或具体的信息时，引擎会查找网页、阅读它们，并部分依据所找到的内容生成答案。平台正是出于这一原因，在引擎支持的情况下开启网络搜索来运行问题，参见[数据收集](/user-guide/data-collection)和[了解 AI 引擎](/user-guide/ai-engines)。",
    } },
    { t: "figure", id: "answer-anatomy", caption: {
      en: "A simplified view of how an answer is produced. A company can influence both inputs: what the engine has learned about it over time, and what it finds on the web at the moment of the question.",
      zh: "答案生成过程的简化示意。公司可以影响两个输入：引擎长期以来对它所学到的内容，以及提问当下在网上找到的内容。",
    } },
    { t: "p", text: {
      en: "This explains why the work has two time horizons. What the engine finds **in the moment** can change quickly: a corrected page or a newly published guide may be picked up soon. What it has **learned in training** changes slowly and outside anyone's control, though a company that is consistently and credibly described across the web is more likely to be learned well. Because the answers are generated, the same question may also receive different answers on different occasions; this is why the platform collects repeated responses and pools them. See [Limitations](/user-guide/limitations).",
      zh: "这解释了为什么这项工作有两种时间尺度。引擎**当下**找到的内容可以很快变化：更正后的网页或新发布的指南可能很快就会被采用。它在**训练中学到**的内容变化缓慢，也不受任何人控制，不过，在全网被一致且可信地描述的公司更有可能被学得准确。由于答案是生成的，同一个问题在不同时间也可能得到不同的回答，这正是平台收集重复回答并汇总计算的原因。参见[局限性](/user-guide/limitations)。",
    } },

    { t: "h2", id: "aeo", text: { en: "Answer Engine Optimisation (AEO)", zh: "答案引擎优化（AEO）" } },
    { t: "p", text: {
      en: "**Answer engine optimisation** is the practice of making a company's information **clear and useful enough that an answer engine can pick it up** when a person asks a question. Its guiding image is the single answer: the aim is to be the material from which the answer is made.",
      zh: "**答案引擎优化**是指让公司的信息**足够清晰、有用，使回答引擎在用户提问时能够选取**的实践。它的核心意象是那唯一的答案：目标是成为构成答案的材料。",
    } },
    { t: "p", text: {
      en: "The questions that matter are the ones real customers ask, and they fall into recognisable families: *discovery* questions (\"who offers this service?\"), *comparison* questions (\"how does A differ from B?\") and *decision* questions (\"which should I choose?\"). These are the same families from which the platform's tracking prompts are written. The practical principles of AEO follow from the mechanism described above:",
      zh: "真正重要的是真实客户提出的问题，它们可以归为几类：*发现类*问题（“谁提供这项服务？”）、*对比类*问题（“A 和 B 有何不同？”）以及*决策类*问题（“我该选哪个？”）。平台的追踪提示词正是按这几类撰写的。AEO 的实践原则来自上文所述的机制：",
    } },
    { t: "ul", items: [
      { en: "**Answer the question directly.** Put a short, self-contained answer near the top of the page, and expand afterwards. An engine can lift a clear answer; it struggles to extract one from a long introduction.", zh: "**直接回答问题。** 在页面靠前的位置给出简短、自成一体的答案，之后再展开。引擎能够直接采用清晰的答案，却很难从冗长的开场白中提炼出答案。" },
      { en: "**Write for the questions people actually ask.** Headings phrased as questions, frequently-asked-question sections and plain definitions mirror how people speak to an engine.", zh: "**为人们真正提出的问题而写。** 以问句形式书写的标题、常见问题板块和平实的定义，与人们向引擎提问的方式相吻合。" },
      { en: "**Make each page about one thing.** A page with a clear subject is easier to match to a question than a page that tries to cover everything.", zh: "**让每个页面只讲一件事。** 主题明确的页面比试图涵盖一切的页面更容易与问题匹配。" },
      { en: "**Keep the facts consistent.** Names, services, locations and figures should read identically wherever they appear, so that the engine does not have to choose between contradictory versions.", zh: "**保持事实一致。** 名称、服务、地点和数字在各处出现时应当完全一致，这样引擎就不必在相互矛盾的版本之间做选择。" },
    ] },

    { t: "h2", id: "geo", text: { en: "Generative Engine Optimisation (GEO)", zh: "生成式引擎优化（GEO）" } },
    { t: "p", text: {
      en: "**Generative engine optimisation** is the practice of improving the **content, evidence and signals** that help a generative AI system **understand and cite** a company. Where AEO asks whether the engine can find an answer, GEO asks whether the engine has reason to **trust** the company enough to name it and to rely on its pages.",
      zh: "**生成式引擎优化**是指改进**内容、证据和信号**，帮助生成式 AI 系统**理解并引用**公司的实践。AEO 关心的是引擎能否找到答案，GEO 关心的则是引擎是否有理由足够**信任**这家公司，从而点名它并依据它的网页。",
    } },
    { t: "p", text: {
      en: "Trust is built from evidence rather than assertion. A generative engine weighs how well a claim is supported and how widely the company is corroborated by independent sources. The platform's audit turns this into six measurable categories, which together form the [GEO Score](/user-guide/reports-and-audits#audit):",
      zh: "信任来自证据，而不是自我宣称。生成式引擎会权衡一项说法有多少依据，以及公司在多大范围内得到独立来源的印证。平台的审计把这一点转化为六个可衡量的类别，合起来构成 [GEO 得分](/user-guide/reports-and-audits#audit)：",
    } },
    { t: "table", head: [{ en: "Category", zh: "类别" }, { en: "The Question It Asks", zh: "它所问的问题" }], rows: [
      [{ en: "AI Citability", zh: "AI 可引用性" }, { en: "Is the content written in passages that an engine can quote accurately?", zh: "内容是否以引擎能够准确引用的段落写成？" }],
      [{ en: "Company Authority", zh: "公司权威性" }, { en: "Is the company present on Wikipedia, Wikidata and the major social profiles, beyond its own website?", zh: "公司是否在自身网站之外，也出现在维基百科、维基数据和主要社交平台上？" }],
      [{ en: "Content E-E-A-T", zh: "内容 E-E-A-T" }, { en: "Does the content show experience, expertise, authoritativeness and trustworthiness?", zh: "内容是否体现经验、专业性、权威性和可信度？" }],
      [{ en: "Technical GEO", zh: "技术 GEO" }, { en: "Can AI crawlers reach and read the pages without obstruction?", zh: "爬虫能否顺畅地访问并读取这些网页？" }],
      [{ en: "Structured Data", zh: "结构化数据" }, { en: "Does the site's markup state plainly what the company and its pages are?", zh: "标记是否清楚表明公司及其网页是什么？" }],
      [{ en: "Platform Visibility", zh: "平台可见度" }, { en: "What AI visibility has tracking actually measured for the company?", zh: "追踪实际测得的公司 AI 可见度是多少？" }],
    ] },
    { t: "p", text: {
      en: "In practice, GEO means writing with evidence (figures, named sources, credentials), keeping the company's profiles on directories and other third-party sites accurate and consistent, earning mentions in credible publications, and removing technical obstacles that keep crawlers away.",
      zh: "在实践中，GEO 意味着用证据来写作（数据、署名来源、资质），保持公司在目录及其他第三方网站上的资料准确一致，在可信的出版物中赢得提及，并消除阻碍爬虫的技术障碍。",
    } },

    { t: "h2", id: "relationship", text: { en: "The Relationship Between SEO, AEO and GEO", zh: "SEO、AEO 与 GEO 的关系" } },
    { t: "p", text: {
      en: "The three disciplines are neighbours rather than rivals. They share a foundation, which is clear, credible and well-structured content on a site that can be read, and differ mainly in what they are trying to achieve and how success is judged.",
      zh: "这三门学科是邻居而不是对手。它们有共同的基础，即在可被读取的网站上提供清晰、可信且结构良好的内容，主要区别在于各自想要达成什么，以及如何判断成败。",
    } },
    { t: "figure", id: "seo-aeo-geo", caption: {
      en: "SEO, AEO and GEO overlap. Work that improves the shared centre, such as clear and credible content, benefits all three.",
      zh: "SEO、AEO 与 GEO 相互重叠。改善共同核心（如清晰可信的内容）的工作，会使三者同时受益。",
    } },
    { t: "table", head: [{ en: "", zh: "" }, { en: "SEO", zh: "SEO" }, { en: "AEO", zh: "AEO" }, { en: "GEO", zh: "GEO" }], rows: [
      [{ en: "**Result the Reader Sees**", zh: "**读者看到的结果**" }, { en: "A ranked list of links", zh: "按排名排列的链接列表" }, { en: "A direct answer", zh: "一个直接的答案" }, { en: "A generated answer with cited sources", zh: "带有引用来源的生成式答案" }],
      [{ en: "**Main Question**", zh: "**核心问题**" }, { en: "Will my page rank?", zh: "我的网页会排名靠前吗？" }, { en: "Can the engine use my content as the answer?", zh: "引擎能把我的内容用作答案吗？" }, { en: "Does the engine trust and cite me?", zh: "引擎是否信任并引用我？" }],
      [{ en: "**Typical Success Signal**", zh: "**典型的成功信号**" }, { en: "Position and clicks", zh: "排名与点击" }, { en: "Being selected for the answer", zh: "被选入答案" }, { en: "Being mentioned and cited", zh: "被提及与被引用" }],
    ] },
    { t: "p", text: {
      en: "Because the AEO and GEO overlap so heavily, the platform's framework handles them **together**, under one setup stage and five pillars, rather than as two separate programmes. The next section describes it.",
      zh: "由于 AEO 与 GEO 高度重叠，平台的框架把两者**合并处理**，统一采用一个准备阶段和五大支柱，而不是作为两个独立的方案。下一节对此加以说明。",
    } },

    { t: "h2", id: "framework", text: { en: "The AEO and GEO Framework", zh: "AEO 与 GEO 框架" } },
    { t: "p", text: {
      en: "The framework organises the work into a **setup stage** followed by **five pillars**. The pillars run in parallel and support one another: a finding in one pillar reshapes the priorities in the others. The same framework is shown on the Home page, and it is reproduced below.",
      zh: "该框架把工作组织为一个**准备阶段**，加上**五大支柱**。各支柱并行推进、相互支撑：一个支柱中的发现会改变其他支柱的优先事项。首页展示的正是同一框架，在此再次呈现。",
    } },
    { t: "figure", id: "framework-image", caption: {
      en: "The framework infographic: one setup stage, five pillars and the operating principles that govern them.",
      zh: "框架信息图：一个准备阶段、五大支柱，以及约束它们的运营原则。",
    } },
    { t: "h3", text: { en: "Stage 0: A Reliable Starting Point", zh: "阶段 0：可靠的起点" } },
    { t: "p", text: {
      en: "Optimisation built on inaccurate facts, or measured against the wrong questions, is wasted. The setup stage therefore comes first: verify the company profile (official names, services and proof), group the services into categories, write the tracking prompts as real customer questions, and build the list of direct competitors. These are exactly the inputs the platform asks for when a project is created, and together they define the baseline against which every later change is judged. See [Getting Started](/user-guide/getting-started).",
      zh: "建立在不准确事实之上，或对照错误问题来衡量的优化，只是徒劳。因此准备阶段排在最前面：核实公司档案（官方名称、服务和佐证材料），把服务归入类别，把追踪提示词写成真实的客户问题，并建立直接竞争对手的清单。这些正是创建项目时平台所要求的输入，它们共同界定了此后每一项变化所对照的基线。参见[快速入门](/user-guide/getting-started)。",
    } },
    { t: "h3", text: { en: "The Five Pillars", zh: "五大支柱" } },
    { t: "figure", id: "five-pillars", caption: {
      en: "The setup stage and the five pillars, with the part of the platform that supports each one.",
      zh: "准备阶段与五大支柱，以及平台中支持各支柱的部分。",
    } },
    { t: "table", head: [{ en: "Pillar", zh: "支柱" }, { en: "Purpose", zh: "目的" }, { en: "Typical Work", zh: "典型工作" }], rows: [
      [{ en: "**1. Website**", zh: "**1. 网站**" }, { en: "Make the site easy to crawl, understand and cite. The website is the company's main source; if an engine cannot read it, it cannot use it.", zh: "让网站易于抓取、理解和引用。网站是公司的主要信息来源；引擎读不懂，就无法使用。" }, { en: "A technical audit; fixing links, redirects and sitemaps; clear, evidence-backed copy; pages that answer real questions.", zh: "技术审计；修复链接、重定向和站点地图；清晰、有证据支撑的文案；能回答真实问题的页面。" }],
      [{ en: "**2. Knowledge**", zh: "**2. 知识**" }, { en: "Fill gaps with useful resources. People ask more than a service page can answer.", zh: "用有价值的资源填补空白。用户的问题往往超出服务页面所能回答的范围。" }, { en: "Reviewing existing content; finding gaps in customer answers; articles, guides and FAQs linked to service pages.", zh: "梳理现有内容；找出客户答案中的空白；撰写文章、指南和常见问题，并链接到服务页面。" }],
      [{ en: "**3. Branding**", zh: "**3. 品牌**" }, { en: "Strengthen authority across the web. Engines read many sources, not only the company's site.", zh: "在全网强化品牌权威。引擎会参考许多来源，而不只是公司自己的网站。" }, { en: "Mapping profiles and directories; consistent brand details; targeting the sources engines often cite; verified awards and press.", zh: "梳理各类档案和目录；统一品牌信息；锁定引擎常引用的来源；核实奖项和媒体报道。" }],
      [{ en: "**4. Community**", zh: "**4. 社群**" }, { en: "Take part in relevant conversations. Brands are discovered in discussion; this builds awareness, not a guaranteed ranking.", zh: "参与相关的行业对话。品牌在讨论中被发现；这能提升知名度，但不保证排名。" }, { en: "Finding relevant posts and threads; adding genuinely useful comments; turning knowledge into social posts.", zh: "寻找相关的帖子和讨论；发表有价值的真诚评论；把知识内容转化为社交帖子。" }],
      [{ en: "**5. Monitoring**", zh: "**5. 监测**" }, { en: "Measure visibility and guide the next actions. Answers change over time, so tracking shows where the company appears and what to fix.", zh: "衡量可见度，指导下一步行动。答案会随时间变化，追踪能显示公司在哪里出现、接下来该改进什么。" }, { en: "Daily tracking; spotting trends, drops and anomalies; turning findings into action plans; reporting mentions, ranks and citations.", zh: "每日追踪；发现趋势、下滑和异常；把发现转化为行动计划；汇报提及、排名和引用。" }],
    ] },
    { t: "p", text: {
      en: "The platform is chiefly the instrument for the fifth pillar, **Monitoring**, and it supports the first through the technical audit. The other pillars are carried out by people outside the platform, guided by what monitoring reveals. This is the link between the numbers in this guide and the actions that change them. The monthly report's action plan is organised under the same five working areas; see [Reports and Audits](/user-guide/reports-and-audits#monthly).",
      zh: "平台主要是第五个支柱**监测**的工具，并通过技术审计支持第一个支柱。其余支柱由人在平台之外实施，并以监测所揭示的结果为指引。这便是本指南中的数字与改变这些数字的行动之间的纽带。月度报告的行动计划也按同样的五个工作领域组织，参见[报告与审计](/user-guide/reports-and-audits#monthly)。",
    } },

    { t: "h2", id: "cycle", text: { en: "The Measurement and Improvement Cycle", zh: "衡量与改进：循环" } },
    { t: "p", text: {
      en: "Optimisation is not a project with an end date; it is a cycle. The platform supports the cycle at every stage, and the habit of completing it is what separates deliberate improvement from guesswork.",
      zh: "优化不是有终点的项目，而是一个循环。平台在循环的每个阶段都提供支持，而养成走完整个循环的习惯，正是有意识的改进与凭空猜测之间的分界。",
    } },
    { t: "figure", id: "improvement-cycle", caption: {
      en: "The improvement cycle. The comparison in the last step is only fair if the period, categories and engines match those of the first.",
      zh: "改进循环。只有最后一步所用的周期、类别和引擎与第一步一致，对比才是公平的。",
    } },
    { t: "ol", items: [
      { en: "**Measure** the current position: run tracking and read the [Dashboard](/user-guide/using-the-workspace#dashboard).", zh: "**衡量**当前位置：运行追踪并查看[仪表板](/user-guide/using-the-workspace#dashboard)。" },
      { en: "**Diagnose** the cause. A low visibility score with few citations points to content and authority; good citations with weak mentions point to how the pages are written; a weak category points to a gap in that category's content. [Interpreting Results](/user-guide/interpreting-results) walks through these readings.", zh: "**诊断**原因。可见度得分低且引用少，说明问题在内容与权威性；引用良好但提及偏弱，说明问题在网页的写法；某个类别偏弱，则说明该类别的内容存在空白。[解读结果](/user-guide/interpreting-results)逐一说明了这些判断。" },
      { en: "**Act** on the pillar that the diagnosis points to.", zh: "**行动**：针对诊断所指向的支柱采取措施。" },
      { en: "**Re-measure** after a sensible interval and compare like with like.", zh: "**再衡量**：间隔合理时间后，用同等条件进行对比。" },
    ] },

    { t: "h2", id: "expectations", text: { en: "Principles and Realistic Expectations", zh: "原则与现实预期" } },
    { t: "p", text: {
      en: "The framework is governed by a short set of operating principles, and they are worth stating because they protect both the company and the credibility of the results.",
      zh: "该框架由一组简明的运营原则约束。这些原则值得明确说出，因为它们既保护公司，也保护结果的可信度。",
    } },
    { t: "ul", items: [
      { en: "**Accuracy first.** Use only verified facts, and flag the rest. An engine that repeats an error spreads it widely.", zh: "**准确优先。** 只使用已核实的事实，其余加以标记。引擎一旦重复某个错误，就会让它广泛传播。" },
      { en: "**Useful over promotional.** Answer real questions rather than advertise. Engines favour material that helps the reader.", zh: "**有用胜于推销。** 回答真实的问题，而不是做广告。引擎更青睐对读者有帮助的材料。" },
      { en: "**Evidence over claims.** Back every statistic and credential with proof.", zh: "**证据胜于说辞。** 每一项数据和资质都要有证明支撑。" },
      { en: "**Consistency everywhere.** The same facts on every channel.", zh: "**处处一致。** 各渠道呈现同样的事实。" },
      { en: "**Measure and improve.** Monitoring is a feedback loop, not a final step.", zh: "**衡量并改进。** 监测是反馈闭环，而不是最后一步。" },
      { en: "**No guarantees.** The work improves the odds of being found, mentioned and cited; it cannot promise a particular answer.", zh: "**不作保证。** 这项工作提高被发现、被提及和被引用的机会，但无法保证某个具体的答案。" },
    ] },
    { t: "callout", kind: "warning", title: { en: "Why no one can promise a result", zh: "为何没有人能承诺结果" }, text: {
      en: "AI answers are generated, vary between runs and are shaped by systems that the company does not control and that their providers update without notice. A change made today may take weeks to appear, and a figure may move for reasons unrelated to any action taken. Treat movement as evidence to be examined over a sufficiently long period, not as proof of cause. See [Limitations](/user-guide/limitations).",
      zh: "AI 回答是生成出来的，每次运行都有差异，并受公司无法控制、且服务商会不经通知更新的系统所影响。今天所做的改动可能需要数周才会显现，而数字的变动也可能与任何已采取的行动无关。请把变动视为需要在足够长的时期内检验的证据，而不是因果的证明。参见[局限性](/user-guide/limitations)。",
    } },

    { t: "h2", id: "misconceptions", text: { en: "Common Misconceptions", zh: "常见误解" } },
    { t: "faq", items: [
      { q: { en: "Is AEO or GEO a replacement for SEO?", zh: "AEO 或 GEO 是 SEO 的替代品吗？" },
        a: { en: "No. They overlap with SEO and share its foundation of readable, credible content. A site that engines cannot read serves neither traditional search nor answer engines.", zh: "不是。它们与 SEO 相互重叠，共享可读取、可信内容这一基础。引擎读不了的网站，既无法服务传统搜索，也无法服务回答引擎。" } },
      { q: { en: "If my company is mentioned, is the job done?", zh: "公司被提及了，就大功告成了吗？" },
        a: { en: "Not necessarily. A mention shows that the engine knows the company; a citation shows that it relied on the company's pages. Position matters too: being named first is not the same as being named last. The platform reports all of these separately.", zh: "不一定。提及说明引擎知道这家公司，引用说明引擎依据了公司的网页。位置也很重要：排在第一位被点名和排在最后被点名并不相同。平台对这些指标分别进行报告。" } },
      { q: { en: "Can a company pay to appear in AI answers?", zh: "公司可以付费出现在 AI 回答中吗？" },
        a: { en: "The platform measures organic presence: what the engines say when asked, without payment. The framework's principles (accurate facts, useful content, evidence) are the legitimate route to improving it.", zh: "平台衡量的是自然呈现，即引擎在被提问时的回答，不涉及付费。框架的各项原则（准确的事实、有用的内容、证据）才是改善它的正当途径。" } },
      { q: { en: "How quickly will changes show up?", zh: "改动多久会显现？" },
        a: { en: "It varies. Changes that engines find through live search can appear within days or weeks; changes that depend on what a model has learned can take much longer. Compare periods of equal length, and prefer trends to single days.", zh: "因情况而异。引擎通过实时搜索发现的改动，可能在数天或数周内显现；依赖模型所学内容的改动则可能需要长得多的时间。请对比等长的周期，并以趋势而非单日为准。" } },
      { q: { en: "Does every engine behave the same way?", zh: "所有引擎的表现都一样吗？" },
        a: { en: "No. Engines differ in the sources they consult and in how they phrase answers, so the same company can be prominent in one and absent in another. This is why the platform lets you choose engines and compare them. See [Interpreting Results](/user-guide/interpreting-results).", zh: "不一样。各引擎参考的来源和措辞方式各不相同，因此同一家公司可能在某个引擎中很突出，在另一个中却不见踪影。这正是平台允许您选择并对比引擎的原因。参见[解读结果](/user-guide/interpreting-results)。" } },
    ] },
    { t: "h2", id: "lifewood-service", text: { en: "Learn More About Lifewood's AEO and GEO Service", zh: "了解 Lifewood 的 AEO 与 GEO 服务" } },
    { t: "p", text: {
      en: "The platform measures AI visibility; improving it is the work of the framework described above. Lifewood offers this work as a managed service, and its website sets out how the service is delivered. The page is the natural next step for readers who want to move from *understanding* the figures to *acting* on them.",
      zh: "平台负责衡量 AI 可见度，而改进它则是上述框架所描述的工作。Lifewood 把这项工作作为托管服务提供，其网站详细说明了服务的交付方式。对于希望从*理解*数据进一步走向*采取行动*的读者，这一页是自然的下一步。",
    } },
    { t: "p", text: {
      en: "According to that page, the service treats AEO (whether a brand is named) and GEO (what is said about it) as a single programme with one monthly scorecard. It works on four areas: consistent brand records across the web, clear documentation of where claims come from, pages restructured so that answers are easy to extract, and off-page signals of trust. An engagement typically begins with a baseline audit of current visibility and proceeds to fixes, outside signals and monthly reporting. The page also states plainly that no provider can guarantee a citation, which agrees with the principles in this guide.",
      zh: "据该页面介绍，该服务把 AEO（品牌是否被点名）与 GEO（关于品牌说了什么）作为同一个方案处理，并配有一份月度评分卡。服务围绕四个方面展开：在全网保持品牌记录一致、清晰记载各项说法的出处、重构页面以便答案易于提取，以及建立站外信任信号。合作通常从对当前可见度的基线审计开始，随后进行修正、站外信号建设和月度报告。该页面还明确指出，没有任何服务商能够保证被引用，这与本指南的原则一致。",
    } },
    { t: "callout", kind: "tip", title: { en: "Read the service page", zh: "查看服务页面" }, text: {
      en: "Visit [lifewood.com/aeo](https://lifewood.com/aeo) to see the full description of the AEO and GEO service, how an engagement begins and how to request an audit. Details such as scope, timelines and pricing are set out there and are subject to change, so please rely on that page rather than on this guide.",
      zh: "请访问 [lifewood.com/aeo](https://lifewood.com/aeo)，了解 AEO 与 GEO 服务的完整介绍、合作如何开始，以及如何申请审计。服务范围、时间安排和价格等细节均以该页面为准，并可能变动，请以该页面而非本指南为依据。",
    } },
    { t: "cards", items: [
      { title: { en: "Data Collection", zh: "数据收集" }, text: { en: "Next: how the platform asks the questions and stores the answers.", zh: "下一步：平台如何提出问题并保存回答。" }, href: "/user-guide/data-collection" },
      { title: { en: "Reports and Audits", zh: "报告与审计" }, text: { en: "The audit that examines the website pillar.", zh: "检查网站支柱的审计。" }, href: "/user-guide/reports-and-audits" },
      { title: { en: "Glossary", zh: "术语表" }, text: { en: "AEO, GEO and every other term, defined.", zh: "AEO、GEO 及所有其他术语的定义。" }, href: "/user-guide/glossary" },
    ] },
  ],
};
