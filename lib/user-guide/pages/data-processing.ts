import type { GuidePage } from "../types";

export const dataProcessing: GuidePage = {
  slug: "data-processing",
  title: { en: "Data Processing", zh: "数据处理" },
  summary: {
    en: "How a stored answer becomes evidence: which responses count, how company names are recognised, how cited web pages are recorded, and how results are checked before they are published.",
    zh: "已保存的回答如何变成证据：哪些回答被计入、如何识别公司名称、如何记录被引用的网页，以及结果在发布前如何校验。",
  },
  minutes: 10,
  blocks: [
    { t: "p", text: {
      en: "Collection leaves the platform with a pile of free-form text. Processing is the stage that reads this text in a disciplined way and records, for every response, three kinds of evidence: whether it is valid, which companies it names (and where), and which web pages it cites. The analysis in the next page uses nothing but this evidence.",
      zh: "收集完成后，平台手中是一堆自由格式的文本。处理阶段以严谨的方式阅读这些文本，并为每条回答记录三类证据：它是否有效、其中提到了哪些公司（以及位置），以及引用了哪些网页。下一页的分析只使用这些证据。",
    } },

    { t: "h2", id: "valid", text: { en: "Step 1: which responses count", zh: "第一步：哪些回答被计入" } },
    { t: "p", text: {
      en: "A response is **valid** when it completed successfully and contains some text. Only valid responses enter the calculations. This rule has two consequences worth remembering.",
      zh: "当一条回答成功完成且包含文本时，它是**有效**的。只有有效回答才进入计算。这条规则有两点值得记住的后果。",
    } },
    { t: "ul", items: [
      { en: "A failed or empty response is removed from the denominator of every score. It cannot lower a score, because the engine never had the chance to mention anybody.", zh: "失败或空的回答会从所有得分的分母中剔除。它不会拉低得分，因为引擎根本没有机会提到任何人。" },
      { en: "Each response is counted once, however many times a company is named inside it.", zh: "每条回答只计一次，无论其中多少次提到某家公司。" },
    ] },

    { t: "h2", id: "mentions", text: { en: "Step 2: recognising company mentions", zh: "第二步：识别公司提及" } },
    { t: "p", text: {
      en: "The platform decides whether a company is mentioned by searching the answer text for the company's **names**. The search is deliberate and rule-based rather than guesswork, so the same text always gives the same result. This is what allows the Responses page to show the same “mentioned” label that the scores were built from.",
      zh: "平台通过在回答文本中搜索公司的**名称**来判断该公司是否被提及。该搜索是有意设计的、基于规则的，而非猜测，因此相同的文本总是得到相同的结果。这也使回答页面能够显示与得分计算一致的“已提及”标签。",
    } },
    { t: "h3", text: { en: "Which names are searched for", zh: "搜索哪些名称" } },
    { t: "ul", items: [
      { en: "**The tracked company:** its name; the *mention terms* and *domains* entered in Settings; its main and other websites; and any aliases registered for it.", zh: "**被追踪公司：** 其名称；在设置中填写的*提及词*和*域名*；主网站和其他网站；以及为其登记的别名。" },
      { en: "**A competitor:** its name, its websites and its aliases from the Competitors page.", zh: "**竞争对手：** 其名称、网站，以及竞争对手页面中的别名。" },
    ] },
    { t: "h3", text: { en: "How the matching behaves", zh: "匹配规则" } },
    { t: "ul", items: [
      { en: "**Case and spacing do not matter.** “lifewood”, “Lifewood” and “LIFEWOOD” are the same; so are “Dr. D” and “Dr D”, because punctuation and spaces between the words of a name are interchangeable.", zh: "**大小写和空格不影响匹配。** “lifewood”“Lifewood”和“LIFEWOOD”相同；“Dr. D”与“Dr D”也相同，因为名称中各词之间的标点和空格可以互换。" },
      { en: "**Whole names only.** In languages that separate words with spaces, a name must stand as a word on its own; it is not found inside a longer word.", zh: "**必须是完整名称。** 在用空格分词的语言中，名称必须作为独立的词出现，不会在更长的词内部被匹配。" },
      { en: "**Accents are forgiving.** A name written with an accent also matches the plain letter (“Nestlé” finds “Nestle”), and full-width letters match their ordinary forms.", zh: "**对重音符号较宽容。** 带重音符号的名称也能匹配不带重音的写法（“Nestlé”可匹配“Nestle”），全角字母可匹配普通字母。" },
      { en: "**Many writing systems are supported.** Chinese, Japanese, Thai and other languages that do not use spaces between words are matched as written. Korean, Arabic, Hebrew and Indic scripts have their own handling of the way particles and prefixes attach to a name.", zh: "**支持多种文字。** 中文、日文、泰文等词间不加空格的语言按原样匹配；韩文、阿拉伯文、希伯来文和印度系文字则各有处理词缀和前缀的规则。" },
      { en: "**Bilingual names work either way.** A name entered as “English name (中文名)” is matched by either part alone.", zh: "**双语名称任一部分均可匹配。** 以“英文名 (中文名)”形式输入的名称，单独使用其中任一部分也能匹配。" },
    ] },
    { t: "h3", text: { en: "Links are not mentions", zh: "链接不算提及" } },
    { t: "p", text: {
      en: "Before matching, the platform blanks out **web addresses and bracketed domain citations** such as “([example.com](https://example.com/page))”. A company that appears only inside a link address has not really been named in the answer, so it is not counted. A domain written in ordinary prose, on the other hand, is a mention.",
      zh: "匹配之前，平台会先把**网址和方括号形式的域名引用**（如“([example.com](https://example.com/page))”）整体抹去。仅出现在链接地址里的公司，并没有真正在回答中被点名，因此不计入。反之，写在普通行文中的域名则算作提及。",
    } },
    { t: "example", title: { en: "Worked example", zh: "示例" }, lines: [
      { en: "Answer text: “Lifewood is a data services company ([lifewood.com](https://lifewood.com/about)). Many buyers also compare Lifewood with Acme.”", zh: "回答文本：“Lifewood 是一家数据服务公司（[lifewood.com](https://lifewood.com/about)）。许多买家也会把 Lifewood 与 Acme 作比较。”" },
      { en: "The bracketed citation is blanked. “Lifewood” is then found **twice** in the prose and “Acme” once.", zh: "括号中的引用被抹去。随后，“Lifewood”在正文中被找到**两次**，“Acme”一次。" },
      { en: "For this response: Lifewood has presence 1 and mention count 2; Acme has presence 1 and mention count 1.", zh: "对这条回答：Lifewood 的出现数为 1，提及次数为 2；Acme 的出现数为 1，提及次数为 1。" },
    ] },

    { t: "figure", id: "mention", caption: {
      en: "Detecting mentions in a sample answer: the bracketed link is ignored and the mentions in the prose are counted.",
      zh: "在示例回答中识别提及：括号中的链接被忽略，正文中的提及被计入。",
    } },
    { t: "p", text: {
      en: "Three quantities are recorded for every company in every response:",
      zh: "每条回答中的每家公司都会记录三个量：",
    } },
    { t: "table", head: [{ en: "Quantity", zh: "量" }, { en: "Meaning", zh: "含义" }, { en: "Used for", zh: "用于" }], rows: [
      [{ en: "**Presence**", zh: "**出现**" }, { en: "1 if the company is named at least once, otherwise 0", zh: "至少被点名一次为 1，否则为 0" }, { en: "Visibility score, rank", zh: "可见度得分、排名" }],
      [{ en: "**Mention count**", zh: "**提及次数**" }, { en: "How many times the company is named", zh: "公司被点名的次数" }, { en: "Share of voice", zh: "声量份额" }],
      [{ en: "**First position**", zh: "**首次位置**" }, { en: "Where in the text the first mention begins", zh: "第一次提及在文本中的起始位置" }, { en: "Average position", zh: "平均位置" }],
    ] },

    { t: "h2", id: "citations", text: { en: "Step 3: recording citations", zh: "第三步：记录引用" } },
    { t: "p", text: {
      en: "A **citation** is a web page that the engine itself lists as a source for its answer. It is taken from the structured source information that the engine returns alongside the text, not from links the engine happens to type into the sentence. For each cited page the platform stores the address, the page title and the domain.",
      zh: "**引用**是引擎自己列为回答来源的网页。它取自引擎随文本一并返回的结构化来源信息，而不是引擎碰巧写在句子里的链接。对每个被引用的页面，平台会保存其地址、页面标题和域名。",
    } },
    { t: "h3", text: { en: "Making addresses comparable", zh: "统一网址格式" } },
    { t: "p", text: {
      en: "The same page can be written in many ways. So that it is counted as one page, each address is first reduced to a **canonical form**:",
      zh: "同一个页面可以有许多种写法。为了把它们算作同一个页面，每个网址首先被规范化为**标准形式**：",
    } },
    { t: "ul", items: [
      { en: "the protocol is made `https`, the host is lower-cased and a leading `www.` is dropped;", zh: "协议统一为 `https`，主机名转为小写并去掉开头的 `www.`；" },
      { en: "the fragment (the part after `#`) and a trailing slash are removed;", zh: "去掉片段（`#` 之后的部分）和末尾的斜杠；" },
      { en: "tracking parameters such as `utm_…`, `gclid`, `fbclid` and `msclkid` are removed and the remaining parameters are sorted.", zh: "去掉 `utm_…`、`gclid`、`fbclid`、`msclkid` 等跟踪参数，并对其余参数排序。" },
    ] },
    { t: "h3", text: { en: "Attributing a page to a company", zh: "把页面归属到公司" } },
    { t: "p", text: {
      en: "A cited page belongs to a company when its host is the company's registered website or a subdomain of it. A page on `www.example.com` or `blog.example.com` therefore belongs to a company registered with the website `example.com`. A page on any other domain is an **external** source. The platform does not attribute a page because the company's name happens to appear in its address or title; only the website decides.",
      zh: "当被引用页面的主机名是公司登记的网站或其子域名时，该页面归属于该公司。因此，`www.example.com` 或 `blog.example.com` 上的页面都属于登记网站为 `example.com` 的公司。其他任何域名上的页面则是**外部**来源。平台不会仅因为公司名称出现在地址或标题中而把页面归属于它，唯一的依据是网站。",
    } },
    { t: "h3", text: { en: "How citations are counted", zh: "引用如何计数" } },
    { t: "ul", items: [
      { en: "**Citation occurrences:** a canonical page is counted **once per response** for the company it belongs to. The same page cited in three different responses counts three times; cited three times inside one response, it counts once.", zh: "**引用次数：** 每个标准页面在**每条回答**中对其所属公司只计一次。同一页面在三条不同的回答中被引用，计三次；在一条回答中被引用三次，只计一次。" },
      { en: "**Unique cited pages** and **unique cited domains:** the number of distinct canonical pages and domains in the chosen scope. These are never larger than the occurrences.", zh: "**唯一引用页面数**和**唯一引用域名数：** 所选范围内不同的标准页面和域名的数量，永远不会大于引用次数。" },
    ] },
    { t: "callout", kind: "note", text: {
      en: "Web addresses that merely appear in the answer text are kept as a separate signal and are **not** counted as citations: a link typed into a sentence is not proof that the engine relied on that page. Likewise, pages the engine read while searching but did not list as sources are stored as research sources and are not counted.",
      zh: "仅出现在回答文本中的网址作为单独的信号保存，**不**计为引用：写在句子里的链接并不能证明引擎依据了该页面。同样，引擎在搜索时读过但没有列为来源的页面会作为研究来源保存，不计为引用。",
    } },

    { t: "h2", id: "competitors", text: { en: "Step 4: the competitor registry", zh: "第四步：竞争对手名录" } },
    { t: "p", text: {
      en: "Rank, share of voice and the leaderboard compare the company with the competitors you have **registered**. The list is managed on the Competitors page, per category.",
      zh: "排名、声量份额和排行榜，是把公司与您**登记**的竞争对手作比较。该名单在竞争对手页面按类别管理。",
    } },
    { t: "ul", items: [
      { en: "Each competitor has a name, one or more websites and optional aliases. There can be up to **99 competitors per category**.", zh: "每个竞争对手有名称、一个或多个网站以及可选的别名。每个类别最多可有 **99 个竞争对手**。" },
      { en: "Editing a competitor's name, websites or aliases applies to that company in **every** category where it is registered.", zh: "修改竞争对手的名称、网站或别名，会应用到它所登记的**所有**类别。" },
      { en: "A competitor name or alias that is almost identical to the tracked company's own name is refused. “Almost identical” means the same after ignoring case, spacing, punctuation, accents and company endings such as “Sdn Bhd” or “Ltd”, or a single character different in a name of five or more Latin letters. A longer name that merely contains the company's name (such as “Lovns Coffee Malaysia”) is allowed.", zh: "与被追踪公司自身名称几乎相同的竞争对手名称或别名会被拒绝。“几乎相同”指：忽略大小写、空格、标点、重音和“Sdn Bhd”“Ltd”等公司后缀后相同，或在五个及以上拉丁字母的名称中仅相差一个字符。仅仅包含公司名称的更长名称（如“Lovns Coffee Malaysia”）是允许的。" },
      { en: "Changing the list does **not** automatically change past figures. New tracking runs use the current list at once, and **Recalculate now** applies it to earlier days.", zh: "更改名单**不会**自动改变过去的数据。新的追踪运行会立即使用当前名单，而**立即重新计算**会把它应用到更早的日期。" },
    ] },

    { t: "h2", id: "extraction", text: { en: "Step 5: reading the companies named in an answer", zh: "第五步：读取回答中提到的公司" } },
    { t: "p", text: {
      en: "In addition to the rule-based matching above, an AI model reads each answer and lists the organisations it names. This **entity extraction** is stored with the response to help review answers; on the Samples page it lists the organisations named in each answer, and it is included in the Samples Excel export. It does **not** decide any score, rank or share. If the extraction fails for an answer, the failure is recorded but the results are still published.",
      zh: "除了上述基于规则的匹配外，还有一个 AI 模型会阅读每条回答并列出其中提到的组织。这一**实体提取**结果随回答一并保存，用于辅助审阅回答；在样本页面中，它会列出每条回答中提到的组织，并包含在样本的 Excel 导出中。它**不**决定任何得分、排名或份额。如果某条回答的提取失败，失败会被记录，但结果仍会照常发布。",
    } },

    { t: "h2", id: "publication", text: { en: "Step 6: checking and publishing", zh: "第六步：校验与发布" } },
    { t: "p", text: {
      en: "The derived rows are first **staged** rather than written straight into the live tables. Before they are published, the platform verifies them: the visibility score is recomputed from the stored evidence, and if it does not agree with the figure about to be published, publication is blocked rather than allowing an inconsistent number to appear. Only then are the rows made visible, and the ranks and rank populations are stamped by a single shared routine, so every page sees the same values.",
      zh: "派生的数据行首先被**暂存**，而不是直接写入正式数据表。发布之前，平台会进行校验：用已保存的证据重新计算可见度得分，如果与即将发布的数字不一致，就会阻止发布，而不是让不一致的数字出现。校验通过后，这些数据行才会变为可见，排名和排名总体数由同一套统一程序写入，因此所有页面看到的值都相同。",
    } },
    { t: "p", text: {
      en: "When a day is re-run, the new results replace the earlier ones for that scope. When competitors or names are changed and **Recalculate now** is used, the platform rebuilds past results from the stored responses. A result that cannot be reproduced exactly from what is stored (for example because only part of that day's answers were kept) is deliberately **left unchanged** rather than overwritten with a less reliable figure.",
      zh: "重新运行某一天时，新结果会替换该范围内先前的结果。更改竞争对手或名称并使用**立即重新计算**时，平台会根据已保存的回答重建过去的结果。如果某个结果无法用已保存的内容精确复现（例如当天只保留了部分回答），平台会有意**保持原样**，而不是用可靠性较低的数字去覆盖它。",
    } },
  ],
};
