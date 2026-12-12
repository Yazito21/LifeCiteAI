import type { GuidePage } from "../types";

export const aiEngines: GuidePage = {
  slug: "ai-engines",
  title: { en: "Understanding the AI Engines", zh: "了解 AI 引擎" },
  summary: {
    en: "How each of the eight AI engines in the platform produces an answer to a prompt: from stored knowledge, from live web search, or from a mixture of both.",
    zh: "平台中的八个 AI 引擎如何针对提示词生成回答：依靠已存储的知识、实时网络搜索，还是两者兼用。",
  },
  minutes: 10,
  blocks: [
    { t: "p", text: {
      en: "Every figure on the platform begins with an answer written by an AI engine. A reader who understands **how that answer is produced** is better placed to judge what the figures mean, and to explain them to a client without overstating or understating what they show. This page describes, engine by engine, what the platform does when it puts a prompt to each of the eight engines, and in particular whether the engine answers from **stored knowledge**, from **live web search**, or from a mixture of both.",
      zh: "平台上的每一项数据都始于 AI 引擎写出的一段回答。读者若了解**这段回答是如何产生的**，就能更好地判断数据的含义，并向客户解释这些数据，而不会夸大或低估它们所能说明的内容。本页逐一说明：当平台向八个引擎中的每一个提出提示词时，会发生什么；尤其是引擎依靠**已存储的知识**、**实时网络搜索**，还是两者兼用来作答。",
    } },
    { t: "callout", kind: "note", title: { en: "A note on the word \"memory\"", zh: "关于“记忆”一词的说明" }, text: {
      en: "In this page, **stored knowledge** means what a language model absorbed during training. It is not a memory of earlier conversations. The platform sends every prompt as a **fresh, independent request** with no chat history and no user account behind it, so an engine cannot remember a previous prompt, a previous run or a previous client.",
      zh: "在本页中，**已存储的知识**指语言模型在训练期间所吸收的内容，而不是对以往对话的记忆。平台把每条提示词都作为**全新、独立的请求**发出，既没有聊天记录，也没有用户账户，因此引擎不可能记得之前的提示词、之前的运行或之前的客户。",
    } },

    { t: "h2", id: "two-sources", text: { en: "Two Sources of an Answer", zh: "回答的两种来源" } },
    { t: "p", text: {
      en: "An AI answer engine is a language model, often accompanied by tools. When it answers, it may draw on two different sources, and the distinction underlies everything else on this page.",
      zh: "AI 回答引擎是一个语言模型，通常还配有若干工具。它作答时可以利用两种不同的来源，这一区分是本页其余内容的基础。",
    } },
    { t: "table", head: [{ en: "", zh: "" }, { en: "Stored Knowledge", zh: "已存储的知识" }, { en: "Live Web Search", zh: "实时网络搜索" }], rows: [
      [{ en: "**What it is**", zh: "**是什么**" }, { en: "Patterns and facts the model absorbed while it was being trained.", zh: "模型在训练过程中所吸收的规律和事实。" }, { en: "Web pages the engine finds and reads at the moment the question is asked.", zh: "引擎在提问的当下查找并读取的网页。" }],
      [{ en: "**Strength**", zh: "**优势**" }, { en: "Broad, fast and always available.", zh: "覆盖面广、速度快，并且始终可用。" }, { en: "Current, specific and traceable to named pages.", zh: "内容最新、具体，并且可追溯到具体网页。" }],
      [{ en: "**Weakness**", zh: "**不足**" }, { en: "Fixed at a point in time; prone to gaps and out-of-date facts; no sources to show.", zh: "停留在某个时间点；容易有空白和过时的事实；无法给出来源。" }, { en: "Only as good as the pages found; the engine decides what to search for and which results to trust.", zh: "只能和所找到的网页一样好；搜什么、信任哪些结果，都由引擎决定。" }],
      [{ en: "**How a company influences it**", zh: "**公司如何影响它**" }, { en: "Slowly and indirectly: by being consistently and credibly described across the web over time.", zh: "缓慢而间接：长期在全网被一致且可信地描述。" }, { en: "Quickly and directly: by having clear, credible pages that a search can find today.", zh: "迅速而直接：拥有今天就能被搜索到的清晰、可信的网页。" }],
    ] },
    { t: "p", text: {
      en: "Most engines in the platform are given **both**: the engine always has its stored knowledge, and is additionally provided with a web search tool that it may use while composing the answer. The platform's standing instruction asks the engine to research the question with web search, and an engine given the tool will usually do so. The decision to search, and what to search for, nevertheless remains the engine's own, and it can differ from one run to the next.",
      zh: "平台中的大多数引擎**两者兼有**：引擎始终拥有其已存储的知识，同时还被提供了一个网络搜索工具，可在组织答案时使用。平台的固定指令会要求引擎借助网络搜索研究问题，获得该工具的引擎通常也会这样做。不过，是否搜索、搜索什么，仍由引擎自行决定，而且每次运行都可能不同。",
    } },
    { t: "figure", id: "engine-spectrum", caption: {
      en: "The eight engines, arranged by how the platform lets them answer. One relies on stored knowledge alone, six combine stored knowledge with web search, and one is built around search.",
      zh: "八个引擎按平台让它们作答的方式排列。一个仅依靠已存储的知识，六个把已存储的知识与网络搜索结合起来，另一个则以搜索为核心构建。",
    } },

    { t: "h2", id: "request", text: { en: "How the Platform Asks the Question", zh: "平台如何提出问题" } },
    { t: "p", text: {
      en: "The platform reaches each engine through the provider's programming interface (API), the same channel that businesses use to build their own applications. A single request carries three things: the prompt exactly as it was written, a short standing instruction that casts the engine as an impartial research assistant (it never names the tracked company), and, where the engine supports it, an approximate location. Where an engine permits it, the randomness setting is kept low so that repeated runs vary as little as possible. See [Data Collection](/user-guide/data-collection#neutral-prompt).",
      zh: "平台通过服务商的编程接口（API）访问每个引擎，这正是企业构建自有应用时所用的同一渠道。一次请求包含三项内容：按原文发送的提示词、一条把引擎设定为中立研究助手的简短固定指令（指令从不提及被追踪的公司），以及在引擎支持时附带的大致地区信息。在引擎允许的情况下，随机性参数会保持在较低水平，使重复运行的差异尽可能小。参见[数据收集](/user-guide/data-collection#neutral-prompt)。",
    } },
    { t: "figure", id: "engine-request", caption: {
      en: "One request and one answer. The engine combines its stored knowledge with a live search when it searches, and the platform stores the answer together with whatever sources the engine returns.",
      zh: "一次请求，一次回答。引擎在搜索时会把已存储的知识与实时搜索相结合，平台则把回答连同引擎返回的来源一并保存。",
    } },

    { t: "h2", id: "summary", text: { en: "The Eight Engines at a Glance", zh: "八个引擎一览" } },
    { t: "table", head: [{ en: "Engine", zh: "引擎" }, { en: "Group", zh: "分组" }, { en: "How It Answers", zh: "作答方式" }, { en: "Sources Recorded", zh: "是否记录来源" }, { en: "Location Signal", zh: "地区信息" }], rows: [
      [{ en: "**ChatGPT**", zh: "**ChatGPT**" }, { en: "Global", zh: "全球" }, { en: "Stored knowledge plus web search", zh: "已存储的知识加网络搜索" }, { en: "Yes", zh: "是" }, { en: "Sent", zh: "会发送" }],
      [{ en: "**Gemini**", zh: "**Gemini**" }, { en: "Global", zh: "全球" }, { en: "Stored knowledge plus Google Search", zh: "已存储的知识加 Google 搜索" }, { en: "Yes", zh: "是" }, { en: "Not sent", zh: "不发送" }],
      [{ en: "**Perplexity**", zh: "**Perplexity**" }, { en: "Global", zh: "全球" }, { en: "Search-led: built around live search", zh: "以搜索为主导：围绕实时搜索构建" }, { en: "Yes", zh: "是" }, { en: "Sent", zh: "会发送" }],
      [{ en: "**Claude**", zh: "**Claude**" }, { en: "Global", zh: "全球" }, { en: "Stored knowledge plus web search (up to five searches per answer)", zh: "已存储的知识加网络搜索（每个回答最多搜索五次）" }, { en: "Yes", zh: "是" }, { en: "Sent", zh: "会发送" }],
      [{ en: "**DeepSeek**", zh: "**DeepSeek（深度求索）**" }, { en: "China", zh: "中国" }, { en: "Stored knowledge only: no web search", zh: "仅凭已存储的知识：不使用网络搜索" }, { en: "No", zh: "否" }, { en: "Not applicable", zh: "不适用" }],
      [{ en: "**Doubao**", zh: "**豆包**" }, { en: "China", zh: "中国" }, { en: "Stored knowledge plus web search", zh: "已存储的知识加网络搜索" }, { en: "Yes", zh: "是" }, { en: "Not sent", zh: "不发送" }],
      [{ en: "**Kimi**", zh: "**Kimi**" }, { en: "China", zh: "中国" }, { en: "Stored knowledge plus web search (in up to six rounds)", zh: "已存储的知识加网络搜索（最多六轮）" }, { en: "No", zh: "否" }, { en: "Not sent", zh: "不发送" }],
      [{ en: "**Qwen**", zh: "**通义千问**" }, { en: "China", zh: "中国" }, { en: "Stored knowledge plus web search", zh: "已存储的知识加网络搜索" }, { en: "Yes", zh: "是" }, { en: "Not sent", zh: "不发送" }],
    ] },
    { t: "p", text: {
      en: "The *location signal* is the approximate country (and time zone) that the platform passes to the search when the project has a tracking location other than *Global*. The model used by each engine is chosen in **Settings** and is recorded with every response.",
      zh: "*地区信息*指当项目的追踪地区不是*全球*时，平台传给搜索的大致国家（及时区）。各引擎使用的模型在**设置**中选择，并随每条回答一并记录。",
    } },

    { t: "h2", id: "engine-detail", text: { en: "The Engines in More Detail", zh: "各引擎详解" } },
    { t: "h3", text: { en: "ChatGPT, Gemini, Claude, Doubao and Qwen: Stored Knowledge Plus Web Search", zh: "ChatGPT、Gemini、Claude、豆包与通义千问：已存储的知识加网络搜索" } },
    { t: "p", text: {
      en: "These five are given a web search tool alongside the model. When a prompt calls for current or specific information, the engine can issue searches, read what comes back and write an answer that combines the retrieved material with what it already knows. Each returns the pages it relied on, which the platform records as **citations** and, where the engine reports further pages it read, as **research sources**. Gemini searches through Google Search; Claude is limited by the platform to five searches per answer.",
      zh: "这五个引擎在模型之外还被提供了网络搜索工具。当提示词涉及最新或具体的信息时，引擎可以发起搜索、阅读返回的内容，并把检索到的材料与自身已有的知识结合起来写出回答。它们都会返回所依据的网页，平台将其记录为**引用**；若引擎还报告了读过的其他网页，则记录为**研究来源**。Gemini 通过 Google 搜索进行检索；平台把 Claude 限制为每个回答最多搜索五次。",
    } },
    { t: "p", text: {
      en: "Because the engine chooses whether and how to search, the balance between stored knowledge and fresh material varies. A question about an established company may be answered largely from stored knowledge; a question about a recent product, a price or a local service is more likely to trigger a search.",
      zh: "由于是否搜索、如何搜索都由引擎决定，已存储的知识与最新材料之间的比例会有所不同。关于老牌公司的问题，可能主要凭已存储的知识回答；关于新产品、价格或本地服务的问题，则更可能触发搜索。",
    } },
    { t: "h3", text: { en: "Perplexity: Search-Led", zh: "Perplexity：以搜索为主导" } },
    { t: "p", text: {
      en: "Perplexity is designed as an answer engine built around search rather than a language model to which search has been added. The platform does not need to switch a search tool on: the engine retrieves pages as part of its normal operation, composes the answer from them and returns the list of results it used. Of the eight engines, it is the one whose answers rest most heavily on live web content.",
      zh: "Perplexity 是围绕搜索构建的回答引擎，而不是后来才加入搜索功能的语言模型。平台无需为它开启搜索工具：检索网页是引擎正常运作的一部分，它依据检索到的网页组织回答，并返回所用的结果列表。在八个引擎中，它的回答最依赖实时的网络内容。",
    } },
    { t: "h3", text: { en: "Kimi: Web Search Without Recorded Sources", zh: "Kimi：有网络搜索，但不记录来源" } },
    { t: "p", text: {
      en: "Kimi is given its built-in web search, and the platform allows it up to six rounds of searching before it must answer. The engine searches and writes its answer, but the platform's connection does not receive a list of the pages used. Kimi answers therefore **contribute to mention-based figures but not to citation figures**.",
      zh: "Kimi 被赋予其内置的网络搜索功能，平台允许它在作答之前最多进行六轮搜索。引擎会搜索并写出回答，但平台的接口收不到所用网页的列表。因此，Kimi 的回答**会计入基于提及的数据，但不会计入引用数据**。",
    } },
    { t: "h3", text: { en: "DeepSeek: Stored Knowledge Only", zh: "DeepSeek：仅凭已存储的知识" } },
    { t: "p", text: {
      en: "The platform calls DeepSeek as a plain chat model, with no web search. Its answer is therefore drawn entirely from what the model learned in training, and it returns no sources. This makes DeepSeek a useful measure of how well a company is **already known** to the model, independent of what its website says today, but it also means that a change to the company's website will not be reflected in DeepSeek's answers until the underlying model itself is updated.",
      zh: "平台把 DeepSeek 作为普通聊天模型调用，不启用网络搜索。因此它的回答完全来自模型在训练中所学到的内容，并且不返回任何来源。这使 DeepSeek 成为衡量公司**已被模型认识到何种程度**的有用指标，它不受公司网站当前内容的影响；但这也意味着，公司网站的改动要等到底层模型本身更新后，才会体现在 DeepSeek 的回答中。",
    } },

    { t: "h2", id: "differences", text: { en: "Why the Same Prompt Gets Different Answers", zh: "同一提示词为何得到不同的回答" } },
    { t: "p", text: {
      en: "It is normal for two engines to answer the same prompt differently, and for one engine to answer it differently on two occasions. Four causes account for most of the variation:",
      zh: "两个引擎对同一提示词给出不同回答，或同一引擎在两次回答中有所不同，都是正常现象。大部分差异可归结为四个原因：",
    } },
    { t: "ol", items: [
      { en: "**Different models.** Each engine rests on a different language model, trained on different material and tuned for different purposes.", zh: "**模型不同。** 每个引擎基于不同的语言模型，训练材料和调校目标各不相同。" },
      { en: "**Different searches.** Engines use different search providers and formulate their own queries, so they see different pages even for the same question.", zh: "**搜索不同。** 各引擎使用不同的搜索服务，并自行拟定查询词，因此即使面对同一个问题，看到的网页也不同。" },
      { en: "**Different choices about searching.** One engine may search where another answers from stored knowledge, and either may change its mind between runs.", zh: "**是否搜索的选择不同。** 一个引擎可能进行搜索，而另一个直接凭已存储的知识作答；两者在不同次运行之间也可能改变做法。" },
      { en: "**Generation is not deterministic.** An answer is composed word by word with an element of chance. Keeping the randomness low reduces, but never removes, this variation.", zh: "**生成并非确定性的。** 回答是逐词生成的，带有一定的随机成分。把随机性保持在较低水平可以减少这种差异，但无法消除。" },
    ] },
    { t: "p", text: {
      en: "This is why the platform collects each prompt repeatedly and reports pooled results rather than single answers, and why it lets you compare engines rather than blending them blindly. See [Data Collection](/user-guide/data-collection#why-daily) and [Limitations](/user-guide/limitations).",
      zh: "这正是平台对每条提示词重复收集、并报告汇总结果而不是单个回答的原因，也是平台允许您对比各引擎、而不是盲目混合它们的原因。参见[数据收集](/user-guide/data-collection#why-daily)和[局限性](/user-guide/limitations)。",
    } },

    { t: "h2", id: "reading", text: { en: "What This Means When Reading the Results", zh: "这对解读结果意味着什么" } },
    { t: "ul", items: [
      { en: "**Citation figures reflect only some engines.** DeepSeek and Kimi return no source lists, so they add nothing to the citation figures. A low citation count for these two engines is a consequence of how they are called, not a sign of poor visibility.", zh: "**引用数据只反映部分引擎。** DeepSeek 和 Kimi 不返回来源列表，因此不会增加引用数据。这两个引擎的引用数偏低，是它们的调用方式所致，并不表示可见度差。" },
      { en: "**Different engines respond to different work.** Improvements to a website and to the company's presence elsewhere on the web can show quickly in engines that search. Engines that rely on stored knowledge respond only slowly, as models are updated.", zh: "**不同引擎对不同的工作有反应。** 对网站以及公司在网络其他地方形象的改进，可能很快反映在会搜索的引擎中；主要依靠已存储知识的引擎，则要等模型更新后才会缓慢作出反应。" },
      { en: "**Compare like with like.** Compare an engine with itself over time, or choose the same set of engines when comparing periods. See [Interpreting Results](/user-guide/interpreting-results).", zh: "**横向与纵向都要同类比较。** 请把同一引擎与它自己在不同时期对比，或在对比不同周期时选择同一组引擎。参见[解读结果](/user-guide/interpreting-results)。" },
    ] },

    { t: "h2", id: "consumer-apps", text: { en: "How This Differs From the Consumer Apps", zh: "与面向消费者的应用有何不同" } },
    { t: "p", text: {
      en: "A person who opens the ChatGPT or Gemini app is not using exactly the same service that the platform queries. The consumer app may use a different model or settings, may draw on the person's earlier conversations, and may personalise answers to the individual. The platform's requests are deliberately plain and identical, which makes them **repeatable and comparable** but not a replica of any one person's experience. The results should be read as a controlled measurement of how engines tend to treat the company, not as a record of what a particular customer saw. See [Limitations](/user-guide/limitations).",
      zh: "打开 ChatGPT 或 Gemini 应用的用户，使用的并不完全是平台所调用的同一服务。消费者应用可能使用不同的模型或设置，可能参考用户以往的对话，也可能对个人进行个性化。平台的请求有意保持简洁且完全一致，这使它们**可重复、可比较**，但并不是某一位用户体验的复制品。请把结果理解为对引擎通常如何对待该公司的受控度量，而不是某位客户实际看到内容的记录。参见[局限性](/user-guide/limitations)。",
    } },

    { t: "h2", id: "clients", text: { en: "Explaining This to Clients", zh: "如何向客户解释" } },
    { t: "callout", kind: "tip", title: { en: "A short explanation in plain language", zh: "通俗易懂的简短说明" }, text: {
      en: "\"We put the same set of realistic customer questions to each major AI engine, in a consistent way, and record every answer. Most of these engines combine what they learned in training with a live web search, so they can pick up changes to your website and your presence online. One of them, DeepSeek, answers from training alone. We then count how often, how early and how credibly your company appears, and which of your pages are cited.\"",
      zh: "“我们以一致的方式，把同一组贴近真实客户的问题分别提给各主流 AI 引擎，并记录每一条回答。其中大多数引擎会把训练中学到的内容与实时网络搜索结合起来，因此能够反映您的网站和网络形象所发生的变化；其中的 DeepSeek 则只凭训练所学作答。随后我们统计贵公司出现的频率、先后位置和可信程度，以及哪些页面被引用。”",
    } },
    { t: "faq", items: [
      { q: { en: "Does ChatGPT remember my company from earlier conversations?", zh: "ChatGPT 会记得我们公司在以往对话中出现过吗？" },
        a: { en: "Not in this platform. Each prompt is sent as a fresh request with no chat history or user account, so nothing from earlier prompts carries over. What an engine \"knows\" about a company comes from its training and, where it searches, from the web at that moment.", zh: "在本平台中不会。每条提示词都作为全新请求发出，没有聊天记录或用户账户，因此之前的提示词不会带来任何延续。引擎对某家公司的“了解”，来自它的训练，以及在其搜索时当下的网络内容。" } },
      { q: { en: "Is this what my customers will see?", zh: "这就是我们的客户会看到的内容吗？" },
        a: { en: "It is a close, controlled approximation, not an exact copy. Consumer apps may add personalisation or use different settings, so individual customers can see different answers. See [Limitations](/user-guide/limitations).", zh: "这是一种接近且受控的近似，而不是精确的复制。消费者应用可能加入个性化或使用不同的设置，因此个别客户看到的回答可能不同。参见[局限性](/user-guide/limitations)。" } },
      { q: { en: "Why does DeepSeek show no citations?", zh: "为什么 DeepSeek 没有引用？" },
        a: { en: "The platform calls DeepSeek without web search, so it answers from training alone and has no pages to cite. Its mentions are still counted.", zh: "平台调用 DeepSeek 时不启用网络搜索，因此它仅凭训练所学作答，没有可引用的网页。它的提及仍会被计入。" } },
      { q: { en: "If we improve the website, will every engine notice?", zh: "如果我们改进了网站，所有引擎都会注意到吗？" },
        a: { en: "The engines that search the web can, and often do so within days or weeks. Engines that answer from stored knowledge only change when their underlying model is updated, which the company cannot control or predict.", zh: "会搜索网络的引擎可以，而且常常在数天或数周内就能察觉。只凭已存储的知识作答的引擎，则要等到其底层模型更新才会变化，这是公司既无法控制也无法预测的。" } },
      { q: { en: "Can an engine be wrong about us?", zh: "引擎会对我们做出错误的描述吗？" },
        a: { en: "Yes. Engines can repeat outdated or mistaken information, especially from stored knowledge. This is why the framework stresses accurate, consistent facts and why the platform stores every answer for review. See [AI Visibility, AEO and GEO](/user-guide/ai-visibility).", zh: "会。引擎可能重复过时或错误的信息，尤其是来自已存储知识的内容。这正是框架强调准确、一致的事实，以及平台保存每条回答以供审阅的原因。参见 [AI 可见度、AEO 与 GEO](/user-guide/ai-visibility)。" } },
    ] },
    { t: "cards", items: [
      { title: { en: "Data Collection", zh: "数据收集" }, text: { en: "How prompts are sent and answers stored.", zh: "提示词如何发送、回答如何保存。" }, href: "/user-guide/data-collection" },
      { title: { en: "Limitations", zh: "局限性" }, text: { en: "What the figures can and cannot show.", zh: "这些数据能说明什么、不能说明什么。" }, href: "/user-guide/limitations" },
    ] },
  ],
};
