import type { GuidePage } from "../types";

export const workspaceTour: GuidePage = {
  slug: "using-the-workspace",
  title: { en: "Using the Workspace", zh: "使用工作区" },
  summary: {
    en: "A page-by-page tour of the project workspace: what each tab shows, how to use its controls, and which questions it is best suited to answer.",
    zh: "逐页介绍项目工作区：每个标签页显示什么、如何使用其中的控件，以及它最适合回答哪些问题。",
  },
  minutes: 12,
  blocks: [
    { t: "p", text: {
      en: "Each section below follows the same pattern: what the page is for, what you will see, and what you can do there. Terms such as *score* and *rank* are defined in [Data Analysis](/user-guide/data-analysis) and the [Glossary](/user-guide/glossary).",
      zh: "下面每一节都遵循相同的结构：该页面的用途、您会看到什么，以及您可以在其中做什么。*得分*、*排名*等术语的定义见[数据分析](/user-guide/data-analysis)和[术语表](/user-guide/glossary)。",
    } },

    { t: "h2", id: "dashboard", text: { en: "Dashboard", zh: "仪表板" } },
    { t: "p", text: {
      en: "The Dashboard is the summary page. Use it to see, at a glance, how the company is doing and to start new tracking.",
      zh: "仪表板是汇总页面。用它可以一目了然地了解公司的表现，并启动新的追踪。",
    } },
    { t: "ul", items: [
      { en: "**Reporting Period.** Choose from *Today* to *Last 90 Days*, *All Time* or *Custom* dates. Everything on the page follows this choice.", zh: "**报告周期。** 可选择*今天*到*最近 90 天*、*全部时间*或*自定义*日期。页面上的所有内容都随此选择变化。" },
      { en: "**Rank and Engines Filters.** The *Rank* filter chooses how the rank cards are measured: *Period Average* ranks the company over the whole selected period (the default), while *Latest Rank* shows its position on the most recent tracked day. The *Engines* filter picks the answer engines the cards are ranked for: ChatGPT alone under *Period Average*, and all engines under *Latest Rank*. Select or clear engines to change the comparison; each of the two views remembers its own selection. These filters affect the rank cards only, not the daily trend charts.", zh: "**排名与引擎筛选器。** *排名*筛选器决定排名卡片的衡量方式：*周期平均*按整个所选周期对公司排名（默认），*最新排名*则显示公司在最近一个追踪日的位置。*引擎*筛选器选择卡片所依据的 AI 回答引擎：在*周期平均*下默认仅为 ChatGPT，在*最新排名*下默认为全部引擎。选择或取消引擎即可改变比较范围；两种视图各自记住自己的选择。这些筛选器只影响排名卡片，不影响每日趋势图。" },
      { en: "**Period Performance.** One card per category, plus an *Overall* card, each ranking the company against its direct competitors for the period and the engines you select (ChatGPT by default), with the change from the previous period of the same length. Under *Latest Rank* the section is headed *Latest Performance*, and each card is compared with the first tracked day in the period instead.", zh: "**周期表现。** 每个类别一张卡片，另有一张*总体*卡片，各自按所选周期和引擎（默认为 ChatGPT）将公司与其直接竞争对手进行排名，并显示相对于上一个等长周期的变化。在*最新排名*下，该部分标题变为*最新表现*，各卡片改为与周期内第一个追踪日比较。" },
      { en: "**Daily Trends.** Charts of each category's daily score (left axis) and rank (right axis). Hover over a point for its exact value. A date without a point has no recorded result. On rank charts, better positions are drawn higher.", zh: "**每日趋势。** 各类别每日得分（左轴）和排名（右轴）的图表。悬停在数据点上可查看精确数值。没有数据点的日期表示没有记录结果。在排名图中，更好的名次画在更高的位置。" },
      { en: "**Top Cited Company Pages.** For each category, the five pages of the company's own website that engines cited most often in the period.", zh: "**被引用最多的公司页面。** 每个类别中，周期内被引擎引用最多的五个公司自有网站页面。" },
    ] },
    { t: "p", text: {
      en: "Two buttons sit at the top right of the page. **Refresh** reloads the figures. **Run Tracking** (administrators only) opens a list of categories and an engine selector, then collects new answers; the page notes that categories run one after another. **Resume Batch** appears when an earlier batch was interrupted. To download this data, use the Data Downloads section on the Reports page.",
      zh: "页面右上角有两个按钮。**刷新**会重新加载数据。**运行追踪**（仅管理员）会打开类别列表和引擎选择器，然后收集新的回答；页面提示各类别依次运行。**继续批次**在之前的批次被中断时出现。如需下载这些数据，请使用报告页面中的“数据下载”部分。",
    } },
    { t: "callout", kind: "note", text: {
      en: "The engine's API key must already be saved in Settings before a run can start. A ChatGPT key is also needed to read the companies named in each answer.",
      zh: "必须先在设置中保存引擎的 API 密钥，才能启动运行。此外还需要 ChatGPT 密钥，用于识别每条回答中提到的公司。",
    } },

    { t: "h2", id: "analytics", text: { en: "Analytics", zh: "分析" } },
    { t: "p", text: {
      en: "Analytics looks more closely at the trends behind the dashboard numbers. Choose a start and end date, then tick the **categories** and the **AI answer engines** to include. Every chart then shows the **mean** across your choices.",
      zh: "分析页面更深入地查看仪表板数字背后的趋势。选择开始和结束日期，然后勾选要包含的**类别**和 **AI 回答引擎**。随后每张图表都显示您所选范围的**平均值**。",
    } },
    { t: "ul", items: [
      { en: "**Visibility:** mean visibility score and mean visibility rank.", zh: "**可见度：** 平均可见度得分和平均可见度排名。" },
      { en: "**Share of Voice:** mean share of voice and its rank.", zh: "**声量份额：** 平均声量份额及其排名。" },
      { en: "**Average Position:** mean average position and its rank; lower means the company is named earlier.", zh: "**平均位置：** 平均的平均位置及其排名；数值越低表示公司被更早提到。" },
      { en: "**Latest Values by Engine:** a card per engine showing the latest overall score and its date, useful for seeing which engine favours the company.", zh: "**各引擎最新数据：** 每个引擎一张卡片，显示最新的总体得分及其日期，便于看出哪个引擎对公司更有利。" },
    ] },

    { t: "h2", id: "citations", text: { en: "Citations", zh: "引用" } },
    { t: "p", text: {
      en: "The Citations page shows which web pages the engines cite when answering your prompts. Choose a period and the engines, then use the two tables:",
      zh: "引用页面显示引擎在回答您的提示词时引用了哪些网页。选择周期和引擎后，可使用两张表格：",
    } },
    { t: "ul", items: [
      { en: "**The Company's Pages:** pages from the company's own website that were cited.", zh: "**公司页面：** 被引用的公司自有网站页面。" },
      { en: "**All Cited Pages:** every cited page, whether it belongs to the company or to anyone else. This is where you discover which outside sites the engines trust in your field.", zh: "**所有被引用页面：** 每一个被引用的页面，无论属于公司还是他人。您可以在这里发现引擎在您所在领域信任哪些外部网站。" },
    ] },
    { t: "p", text: {
      en: "Use the search box to find a page, or expand a table to see every entry. **Select a Row** to open the *Citation Page Details*: the prompts that led to that page being cited, and a **Citation Timeline** with one marker per day. A green marker means the page was cited in at least one response that day; grey means answers were collected but the page was not cited; blank means no data exist for the filters. Open a date to read the recorded response itself.",
      zh: "使用搜索框查找页面，或展开表格查看所有条目。**点击某一行**可打开*引用页面详情*：其中有促使该页面被引用的提示词，以及每天一个标记的**引用时间线**。绿色标记表示该页面在当天至少一条回答中被引用；灰色表示已收集回答但该页面未被引用；空白表示在当前筛选条件下没有数据。展开某个日期即可阅读记录下来的回答本身。",
    } },

    { t: "h2", id: "leaderboards", text: { en: "Leaderboards", zh: "排行榜" } },
    { t: "p", text: {
      en: "Leaderboards compare the company with its registered competitors. Select the period, a category (or *Overall*) and the engines; the table lists each company's rank, name, visibility score and citation occurrences, ordered from the strongest score to the weakest. The company itself is highlighted. Arrows show the change from the preceding period of equal length: green for an improvement, red for a decline. A score change is shown with a percent sign. How the ranking is computed is set out under [Data Analysis](/user-guide/data-analysis#leaderboard).",
      zh: "排行榜把公司与其登记的竞争对手进行比较。选择周期、类别（或*总体*）和引擎后，表格会列出每家公司的排名、名称、可见度得分和引用次数，按得分从高到低排序，公司自身会被突出显示。箭头表示相对于前一个等长周期的变化：绿色为改善，红色为下降；得分变化带有百分号。排名的计算方式见[数据分析](/user-guide/data-analysis#leaderboard)。",
    } },
    { t: "p", text: {
      en: "Only companies with valid results for the chosen scope appear. If no competitor has been registered, the page says so; add competitors on the Competitors page.",
      zh: "只有在所选范围内有有效结果的公司才会出现。如果尚未登记任何竞争对手，页面会提示；请在竞争对手页面添加。",
    } },

    { t: "h2", id: "competitors", text: { en: "Competitors", zh: "竞争对手" } },
    { t: "p", text: {
      en: "This page maintains the list of companies used for comparison. Search or filter by category, then work on one competitor or on several at once.",
      zh: "该页面用于维护用于比较的公司名单。可按类别搜索或筛选，然后对单个或多个竞争对手进行操作。",
    } },
    { t: "ul", items: [
      { en: "**Add, Edit, Remove.** Each competitor has a name, websites and optional aliases. A competitor needs at least one website, so that its cited pages can be attributed.", zh: "**添加、编辑、移除。** 每个竞争对手有名称、网站和可选的别名。竞争对手至少需要一个网站，这样才能归属其被引用的页面。" },
      { en: "**Bulk Work.** Tick several rows to remove them together, or upload an Excel file. The template has the columns *Category, Brand, Aliases, Website, Other Websites*. An upload adds new competitors and updates existing ones, but never removes any.", zh: "**批量操作。** 勾选多行可一并移除，或上传 Excel 文件。模板包含*类别、品牌、别名、网站、其他网站*等列。上传会新增竞争对手并更新已有的，但绝不会删除任何一个。" },
      { en: "**Limit.** Up to 99 competitors per category.", zh: "**上限。** 每个类别最多 99 个竞争对手。" },
      { en: "**Recalculate Now.** After changing the list, use this button to apply it to earlier days. Nothing is recalculated automatically.", zh: "**立即重新计算。** 更改名单后，用此按钮将其应用到更早的日期。系统不会自动重新计算。" },
    ] },

    { t: "h2", id: "prompts", text: { en: "Prompts", zh: "提示词" } },
    { t: "p", text: {
      en: "The Prompts page is the library of questions asked at each run. Search, filter by category, and tick prompts to manage several at once. Users with editing rights can add, edit or delete prompts, add several at once by uploading the Excel template. The project may hold up to 50 prompts, with at least 5 in every category.",
      zh: "提示词页面是每次运行所提问题的库。可搜索、按类别筛选，并勾选多条提示词批量管理。有编辑权限的用户可以添加、编辑或删除提示词、或通过上传 Excel 模板一次添加多条。项目最多可有 50 条提示词，每个类别至少 5 条。",
    } },
    { t: "p", text: {
      en: "The page also shows the latest visibility, share-of-voice and average-position ranks for each prompt's category. These are category-level figures: the platform does not calculate metrics for an individual prompt.",
      zh: "该页面还会显示每条提示词所属类别的最新可见度、声量份额和平均位置排名。这些是类别层面的数据：平台不会为单条提示词单独计算指标。",
    } },

    { t: "h2", id: "responses", text: { en: "Responses", zh: "回答" } },
    { t: "p", text: {
      en: "Here you read what the engines actually said. Choose a date range, at least one category and at least one engine, then select **Show Responses**. Answers are grouped by prompt; select a prompt to see the answer from each engine. For every answer you can see:",
      zh: "在这里您可以阅读引擎实际说了什么。选择日期范围、至少一个类别和至少一个引擎，然后点击**显示回答**。回答按提示词分组；选择某条提示词即可查看各引擎的回答。每条回答都可以查看：",
    } },
    { t: "ul", items: [
      { en: "the full answer text and a label showing whether the company is **mentioned**, judged by exactly the rule used for the scores;", zh: "完整的回答文本，以及显示公司是否被**提及**的标签，其判断规则与计算得分所用的规则完全一致；" },
      { en: "the cited page addresses;", zh: "被引用的页面地址；" },
      { en: "the engine's original reply as JSON, for anyone who wants to inspect the raw evidence.", zh: "引擎的原始返回内容（JSON 格式），供需要检查原始证据的人使用。" },
    ] },
    { t: "p", text: {
      en: "Use the search field to find a phrase, and export the displayed responses to Excel. This page is the best place to check a surprising number: read the answers behind it.",
      zh: "可使用搜索框查找某个短语，并把所显示的回答导出为 Excel。当某个数字出人意料时，这里是最好的核查之处：去读它背后的那些回答。",
    } },

    { t: "h2", id: "samples", text: { en: "Samples", zh: "样本" } },
    { t: "p", text: {
      en: "Samples are experiments. Select up to 25 prompts and one engine, run the test, and review what comes back: the responses, how many mention the company, the pages cited (title and address), the configured competitors that were mentioned and the outside domains that were cited. Because a sample run is **temporary**, it is not saved, does not appear in the Dashboard or Analytics, and is replaced by the next sample run. Export the Excel workbook before leaving the page if you need to keep it.",
      zh: "样本是试验。选择最多 25 条提示词和一个引擎，运行测试，然后查看返回的内容：回答、其中多少条提到公司、被引用的页面（标题和地址）、被提到的已配置竞争对手，以及被引用的外部域名。由于样本运行是**临时**的，它不会被保存，不会出现在仪表板或分析中，并会被下一次样本运行替换。如需保留，请在离开页面前导出 Excel 工作簿。",
    } },
    { t: "p", text: {
      en: "The outside domains in a sample are observations only; they have not been checked to see whether they are genuine competitors.",
      zh: "样本中的外部域名只是观察结果，并未经过核实是否真是竞争对手。",
    } },

    { t: "h2", id: "reports", text: { en: "Reports", zh: "报告" } },
    { t: "p", text: {
      en: "The top of the Reports page is **Data Downloads**: choose a period, categories and engines, then download the Dashboard, Analytics, Citations and Leaderboards figures as Excel files (several come in one zip folder) or download the raw responses, for reports you build outside the platform. Beside it sits the shared **Report Notes** panel, where project members leave short notes that disappear after seven days. Below, the report builder produces documents for sharing. The *Monthly Report* is a PowerPoint presentation built from a template; the *Technical Audit Report* is a separate, website-only report that is read on screen and downloaded as a PDF. Other report types are shown as coming soon. See [Reports and Audits](/user-guide/reports-and-audits).",
      zh: "报告页面顶部是**数据下载**：选择周期、类别和引擎后，可把仪表板、分析、引用和排行榜的数据下载为 Excel 文件（多个文件会打包在一个 zip 文件夹中），或下载原始回答，用于在平台之外制作报告。旁边是共享的**报告备注**面板，项目成员可在其中留下七天后自动消失的简短备注。下方的报告生成器用于制作可分享的文档。*月度报告*是基于模板制作的 PowerPoint 演示文稿；*技术审计报告*则是仅针对网站的独立报告，在屏幕上阅读并以 PDF 下载。其他报告类型标为即将推出。详见[报告与审计](/user-guide/reports-and-audits)。",
    } },

    { t: "h2", id: "settings", text: { en: "Settings", zh: "设置" } },
    { t: "p", text: {
      en: "Settings holds everything that defines the project. Viewers can read it; administrators can change it.",
      zh: "设置页面包含定义项目的全部内容。查看者可以阅读，管理员可以修改。",
    } },
    { t: "table", head: [{ en: "Section", zh: "部分" }, { en: "What It Controls", zh: "控制的内容" }], rows: [
      [{ en: "Company Information", zh: "公司信息" }, { en: "Name, description and logo (PNG, JPEG, WebP, GIF, SVG or AVIF, up to 5 MB).", zh: "名称、简介和标志（PNG、JPEG、WebP、GIF、SVG 或 AVIF，最大 5 MB）。" }],
      [{ en: "AI Visibility Configuration", zh: "AI 可见度配置" }, { en: "The company's websites (**domains**), the **mention terms** used to recognise it in answers, and the **categories** (at least one must remain). Removing a category removes its competitors, and a confirmation is shown.", zh: "公司的网站（**域名**）、用于在回答中识别公司的**提及词**，以及**类别**（至少保留一个）。移除类别会同时移除其竞争对手，并会显示确认提示。" }],
      [{ en: "Tracking Location", zh: "追踪地区" }, { en: "One country or *Global*. Applies to future runs.", zh: "某一个国家或*全球*。适用于之后的运行。" }],
      [{ en: "AI Answer Engine Connections", zh: "AI 回答引擎连接" }, { en: "The API key and model for each engine. Saved keys are hidden; only the last four characters show.", zh: "每个引擎的 API 密钥和模型。已保存的密钥会被隐藏，只显示最后四位字符。" }],
      [{ en: "Appearance and Preferences", zh: "外观与偏好" }, { en: "Language and light/dark theme; also account details such as email and password.", zh: "语言和浅色/深色主题；也包括邮箱、密码等账户信息。" }],
      [{ en: "Danger Zone", zh: "危险操作区" }, { en: "Permanent deletion of the project and all its data, which requires typing the company name to confirm.", zh: "永久删除项目及其所有数据，需要输入公司名称确认。" }],
    ] },
    { t: "callout", kind: "warning", text: {
      en: "Deleting a project removes its results, responses, citations, prompts, competitors, reports, API keys and stored files, and project members lose access. It cannot be undone.",
      zh: "删除项目会移除其结果、回答、引用、提示词、竞争对手、报告、API 密钥和已存文件，项目成员也将失去访问权限。此操作无法撤销。",
    } },

    { t: "h2", id: "accounts", text: { en: "Accounts", zh: "账户" } },
    { t: "p", text: {
      en: "Visible only to those who may manage accounts. A Superadmin sees every account on the platform; an administrator sees the people who can access the projects they manage. Each row shows an email address, a role and the assigned projects. From here you can create an account, edit it, change its role or projects, remove a person's access to your projects without deleting the account, or delete the account altogether. Passwords cannot be read back by anyone; an editor can only set a new **temporary password**, which takes effect immediately.",
      zh: "仅对有权管理账户的人可见。超级管理员能看到平台上的所有账户；管理员能看到可访问其所管项目的人员。每一行显示邮箱地址、角色和已分配的项目。您可以在此创建账户、编辑账户、更改角色或项目、移除某人对您所管项目的访问权限（而不删除账户），或彻底删除账户。任何人都无法读取密码；编辑者只能设置新的**临时密码**，并立即生效。",
    } },
  ],
};
