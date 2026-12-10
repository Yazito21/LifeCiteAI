import type { GuidePage } from "../types";

export const faq: GuidePage = {
  slug: "faq",
  title: { en: "FAQ and Troubleshooting", zh: "常见问题与故障排查" },
  summary: {
    en: "Quick answers to the questions new users ask most often, and what to do when something does not look right.",
    zh: "新用户最常问的问题的简要解答，以及遇到异常时该怎么办。",
  },
  minutes: 5,
  blocks: [
    { t: "h2", id: "numbers", text: { en: "About the numbers", zh: "关于数字" } },
    { t: "faq", items: [
      { q: { en: "Why is the Overall score not the average of my category scores?", zh: "为什么总体得分不等于各类别得分的平均值？" },
        a: { en: "Because it pools all responses. Categories with more responses naturally weigh more. See [the worked example](/user-guide/data-analysis#overall).", zh: "因为它是把所有回答汇总在一起计算的，回答更多的类别自然权重更大。参见[计算示例](/user-guide/data-analysis#overall)。" } },
      { q: { en: "My score changed although I changed nothing. Is that a fault?", zh: "我什么都没改，得分却变了，是出错了吗？" },
        a: { en: "Usually not. Engines compose each answer afresh, so results vary from day to day. Look at the trend over several runs rather than a single day. See [Limitations](/user-guide/limitations#sampling).", zh: "通常不是。引擎每次都会重新组织回答，因此结果会逐日波动。请看多次运行的趋势，而不是单日数据。参见[局限性](/user-guide/limitations#sampling)。" } },
      { q: { en: "What does a rank such as 3/12 mean?", zh: "3/12 这样的排名是什么意思？" },
        a: { en: "Third place among 12 companies: the tracked company plus 11 competitors that had at least one valid response in that scope. Ties share a rank.", zh: "在 12 家公司中排第三：即被追踪公司加上在该范围内至少有一条有效回答的 11 个竞争对手。并列者共享名次。" } },
      { q: { en: "Why is a rank blank or shown as N/A?", zh: "为什么排名为空或显示 N/A？" },
        a: { en: "Either the company has no valid responses in that scope, or no competitor has a valid observation to compare with. Add competitors if none are registered. Rows marked “population unverified” come from early runs.", zh: "要么公司在该范围内没有有效回答，要么没有任何竞争对手有可比较的有效观察值。如果尚未登记竞争对手，请先添加。标有“总体数未经验证”的行来自早期的运行。" } },
      { q: { en: "Why is there no point on the chart for some days?", zh: "为什么图表上有些日期没有数据点？" },
        a: { en: "No tracking was run (or published) on those days. The platform leaves a gap rather than drawing a zero.", zh: "那些日期没有运行（或发布）追踪。平台选择留出空缺，而不是画成零。" } },
      { q: { en: "Lower or higher: which is better for average position?", zh: "平均位置是越低越好还是越高越好？" },
        a: { en: "Lower. 1.00 means the company is always named first. Rank 1 is always the best rank for any metric.", zh: "越低越好。1.00 表示公司总是第一个被提到。对任何指标而言，排名 1 永远是最好的排名。" } },
    ] },

    { t: "h2", id: "tracking", text: { en: "About tracking", zh: "关于追踪" } },
    { t: "faq", items: [
      { q: { en: "Why can I not run tracking again today?", zh: "为什么我今天不能再次运行追踪？" },
        a: { en: "Administrators may track a project once per engine per day (Malaysia Time). The message tells you when the next run is available. A Superadmin can deliberately re-run a day, which replaces that day's results.", zh: "管理员对每个项目每个引擎每天（马来西亚时间）只能追踪一次。提示信息会告诉您下次可运行的时间。超级管理员可以有意重新运行某一天，这会替换当天的结果。" } },
      { q: { en: "A run stopped part-way. What should I do?", zh: "运行中途停止了，该怎么办？" },
        a: { en: "On the Dashboard, select **Resume batch**. Categories already completed are skipped and the remaining ones continue with the same engine. If the message mentions credit or a key, check the engine connection in Settings.", zh: "在仪表板上点击**继续批次**。已完成的类别会被跳过，其余类别用同一引擎继续。如果提示信息提到额度或密钥，请到设置中检查引擎连接。" } },
      { q: { en: "Run Tracking is missing or greyed out.", zh: "“运行追踪”按钮不见了或是灰色的。" },
        a: { en: "Only administrators and Superadmins can run tracking. The button is also unavailable while a run is in progress or when the project has no categories.", zh: "只有管理员和超级管理员可以运行追踪。运行进行中，或项目没有任何类别时，该按钮也不可用。" } },
      { q: { en: "Some prompts show as failed. Are they counted against me?", zh: "有些提示词显示为失败，会对我不利吗？" },
        a: { en: "No. Failed responses are excluded from every calculation. If many fail, check the engine key and credit in Settings and re-run when available.", zh: "不会。失败的回答不参与任何计算。如果大量失败，请检查设置中的引擎密钥和额度，待可用时再次运行。" } },
      { q: { en: "Will a Samples run change my dashboard?", zh: "样本运行会改变我的仪表板吗？" },
        a: { en: "No. Sample runs are temporary and separate from the stored data. Export the workbook before leaving the page if you want to keep the results.", zh: "不会。样本运行是临时的，与已存数据相互独立。如果想保留结果，请在离开页面前导出工作簿。" } },
    ] },

    { t: "h2", id: "setup", text: { en: "About setup", zh: "关于设置" } },
    { t: "faq", items: [
      { q: { en: "I changed the competitor list but the old numbers did not change.", zh: "我更改了竞争对手名单，但旧数据没有变化。" },
        a: { en: "This is deliberate. New runs use the new list immediately; earlier days change only when you select **Recalculate now** on the Competitors page.", zh: "这是有意为之。新的运行会立即使用新名单；只有当您在竞争对手页面点击**立即重新计算**时，更早的日期才会改变。" } },
      { q: { en: "The Responses page says the company is not mentioned, but its website is cited. Why?", zh: "回答页面显示公司未被提及，但其网站被引用了，为什么？" },
        a: { en: "A mention is the company **named in the text**. A citation is a **source page** the engine lists. An engine can cite a company's page without naming the company in the answer. A name that appears only inside a link address does not count as a mention.", zh: "提及是公司**在文本中被点名**；引用是引擎列出的**来源页面**。引擎可以引用公司的页面，却不在回答中点名公司。仅出现在链接地址中的名称不算提及。" } },
      { q: { en: "The company is clearly named in an answer but not detected.", zh: "回答里明明点名了公司，却没有被识别。" },
        a: { en: "The name used is probably not among the mention terms. Add the variant (for example a local-language name) in Settings, then recalculate if you want earlier days to reflect it.", zh: "所用的名称很可能不在提及词之中。请在设置中添加该变体（例如本地语言名称），如果希望更早的日期也反映这一点，请重新计算。" } },
      { q: { en: "Why does a competitor name get refused?", zh: "为什么竞争对手名称被拒绝？" },
        a: { en: "Names almost identical to the tracked company's own name or aliases are blocked, so that a competitor cannot accidentally be the company itself. See [Data processing](/user-guide/data-processing#competitors).", zh: "与被追踪公司自身名称或别名几乎相同的名称会被阻止，以免竞争对手意外地变成公司自己。参见[数据处理](/user-guide/data-processing#competitors)。" } },
      { q: { en: "Why must every category have at least 5 prompts?", zh: "为什么每个类别至少要有 5 条提示词？" },
        a: { en: "A category with only one or two responses would swing wildly: one answer would move its score by 50 or 100 points. Five is a minimum for a meaningful reading; more is better.", zh: "只有一两条回答的类别会剧烈波动：一条回答就会使得分变动 50 或 100 个百分点。五条是获得有意义读数的最低要求，越多越好。" } },
    ] },

    { t: "h2", id: "access", text: { en: "About access and language", zh: "关于访问与语言" } },
    { t: "faq", items: [
      { q: { en: "I cannot see a project that a colleague can.", zh: "同事能看到的项目，我看不到。" },
        a: { en: "Projects are assigned per account. Ask a project administrator to grant you access on the Accounts page.", zh: "项目是按账户分配的。请让项目管理员在账户页面为您授予访问权限。" } },
      { q: { en: "I forgot my password.", zh: "我忘记了密码。" },
        a: { en: "Use the *forgot password* link on the sign-in page. An administrator who manages your account can also set a temporary password for you.", zh: "请使用登录页面上的*忘记密码*链接。管理您账户的管理员也可以为您设置临时密码。" } },
      { q: { en: "How do I change the language of the platform?", zh: "如何切换平台的语言？" },
        a: { en: "Use the **中文 / English** switch at the top right of any page. Your choice is remembered. Company names, prompts, answers and web addresses are never translated, because they are your data.", zh: "使用任意页面右上角的 **中文 / English** 开关。您的选择会被记住。公司名称、提示词、回答和网址永远不会被翻译，因为它们是您的数据。" } },
      { q: { en: "Can I take the data out of the platform?", zh: "我可以把数据导出吗？" },
        a: { en: "Yes. The Reports page downloads the Dashboard, Analytics, Citations and Leaderboards figures as Excel files and the raw answers, the Responses and Samples pages export what they display, the Competitors page exports its list, the Prompts page offers an Excel template, and reports can be downloaded.", zh: "可以。报告页面可把仪表板、分析、引用和排行榜的数据下载为 Excel 文件，并下载原始回答，回答和样本页面可导出其显示的内容，竞争对手页面可导出其名单，提示词页面提供 Excel 模板，报告也可以下载。" } },
    ] },
  ],
};
