import type { GuidePage } from "../types";

export const gettingStarted: GuidePage = {
  slug: "getting-started",
  title: { en: "Getting Started", zh: "快速入门" },
  summary: {
    en: "Who can do what, how the Home page works, how a project is created, and where everything lives inside a project workspace.",
    zh: "谁可以做什么、首页如何使用、项目如何创建，以及项目工作区中各项功能的位置。",
  },
  minutes: 7,
  blocks: [
    { t: "h2", id: "roles", text: { en: "Accounts and Roles", zh: "账户与角色" } },
    { t: "p", text: {
      en: "Access to the platform is by invitation: an authorised person creates your account and assigns the projects you may open. Every account has one of three roles, and the role determines whether you can only read results or also change how the data are produced.",
      zh: "平台采用邀请制：由有权限的人员为您创建账户，并分配您可以打开的项目。每个账户拥有三种角色之一，角色决定您只能查看结果，还是也可以改变数据的生成方式。",
    } },
    { t: "table", head: [{ en: "Role", zh: "角色" }, { en: "What the Role Can Do", zh: "可执行的操作" }], rows: [
      [{ en: "**Viewer**", zh: "**查看者**" }, { en: "Opens the assigned projects and reads every result: dashboard, analytics, citations, leaderboards, responses and reports. Cannot change configuration or start tracking.", zh: "打开已分配的项目并查看全部结果：仪表板、分析、引用、排行榜、回答和报告。不能更改配置，也不能启动追踪。" }],
      [{ en: "**Admin**", zh: "**管理员**" }, { en: "Everything a viewer can do, plus: create projects, edit settings, prompts and competitors, run tracking, upload a logo, and manage the accounts of the projects they administer.", zh: "具备查看者的全部权限，并可：创建项目，编辑设置、提示词和竞争对手，运行追踪，上传标志，以及管理其所负责项目的账户。" }],
      [{ en: "**Superadmin**", zh: "**超级管理员**" }, { en: "Everything an admin can do across all projects, including managing every account and re-running tracking for a day that has already been tracked (which replaces that day's results).", zh: "可在所有项目中执行管理员的全部操作，包括管理所有账户，以及对已追踪过的日期重新运行追踪（这会替换当天的结果）。" }],
    ] },
    { t: "callout", kind: "note", text: {
      en: "If a button described in this guide is missing from your screen, your role almost certainly does not include it. Ask a project administrator.",
      zh: "如果本指南中描述的某个按钮在您的界面上不存在，几乎可以肯定是因为您的角色不包含该权限。请联系项目管理员。",
    } },

    { t: "h2", id: "home", text: { en: "Signing In and the Home Page", zh: "登录与首页" } },
    { t: "p", text: {
      en: "After signing in you arrive at **Home**, which lists every project you can open. Each project card shows three headline figures, all taken from the most recent *Overall* result for the project's tracking location:",
      zh: "登录后您会进入**首页**，其中列出您可以打开的所有项目。每张项目卡片显示三项核心数据，均取自该项目追踪地区最近一次的*总体*结果：",
    } },
    { t: "ul", items: [
      { en: "**Last Tracked**: the date of the most recent published result.", zh: "**最近追踪**：最近一次已发布结果的日期。" },
      { en: "**Overall Score**: the [Visibility Score](/user-guide/glossary#visibility-score), pooled over all categories.", zh: "**总体得分**：汇总所有类别的[可见度得分](/user-guide/glossary#visibility-score)。" },
      { en: "**Overall Rank**: the company's position among itself and its competitors, shown as, for example, 3/12.", zh: "**总体排名**：公司在自身与竞争对手中的位置，例如 3/12。" },
    ] },
    { t: "p", text: {
      en: "A card labelled *Active* has no published result yet. Select a card to open that project's workspace. The language switch (中文 / English) and the light/dark theme switch are at the top right of every page.",
      zh: "标记为*活跃*的卡片表示尚无已发布的结果。点击卡片即可打开该项目的工作区。语言开关（中文 / English）和浅色/深色主题开关位于每个页面的右上角。",
    } },    { t: "p", text: {
      en: "When you have access to many projects, type in the **Search Projects** box above the cards to narrow the list by name. Press *Escape* or the clear button to show every project again.",
      zh: "当您可访问的项目很多时，可在卡片上方的**搜索项目**框中输入名称来缩小列表。按 *Escape* 键或清除按钮可重新显示所有项目。",
    } },


    { t: "h2", id: "creating-a-project", text: { en: "Creating a Project", zh: "创建项目" } },
    { t: "p", text: {
      en: "Administrators create a project with **New Project** on the Home page. A guided page asks for the information the platform needs in five steps. Your progress is kept in your browser, so you may leave and return.",
      zh: "管理员通过首页的**新建项目**来创建项目。引导页面分五步收集平台所需的信息。您的进度保存在浏览器中，因此可以中途离开再回来继续。",
    } },
    { t: "ol", items: [
      { en: "**Company.** The company name, its main website, optional aliases (other names it is known by, including names in other languages) and optional other websites.", zh: "**公司。** 公司名称、主网站、可选的别名（公司的其他称呼，包括其他语言的名称），以及可选的其他网站。" },
      { en: "**Categories.** Up to five groups of topics, usually the company's business lines. Prompts, competitors and results are all organised by category.", zh: "**类别。** 最多五个主题分组，通常对应公司的业务线。提示词、竞争对手和结果都按类别组织。" },
      { en: "**Competitors.** The companies the tracked company is compared with, added one by one or from an Excel file. This step may be skipped and completed later.", zh: "**竞争对手。** 用于与被追踪公司比较的公司，可逐个添加或通过 Excel 文件导入。此步骤可以跳过，稍后再补充。" },
      { en: "**Prompts.** The questions to ask: at least five per category and at most fifty in the whole project, entered one by one or from Excel.", zh: "**提示词。** 要提出的问题：每个类别至少五条，整个项目最多五十条，可逐条输入或通过 Excel 导入。" },
      { en: "**Tracking.** The location the answers should reflect and the AI answer engine to use, with its API key and model.", zh: "**追踪设置。** 回答所对应的地区，以及要使用的 AI 回答引擎及其 API 密钥和模型。" },
    ] },
    { t: "callout", kind: "tip", text: {
      en: "Take care over the company name, aliases and websites in step 1. They decide what counts as a mention and as a citation, so every later figure rests on them. [Data Processing](/user-guide/data-processing#mentions) explains exactly how they are used.",
      zh: "请认真填写第 1 步中的公司名称、别名和网站。它们决定了什么算作提及、什么算作引用，之后的所有数据都建立在它们之上。[数据处理](/user-guide/data-processing#mentions)一页详细说明了它们的用法。",
    } },

    { t: "h2", id: "workspace-map", text: { en: "Overview of the Project Workspace", zh: "项目工作区导览" } },
    { t: "p", text: {
      en: "Inside a project, a row of tabs runs beneath the header. The tabs fall naturally into three groups: reading results, managing inputs, and producing outputs.",
      zh: "进入项目后，页眉下方有一排标签页。这些标签页自然分为三组：查看结果、管理输入和产出成果。",
    } },

    { t: "figure", id: "workspace-map", caption: {
      en: "The project tabs, grouped by purpose.",
      zh: "按用途分组的项目标签页。",
    } },
    { t: "table", head: [{ en: "Group", zh: "分组" }, { en: "Tab", zh: "标签页" }, { en: "Purpose", zh: "用途" }], rows: [
      [{ en: "Read Results", zh: "查看结果" }, { en: "Dashboard", zh: "仪表板" }, { en: "Latest score and rank per category, daily trends, most-cited company pages; also where tracking is started.", zh: "各类别的最新得分与排名、每日趋势、被引用最多的公司页面；也是启动追踪的地方。" }],
      [{ en: "", zh: "" }, { en: "Analytics", zh: "分析" }, { en: "Visibility, share of voice and average position over time, with filters, and a comparison by engine.", zh: "可见度、声量份额和平均位置随时间的变化，带筛选条件，并按引擎对比。" }],
      [{ en: "", zh: "" }, { en: "Citations", zh: "引用" }, { en: "Which pages the engines cite, from the company's own site and elsewhere.", zh: "引擎引用了哪些页面，包括公司自有网站及其他来源。" }],
      [{ en: "", zh: "" }, { en: "Leaderboards", zh: "排行榜" }, { en: "The company ranked against its competitors.", zh: "公司与竞争对手的排名对比。" }],
      [{ en: "", zh: "" }, { en: "Responses", zh: "回答" }, { en: "The actual answers the engines gave.", zh: "引擎给出的实际回答。" }],
      [{ en: "Manage Inputs", zh: "管理输入" }, { en: "Competitors", zh: "竞争对手" }, { en: "The list of companies used for comparison, per category.", zh: "各类别中用于比较的公司名单。" }],
      [{ en: "", zh: "" }, { en: "Prompts", zh: "提示词" }, { en: "The questions asked of the engines.", zh: "向引擎提出的问题。" }],
      [{ en: "", zh: "" }, { en: "Settings", zh: "设置" }, { en: "Company details, websites, mention terms, categories, location, engine keys and models.", zh: "公司信息、网站、提及词、类别、地区、引擎密钥和模型。" }],
      [{ en: "Produce Outputs", zh: "产出成果" }, { en: "Samples", zh: "样本" }, { en: "Temporary test runs that do not touch the stored data.", zh: "不影响已存数据的临时测试运行。" }],
      [{ en: "", zh: "" }, { en: "Reports", zh: "报告" }, { en: "Data downloads, shared report notes, and the report types, including the monthly report and the technical audit report.", zh: "数据下载、共享报告备注、以及各报告类型，包括月度报告与技术审计报告。" }],
    ] },
    { t: "p", text: {
      en: "Users who may manage accounts also see an **Accounts** page. Every tab is described in detail in [Using the Workspace](/user-guide/using-the-workspace).",
      zh: "有权管理账户的用户还会看到**账户**页面。每个标签页的详细说明见[使用工作区](/user-guide/using-the-workspace)。",
    } },

    { t: "h2", id: "first-week", text: { en: "Recommended First-Week Plan", zh: "上手第一周的建议" } },
    { t: "ol", items: [
      { en: "Open **Settings** and check the company name, websites and mention terms. Add the engine's API key if it is not yet connected.", zh: "打开**设置**，核对公司名称、网站和提及词；若尚未连接引擎，请添加其 API 密钥。" },
      { en: "Review the **Prompts** and the **Competitors**. Do the prompts sound like real customers? Is every important competitor listed?", zh: "查看**提示词**和**竞争对手**。提示词是否像真实客户的提问？重要的竞争对手是否都已列出？" },
      { en: "Try a few prompts in **Samples** to see how an engine answers before committing to a full run.", zh: "先在**样本**中试几条提示词，了解引擎的回答方式，再进行完整运行。" },
      { en: "Run tracking from the **Dashboard**. When it finishes, read a few answers in **Responses** to confirm that mentions were detected as you expect.", zh: "在**仪表板**中运行追踪。完成后，到**回答**中阅读几条回答，确认提及的识别结果符合预期。" },
      { en: "Return on later days. Trends become meaningful only after several runs.", zh: "之后的日子继续追踪。只有经过多次运行，趋势才有意义。" },
    ] },
  ],
};
