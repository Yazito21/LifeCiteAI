import type { GuidePage } from "../types";

export const dataAnalysis: GuidePage = {
  slug: "data-analysis",
  title: { en: "Data Analysis", zh: "数据分析" },
  summary: {
    en: "How the processed evidence becomes the figures you see: visibility score, rank, share of voice, average position, citation counts, leaderboards and trends, each with a worked example.",
    zh: "处理后的证据如何变成您看到的数据：可见度得分、排名、声量份额、平均位置、引用统计、排行榜和趋势，每项都附计算示例。",
  },
  minutes: 12,
  blocks: [
    { t: "p", text: {
      en: "This page sets out the definitions that the platform actually applies. The aim is that a reader could reproduce any figure by hand from the evidence described in [Data Processing](/user-guide/data-processing). The definitions are the platform's published *Metric Definitions*, currently version v2, and the same wording appears in the information pop-ups beside each metric.",
      zh: "本页列出平台实际采用的定义，目标是让读者能够根据[数据处理](/user-guide/data-processing)中描述的证据，手工复现任何一项数据。这些定义就是平台公布的*指标定义*（当前为 v2 版），各指标旁的信息提示中也使用相同的措辞。",
    } },

    { t: "h2", id: "scope", text: { en: "The Unit of Calculation: The Scope", zh: "计算单位：范围" } },
    { t: "p", text: {
      en: "No figure exists in the abstract. Every metric is calculated for a precise **scope**, made up of five things: the **project**, the **date**, the **engine**, the **tracking location** and the **category**. Two numbers can be compared only if they share a scope. The *Overall* category is itself a scope: it pools the responses of every category on that day.",
      zh: "没有任何一项数据是抽象存在的。每项指标都针对一个明确的**范围**来计算，范围由五个要素构成：**项目**、**日期**、**引擎**、**追踪地区**和**类别**。只有处于同一范围的两个数字才可以比较。*总体*类别本身也是一个范围：它汇总当天所有类别的回答。",
    } },

    { t: "h2", id: "visibility-score", text: { en: "Visibility Score", zh: "可见度得分" } },
    { t: "p", text: {
      en: "The visibility score answers the question: *in what share of the answers did the company appear at all?*",
      zh: "可见度得分回答的问题是：*公司在多大比例的回答中出现过？*",
    } },
    { t: "formula", name: { en: "Visibility Score", zh: "可见度得分" }, expr: "score = presence count ÷ valid response count × 100", where: [
      { en: "**Presence Count:** the number of distinct valid responses that mention the company at least once.", zh: "**出现数：** 至少提及公司一次的不同有效回答的数量。" },
      { en: "**Valid Response Count:** the number of distinct completed, non-empty responses in the same scope.", zh: "**有效回答数：** 同一范围内已完成且非空的不同回答的数量。" },
      { en: "The result is rounded to one decimal place. The company and each competitor use the identical calculation.", zh: "结果四舍五入到一位小数。公司与每个竞争对手使用完全相同的计算。" },
    ] },
    { t: "example", title: { en: "Worked example", zh: "示例" }, lines: [
      { en: "In one category on one day, 20 responses were valid. The company is named in 7 of them (one of which names it three times).", zh: "某一天、某个类别中有 20 条有效回答，其中 7 条提到了公司（其中一条提到了三次）。" },
      { en: "Score = 7 ÷ 20 × 100 = **35.0%**. The three mentions inside one response still count as one presence.", zh: "得分 = 7 ÷ 20 × 100 = **35.0%**。同一条回答里的三次提及仍只算一次出现。" },
    ] },

    { t: "figure", id: "visibility-dots", caption: {
      en: "The visibility score as a share of responses: 7 of 20 valid responses name the company.",
      zh: "以回答占比表示的可见度得分：20 条有效回答中有 7 条提到了公司。",
    } },
    { t: "callout", kind: "note", text: {
      en: "Each valid response moves the score by 100 ÷ n percentage points, where n is the number of valid responses. With only 10 responses, a single answer changes the score by 10 points. Read small categories with that granularity in mind.",
      zh: "每条有效回答会使得分变动 100 ÷ n 个百分点（n 为有效回答数）。如果只有 10 条回答，一条回答就会使得分变动 10 个百分点。查看回答较少的类别时，请留意这种颗粒度。",
    } },

    { t: "h2", id: "overall", text: { en: "Pooled Calculation of the Overall Score", zh: "总体得分是汇总而非平均" } },
    { t: "p", text: {
      en: "The Overall score treats all of the day's responses, across all categories, as one pool. It is **not** the average of the category scores, because categories may contain different numbers of responses and a plain average would give a small category the same weight as a large one.",
      zh: "总体得分把当天所有类别的全部回答视为一个整体。它**不是**各类别得分的平均值，因为各类别包含的回答数量可能不同，简单平均会让小类别与大类别拥有相同的权重。",
    } },
    { t: "example", title: { en: "Worked example", zh: "示例" }, lines: [
      { en: "Category A: 10 valid responses, company named in 5 (50.0%). Category B: 30 valid responses, company named in 6 (20.0%).", zh: "类别 A：10 条有效回答，其中 5 条提到公司（50.0%）。类别 B：30 条有效回答，其中 6 条提到公司（20.0%）。" },
      { en: "Overall = (5 + 6) ÷ (10 + 30) × 100 = **27.5%**. A plain average of the two scores would give 35.0%, which overstates the picture because the small category counts for too much.", zh: "总体 = (5 + 6) ÷ (10 + 30) × 100 = **27.5%**。若对两个得分简单平均则为 35.0%，会夸大实际情况，因为小类别占了过大的权重。" },
    ] },

    { t: "figure", id: "pooled", caption: {
      en: "Pooling gives every response the same weight; averaging two category scores does not.",
      zh: "汇总让每条回答权重相同；对两个类别得分取平均则不然。",
    } },
    { t: "p", text: {
      en: "When several engines were tracked on the same day, an all-engine view pools their responses in the same way. The Overall figures on the Home page, and the first card of the Dashboard, use this pooled value.",
      zh: "当同一天追踪了多个引擎时，全部引擎视图会以同样方式汇总它们的回答。首页上的总体数据以及仪表板的第一张卡片使用的就是这个汇总值。",
    } },

    { t: "h2", id: "rank", text: { en: "Visibility Rank", zh: "可见度排名" } },
    { t: "p", text: {
      en: "The rank places the company among its registered competitors in the same scope. Rank 1 is the highest position. It is displayed together with the **rank population**, for example **2/4**: second place among four companies.",
      zh: "排名把公司放在同一范围内、与其登记的竞争对手一起排序。排名 1 为最高位置。它与**排名总体数**一同显示，例如 **2/4**：四家公司中的第二名。",
    } },
    { t: "formula", name: { en: "Visibility Rank", zh: "可见度排名" }, expr: "rank = 1 + number of competitors ordered ahead (score, then citations, then name)", where: [
      { en: "**Population:** the company plus every competitor that has at least one valid response in the scope. A competitor with no valid observation is **left out**; it is not treated as scoring zero.", zh: "**总体数：** 公司加上在该范围内至少有一条有效回答的每个竞争对手。没有有效观察值的竞争对手会被**排除**，而不是当作得分为零。" },
      { en: "**Order of comparison:** (1) visibility score, highest first; (2) if the scores are equal, the number of citations, highest first; (3) if the citations are also equal, the company name in A to Z order. The tracked company gets no priority in a tie.", zh: "**比较顺序：** (1) 可见度得分，从高到低；(2) 得分相同时，比较引用次数，从多到少；(3) 引用次数也相同时，按公司名称 A 到 Z 排序。被追踪公司在并列时没有优先权。" },
      { en: "Scores are compared as they are **displayed, to one decimal place**, so two companies that show the same score are treated as equal and the citations decide. No two companies share a rank.", zh: "得分按**显示的一位小数**进行比较，因此显示相同得分的两家公司被视为相等，由引用次数决定。不会有两家公司共享同一名次。" },
    ] },
    { t: "example", title: { en: "Worked example", zh: "示例" }, lines: [
      { en: "In a scope of 20 valid responses the company is present in 7 (2 citations), competitor A in 9 (4 citations), competitor B in 7 (5 citations) and competitor C in 3 (1 citation).", zh: "在一个有 20 条有效回答的范围内，公司出现在 7 条中（2 次引用），竞争对手 A 为 9 条（4 次引用），B 为 7 条（5 次引用），C 为 3 条（1 次引用）。" },
      { en: "A scores higher, and B has the same score as the company but more citations, so two competitors are ahead and the company's rank is 1 + 2 = **3**. The population is 4, so the display reads **3/4**.", zh: "A 得分更高，B 与公司得分相同但引用次数更多，因此有两家竞争对手排在前面，公司的排名为 1 + 2 = **3**。总体数为 4，因此显示为 **3/4**。" },
    ] },

    { t: "figure", id: "rank", caption: {
      en: "Ranking by score, then citations, then name: every company gets its own rank.",
      zh: "按得分、引用次数、名称依次排名：每家公司都有各自的名次。",
    } },
    { t: "p", text: {
      en: "A rank can be blank. This happens when the company has no valid responses in the scope, or when no competitor has a valid observation to compare with. Some older rows are marked *population unverified*: they come from early tracking runs that did not record the population of companies at the time, and the platform declines to guess it. The rank shown on such a row is still the stored value.",
      zh: "排名可能为空。这发生在公司在该范围内没有有效回答，或没有任何竞争对手有可供比较的有效观察值的情况下。部分较早的数据行被标记为*总体数未经验证*：它们来自早期的追踪运行，当时没有记录公司总体数，平台拒绝对其进行猜测。这类行所显示的排名仍然是已保存的值。",
    } },

    { t: "h2", id: "share-of-voice", text: { en: "Share of Voice", zh: "声量份额" } },
    { t: "p", text: {
      en: "The visibility score asks whether the company appears; share of voice asks **how much of the conversation it occupies**. It counts mentions rather than responses, so a company named repeatedly in the same answer gains more voice than one named once.",
      zh: "可见度得分关注公司是否出现；声量份额关注的则是它在讨论中**占据了多大比重**。它统计的是提及次数而非回答条数，因此在同一条回答中被反复提到的公司，获得的声量比只被提到一次的公司更多。",
    } },
    { t: "formula", name: { en: "Share of Voice", zh: "声量份额" }, expr: "share of voice = company mentions ÷ (company mentions + competitor mentions) × 100", where: [
      { en: "Mentions are summed over all valid responses in the scope, for the company and for the eligible competitors.", zh: "提及次数是对该范围内所有有效回答求和，涵盖公司和符合条件的竞争对手。" },
      { en: "The result is rounded to one decimal place. The **share-of-voice rank** orders the companies by their number of mentions, highest first.", zh: "结果四舍五入到一位小数。**声量份额排名**按提及次数从高到低排序。" },
    ] },
    { t: "example", title: { en: "Worked example", zh: "示例" }, lines: [
      { en: "The company is mentioned 14 times; competitors A, B and C are mentioned 30, 24 and 12 times.", zh: "公司被提及 14 次；竞争对手 A、B、C 分别被提及 30、24、12 次。" },
      { en: "Share of voice = 14 ÷ (14 + 30 + 24 + 12) × 100 = 14 ÷ 80 × 100 = **17.5%**. Two competitors have more mentions, so the share-of-voice rank is **3**.", zh: "声量份额 = 14 ÷ (14 + 30 + 24 + 12) × 100 = 14 ÷ 80 × 100 = **17.5%**。有两个竞争对手的提及次数更多，因此声量份额排名为 **3**。" },
    ] },

    { t: "figure", id: "share-of-voice", caption: {
      en: "Share of voice divides the company’s mentions by all mentions in the scope.",
      zh: "声量份额等于公司的提及次数除以范围内的全部提及次数。",
    } },

    { t: "h2", id: "average-position", text: { en: "Average Position", zh: "平均位置" } },
    { t: "p", text: {
      en: "Being named early in an answer is usually better than being named last. Average position measures **how early** the company is mentioned relative to the other companies the same answer names.",
      zh: "在回答中较早被提到，通常好于最后才被提到。平均位置衡量的是，在同一条回答所提到的各家公司中，公司被提到得有**多早**。",
    } },
    { t: "ol", items: [
      { en: "In each response that mentions the company, list every tracked company named in that response in order of where its **first** mention occurs.", zh: "在每条提及公司的回答中，把该回答提到的所有被追踪公司，按**第一次**提及出现的位置先后排列。" },
      { en: "The company's **position** in that response is its place in the list: 1 for first, 2 for second, and so on.", zh: "公司在该回答中的**位置**就是它在列表中的次序：第一为 1，第二为 2，依此类推。" },
      { en: "The **average position** is the mean of these positions across all responses that mention the company, rounded to two decimal places.", zh: "**平均位置**是公司被提及的所有回答中这些位置的平均值，四舍五入到两位小数。" },
    ] },
    { t: "p", text: {
      en: "**Lower is better**: 1.00 would mean the company is always the first one named. The **average-position rank** is 1 plus the number of competitors whose own average is lower (better). Responses that do not mention the company do not enter its average.",
      zh: "**数值越低越好**：1.00 意味着公司总是第一个被提到。**平均位置排名**等于 1 加上平均位置更低（更好）的竞争对手数量。没有提及公司的回答不计入其平均值。",
    } },
    { t: "example", title: { en: "Worked example", zh: "示例" }, lines: [
      { en: "The company appears in three responses. In the first it is named before every other company (position 1). In the second, A and B are named before it (position 3). In the third, B is named before it (position 2).", zh: "公司出现在三条回答中。第一条里它在所有其他公司之前被提到（位置 1）；第二条里 A 和 B 排在它之前（位置 3）；第三条里 B 排在它之前（位置 2）。" },
      { en: "Average position = (1 + 3 + 2) ÷ 3 = **2.00**. If competitor A averages 1.50 and B averages 2.40, only A is better, so the average-position rank is **2**.", zh: "平均位置 = (1 + 3 + 2) ÷ 3 = **2.00**。若竞争对手 A 的平均位置为 1.50、B 为 2.40，则只有 A 更好，因此平均位置排名为 **2**。" },
    ] },

    { t: "figure", id: "position", caption: {
      en: "Average position is the mean of the company’s place in the order of mention, over the responses that name it.",
      zh: "平均位置是公司在被提及顺序中所处位置的平均值，仅针对提到它的回答。",
    } },

    { t: "h2", id: "citation-metrics", text: { en: "Citation Metrics", zh: "引用数据" } },
    { t: "p", text: {
      en: "Citation figures count web pages, not words, and are built from the citations recorded in [Data Processing](/user-guide/data-processing#citations). Three figures are reported for the company, and for each competitor, in the same way.",
      zh: "引用数据统计的是网页而非词语，建立在[数据处理](/user-guide/data-processing#citations)中记录的引用之上。公司及每个竞争对手都以同样方式报告三项数据。",
    } },
    { t: "table", head: [{ en: "Figure", zh: "数据" }, { en: "Definition", zh: "定义" }], rows: [
      [{ en: "**Citation Occurrences**", zh: "**引用次数**" }, { en: "Number of (response, canonical page) pairs attributed to the company", zh: "归属于公司的（回答，标准页面）组合的数量" }],
      [{ en: "**Unique Cited Pages**", zh: "**唯一引用页面数**" }, { en: "Number of different canonical pages cited", zh: "被引用的不同标准页面的数量" }],
      [{ en: "**Unique Cited Domains**", zh: "**唯一引用域名数**" }, { en: "Number of different domains cited", zh: "被引用的不同域名的数量" }],
    ] },
    { t: "example", title: { en: "Worked example", zh: "示例" }, lines: [
      { en: "Response 1 cites `example.com/a` (twice) and `example.com/b`; response 2 cites `example.com/a`.", zh: "回答 1 引用了 `example.com/a`（两次）和 `example.com/b`；回答 2 引用了 `example.com/a`。" },
      { en: "Occurrences = 1 (a) + 1 (b) + 1 (a) = **3**. Unique pages = **2**. Unique domains = **1**.", zh: "引用次数 = 1（a）+ 1（b）+ 1（a）= **3**；唯一页面数 = **2**；唯一域名数 = **1**。" },
    ] },

    { t: "figure", id: "citations", caption: {
      en: "Citations are counted once per response, so a page repeated inside one response is not counted twice.",
      zh: "引用按每条回答计一次，因此同一条回答中重复出现的页面不会被重复计数。",
    } },

    { t: "h2", id: "periods", text: { en: "Reporting Periods, Averages and Change", zh: "报告周期、平均值与变化" } },
    { t: "p", text: {
      en: "The figures above exist for single days. Pages that show a longer stretch combine the daily figures as follows.",
      zh: "上述数据以单日为单位存在。显示较长时间段的页面按如下方式合并每日数据。",
    } },
    { t: "ul", items: [
      { en: "**Periods.** Presets run from *Today* to *Last 90 Days*, plus *All Time* and *Custom*. A preset of N days includes today and the N − 1 days before it, counted in Malaysia Time. The earliest date that can be selected is 1 October 2026.", zh: "**周期。** 预设范围从*今天*到*最近 90 天*，另有*全部时间*和*自定义*。N 天的预设包含今天及其之前的 N − 1 天，按马来西亚时间计算。可选择的最早日期为 2026 年 10 月 1 日。" },
      { en: "**Dashboard Cards** rank the company for the whole period, using the same method as the Leaderboards page, for the **engines** selected on the Dashboard (ChatGPT by default). The arrows show the **change from the previous period of the same length**. An up arrow in green is an improvement and a down arrow in red is a decline: for a rank it counts places, for a score it counts percentage points. The **Rank** filter switches the cards between *Period Average* (default) and *Latest Rank*. *Latest Rank* shows the position on the most recent tracked day and compares it with the **first tracked day in the period**; with all engines selected (its default) it uses the stored daily rank, and with fewer engines the company is re-ranked for that day among those engines only. The Dashboard's daily charts plot each day's stored result across all engines, so they can differ from the cards.", zh: "**仪表板卡片**按整个周期对公司进行排名，方法与排行榜页面相同，并按仪表板上所选的**引擎**计算（默认为 ChatGPT）。箭头显示**相对于上一个等长周期的变化**。绿色向上箭头表示改善，红色向下箭头表示下降：排名以名次计，得分以百分点计。**排名**筛选器可在*周期平均*（默认）与*最新排名*之间切换。*最新排名*显示最近一个追踪日的位置，并与**周期内第一个追踪日**比较；选择全部引擎时（其默认设置）使用已存储的每日排名，只选部分引擎时则仅在这些引擎之间为该日重新排名。仪表板的每日图表显示的是各引擎合并后的每日存储结果，因此可能与卡片不同。" },
      { en: "**Analytics** shows daily values and labels the averages *Mean*: the mean of the daily values across the categories and engines you select.", zh: "**分析页面**显示每日数值，并将平均值标为*平均*：即所选类别和引擎的每日数值的平均。" },
      { en: "A day with no tracking run has **no point** on a chart. It is not plotted as zero.", zh: "没有追踪运行的日期在图表上**没有数据点**，而不会被画成零。" },
    ] },

    { t: "h2", id: "leaderboard", text: { en: "Leaderboard Ranking Method", zh: "排行榜如何排名" } },
    { t: "p", text: {
      en: "The Leaderboards page ranks the company and its registered competitors over the period you select. It differs from the daily rank in one respect: it ranks **average** scores. The Dashboard rank cards in *Period Average* view and the rank cards of the Dashboard Excel file use this same method.",
      zh: "排行榜页面在您选定的周期内，对公司及其登记的竞争对手进行排名。它与每日排名有一处不同：它对**平均**得分排名。仪表板在*周期平均*视图下的排名卡片，以及仪表板 Excel 文件中的排名卡片，都采用这一方法。",
    } },
    { t: "ol", items: [
      { en: "For each company, take its daily visibility scores in the period and compute their mean.", zh: "对每家公司，取其在周期内的每日可见度得分并求平均值。" },
      { en: "A competitor is included only on days when it has valid responses **and** the tracked company also has a result for the same date and engine. Missing days are not treated as zero.", zh: "只有当竞争对手在某天有有效回答，**并且**被追踪公司在同一日期和引擎下也有结果时，该天才被计入。缺失的日期不会被当作零。" },
      { en: "Companies are sorted by that mean score, highest first. Scores are compared as displayed, to one decimal place; equal scores are ordered by the number of citation occurrences, then alphabetically by company name. This is the same rule as the stored visibility rank.", zh: "公司按平均得分从高到低排序。得分按显示的一位小数比较；得分相同时先比较引用次数，再按公司名称字母顺序。这与存储的可见度排名规则相同。" },
      { en: "The arrow beside a rank compares with the **preceding period of the same length**. If the company has no result in that earlier period, no arrow is shown, because there is nothing to compare with.", zh: "排名旁的箭头与**前一个等长周期**比较。如果公司在较早周期内没有结果，则不显示箭头，因为没有可比较的对象。" },
    ] },
    { t: "example", title: { en: "Worked example", zh: "示例" }, lines: [
      { en: "Over three days the company scored 30, 40 and 35, a mean of **35.0**. A competitor scored 40 and 50 on two of those days and has no valid data on the third, so its mean is **45.0** over the two days that count. The competitor ranks above the company.", zh: "三天内公司的得分分别为 30、40、35，平均为 **35.0**。某个竞争对手在其中两天得分为 40 和 50，第三天没有有效数据，因此它的平均值是这两个有效日期的 **45.0**。该竞争对手排在公司之前。" },
    ] },

    { t: "figure", id: "leaderboard", caption: {
      en: "The leaderboard compares mean daily scores; days without valid data are left out of a company’s mean.",
      zh: "排行榜比较每日得分的平均值；没有有效数据的日期不计入该公司的平均值。",
    } },

    { t: "h2", id: "summary-table", text: { en: "Summary of All Metrics", zh: "所有指标汇总" } },
    { t: "table", head: [{ en: "Metric", zh: "指标" }, { en: "Counts", zh: "统计对象" }, { en: "Better Is", zh: "更好的方向" }, { en: "Rounded to", zh: "取整到" }], rows: [
      [{ en: "Visibility Score", zh: "可见度得分" }, { en: "Responses with at least one mention", zh: "至少含一次提及的回答" }, { en: "Higher", zh: "越高越好" }, { en: "1 decimal", zh: "1 位小数" }],
      [{ en: "Visibility Rank", zh: "可见度排名" }, { en: "Place among the population", zh: "在总体中的名次" }, { en: "Lower (1 is best)", zh: "越低越好（1 最好）" }, { en: "whole number", zh: "整数" }],
      [{ en: "Share of Voice", zh: "声量份额" }, { en: "Mentions", zh: "提及次数" }, { en: "Higher", zh: "越高越好" }, { en: "1 decimal", zh: "1 位小数" }],
      [{ en: "Average Position", zh: "平均位置" }, { en: "Order of first mention", zh: "首次提及的先后次序" }, { en: "Lower", zh: "越低越好" }, { en: "2 decimals", zh: "2 位小数" }],
      [{ en: "Citation Occurrences", zh: "引用次数" }, { en: "Cited pages per response", zh: "每条回答中被引用的页面" }, { en: "Higher", zh: "越高越好" }, { en: "whole number", zh: "整数" }],
    ] },
  ],
};
