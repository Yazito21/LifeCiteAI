import type { GuidePage } from "../types";

export const interpretingResults: GuidePage = {
  slug: "interpreting-results",
  title: { en: "Interpreting Results", zh: "解读结果" },
  summary: {
    en: "How to read the figures sensibly, how to investigate a number that surprises you, and how to keep the setup in good order so that the results stay trustworthy.",
    zh: "如何合理地解读数据，如何调查令您意外的数字，以及如何保持设置整洁，使结果始终值得信赖。",
  },
  minutes: 8,
  blocks: [
    { t: "p", text: {
      en: "A figure is only useful if it leads to a sound decision. This page offers a method for reading the numbers, a short diagnostic routine for puzzling results, and some habits that keep the underlying data clean.",
      zh: "数据只有促成正确的决策才有价值。本页提供解读数字的方法、针对异常结果的简短排查流程，以及保持底层数据整洁的一些习惯。",
    } },

    { t: "h2", id: "reading", text: { en: "Reading the Figures Together", zh: "把数字放在一起解读" } },
    { t: "p", text: {
      en: "No single metric tells the whole story. Each answers a different question, and the useful insight often lies in how they differ.",
      zh: "没有任何单一指标能讲述全部故事。每个指标回答不同的问题，有价值的洞察往往来自它们之间的差异。",
    } },
    { t: "table", head: [{ en: "If you see…", zh: "如果您看到…" }, { en: "It may mean…", zh: "可能意味着…" }], rows: [
      [{ en: "High score, but a poor rank", zh: "得分高，排名却靠后" }, { en: "The company is often mentioned, but competitors are mentioned even more often. The whole category is visible; the company is not leading it.", zh: "公司经常被提到，但竞争对手被提到得更多。整个类别的可见度都高，公司并未处于领先地位。" }],
      [{ en: "Good score, but a high (poor) average position", zh: "得分不错，但平均位置数值偏高（较差）" }, { en: "The company appears, but late in the answer, after the engine has named others. Being named is not the same as being recommended first.", zh: "公司会出现，但在引擎先提到其他公司之后才被提到。被提及并不等于被优先推荐。" }],
      [{ en: "Share of voice is low but the score is decent", zh: "声量份额低但得分尚可" }, { en: "The company appears in many answers but is named briefly, while competitors are discussed at length.", zh: "公司出现在许多回答中，但只是被简短提及，而竞争对手被详细论述。" }],
      [{ en: "Strong mentions, few citations of the company's pages", zh: "提及很多，但公司页面被引用很少" }, { en: "Engines know the company from other sources (news, directories, reviews) rather than from its own website. Check *All Cited Pages* to see which sources they use.", zh: "引擎是通过其他来源（新闻、目录、评论）而不是公司自己的网站了解公司的。请查看*所有被引用页面*，了解引擎使用了哪些来源。" }],
      [{ en: "One engine much higher than the others", zh: "某个引擎的得分远高于其他引擎" }, { en: "Engines draw on different sources. Look at the engine-by-engine cards on the Analytics page and read that engine's answers.", zh: "各引擎采用的来源不同。请查看分析页面中按引擎划分的卡片，并阅读该引擎的回答。" }],
    ] },

    { t: "h2", id: "trends", text: { en: "Trends Over Single Days", zh: "看趋势，而不是单日" } },
    { t: "ul", items: [
      { en: "Treat one day's figure as a sample. Wait for several runs before concluding that something has changed.", zh: "把单日数据当作一个样本。等多次运行之后，再判断是否真的发生了变化。" },
      { en: "Remember the granularity: with few responses in a category, one answer moves the score by several points. Compare **Overall**, which pools more answers, before reading much into a small category.", zh: "留意颗粒度：类别内回答较少时，一条回答就会使得分变动好几个百分点。在对小类别作出过多解读之前，先参考汇总了更多回答的**总体**数据。" },
      { en: "Compare like with like: the same engine, the same location and the same period length. The Dashboard's arrows already compare within one scope.", zh: "比较要同类相比：相同的引擎、相同的地区和相同的周期长度。仪表板上的箭头已经是在同一范围内比较。" },
      { en: "A change in the **prompts**, **mention terms** or **competitor list** can move numbers without any change in how the engines behave. Note when you make such changes, and read the trend around them with care.", zh: "**提示词**、**提及词**或**竞争对手名单**的变动，可能在引擎行为没有任何改变的情况下使数字发生变化。请记录您做出此类更改的时间，并谨慎解读其前后的趋势。" },
    ] },

    { t: "h2", id: "investigate", text: { en: "Investigating Unexpected Figures", zh: "排查令人意外的数字" } },
    { t: "ol", items: [
      { en: "Open **Responses** for the same dates, category and engine. Read several of the actual answers.", zh: "打开**回答**页面，选择相同的日期、类别和引擎，阅读几条实际的回答。" },
      { en: "Check whether the “mentioned” label agrees with what you read. If the company is clearly named but not detected, a name variant is probably missing from the mention terms (see below).", zh: "核对“已提及”标签是否与您所读的内容一致。如果公司明明被点名却没有被识别，很可能是提及词中缺少某个名称变体（见下文）。" },
      { en: "On **Citations**, find which pages were cited for the prompts concerned, and who owns them.", zh: "在**引用**页面中，找出相关提示词引用了哪些页面，以及这些页面属于谁。" },
      { en: "Look at the **Leaderboards** to see whether competitors moved as well. If everyone moved, the cause is probably the engine or the day, not your company.", zh: "查看**排行榜**，看竞争对手是否也发生了变化。如果所有人都变了，原因多半在引擎或日期，而不是您的公司。" },
      { en: "Use **Samples** to test a rewritten prompt without disturbing the official record.", zh: "使用**样本**测试改写后的提示词，而不会干扰正式记录。" },
    ] },

    { t: "h2", id: "setup", text: { en: "Maintaining the Project Setup", zh: "保持设置整洁" } },
    { t: "h3", text: { en: "Mention Terms and Names", zh: "提及词与名称" } },
    { t: "ul", items: [
      { en: "List every way the company is commonly written: full legal name, short name, product names that customers use, and names in other languages. Enter the websites too.", zh: "列出公司常见的所有写法：法定全称、简称、客户常用的产品名称，以及其他语言的名称，同时填入网站。" },
      { en: "Avoid terms that are also ordinary words or that belong to other organisations. A short or common term will produce false mentions. If a local name is doubtful, leave it out until you are sure.", zh: "避免使用同时是普通词汇或属于其他组织的名称。简短或常见的词会产生误判的提及。如果某个本地名称存疑，在确定之前先不要加入。" },
      { en: "Give competitors the same care: a competitor with a missing local-language alias will look weaker than it is, which flatters the company's rank.", zh: "对竞争对手也要同样用心：缺少本地语言别名的竞争对手会显得比实际更弱，从而使公司的排名被高估。" },
    ] },
    { t: "h3", text: { en: "Prompts", zh: "提示词" } },
    { t: "ul", items: [
      { en: "Write prompts the way a real customer would ask them, in the language the customer would use. Include different intentions: discovery (“best…”), comparison, price, and location.", zh: "按真实客户的提问方式撰写提示词，使用客户会用的语言。涵盖不同意图：发现（“最好的……”）、比较、价格和地点。" },
      { en: "Do not name the company in a prompt, and avoid wording that obviously leads towards it.", zh: "不要在提示词中点名公司，也要避免明显引向公司的措辞。" },
      { en: "Keep the prompt set stable. Replacing prompts is sometimes necessary, but it breaks the like-for-like comparison with earlier days.", zh: "保持提示词集合稳定。有时确实需要替换提示词，但这会破坏与先前日期的同类比较。" },
    ] },
    { t: "h3", text: { en: "Competitors", zh: "竞争对手" } },
    { t: "ul", items: [
      { en: "Register the competitors your customers genuinely consider, per category. A rank is only as meaningful as the list it is measured against.", zh: "按类别登记您的客户真正会考虑的竞争对手。排名的意义取决于它所比较的那份名单。" },
      { en: "Use *All Cited Pages* and the Samples page to discover outside names that engines mention often; consider whether any of them belongs on the list.", zh: "借助*所有被引用页面*和样本页面，发现引擎经常提到的外部名称，并考虑其中是否有应该加入名单的。" },
      { en: "After changing the list, use **Recalculate now** if you want earlier days to reflect it.", zh: "更改名单后，如果希望更早的日期也反映这一变化，请使用**立即重新计算**。" },
    ] },

    { t: "h2", id: "acting", text: { en: "Translating Findings into Action", zh: "把发现转化为行动" } },
    { t: "ul", items: [
      { en: "**Low score in a category:** check whether the company's site has clear, citable pages on exactly those topics; consider creating or strengthening them.", zh: "**某类别得分低：** 检查公司网站上是否有针对这些主题的清晰、可被引用的页面；考虑新建或加强这些页面。" },
      { en: "**Competitor pages are cited, yours are not:** compare what those pages offer that yours do not (facts, structure, freshness, supporting evidence).", zh: "**被引用的是竞争对手的页面而非您的：** 比较这些页面具备而您的页面缺少的内容（事实、结构、时效性、佐证）。" },
      { en: "**Outside sites dominate the citations:** these are sources the engines trust. Reviews, directories, news and community sites in your field may be places where the company should be accurately represented.", zh: "**外部网站主导引用：** 这些是引擎信任的来源。您所在领域的评论、目录、新闻和社区网站，可能是公司应当得到准确呈现的地方。" },
      { en: "**Audit weaknesses:** the technical audit lists concrete fixes, such as allowing AI crawlers, adding `llms.txt` or adding structured data. See [Reports and audits](/user-guide/reports-and-audits).", zh: "**审计发现的弱点：** 技术审计会列出具体的修复项，例如允许 AI 爬虫、添加 `llms.txt` 或添加结构化数据。详见[报告与审计](/user-guide/reports-and-audits)。" },
    ] },
    { t: "callout", kind: "tip", text: {
      en: "Record what you changed and when (a page added, a prompt replaced, a competitor listed). A trend is far easier to explain when its cause was written down at the time.",
      zh: "请记录您做过的更改及时间（新增了页面、替换了提示词、添加了竞争对手）。当起因在当时就被记录下来，趋势会更容易解释。",
    } },
  ],
};
