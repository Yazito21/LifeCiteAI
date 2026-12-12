import type { GuidePage } from "../types";

export const dataCollection: GuidePage = {
  slug: "data-collection",
  title: { en: "Data Collection", zh: "数据收集" },
  summary: {
    en: "How the platform obtains AI answers: the questions it asks, the engines it asks, the conditions it holds constant, and what happens when something goes wrong.",
    zh: "平台如何获得 AI 回答：提出哪些问题、向哪些引擎提问、保持哪些条件不变，以及出错时会发生什么。",
  },
  minutes: 9,
  blocks: [
    { t: "p", text: {
      en: "Measurement begins with a simple principle: to compare a company's visibility from one day to the next, the platform must ask the same questions, in the same way, under the same conditions. This page describes how that is arranged.",
      zh: "衡量始于一个简单的原则：要比较公司在不同日期的可见度，平台就必须以同样的方式、在同样的条件下提出同样的问题。本页说明这一点是如何实现的。",
    } },

    { t: "h2", id: "prompts", text: { en: "Prompts and Categories", zh: "提示词与类别" } },
    { t: "p", text: {
      en: "A **prompt** is a question that a potential customer might plausibly put to an AI assistant, for example “Which clinics in Kuala Lumpur offer HIFU skin treatment?”. Prompts are organised into **categories**, which normally correspond to the company's business lines or to the topics it wishes to be known for. Each category is analysed separately, and an *Overall* view pools them all.",
      zh: "**提示词**是潜在客户可能向 AI 助手提出的问题，例如“吉隆坡有哪些诊所提供 HIFU 紧肤治疗？”。提示词按**类别**组织，类别通常对应公司的业务线，或公司希望以之闻名的主题。每个类别单独分析，并另有一个*总体*视图汇总全部类别。",
    } },
    { t: "ul", items: [
      { en: "A project may hold **up to 50 prompts**, and every category needs **at least 5**. A project is created with up to five categories.", zh: "每个项目最多可有 **50 条提示词**，每个类别至少需要 **5 条**。创建项目时最多设置五个类别。" },
      { en: "Prompts can be written in any language. Each prompt records its own language, so a Chinese-language question is answered and matched in Chinese.", zh: "提示词可以使用任何语言。每条提示词都会记录自己的语言，因此中文问题会以中文作答并以中文匹配。" },
      { en: "Prompts are added one at a time, uploaded from an Excel template, or suggested by the **AI Prompt Assistant**, which reads the company website and proposes questions for you to review before anything is saved.", zh: "提示词可逐条添加、从 Excel 模板上传，或由 **AI 提示词助手**建议；助手会阅读公司网站并提出问题，您审阅后才会保存。" },
    ] },
    { t: "callout", kind: "tip", text: {
      en: "Do not put the company's own name inside a prompt. A question that already names the company will produce an answer that names it, and the visibility score would then say more about the question than about the company.",
      zh: "不要在提示词中写入公司自己的名称。如果问题本身已经点名公司，回答自然会提到它，此时可见度得分反映的是问题的写法，而不是公司的真实表现。",
    } },

    { t: "h2", id: "engines", text: { en: "AI Answer Engines", zh: "AI 回答引擎" } },
    { t: "p", text: {
      en: "The platform can collect answers from eight AI answer engines. Four are widely used worldwide and four are widely used in China. Each tracking run uses **one engine**; results for different engines are stored side by side and can be compared on the Analytics page.",
      zh: "平台可以从八个 AI 回答引擎收集回答：四个在全球广泛使用，四个在中国广泛使用。每次追踪运行使用**一个引擎**；不同引擎的结果并列保存，可在分析页面进行比较。",
    } },
    { t: "table", head: [{ en: "Group", zh: "分组" }, { en: "Engines", zh: "引擎" }], rows: [
      [{ en: "Global", zh: "全球" }, { en: "ChatGPT, Gemini, Perplexity, Claude", zh: "ChatGPT、Gemini、Perplexity、Claude" }],
      [{ en: "China", zh: "中国" }, { en: "DeepSeek, Doubao, Kimi, Qwen", zh: "DeepSeek（深度求索）、豆包、Kimi、通义千问" }],
    ] },
    { t: "p", text: {
      en: "The platform asks each engine through that provider's programming interface (API), using an API key that your organisation supplies under **Settings**. The key is stored on the server and, once saved, only its last four characters are ever displayed. A model can be chosen for each engine in Settings; the choice is saved immediately and applies to future runs.",
      zh: "平台通过各服务商的编程接口（API），使用贵机构在**设置**中提供的 API 密钥向每个引擎提问。密钥保存在服务器上，保存后只会显示最后四位字符。可在设置中为每个引擎选择模型，选择会立即保存并应用于之后的运行。",
    } },
    { t: "p", text: {
      en: "Seven of the eight engines are given their **web search** capability and are instructed to use it. This matters for two reasons: the answer then reflects what is currently on the web rather than only what the model memorised, and most of these engines return the list of web pages they relied on, which is the raw material for the citation figures. The exception is DeepSeek, which the platform calls without web search, so it answers from stored knowledge alone. How each engine produces its answer is explained in [Understanding the AI Engines](/user-guide/ai-engines).",
      zh: "八个引擎中有七个被赋予**网络搜索**功能，并被要求使用它。这有两个原因：回答因此反映的是网络上的最新内容，而不仅是模型记忆的内容；同时其中大多数引擎会返回其所依据的网页列表，这正是引用数据的原始材料。例外是 DeepSeek：平台调用它时不启用网络搜索，因此它仅凭已存储的知识作答。各引擎如何生成回答，参见[了解 AI 引擎](/user-guide/ai-engines)。",
    } },

    { t: "h2", id: "location", text: { en: "Tracking Location", zh: "追踪地区" } },
    { t: "p", text: {
      en: "Search results differ from country to country. Each project therefore has a **tracking location**: one country, or *Global*. For a country, the search request tells the engine the approximate country (and its time zone) the question is being asked from, so that local results can surface. With *Global*, no location is supplied.",
      zh: "不同国家的搜索结果各不相同，因此每个项目都有一个**追踪地区**：某一个国家，或*全球*。选择某个国家时，搜索请求会告知引擎提问来自哪个大致的国家（及其时区），以便呈现本地结果；选择*全球*时则不提供地区信息。",
    } },
    { t: "p", text: {
      en: "All figures are stored for the location that was in force when they were collected, and the dashboards show the project's configured location. Changing the location affects **future runs only**; it does not rewrite history.",
      zh: "所有数据都按采集时生效的地区保存，仪表板显示项目当前配置的地区。更改地区只影响**之后的运行**，不会改写历史数据。",
    } },

    { t: "h2", id: "neutral-prompt", text: { en: "The Neutral Instruction and Its Rationale", zh: "中立的指令及其意义" } },
    { t: "p", text: {
      en: "Each prompt is sent exactly as written, accompanied by one short standing instruction that casts the engine as an impartial research assistant: answer directly and naturally, research the question with web search, support factual claims with sources actually consulted, and never invent links.",
      zh: "每条提示词都按原文发送，并附带一条简短的固定指令，让引擎扮演公正的研究助手：直接、自然地回答，通过网络搜索研究问题，用实际查阅过的来源支持事实性陈述，绝不编造链接。",
    } },
    { t: "p", text: {
      en: "Crucially, **the instruction never names the tracked company**. Telling the engine which company is being studied would bias it towards mentioning that company, and the resulting scores would be inflated. The wording is versioned (currently *neutral-v2*) and the version is stored with every response, so that answers collected under different wording are never silently mixed.",
      zh: "关键在于，**该指令从不提及被追踪的公司**。如果告诉引擎正在研究哪家公司，引擎就会倾向于提到它，得分也会因此虚高。该措辞带有版本号（当前为 *neutral-v2*），版本号随每条回答一并保存，因此在不同措辞下收集的回答不会被悄悄混在一起。",
    } },
    { t: "p", text: {
      en: "For engines that allow it, the randomness setting (temperature) is kept low, at 0.2, to reduce needless variation between runs. Some newer models do not accept this setting and are used with their own defaults.",
      zh: "对于允许设置的引擎，随机性参数（temperature）保持在较低的 0.2，以减少不同次运行之间不必要的波动。一些较新的模型不接受该参数，则使用其默认值。",
    } },

    { t: "h2", id: "running", text: { en: "Running Tracking", zh: "运行追踪" } },
    { t: "p", text: {
      en: "Administrators start tracking with **Run Tracking** on the Dashboard. They choose which categories to include and which engine to use, and the platform then proceeds as follows.",
      zh: "管理员通过仪表板上的**运行追踪**启动追踪。他们选择要包含的类别和要使用的引擎，随后平台按以下方式进行。",
    } },
    { t: "ol", items: [
      { en: "The selected categories form a **batch** and are processed **one after another**, in order. A category starts only when the previous one has completed successfully.", zh: "所选类别构成一个**批次**，并**依次**处理。只有前一个类别成功完成后，下一个类别才会开始。" },
      { en: "Within a category, one request is made for every prompt, for the chosen engine and location. Up to five requests are in flight at the same time.", zh: "在一个类别内，针对所选引擎和地区为每条提示词发出一次请求，最多同时有五个请求在进行。" },
      { en: "Each answer, together with the engine's original reply, is saved as a **response**.", zh: "每条回答连同引擎的原始返回内容，都会作为一条**回答**保存。" },
      { en: "When every prompt in the category is finished, the results are processed, checked and published (see [Data Processing](/user-guide/data-processing#publication)).", zh: "当类别内所有提示词都完成后，结果会被处理、校验并发布（参见[数据处理](/user-guide/data-processing#publication)）。" },
    ] },

    { t: "figure", id: "run-flow", caption: {
      en: "What happens to each prompt during a tracking run.",
      zh: "追踪运行期间每条提示词的处理过程。",
    } },

    { t: "h3", text: { en: "Handling Failed Requests", zh: "请求失败时" } },
    { t: "p", text: {
      en: "Occasional failures are normal: a provider may be briefly overloaded or may limit the rate of requests. The platform therefore retries momentary rejections (such as a rate limit or a server error) up to four times, waiting a little longer each time (roughly 2, 4, 6 and 8 seconds), and gives up retrying once a run has been going for about 90 seconds. If the account has run out of credit and nothing at all succeeds, the run stops early and reports the reason instead of waiting out every retry.",
      zh: "偶尔失败是正常的：服务商可能暂时过载，或限制请求频率。因此，对于短暂的拒绝（例如限流或服务器错误），平台最多重试四次，每次等待时间略长（大约 2、4、6、8 秒）；单次运行持续约 90 秒后便不再发起新的重试。如果账户额度耗尽且完全没有请求成功，运行会提前停止并报告原因，而不是等完所有重试。",
    } },
    { t: "p", text: {
      en: "A response that still fails, or that comes back empty, is marked **failed**. Failed responses are kept for diagnosis but are excluded from every calculation: they are neither counted as a mention nor as an opportunity to be mentioned. If a batch is interrupted, the Dashboard offers **Resume Batch**, which skips the categories already completed and continues with the rest, using the engine the batch started with.",
      zh: "仍然失败或返回空内容的回答会被标记为**失败**。失败的回答会保留以便排查，但不参与任何计算：它既不算作一次提及，也不算作一次被提及的机会。如果批次被中断，仪表板会提供**继续批次**，跳过已完成的类别，用批次开始时的引擎继续处理其余类别。",
    } },

    { t: "figure", id: "retry", caption: {
      en: "Retry schedule for a momentary failure. The waits are approximate.",
      zh: "短暂失败时的重试安排，等待时间为近似值。",
    } },

    { t: "h3", text: { en: "Permitted Tracking Frequency", zh: "追踪的运行频率" } },
    { t: "p", text: {
      en: "To keep the time series comparable and the cost predictable, a project is tracked **once per engine per day** by an administrator. Days are counted in Malaysia Time (Asia/Kuala_Lumpur), the same clock the whole platform uses for dates. A second attempt on the same day is declined with a message saying when the next run becomes available. A Superadmin may deliberately re-run a day, in which case the new run **replaces** that day's earlier results, including their stored responses.",
      zh: "为保证时间序列可比并使成本可控，管理员对每个项目**每个引擎每天追踪一次**。日期按马来西亚时间（Asia/Kuala_Lumpur）计算，整个平台的日期都使用这一时钟。同一天再次尝试会被拒绝，并提示下一次可运行的时间。超级管理员可以有意重新运行某一天，此时新的运行会**替换**当天先前的结果，包括已保存的回答。",
    } },

    { t: "h2", id: "stored", text: { en: "Data Stored for Each Response", zh: "每条回答保存哪些内容" } },
    { t: "ul", items: [
      { en: "The prompt, its category and language, and the engine, model and tracking location used.", zh: "提示词、其类别和语言，以及所用的引擎、模型和追踪地区。" },
      { en: "The full text of the answer and the engine's complete original reply (viewable on the Responses page as JSON).", zh: "回答的完整文本，以及引擎的完整原始返回内容（可在回答页面以 JSON 形式查看）。" },
      { en: "The web pages the engine cited, and any further pages it consulted while searching.", zh: "引擎引用的网页，以及它在搜索过程中查阅的其他页面。" },
      { en: "The start and finish times, the status (completed or failed) and, for a failure, the error message.", zh: "开始和结束时间、状态（完成或失败），失败时还有错误信息。" },
      { en: "A snapshot of the project settings and the instruction version in force, so that a result can always be traced to the conditions that produced it.", zh: "生效时的项目设置快照和指令版本，使任何结果都可以追溯到产生它的条件。" },
    ] },

    { t: "h2", id: "samples", text: { en: "Sample Runs Versus Tracking Runs", zh: "样本运行与追踪运行" } },
    { t: "p", text: {
      en: "The **Samples** page lets you try prompts without affecting your official figures. It is the right place to experiment with new wording before adding a prompt to the library.",
      zh: "**样本**页面让您可以在不影响正式数据的情况下试验提示词，适合在把新提示词加入提示词库之前先行测试其措辞。",
    } },
    { t: "table", head: [{ en: "", zh: "" }, { en: "Tracking Run", zh: "追踪运行" }, { en: "Sample Run", zh: "样本运行" }], rows: [
      [{ en: "Prompts Used", zh: "使用的提示词" }, { en: "All prompts in the chosen categories", zh: "所选类别中的全部提示词" }, { en: "Up to 25 prompts you select", zh: "您选择的最多 25 条提示词" }],
      [{ en: "Stored in the Platform", zh: "是否保存" }, { en: "Yes", zh: "是" }, { en: "No: temporary, replaced by the next sample run", zh: "否：临时数据，下一次样本运行会将其替换" }],
      [{ en: "Appears in Dashboard and Analytics", zh: "是否出现在仪表板和分析中" }, { en: "Yes", zh: "是" }, { en: "No", zh: "否" }],
      [{ en: "Who May Start It", zh: "谁可以启动" }, { en: "Admins and Superadmins, once per engine per day", zh: "管理员和超级管理员，每个引擎每天一次" }, { en: "Users with access to the page", zh: "有权访问该页面的用户" }],
    ] },
    { t: "callout", kind: "warning", text: {
      en: "Every prompt sent to an engine is one billable request on your organisation's API key. Reading the companies named in each answer (see [Data Processing](/user-guide/data-processing#extraction)) may add further requests, so actual charges can be somewhat higher than the number of prompts suggests.",
      zh: "发送给引擎的每条提示词都是贵机构 API 密钥上的一次计费请求。识别每条回答中提到的公司（参见[数据处理](/user-guide/data-processing#extraction)）可能产生额外请求，因此实际费用可能略高于提示词数量所显示的水平。",
    } },

    { t: "h2", id: "why-daily", text: { en: "Rationale for Repeated Collection", zh: "为什么要反复收集回答" } },
    { t: "p", text: {
      en: "An AI engine does not look answers up in a fixed table. It composes each answer afresh, from search results that themselves change, so the same question can receive a somewhat different answer tomorrow. A single day's result is therefore best regarded as one **sample** of the engine's behaviour. Collecting samples regularly builds a time series from which a genuine trend can be told apart from ordinary day-to-day variation. [Limitations](/user-guide/limitations) discusses this further.",
      zh: "AI 引擎并不是从固定的表格中查找答案。它每次都根据本身也在变化的搜索结果重新组织回答，因此同一个问题明天可能得到略有不同的答案。所以，单日结果最好被看作引擎行为的一个**样本**。定期收集样本可以形成时间序列，从而把真实趋势与日常的正常波动区分开来。[局限性](/user-guide/limitations)一页对此有进一步讨论。",
    } },
  ],
};
