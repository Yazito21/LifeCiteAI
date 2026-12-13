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
      en: "Tracking tells you **how the engines treat the company today**. The audit asks a complementary question: **how well is the company's website prepared to be found, understood and cited by AI engines?** Both appear on the Reports page, together with the tools for taking the data out of the platform. The page has three working parts, arranged from top to bottom: **Data Downloads**, the shared **Report Notes** panel that sits within it, and the **report builder**, which offers five report types. Two types are available now (the Monthly Report and the Technical Audit Report); the rest are marked as coming soon. This page explains what each type contains.",
      zh: "追踪告诉您**引擎目前如何对待公司**；审计则提出一个互补的问题：**公司的网站在多大程度上做好了被 AI 引擎发现、理解和引用的准备？**两者都出现在报告页面，该页面同时提供把数据导出平台的工具。页面自上而下分为三个工作部分：**数据下载**、位于其中的共享**报告备注**面板，以及提供五种报告类型的**报告生成器**。目前有两种类型可用（月度报告和技术审计报告），其余标为即将推出。本页会说明每种类型所包含的内容。",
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
      [{ en: "Dashboard", zh: "仪表板" }, { en: "The rank cards, the daily trends and the most-cited company pages.", zh: "排名卡片、每日趋势和被引用最多的公司页面。" }, { en: "Its rank cards follow the selected period and engines, like the Dashboard's Period Average view; the daily trends combine all engines.", zh: "其排名卡片按所选周期和引擎计算，与仪表板的“周期平均”视图一致；每日趋势则合并所有引擎。" }],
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
    { t: "h3", text: { en: "What Each Report Type Contains", zh: "各报告类型包含的内容" } },
    { t: "table", head: [{ en: "Report", zh: "报告" }, { en: "Built From", zh: "数据来源" }, { en: "What It Contains", zh: "包含内容" }, { en: "Format", zh: "格式" }], rows: [
      [{ en: "**Monthly Report**", zh: "**月度报告**" }, { en: "The project's tracking results for the chosen month, plus commentary that you write.", zh: "项目在所选月份的追踪结果，加上由您撰写的评述。" }, { en: "Ten slides: the cover, an executive summary, the overall visibility score progression, a comparison with competitors, a citation summary, what has been done, what needs to be done, recommended action plans, targets and a closing slide. See [The Monthly Report](/user-guide/reports-and-audits#monthly).", zh: "十张幻灯片：封面、执行摘要、整体可见度得分进展、与竞争对手的对比、引用摘要、已完成的工作、待完成的工作、建议行动计划、目标和结束页。参见[月度报告](/user-guide/reports-and-audits#monthly)。" }, { en: "PowerPoint, from the template", zh: "PowerPoint（基于模板）" }],
      [{ en: "**Technical Audit Report**", zh: "**技术审计报告**" }, { en: "The company's own website only. It contains no tracking data.", zh: "仅限公司自己的网站，不含任何追踪数据。" }, { en: "A GEO score with six category scores, prioritised issues, a deep dive into each category, quick wins, a 30-day action plan, an appendix and ready-to-use fixes. See [The Technical Audit Report](/user-guide/reports-and-audits#audit).", zh: "GEO 得分及六个类别得分、按优先级排序的问题、各类别的详细分析、快速见效项、30 天行动计划、附录，以及可直接使用的修复方案。参见[技术审计报告](/user-guide/reports-and-audits#audit)。" }, { en: "On-screen report and PDF", zh: "屏幕上的报告和 PDF" }],
      [{ en: "**Simple Report**", zh: "**简明报告**" }, { en: "Tracking results.", zh: "追踪结果。" }, { en: "A concise summary of AI visibility performance, citations, competitor comparisons and the priorities for the next reporting period.", zh: "对 AI 可见度表现、引用情况、竞争对手对比以及下一报告期重点事项的简明总结。" }, { en: "PowerPoint, from the template (coming soon)", zh: "PowerPoint（基于模板，即将推出）" }],
      [{ en: "**Introductory Report**", zh: "**入门报告**" }, { en: "Tracking results.", zh: "追踪结果。" }, { en: "An introduction to the company's AI visibility baseline.", zh: "对公司 AI 可见度基线的介绍。" }, { en: "PowerPoint, from the template (coming soon)", zh: "PowerPoint（基于模板，即将推出）" }],
      [{ en: "**Competitor Comparison Report**", zh: "**竞争对手对比报告**" }, { en: "Tracking results for the company and its competitors.", zh: "公司及其竞争对手的追踪结果。" }, { en: "A comparison of the company's performance with selected competitors.", zh: "公司与所选竞争对手的表现对比。" }, { en: "PowerPoint, from the template (coming soon)", zh: "PowerPoint（基于模板，即将推出）" }],
    ] },
    { t: "p", text: {
      en: "The Monthly Report and the Technical Audit Report are available now. The other three are listed on the page, marked *Coming Soon*, and cannot yet be generated; the descriptions above are those shown on their cards.",
      zh: "月度报告和技术审计报告现已可用。其余三种已列在页面上并标有*即将推出*，暂时还不能生成；上表中的说明即其卡片上显示的说明。",
    } },
    { t: "h3", text: { en: "Templates", zh: "模板" } },
    { t: "p", text: {
      en: "Four of the report types are filled into a **PowerPoint Template** kept in the platform's storage, so that an exported presentation keeps the design, images and formatting of the template; the monthly report uses the standard 10-slide template. A panel beneath the report types names the template of the selected type and shows whether it is *Template Ready* or *No Template*. When a template is ready, anyone can download it. When it is missing, an Admin or Superadmin can upload one as a `.pptx` file, and can later replace it with an updated version. The Technical Audit Report is the exception: it uses the platform's own layout, needs no template file and is downloaded as a PDF.",
      zh: "四种报告类型会被填入保存在平台存储中的 **PowerPoint 模板**，因此导出的演示文稿会保留模板的设计、图片和格式；月度报告使用标准的 10 张幻灯片模板。报告类型下方的面板会列出所选类型的模板，并显示其状态是*模板已就绪*还是*暂无模板*。模板就绪时，任何人都可以下载；缺失时，管理员或超级管理员可以上传 `.pptx` 文件，之后也可以用更新的版本替换。技术审计报告是例外：它使用平台自带的版式，不需要模板文件，并以 PDF 形式下载。",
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

    { t: "h2", id: "audit", text: { en: "The Technical Audit Report", zh: "技术审计报告" } },
    { t: "p", text: {
      en: "The Technical Audit Report examines **the company's own website** and reports how ready it is to be found, read and cited by AI search. It is a related but different instrument from the tracking figures. Tracking measures **outcomes** (what engines say). The audit measures **inputs** (properties of the website that are believed to help engines find and use it). It therefore contains **no tracking data**, and it does not depend on the period, categories or engines chosen elsewhere on the page. A good audit score does not guarantee good visibility, and the reverse is also true.",
      zh: "技术审计报告检查**公司自己的网站**，并报告它被 AI 搜索发现、读取和引用的就绪程度。它与追踪数据相关，但属于不同的工具。追踪衡量的是**结果**（引擎说了什么）；审计衡量的是**输入**（据信有助于引擎发现和使用网站的网站特性）。因此，它**不包含任何追踪数据**，也不受页面其他位置所选周期、类别或引擎的影响。审计得分高并不保证可见度高，反过来也一样。",
    } },

    { t: "h3", text: { en: "Creating the Report", zh: "创建报告" } },
    { t: "p", text: {
      en: "Select the Technical Audit Report type, choose the **report language** (English or Chinese; it starts as the platform's current language) and select *Generate Report*. Only users with editing rights can start a report; everyone who can open the project can read the finished ones. The platform audits the first website listed for the company that is not a marketplace or social-media profile. Generation usually takes one to two minutes and you may leave the page while it runs. Its progress moves through five steps: crawling the website, running the technical checks, scoring content quality, writing the summary and saving the report. A report that has made no progress for more than ten minutes is marked as failed, and can be started again with *Retry*.",
      zh: "选择技术审计报告类型，选择**报告语言**（英文或中文，初始为平台当前语言），然后点击*生成报告*。只有拥有编辑权限的用户才能发起报告；所有能打开该项目的人都可以阅读已完成的报告。平台会审计为公司列出的第一个既非电商平台、也非社交媒体资料页的网站。生成通常需要一到两分钟，期间可以离开页面。进度依次经过五个步骤：抓取网站、运行技术检查、评估内容质量、撰写摘要和保存报告。超过十分钟没有进展的报告会被标记为失败，可点击*重试*重新发起。",
    } },
    { t: "p", text: {
      en: "Each report appears in the *Saved Reports* list with its creation date, language, GEO score and status (*Queued*, *Generating*, *Ready* or *Failed*). *Open* shows the finished report.",
      zh: "每份报告都会出现在*已保存的报告*列表中，并显示创建日期、语言、GEO 得分和状态（*排队中*、*生成中*、*已完成*或*失败*）。点击*打开*即可查看完成的报告。",
    } },

    { t: "h3", text: { en: "How the Audit Works", zh: "审计的工作方式" } },
    { t: "p", text: {
      en: "The audit visits the homepage, `robots.txt`, `llms.txt`, the sitemap and up to twelve key pages of the website, and measures each with fixed rules. Every issue it reports shows the evidence behind it. One category, content quality, is different: an AI model scores it from the text of up to eight pages. This report uses only information from the website and from public registries.",
      zh: "审计会访问网站首页、`robots.txt`、`llms.txt`、站点地图以及最多十二个重点页面，并用固定规则逐项测量。它报告的每个问题都附有依据。只有内容质量这一类别不同：由 AI 模型根据最多八个页面的文字评分。本报告只使用网站和公开资料库中的信息。",
    } },

    { t: "h3", text: { en: "The GEO Score", zh: "GEO 得分" } },
    { t: "p", text: {
      en: "The headline **GEO score** (Generative Engine Optimisation) is a weighted mean of six category scores, each from 0 to 100. A score of 90 or more is rated *Excellent*, 75 or more *Good*, 60 or more *Fair*, 40 or more *Poor* and anything lower *Critical*.",
      zh: "核心指标 **GEO 得分**（生成式引擎优化）是六个类别得分的加权平均，每个类别得分为 0 到 100。90 分及以上评为*优秀*，75 分及以上为*良好*，60 分及以上为*一般*，40 分及以上为*较差*，更低则为*严重*。",
    } },
    { t: "table", head: [{ en: "Category", zh: "类别" }, { en: "Weight", zh: "权重" }, { en: "What It Looks At", zh: "考察内容" }], rows: [
      [{ en: "AI Citability", zh: "AI 可引用性" }, { en: "25", zh: "25" }, { en: "Passage quotability (60%), whether the key AI crawlers are allowed in `robots.txt` (20%) and `llms.txt` (20%). Passage quotability is how suitable the passages on the site are for being quoted by an engine: self-contained, factual and well-sized.", zh: "段落可引用性（60%）、`robots.txt` 是否允许关键 AI 爬虫（20%）和 `llms.txt`（20%）。段落可引用性指网站上的段落有多适合被引擎引用：自成一体、基于事实、篇幅适当。" }],
      [{ en: "Brand and Entity Authority", zh: "品牌与实体权威" }, { en: "20", zh: "20" }, { en: "Presence on Wikipedia and Wikidata and on LinkedIn, YouTube, X, Facebook and Instagram. Wikipedia 30, Wikidata 20, LinkedIn 10, YouTube 10 and the other three 5 each, scaled from 85 points to 100.", zh: "在维基百科和维基数据，以及 LinkedIn、YouTube、X、Facebook 和 Instagram 上的存在情况。维基百科 30 分、维基数据 20 分、LinkedIn 10 分、YouTube 10 分，其余三个各 5 分，由 85 分换算为 100 分。" }],
      [{ en: "Content Quality (E-E-A-T)", zh: "内容质量（E-E-A-T）" }, { en: "20", zh: "20" }, { en: "Experience, expertise, authoritativeness and trustworthiness, each scored out of 25 by an AI model from the text of up to eight pages, with the evidence for each.", zh: "经验、专业性、权威性和可信度，由 AI 模型根据最多八个页面的文字各评 25 分，并附各项的依据。" }],
      [{ en: "Technical GEO", zh: "技术 GEO" }, { en: "15", zh: "15" }, { en: "Six areas, each scored from 0 to 100 and weighted: crawlability 25, server-side rendering 20, indexability 20, security headers 15, performance 10 and mobile readiness 10. Performance is a static estimate from the page code, not a measured result.", zh: "六个项目，各自评 0 到 100 分并加权：可抓取性 25、服务端渲染 20、可收录性 20、安全响应头 15、性能 10、移动端就绪度 10。性能是根据页面代码得出的静态估计，不是实测结果。" }],
      [{ en: "Structured Data", zh: "结构化数据" }, { en: "10", zh: "10" }, { en: "Organisation markup (35 points), links to the company's other profiles (20), website markup (10), content-type markup such as Article, Product or FAQ (up to 20) and valid blocks (15).", zh: "组织标记（35 分）、指向公司其他资料页的链接（20 分）、网站标记（10 分）、Article、Product 或 FAQ 等内容类型标记（最多 20 分）以及有效的代码块（15 分）。" }],
      [{ en: "Platform Readiness", zh: "平台就绪度" }, { en: "10", zh: "10" }, { en: "How well the website meets the requirements of five AI platforms (ChatGPT Search, Perplexity, Bing Copilot, Google AI Overviews and Gemini). Each platform has five checks worth 20 points each, and the category is the mean of the five platforms.", zh: "网站满足五个 AI 平台（ChatGPT 搜索、Perplexity、Bing Copilot、Google AI 概览和 Gemini）要求的程度。每个平台有五项检查，每项 20 分，该类别为五个平台的平均值。" }],
    ] },
    { t: "figure", id: "geo-weights", caption: {
      en: "The six GEO categories and their weights.",
      zh: "GEO 得分的六个类别及其权重。",
    } },
    { t: "formula", name: { en: "GEO score", zh: "GEO 得分" }, expr: "GEO = Σ (category score × weight) ÷ Σ weight of the categories measured", where: [
      { en: "If a category could not be measured, its weight is **redistributed** among the others instead of counting as zero. If the website itself could not be examined, no GEO score is given.", zh: "如果某个类别无法测量，其权重会**重新分配**给其他类别，而不是按零计算。如果网站本身无法被检查，则不给出 GEO 得分。" },
    ] },

    { t: "h3", text: { en: "What the Report Contains", zh: "报告包含的内容" } },
    { t: "p", text: {
      en: "The finished report opens with a cover showing the website, the date, the number of pages analysed and the overall GEO score, followed by a table of contents and six numbered sections.",
      zh: "完成的报告以封面开头，显示网站、日期、已分析的页面数和 GEO 总分，随后是目录和六个编号章节。",
    } },
    { t: "table", head: [{ en: "Section", zh: "章节" }, { en: "What It Contains", zh: "包含内容" }], rows: [
      [{ en: "**1. Executive Summary**", zh: "**1. 执行摘要**" }, { en: "The GEO score card with its rating and six category bars, a short written summary, and the number of issues at each severity. Beneath it are a score breakdown table (score, weight and weighted contribution for every category), a list of what is already working and, when the project has an earlier report, a progress table (see below).", zh: "带有评级和六个类别得分条的 GEO 得分卡、简短的文字总结，以及各严重程度的问题数量。其下是得分明细表（每个类别的得分、权重和加权贡献）、已经做得好的方面清单，以及在项目已有更早报告时显示的进展表（见下文）。" }],
      [{ en: "**2. Prioritized Issues**", zh: "**2. 按优先级排序的问题**" }, { en: "Every finding, grouped as Critical, High, Medium or Low. Each shows the evidence, how to fix it, the expected impact, the affected pages, the effort (a quick fix, medium effort or a larger project) and, where relevant, who should act (developer, marketing, content or operations).", zh: "所有发现，按严重、高、中、低分组。每项都列出依据、修复方法、预期效果、受影响页面、工作量（快速修复、中等工作量或较大项目），并在相关时注明由谁来处理（开发、市场、内容或运营）。" }],
      [{ en: "**3. Category Deep Dives**", zh: "**3. 分类详解**" }, { en: "One subsection for each of the six categories, with its score. See the table below.", zh: "六个类别各有一个小节，并附其得分。见下表。" }],
      [{ en: "**4. Quick Wins**", zh: "**4. 快速见效项**" }, { en: "The fixes that take little effort and cover the most serious problems first.", zh: "工作量小，并优先解决最严重问题的修复。" }],
      [{ en: "**5. 30-Day Action Plan**", zh: "**5. 30 天行动计划**" }, { en: "The same issues grouped into four weeks: fix what is wrong or unsafe; make the site machine-readable; make content worth quoting; build the brand off-site.", zh: "同样的问题按四周分组：修复错误与安全问题；让网站便于机器读取；让内容值得被引用；建设站外品牌。" }],
      [{ en: "**6. Appendix**", zh: "**6. 附录**" }, { en: "The pages analysed (with status, title, word count and flags such as a missing title or description), the methodology and limitations, and the starter JSON-LD and `llms.txt` drafts.", zh: "已分析的页面（含状态、标题、字数，以及缺少标题或描述等标记）、方法与局限，以及结构化数据（JSON-LD）和 `llms.txt` 的示例草稿。" }],
    ] },
    { t: "table", head: [{ en: "Deep Dive", zh: "详解小节" }, { en: "What It Shows", zh: "显示内容" }], rows: [
      [{ en: "AI Citability", zh: "AI 可引用性" }, { en: "The passage, crawler-access and `llms.txt` results behind the score; the best and the weakest passages found; and suggested rewrites of the weakest ones (see Ready-to-Use Fixes).", zh: "得分背后的段落、爬虫访问和 `llms.txt` 结果；找到的最佳和最薄弱段落；以及对最薄弱段落的改写建议（见可直接使用的修复方案）。" }],
      [{ en: "Brand Authority", zh: "品牌权威" }, { en: "Whether the company has a Wikipedia article and a Wikidata entry, which social profiles its site links to, and links for checking sources that cannot be checked automatically.", zh: "公司是否有维基百科词条和维基数据条目、网站链接了哪些社交媒体资料，以及用于核查无法自动检查来源的链接。" }],
      [{ en: "Content E-E-A-T", zh: "内容 E-E-A-T" }, { en: "The four dimensions (experience, expertise, authoritativeness and trustworthiness), each with its score out of 25 and the evidence found.", zh: "四个维度（经验、专业性、权威性和可信度），各附 25 分制得分和找到的依据。" }],
      [{ en: "Technical GEO", zh: "技术 GEO" }, { en: "The six technical areas with their findings, the access of each AI crawler under `robots.txt` (allowed, blocked or partly restricted), and the state of the sitemap and `llms.txt`.", zh: "六个技术项目及其发现、各 AI 爬虫在 `robots.txt` 下的访问状态（允许、屏蔽或部分限制），以及站点地图和 `llms.txt` 的情况。" }],
      [{ en: "Schema and Structured Data", zh: "结构化数据" }, { en: "The JSON-LD blocks and types found, and a checklist of the markup types the site should have, showing which are present or missing and how much each matters.", zh: "发现的 JSON-LD 代码块和类型，以及网站应具备的标记类型清单，标明哪些已有、哪些缺失，以及各自的重要程度。" }],
      [{ en: "Platform Optimization", zh: "平台优化" }, { en: "The readiness score for each of the five AI platforms and its main gaps.", zh: "五个 AI 平台各自的就绪度得分及其主要缺口。" }],
    ] },

    { t: "h3", text: { en: "Ready-to-Use Fixes", zh: "可直接使用的修复方案" } },
    { t: "p", text: {
      en: "Once the audit is finished, the platform prepares a second set of results in the background, which takes about a minute: **ready-to-use fixes** drafted from the website's own text and details. They are filled into the report when they are ready; if they were not started or failed, a user with editing rights can select *Generate Fixes*. There are four kinds:",
      zh: "审计完成后，平台会在后台准备第二组结果，大约需要一分钟：根据网站自身文字和信息撰写的**可直接使用的修复方案**。准备好后会自动填入报告；如果尚未启动或生成失败，拥有编辑权限的用户可以点击*生成修复方案*。共有四类：",
    } },
    { t: "ul", items: [
      { en: "**Contradictions.** Places where different pages state the same fact differently, such as the year of founding, a count, opening hours or a phone number that differs from the structured data. An engine that sees both versions may quote either or neither.", zh: "**信息矛盾。** 不同页面对同一事实的说法不一致，例如成立年份、数量、营业时间，或与结构化数据不同的电话号码。引擎看到两种说法时，可能引用其中一个，也可能都不引用。" },
      { en: "**Suggested Rewrites.** The weakest passages, rewritten to be easier for an AI to quote. Each rewrite uses only the facts already in the original, and is shown beside the original with a before-and-after quotability score.", zh: "**改写建议。** 对最薄弱的段落进行改写，使其更便于 AI 引用。每条改写只使用原文已有的事实，并与原文并排显示，附改写前后的可引用性得分。" },
      { en: "**Structured Data (JSON-LD).** Ready-made markup for what is missing, with the page on which to place each block. Details the site does not state, such as the address, must be added by you.", zh: "**结构化数据（JSON-LD）。** 针对缺失部分的现成标记，并标明每段代码应放在哪个页面。网站没有说明的信息（如地址）需要您自行补充。" },
      { en: "**An `llms.txt` Draft.** A short guide to the website's most important pages for AI tools, offered when the site has no `llms.txt` or an incomplete one.", zh: "**`llms.txt` 草稿。** 面向 AI 工具的简明导览，列出网站最重要的页面；在网站没有 `llms.txt` 或内容不完整时提供。" },
    ] },
    { t: "callout", kind: "warning", title: { en: "Drafts need a person's review", zh: "草稿需要专人审阅" }, text: {
      en: "The fixes are drafts. Nothing in them is invented, but a person should read each item before it goes live.",
      zh: "这些修复方案只是草稿。其中没有凭空添加的内容，但每一项在上线前都应由专人审阅。",
    } },

    { t: "h3", text: { en: "Progress Between Audits", zh: "两次审计之间的进展" } },
    { t: "p", text: {
      en: "When the project already has an earlier finished report, the executive summary adds a **progress table** comparing the two: the number of days since the previous audit, how many findings have been fixed, which remain open, and which are new. The table is kept short, showing the fixed findings and the open Critical and High ones. Because the comparison is with the previous report for the same project, it is most informative when audits are run at regular intervals.",
      zh: "当项目已有更早完成的报告时，执行摘要会增加一张**进展表**对比两者：距上次审计的天数、已修复的发现数量、仍未解决的发现，以及新出现的发现。表格保持简短，只显示已修复的发现和仍未解决的严重与高级别问题。由于对比对象是同一项目的上一份报告，定期运行审计时，它的参考价值最大。",
    } },

    { t: "h3", text: { en: "Limitations of the Audit", zh: "审计的局限" } },
    { t: "ul", items: [
      { en: "Only a sample of key pages is analysed, not every page of the site.", zh: "只分析了部分重点页面，并非网站的每一个页面。" },
      { en: "Performance is a static estimate from page code and image sizes, not a measured Core Web Vitals result.", zh: "性能是根据页面代码和图片大小得出的静态估计，不是实测的核心网页指标。" },
      { en: "Platform readiness shows how well the website meets each platform's requirements. It does not show whether the brand actually appears in that platform's answers; for that, use the tracking figures.", zh: "平台就绪度反映网站满足各平台要求的程度，并不表示品牌是否真的出现在该平台的回答中；这一点请参考追踪数据。" },
      { en: "Off-site signals such as backlinks, news coverage and discussions on Reddit or Quora are not measured; the report gives links for checking them yourself.", zh: "反向链接、新闻报道以及 Reddit、Quora 讨论等站外信号未被测量；报告提供了供您自行核查的链接。" },
      { en: "Pages that need a login, or sites that block automated visitors, cannot be audited.", zh: "需要登录的页面或屏蔽自动访问的网站无法审计。" },
      { en: "Business type, website platform and topic coverage are detected from the page text with fixed rules, so unusual wording can be missed.", zh: "业务类型、建站平台和主题覆盖是按固定规则从页面文字中识别的，措辞特殊时可能漏判。" },
    ] },

    { t: "h2", id: "editing", text: { en: "Saved Reports and Sharing", zh: "已保存的报告与分享" } },
    { t: "p", text: {
      en: "**Monthly reports** are kept as **drafts** in the *Saved Reports* list. A draft can be opened again and edited, and users with editing rights can permanently delete it. The finished presentation is exported as a PowerPoint file. Treat the automatically generated figures as the foundation, and the commentary as your own: the platform fills in the numbers, but you know the company's priorities.",
      zh: "**月度报告**以**草稿**形式保存在*已保存的报告*列表中。草稿可以重新打开并继续编辑，拥有编辑权限的用户还可以将其永久删除。成品演示文稿以 PowerPoint 文件导出。请把自动生成的数据视为基础，把评述视为您自己的内容：平台填入数字，而公司的优先事项只有您最清楚。",
    } },
    { t: "p", text: {
      en: "**Technical audit reports** are read on screen and are not edited. *Download PDF* produces a PDF of the whole report, including the ready-to-use fixes; the file is prepared the first time and then reused. Users with editing rights can also *Delete* a report, which removes the report and its PDF permanently and cannot be undone; a report that is still being generated cannot be deleted. Everyone else who can open the project has read-only access.",
      zh: "**技术审计报告**在屏幕上阅读，不能编辑。*下载 PDF* 会生成包含可直接使用的修复方案在内的完整报告 PDF；该文件在首次下载时生成，之后重复使用。拥有编辑权限的用户还可以*删除*报告，这会永久移除报告及其 PDF，且无法撤销；仍在生成中的报告不能删除。其他能打开该项目的人只有只读权限。",
    } },
  ],
};
