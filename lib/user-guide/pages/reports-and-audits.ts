import type { GuidePage } from "../types";

export const reportsAndAudits: GuidePage = {
  slug: "reports-and-audits",
  title: { en: "Reports and Audits", zh: "报告与审计" },
  summary: {
    en: "How data is downloaded, how the shared notes work, how the monthly report is prepared, and how the technical audit scores a company's website for AI readiness.",
    zh: "数据如何下载、共享备注如何使用、月度报告如何编制，以及技术审计如何评估公司网站对 AI 的友好程度。",
  },
  minutes: 10,
  blocks: [
    { t: "p", text: {
      en: "Tracking tells you **how the engines treat the company today**. The audit asks a complementary question: **how well is the company's website prepared to be found, understood and cited by AI engines?** Both appear on the Reports page, together with the tools for taking the data out of the platform. The page has three working parts, arranged from top to bottom: **Data Downloads**, the shared **Report Notes** panel that sits within it, and the **report builder**, which offers five report types. Two types are available now; the rest are marked as coming soon.",
      zh: "追踪告诉您**引擎目前如何对待公司**；审计则提出一个互补的问题：**公司的网站在多大程度上做好了被 AI 引擎发现、理解和引用的准备？**两者都出现在报告页面，该页面同时提供把数据导出平台的工具。页面自上而下分为三个工作部分：**数据下载**、位于其中的共享**报告备注**面板，以及提供五种报告类型的**报告生成器**。目前有两种类型可用，其余标为即将推出。",
    } },

    { t: "h2", id: "data-downloads", text: { en: "Data Downloads", zh: "数据下载" } },
    { t: "p", text: {
      en: "Not every analysis needs to take place inside the platform. The **Data Downloads** section at the top of the Reports page exports the figures behind the Dashboard, Analytics, Citations and Leaderboards pages as Excel workbooks, and exports the collected answers themselves as a separate workbook of raw responses. It is intended for readers who wish to draw charts of their own, combine the results with other data, or write a report outside the platform.",
      zh: "并非所有分析都需要在平台内完成。报告页面顶部的**数据下载**部分，可把仪表板、分析、引用和排行榜背后的数据导出为 Excel 工作簿，并把收集到的回答本身导出为单独的原始回答工作簿。它面向希望自行绘制图表、把结果与其他数据结合，或在平台之外撰写报告的读者。",
    } },

    { t: "h3", text: { en: "Selecting Download Content", zh: "选择下载内容" } },
    { t: "p", text: {
      en: "Three filters decide what is included. **Period** offers the same presets as the other pages, from *Today* to *Last 90 Days*, together with *All Time* and *Custom* dates, and begins on *Last 7 Days*. **Categories** lists each of the company's categories, all of them selected at first; *Overall* is not a separate choice, because it is the combination of the categories. **Engines** lists the eight AI answer engines, and only ChatGPT is selected at first. A download needs a valid date range, at least one category and at least one engine.",
      zh: "三项筛选条件决定包含哪些内容。**周期**提供与其他页面相同的预设，从*今天*到*最近 90 天*，另有*全部时间*和*自定义*日期，初始为*最近 7 天*。**类别**列出公司的每个类别，起初全部选中；*总体*不是单独的选项，因为它是各类别的合并。**AI 引擎**列出八个 AI 回答引擎，起初仅选中 ChatGPT。下载需要有效的日期范围、至少一个类别和至少一个引擎。",
    } },

    { t: "h3", text: { en: "The Four Excel Files", zh: "四个 Excel 文件" } },
    { t: "table", head: [{ en: "File", zh: "文件" }, { en: "What It Contains", zh: "内容" }, { en: "Worth Knowing", zh: "注意事项" }], rows: [
      [{ en: "Dashboard", zh: "仪表板" }, { en: "The rank cards, the daily trends and the most-cited company pages.", zh: "排名卡片、每日趋势和被引用最多的公司页面。" }, { en: "It always combines all engines, so the engine selection does not change it.", zh: "它始终合并所有引擎，因此引擎的选择不会改变它。" }],
      [{ en: "Analytics", zh: "分析" }, { en: "Mean visibility, share of voice and average position, day by day.", zh: "按天给出的平均可见度、声量份额和平均位置。" }, { en: "Follows the selected categories and engines.", zh: "遵循所选的类别和引擎。" }],
      [{ en: "Citations", zh: "引用" }, { en: "The company's cited pages and all cited pages.", zh: "公司被引用的页面，以及全部被引用的页面。" }, { en: "Follows the selected categories and engines.", zh: "遵循所选的类别和引擎。" }],
      [{ en: "Leaderboards", zh: "排行榜" }, { en: "The overall table, plus one sheet for each selected category, with the change from the previous period of the same length.", zh: "总体排名表，以及每个所选类别各一张工作表，并附与上一个等长周期相比的变化。" }, { en: "Uses the same direct competitors as the Leaderboards page.", zh: "使用与排行榜页面相同的直接竞争对手。" }],
    ] },
    { t: "p", text: {
      en: "Tick one or more files. A single file downloads as an Excel workbook; two or more arrive together in one zip folder. The workbooks are produced by the same queries and rules as the pages themselves, so a figure in a workbook agrees with the figure on the page whenever the same filters are chosen.",
      zh: "勾选一个或多个文件。单个文件下载为一个 Excel 工作簿；两个或更多文件会打包在一个 zip 文件夹中。这些工作簿使用与页面本身相同的查询和规则生成，因此只要选择相同的筛选条件，工作簿中的数字就与页面上的数字一致。",
    } },

    { t: "h3", text: { en: "Raw Responses", zh: "原始回答" } },
    { t: "p", text: {
      en: "The **Download Raw Responses** button exports every collected answer for the chosen period, categories and engines, together with its prompt, category, engine and cited sources. It is the most direct record of what the engines said, and the right starting point when a figure needs to be checked or analysed afresh. A long period contains many answers, so a progress message shows how many have been read; keep the page open until the download begins.",
      zh: "**下载原始回答**按钮会导出所选周期、类别和引擎下收集到的每一条回答，并附上对应的提示词、类别、引擎和引用来源。它是引擎回答内容最直接的记录，当某个数字需要核对或重新分析时，这是最合适的起点。较长的周期包含大量回答，因此页面会显示已读取的数量；请在下载开始之前保持页面打开。",
    } },
    { t: "callout", kind: "tip", text: {
      en: "To check a workbook against the screen, choose the same period, categories and engines on the relevant page and in Data Downloads, then compare the two.",
      zh: "若要核对工作簿与屏幕上的数据，请在相应页面和数据下载中选择相同的周期、类别和引擎，然后对比两者。",
    } },

    { t: "h2", id: "report-notes", text: { en: "Report Notes", zh: "报告备注" } },
    { t: "p", text: {
      en: "Beside the raw-response button is a panel called **Report Notes**, labelled *Shared*. It is a short running conversation attached to the project, and everyone who can open the project sees the same notes. It is meant for the small coordination that surrounds a report: which month to cover, who is writing which section, what still needs checking.",
      zh: "原始回答按钮旁边是名为**报告备注**的面板，标有*共享*。它是附属于项目的一段简短的持续对话，所有能打开该项目的人看到的都是同样的备注。它用于处理围绕报告的零散协调事项：报告覆盖哪个月、谁负责哪一部分、还有什么需要核对。",
    } },
    { t: "ul", items: [
      { en: "**Writing.** Type in the box at the bottom and press send. Every member of the project can read and add notes.", zh: "**撰写。** 在底部的输入框中输入并点击发送。项目的每位成员都可以阅读和添加备注。" },
      { en: "**Editing and Deleting.** You may edit or delete your own notes. A Superadmin may delete any note.", zh: "**编辑与删除。** 您可以编辑或删除自己的备注。超级管理员可以删除任何备注。" },
      { en: "**Lifetime.** A note disappears automatically after **seven days**. Notes are therefore a working surface rather than a permanent record; anything that must be kept belongs in the report itself.", zh: "**保留时间。** 备注在**七天**后自动消失。因此备注是工作用的临时空间，而不是永久记录；需要保留的内容应写进报告本身。" },
      { en: "**Translation.** Each note offers a translate link. A note that contains Chinese characters is translated into English, and any other note into Chinese. The original is kept, and the translation can be hidden again. The translation is automatic, so treat it as an aid to reading.", zh: "**翻译。** 每条备注都有翻译链接。含有中文字符的备注会被翻译成英文，其他备注则翻译成中文。原文会保留，译文也可以再次隐藏。翻译是自动完成的，请把它当作阅读的辅助。" },
      { en: "**Refresh and Expand.** The refresh button loads notes that colleagues have added since the page was opened, and the expand button opens the panel in a larger window.", zh: "**刷新与展开。** 刷新按钮会载入同事在页面打开之后添加的备注，展开按钮会在更大的窗口中打开该面板。" },
    ] },

    { t: "h2", id: "report-builder", text: { en: "The Report Builder", zh: "报告生成器" } },
    { t: "p", text: {
      en: "Below Data Downloads, the report builder produces a finished document. Choose one of the five report types, confirm that its template is ready, and generate the report.",
      zh: "在数据下载下方，报告生成器用于制作成品文档。选择五种报告类型之一，确认其模板已就绪，然后生成报告。",
    } },
    { t: "table", head: [{ en: "Report", zh: "报告" }, { en: "Status", zh: "状态" }, { en: "Contents", zh: "内容" }], rows: [
      [{ en: "Monthly Report", zh: "月度报告" }, { en: "Available", zh: "可用" }, { en: "AI visibility progress, citations, competitor benchmarking and plans for the next month.", zh: "AI 可见度进展、引用情况、竞争对手对标，以及下月计划。" }],
      [{ en: "Technical Audit Report", zh: "技术审计报告" }, { en: "Available", zh: "可用" }, { en: "Findings from the technical SEO, GEO and website audit.", zh: "技术 SEO、GEO 和网站审计的发现。" }],
      [{ en: "Simple, Introductory, Competitor Comparison", zh: "简明报告、入门报告、竞争对手对比报告" }, { en: "Coming Soon", zh: "即将推出" }, { en: "Shown on the page but not yet generated.", zh: "页面上可见，但尚不能生成。" }],
    ] },
    { t: "h3", text: { en: "Templates", zh: "模板" } },
    { t: "p", text: {
      en: "Four of the report types are filled into a **PowerPoint Template** kept in the platform's storage, so that an exported presentation keeps the design, images and formatting of the template; the monthly report uses the standard 10-slide template. A panel beneath the report types names the template of the selected type and shows whether it is *Template Ready* or *No Template*. When a template is ready, anyone can download it. When it is missing, an Admin or Superadmin can upload one as a `.pptx` file, and can later replace it with an updated version. The Technical Audit Report is the exception: it uses the platform's own layout and needs no template file.",
      zh: "四种报告类型会被填入保存在平台存储中的 **PowerPoint 模板**，因此导出的演示文稿会保留模板的设计、图片和格式；月度报告使用标准的 10 张幻灯片模板。报告类型下方的面板会列出所选类型的模板，并显示其状态是*模板已就绪*还是*暂无模板*。模板就绪时，任何人都可以下载；缺失时，管理员或超级管理员可以上传 `.pptx` 文件，之后也可以用更新的版本替换。技术审计报告是例外：它使用平台自带的版式，不需要模板文件。",
    } },

    { t: "h2", id: "monthly", text: { en: "The Monthly Report", zh: "月度报告" } },
    { t: "p", text: {
      en: "The monthly report is assembled from the project's own tracking results for the reporting month and is designed to be completed by a person before it is shared. The figures (scores, ranks, citations and competitor comparison) are filled in from the stored data; the commentary sections, such as what was done, what the focus will be next and the planned actions by week, are written by you.",
      zh: "月度报告由项目在报告月份的追踪结果汇编而成，设计上需要有人在分享之前补充完成。数据部分（得分、排名、引用和竞争对手对比）由已存数据自动填入；评述部分，如已完成的工作、下一阶段的重点和按周安排的行动，则由您撰写。",
    } },
    { t: "p", text: {
      en: "**Choosing the Month.** The reporting month starts on the current month and can be changed to any earlier month back to October 2026, the first month the platform tracks. A month that is still in progress is reported through today. The report's period begins on the first day of that month on which the company has an overall result, and the page shows the exact dates it will use. If the month holds no tracking data, the platform says so instead of producing an empty report.",
      zh: "**选择月份。** 报告月份默认为当前月份，可改为更早的任何月份，最早到 2026 年 10 月，即平台开始追踪的第一个月。尚未结束的月份会统计到今天为止。报告周期从该月中公司有总体结果的第一天开始，页面会显示实际使用的日期。如果该月没有追踪数据，平台会如实提示，而不会生成一份空报告。",
    } },
    { t: "p", text: {
      en: "Select **Generate Monthly Report** to load the data into an editor of ten sections, one for each slide of the template. Some sections fill themselves in; others wait for your writing.",
      zh: "点击**生成月度报告**，把数据载入一个包含十个部分的编辑器，每个部分对应模板中的一张幻灯片。有些部分会自动填写，有些则等待您来撰写。",
    } },
    { t: "table", head: [{ en: "Slide", zh: "幻灯片" }, { en: "Filled in by", zh: "填写方式" }], rows: [
      [{ en: "1. Cover", zh: "1. 封面" }, { en: "Automatic: the editor's name, the report date, the project label and the company name.", zh: "自动：编辑者姓名、报告日期、项目标签和公司名称。" }],
      [{ en: "2. Executive Summary", zh: "2. 执行摘要" }, { en: "The key figures are automatic; the improvements made and the next focus are written by you.", zh: "关键数据自动填入；已完成的改进和下一阶段的重点由您撰写。" }],
      [{ en: "3. Overall Visibility Score Progression", zh: "3. 整体可见度得分进展" }, { en: "Automatic: the trend, the latest overall score and the score of each category.", zh: "自动：趋势、最新总体得分和各类别得分。" }],
      [{ en: "4. Comparison with Competitors", zh: "4. 与竞争对手的对比" }, { en: "The scores are automatic; details such as each competitor's knowledge assets and external presence (news, directories, websites, social media) are entered by you.", zh: "得分自动填入；各竞争对手的知识资产和外部存在情况（新闻、目录、网站、社交媒体）等细节由您录入。" }],
      [{ en: "5. Citation Summary", zh: "5. 引用摘要" }, { en: "Automatic: citations by category, limited to the company's registered websites; up to seven of the most-cited company pages are shown.", zh: "自动：按类别统计的引用，仅限公司登记的网站；最多显示七个被引用最多的公司页面。" }],
      [{ en: "6. What Have Been Done", zh: "6. 已完成的工作" }, { en: "Written by you, under the five working areas.", zh: "由您按五个工作领域撰写。" }],
      [{ en: "7. What Needs To Be Done", zh: "7. 待完成的工作" }, { en: "Written by you: six initiatives, each with an area, a title and a description.", zh: "由您撰写：六项举措，每项包含领域、标题和说明。" }],
      [{ en: "8. Recommended Action Plans", zh: "8. 建议行动计划" }, { en: "Written by you: the actions for Weeks 1 to 4 and for the ongoing work.", zh: "由您撰写：第 1 至第 4 周以及持续性工作的行动。" }],
      [{ en: "9. Targets", zh: "9. 目标" }, { en: "Entered by you: a target visibility score (%) for the overall result and for each category.", zh: "由您录入：总体结果和各类别的目标可见度得分（%）。" }],
      [{ en: "10. Thank You", zh: "10. 致谢" }, { en: "Nothing to enter.", zh: "无需填写。" }],
    ] },
    { t: "p", text: {
      en: "The action plan is organised under five working areas: website content and structure, knowledge assets and resources, branding and authority, community engagement, and monitoring and research. Where the project has an explanatory note about the figures for the period, it is shown above the editor and printed on slide 3, so that readers do not misread the trend.",
      zh: "行动计划按五个工作领域组织：网站内容与结构、知识资产与资源、品牌与权威、社区互动，以及监测与研究。如果项目有关于该周期数据的说明，它会显示在编辑器上方并印在第 3 张幻灯片上，以免读者误读趋势。",
    } },
    { t: "p", text: {
      en: "The editor also offers a **PowerPoint Preview**. After editing, choose *Refresh PowerPoint Preview* to see the real file in Microsoft Office for the web, or *Open Preview* to open it in a tab of its own. *Export PowerPoint* downloads the presentation. To obtain a PDF, open the PowerPoint file and use its Print command to save as PDF. The preview and the export need the monthly template to be ready. *Save Draft* stores your work, and *Close Draft* leaves the editor.",
      zh: "编辑器还提供 **PowerPoint 预览**。编辑后，点击*刷新 PowerPoint 预览*即可在 Microsoft Office 网页版中查看真实文件，或点击*打开预览*在单独的标签页中打开。*导出 PowerPoint* 会下载该演示文稿。如需 PDF，请打开 PowerPoint 文件，用其打印功能另存为 PDF。预览和导出都要求月度模板已就绪。*保存草稿*会保存您的工作，*关闭草稿*则退出编辑器。",
    } },

    { t: "h2", id: "audit", text: { en: "The Technical Audit", zh: "技术审计" } },
    { t: "p", text: {
      en: "**Creating an Audit.** Select the Technical Audit Report type, choose a period (*Last 7 Days*, *Last 30 Days*, *Last 90 Days* or custom dates), note the tracking location shown beside it, and select *Generate Report*. Only users with editing rights can start an audit; everyone who can open the project can read the finished ones. The new report appears in the list of saved reports with a status (*Queued*, *Generating*, *Ready* or *Failed*) and, once it is ready, three score chips for AI visibility, GEO and SEO. *Open* shows the finished report.",
      zh: "**创建审计。** 选择技术审计报告类型，选择周期（*最近 7 天*、*最近 30 天*、*最近 90 天*或自定义日期），留意旁边显示的追踪地区，然后点击*生成报告*。只有拥有编辑权限的用户才能发起审计；所有能打开该项目的人都可以阅读已完成的审计。新报告会出现在已保存报告的列表中，并带有状态（*排队中*、*正在生成*、*已完成*或*失败*），完成后还会显示 AI 可见度、GEO 和 SEO 三个得分标签。点击*打开*即可查看完成的报告。",
    } },
    { t: "p", text: {
      en: "The technical audit combines two sources: a snapshot of the project's AI visibility results, and a **fresh examination of the company's website** and of selected competitors' websites. Generating it usually takes one to two minutes, and you may leave the page while it is prepared. A report that has been stuck for more than ten minutes is marked failed so that a new one can be started.",
      zh: "技术审计结合了两个来源：项目 AI 可见度结果的快照，以及对**公司网站**和所选竞争对手网站的**全新检查**。生成通常需要一到两分钟，期间可以离开页面。如果某份报告卡住超过十分钟，会被标记为失败，以便重新发起。",
    } },
    { t: "p", text: {
      en: "The audit is a related but different instrument from the tracking figures. Tracking measures **outcomes** (what engines say). The audit measures **inputs** (properties of the website that are believed to help engines find and use it). A good audit score does not guarantee good visibility, and the reverse is also true.",
      zh: "审计与追踪数据相关，但属于不同的工具。追踪衡量的是**结果**（引擎说了什么）；审计衡量的是**输入**（据信有助于引擎发现和使用网站的网站特性）。审计得分高并不保证可见度高，反过来也一样。",
    } },

    { t: "h3", text: { en: "The GEO Score", zh: "GEO 得分" } },
    { t: "p", text: {
      en: "The headline **GEO score** (Generative Engine Optimisation) is a weighted mean of six category scores, each from 0 to 100.",
      zh: "核心指标 **GEO 得分**（生成式引擎优化）是六个类别得分的加权平均，每个类别得分为 0 到 100。",
    } },
    { t: "table", head: [{ en: "Category", zh: "类别" }, { en: "Weight", zh: "权重" }, { en: "What It Looks at", zh: "考察内容" }], rows: [
      [{ en: "AI Citability", zh: "AI 可引用性" }, { en: "25", zh: "25" }, { en: "How suitable passages on the site are for being quoted by an engine: self-contained, factual, well-sized.", zh: "网站上的段落有多适合被引擎引用：自成一体、基于事实、篇幅适当。" }],
      [{ en: "Company Authority", zh: "公司权威性" }, { en: "20", zh: "20" }, { en: "Presence on Wikipedia and Wikidata and on LinkedIn, YouTube, X, Facebook and Instagram. Wikipedia 30, Wikidata 20, LinkedIn 10, YouTube 10 and the other three 5 each, scaled from 85 points to 100.", zh: "在维基百科和维基数据，以及 LinkedIn、YouTube、X、Facebook、Instagram 上的存在情况。维基百科 30 分、维基数据 20 分、LinkedIn 10 分、YouTube 10 分，其余三项各 5 分，由 85 分折算为 100 分。" }],
      [{ en: "Content E-E-A-T", zh: "内容 E-E-A-T" }, { en: "20", zh: "20" }, { en: "Experience, expertise, authoritativeness and trustworthiness of the content, assessed by an AI model against the pages crawled.", zh: "内容的经验、专业性、权威性和可信度，由 AI 模型依据所抓取的页面评估。" }],
      [{ en: "Technical GEO", zh: "技术 GEO" }, { en: "15", zh: "15" }, { en: "Whether AI crawlers are allowed in `robots.txt` (40 points), an `llms.txt` file that exists (12) and is valid (8), server-rendered content (20), HTTPS (10) and a sitemap (10).", zh: "`robots.txt` 是否允许 AI 爬虫（40 分）、是否存在 `llms.txt` 文件（12 分）且有效（8 分）、服务端渲染内容（20 分）、HTTPS（10 分）和站点地图（10 分）。" }],
      [{ en: "Schema and Structured Data", zh: "结构化数据", }, { en: "10", zh: "10" }, { en: "Organisation and website markup, links to the company's other profiles, content-type markup, and the absence of invalid blocks.", zh: "组织和网站标记、指向公司其他档案的链接、内容类型标记，以及没有无效数据块。" }],
      [{ en: "Platform Visibility", zh: "平台可见度" }, { en: "10", zh: "10" }, { en: "The platform's own measured AI visibility: the mean visibility score across the tracked engines.", zh: "平台自身测得的 AI 可见度：各被追踪引擎的平均可见度得分。" }],
    ] },
    { t: "figure", id: "geo-weights", caption: {
      en: "The six GEO categories and their weights.",
      zh: "GEO 得分的六个类别及其权重。",
    } },

    { t: "formula", name: { en: "GEO score", zh: "GEO 得分" }, expr: "GEO = Σ (category score × weight) ÷ Σ weight of the categories measured", where: [
      { en: "If a category could not be measured, its weight is **redistributed** among the others instead of counting as zero. If the website itself could not be examined, no GEO score is given.", zh: "如果某个类别无法测量，其权重会**重新分配**给其他类别，而不是按零计算。如果网站本身无法被检查，则不给出 GEO 得分。" },
    ] },
    { t: "p", text: {
      en: "The report also gives an **SEO Health** score, which blends site-wide checks (HTTPS, `robots.txt`, sitemap, canonical tags, mobile viewport and server rendering) with per-page checks. Findings are summarised in plain language, with a list of what to fix first, and the report includes a comparison with the selected competitors.",
      zh: "报告还会给出一个 **SEO 健康度**得分，它把全站检查（HTTPS、`robots.txt`、站点地图、规范标签、移动端视口和服务端渲染）与逐页检查相结合。发现的问题以通俗语言汇总，并列出应优先修复的事项，报告中还包含与所选竞争对手的对比。",
    } },

    { t: "h2", id: "editing", text: { en: "Saved Reports and Sharing", zh: "已保存的报告与分享" } },
    { t: "p", text: {
      en: "Monthly reports are kept as **drafts** in the *Saved Reports* list, from which a draft can be opened again or, by users with editing rights, permanently deleted. Audit reports have a list of their own, with the status and scores described above. Users with editing rights can adjust the wording of a report before sharing it; other users have read-only access. Audit reports can be downloaded as PDFs, and the monthly report as a PowerPoint presentation. Treat the automatically generated commentary as a first draft: it summarises the numbers, but you know the company's priorities.",
      zh: "月度报告以**草稿**形式保存在*已保存的报告*列表中，可以重新打开；拥有编辑权限的用户还可以将其永久删除。审计报告有自己的列表，显示上文所述的状态和得分。拥有编辑权限的用户可以在分享前调整报告的措辞，其他用户只有只读权限。审计报告可下载为 PDF，月度报告可下载为 PowerPoint 演示文稿。请把自动生成的评述视为初稿：它总结了数字，而您更了解公司的优先事项。",
    } },
    { t: "callout", kind: "note", text: {
      en: "The audit is automated. Passage scoring was designed with English text in mind and is not calibrated for Chinese, and some page-type detection relies on English words in addresses. For Chinese-language sites, read the findings as indications rather than precise measurements.",
      zh: "审计是自动化的。段落评分是按英文文本设计的，尚未针对中文校准，部分页面类型的识别也依赖地址中的英文词。对于中文网站，请把审计结果看作参考性的提示，而不是精确的测量。",
    } },
  ],
};
