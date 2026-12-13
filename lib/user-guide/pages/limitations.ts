import type { GuidePage } from "../types";

export const limitations: GuidePage = {
  slug: "limitations",
  title: { en: "Limitations", zh: "局限性" },
  summary: {
    en: "An honest account of what the figures can and cannot show, so that they are used with appropriate confidence.",
    zh: "坦诚说明这些数据能说明什么、不能说明什么，以便以恰当的信心使用它们。",
  },
  minutes: 6,
  blocks: [
    { t: "p", text: {
      en: "Every measurement instrument has limits, and a responsible user knows them. The platform is built to be transparent and reproducible, but it measures a moving and partly opaque target. The points below are not defects to be hidden; they are the conditions under which the numbers should be read.",
      zh: "任何测量工具都有其局限，负责任的使用者应当了解这些局限。平台的设计追求透明和可复现，但它测量的对象是不断变化且部分不透明的。以下各点并非需要掩盖的缺陷，而是解读数字时应当了解的前提条件。",
    } },

    { t: "h2", id: "sampling", text: { en: "Sampling and Variability", zh: "抽样与波动" } },
    { t: "ul", items: [
      { en: "Each prompt is answered **once per engine per day**. Engines compose answers freshly, so the same prompt may be answered differently tomorrow even if nothing about the company changed.", zh: "每条提示词**每个引擎每天回答一次**。引擎每次都会重新组织回答，因此即使公司没有任何变化，同一条提示词明天也可能得到不同的回答。" },
      { en: "The number of prompts is limited (at most 50 per project), so a category may rest on only a handful of responses and move in coarse steps.", zh: "提示词数量有限（每个项目最多 50 条），因此某个类别可能只依赖少数几条回答，数值以较大的步长变动。" },
      { en: "A trend becomes trustworthy through repetition. A single point is an observation, not a conclusion.", zh: "趋势要靠重复才变得可信。单个数据点只是一次观察，而非结论。" },
    ] },

    { t: "h2", id: "representativeness", text: { en: "Representativeness of the Answers", zh: "回答的代表性" } },
    { t: "ul", items: [
      { en: "The platform asks engines through their programming interfaces, with web search on wherever the engine supports it, and a neutral instruction. This is a controlled, repeatable condition, but it is not identical to what a person sees in a consumer chat app, which may add personalisation, conversation history or other features.", zh: "平台通过引擎的编程接口提问，在引擎支持时开启网络搜索并使用中立指令。这是受控且可重复的条件，但与普通人在消费级聊天应用中看到的并不完全相同，后者可能包含个性化、对话历史或其他功能。" },
      { en: "Location is communicated as an approximate country. It does not reproduce a particular city, device or user.", zh: "地区以大致的国家形式传达，并不能复现某个具体的城市、设备或用户。" },
      { en: "Prompts are a **chosen** set of questions. The figures describe visibility for those questions, not for everything customers might ask.", zh: "提示词是**选定**的一组问题。数据描述的是这些问题上的可见度，而非客户可能提出的所有问题。" },
      { en: "Results are tied to the model selected at the time. A change of model can change the results, and the model is recorded with each response so that this can be traced.", zh: "结果与当时所选的模型相关。更换模型可能改变结果，每条回答都记录了所用模型，以便追溯。" },
    ] },

    { t: "h2", id: "matching", text: { en: "Name Matching", zh: "名称匹配" } },
    { t: "ul", items: [
      { en: "A mention is recognised only if it matches a **registered name**. A variant that nobody listed (a nickname, a new product name, a transliteration) will be missed.", zh: "只有与**已登记的名称**匹配，才会被识别为提及。无人登记的变体（昵称、新的产品名称、音译写法）会被漏掉。" },
      { en: "A name that is also an ordinary word, or that belongs to another organisation, can produce false matches. A short Chinese name may coincide with an unrelated company of similar name.", zh: "同时是普通词汇或属于其他组织的名称，可能产生误匹配。简短的中文名称可能与名称相近的无关公司重合。" },
      { en: "A mention is a mention, whatever its tone. The platform does not judge whether the engine spoke favourably or unfavourably of the company.", zh: "提及就是提及，不论语气如何。平台不判断引擎对公司的评价是正面还是负面。" },
      { en: "Details such as how hyphenated words or domain-style names are treated can matter in edge cases. When a result looks wrong, read the answer on the Responses page.", zh: "在边缘情况下，连字符词语或域名式名称的处理方式等细节可能产生影响。当结果看起来不对时，请在回答页面阅读原文。" },
    ] },

    { t: "h2", id: "citation-limits", text: { en: "Citations", zh: "引用" } },
    { t: "ul", items: [
      { en: "Citations come from the source information the engine returns. Engines differ in how much they return, and some answers carry no source information at all. Older answers may lack source addresses in a searchable form.", zh: "引用来自引擎返回的来源信息。各引擎返回的信息量不同，有些回答完全没有来源信息。较早的回答可能缺少可检索形式的来源地址。" },
      { en: "A page is attributed to a company **only by its website**. Content about the company on somebody else's site counts as an external citation, not as one of the company's pages.", zh: "页面**仅按网站**归属于公司。他人网站上有关该公司的内容，算作外部引用，而不是公司的页面。" },
      { en: "A citation shows that an engine **used** a page, not that the page was read by the user, and not how much it influenced the answer.", zh: "引用只表明引擎**使用**了某个页面，并不表明用户读了该页面，也不表明它对回答的影响有多大。" },
    ] },

    { t: "h2", id: "comparison", text: { en: "Competitors and Ranks", zh: "竞争对手与排名" } },
    { t: "ul", items: [
      { en: "A rank is relative to the **registered** competitors. Leaving out an important rival makes the company look better placed than it is.", zh: "排名是相对于**已登记**竞争对手而言的。遗漏重要对手会使公司看起来比实际排位更靠前。" },
      { en: "Different days and categories may have different ranking populations. A rank of 2/4 and a rank of 2/12 are not equally impressive; always read the number after the slash.", zh: "不同日期和类别的排名总体数可能不同。2/4 与 2/12 的含义并不相同；请始终留意斜杠后面的数字。" },
      { en: "Changing the competitor list, mention terms or prompts affects comparability over time. The platform keeps history where it can be reproduced and leaves a result unchanged where it cannot.", zh: "更改竞争对手名单、提及词或提示词会影响跨时间的可比性。平台在能够复现的地方保留历史，在无法复现的地方则让结果保持原样。" },
      { en: "A few older results (from the early weeks of tracking) rest on incomplete stored answers or lack a verified population. They are kept as they were rather than rewritten.", zh: "少数较早的结果（来自追踪最初几周）依赖不完整的已存回答，或缺少经验证的总体数。它们保持原样，不予改写。" },
    ] },

    { t: "h2", id: "audit-limits", text: { en: "The Website Audit", zh: "网站审计" } },
    { t: "ul", items: [
      { en: "The audit is automated and uses heuristics. Some checks (such as the quality of experience and expertise) are judged by an AI model and are therefore themselves approximate.", zh: "审计是自动化的，并使用启发式方法。部分检查（例如经验和专业性的质量）由 AI 模型判断，因此本身也只是近似的。" },
      { en: "It was designed around English-language pages and is not calibrated for Chinese text.", zh: "它是围绕英文页面设计的，尚未针对中文文本校准。" },
      { en: "It examines the homepage and up to twelve key pages; a large site is sampled, not exhaustively crawled. Performance is a static estimate, and off-site signals such as backlinks and news coverage are not measured.", zh: "它检查首页和最多十二个重点页面；对大型网站是抽样检查，而非穷尽式抓取。性能是静态估计，反向链接和新闻报道等站外信号未被测量。" },
    ] },

    { t: "h2", id: "other", text: { en: "Other Considerations", zh: "其他条件" } },
    { t: "ul", items: [
      { en: "All dates are in Malaysia Time. A run late in the evening elsewhere may belong to the next calendar day here.", zh: "所有日期均为马来西亚时间。其他地区深夜进行的运行，在这里可能属于下一个日历日。" },
      { en: "A run depends on the engine provider being available and on the project's API credit. A provider outage or exhausted credit can leave a category incomplete; failed responses are excluded, not counted as misses.", zh: "运行取决于引擎服务商的可用性和项目的 API 额度。服务商故障或额度耗尽可能导致某个类别不完整；失败的回答会被排除，而不会被当作未提及。" },
    ] },
    { t: "callout", kind: "note", text: {
      en: "None of this makes the figures unreliable. It means they are best used for **comparison over time and against competitors under identical conditions**, which is exactly what the platform is designed to support, rather than as an absolute statement of how a company is perceived.",
      zh: "这些并不意味着数据不可靠，而是说明数据最适合用于**在相同条件下进行跨时间和与竞争对手的比较**，这恰恰是平台所要支持的用途，而不应当被当作对公司如何被看待的绝对判断。",
    } },
  ],
};
