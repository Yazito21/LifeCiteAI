import type { Lang } from "./types.ts";

/** Fills {name} placeholders. A missing value is left visible as {name} so a mistake shows up in tests. */
export function fill(template: string, params: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, key) => (key in params ? String(params[key]) : match));
}

type Four = [title: string, evidence: string, fix: string, impact: string];
type Template = { en: Four; zh: Four };

/** Issue text in both report languages: [title, evidence, fix, expected impact]. */
export const ISSUES: Record<string, Template> = {
  site_unreachable: {
    en: ["The website could not be audited", "{error}", "Make sure the website address in the project settings is correct and that the site is public and not behind bot protection, then run the report again.", "A report needs a reachable website"],
    zh: ["无法审计该网站", "{error}", "请确认项目设置中的网站地址正确，且网站公开可访问、未启用机器人拦截，然后重新生成报告。", "报告需要可访问的网站"],
  },
  secrets_exposed: {
    en: ["Credentials exposed in page source", "An inline script on {page} contains {count} field(s) that look like credentials: {fields}. Only the field names and value lengths were recorded; the values are not shown in this report.", "Remove these fields from the page output on the server and rotate any real keys, because anyone who viewed the page source may already have them.", "Closes a security exposure (not scored)"],
    zh: ["页面源代码中暴露了凭证", "{page} 的内联脚本中有 {count} 个疑似凭证的字段：{fields}。报告只记录了字段名和值的长度，不显示具体值。", "请在服务器端从页面输出中移除这些字段，并立即更换已暴露的密钥，因为任何查看过页面源代码的人都可能已获取。", "消除安全隐患（不计入评分）"],
  },
  secrets_possible: {
    en: ["Fields named like API keys appear in page source", "An inline script on {page} contains {count} field(s) named like keys: {fields}. Some keys are public by design (for example map or search keys). Only names and value lengths were recorded.", "Check each one. If it is a private or server key, remove it from the page and rotate it; if it is a public key, restrict it to your domain.", "Rules out a possible security exposure (not scored)"],
    zh: ["页面源代码中出现类似 API 密钥的字段", "{page} 的内联脚本中有 {count} 个名称类似密钥的字段：{fields}。有些密钥本就是公开的（例如地图或搜索密钥）。报告只记录了字段名和值的长度。", "请逐一核实。如果是私有或服务器密钥，请从页面中移除并更换；如果是公开密钥，请限制其只能在您的域名下使用。", "排除潜在的安全隐患（不计入评分）"],
  },
  no_https: {
    en: ["The site is not served over HTTPS", "The homepage loaded over an unencrypted http:// address.", "Install a certificate and redirect every http:// address to https://.", "Browsers and AI crawlers treat unencrypted sites as untrustworthy"],
    zh: ["网站未使用 HTTPS", "首页通过未加密的 http:// 地址加载。", "安装证书，并将所有 http:// 地址重定向到 https://。", "浏览器和 AI 爬虫会认为未加密的网站不可信"],
  },
  crawlers_blocked: {
    en: ["AI crawlers are blocked in robots.txt", "{list} cannot read the site because robots.txt blocks them.", "Remove the blanket Disallow rule for these crawlers in robots.txt, or allow them explicitly.", "Technical GEO and AI citability scores rise when crawlers can read the site"],
    zh: ["robots.txt 屏蔽了 AI 爬虫", "robots.txt 屏蔽了 {list}，它们无法读取该网站。", "在 robots.txt 中移除针对这些爬虫的全站 Disallow 规则，或明确允许它们访问。", "爬虫能读取网站后，技术 GEO 和 AI 可引用性得分会提高"],
  },
  js_rendering: {
    en: ["Key content needs JavaScript to appear", "{n} of {total} pages show little or no text until JavaScript runs. Many AI crawlers do not run JavaScript.", "Serve the main content as HTML from the server (server-side rendering or pre-rendering).", "AI crawlers can only quote what they can read"],
    zh: ["关键内容需要 JavaScript 才能显示", "{total} 个页面中有 {n} 个在 JavaScript 运行之前几乎没有文字。许多 AI 爬虫不会运行 JavaScript。", "由服务器直接输出 HTML 内容（服务端渲染或预渲染）。", "AI 爬虫只能引用它们读得到的内容"],
  },
  noindex_pages: {
    en: ["Pages are blocked from search indexes", "{n} page(s) carry a noindex instruction, for example {example}.", "Remove noindex from pages that should be found. Keep it only on private pages such as logins.", "Pages must be indexed before AI search can cite them"],
    zh: ["有页面被禁止收录", "{n} 个页面带有 noindex 指令，例如 {example}。", "对应该被搜索到的页面移除 noindex，仅在登录等私有页面保留。", "页面必须先被收录，AI 搜索才可能引用"],
  },
  no_schema: {
    en: ["No structured data on any page", "None of the {total} audited pages has JSON-LD, microdata or RDFa. AI engines have to guess the company's name, address and links from plain text.", "Add server-rendered Organization and WebSite JSON-LD to the global template, then a more specific type (LocalBusiness, Product, Article, FAQPage) on key pages.", "Schema score rises from near zero"],
    zh: ["所有页面都没有结构化数据", "已审计的 {total} 个页面都没有 JSON-LD、微数据或 RDFa。AI 引擎只能从普通文字中猜测公司名称、地址和链接。", "在全站模板中加入由服务器输出的 Organization 和 WebSite JSON-LD，再在重点页面加入更具体的类型（LocalBusiness、Product、Article、FAQPage）。", "结构化数据得分将从接近零大幅提升"],
  },
  no_org_schema: {
    en: ["Organization markup is missing", "Structured data exists, but none of it describes the organization itself.", "Add Organization (or LocalBusiness) JSON-LD with name, URL, logo and sameAs links to the global template.", "Gives AI engines a clear brand entity"],
    zh: ["缺少 Organization 标记", "网站有结构化数据，但没有描述组织本身的内容。", "在全站模板中加入包含名称、网址、标志和 sameAs 链接的 Organization（或 LocalBusiness）JSON-LD。", "让 AI 引擎识别出清晰的品牌实体"],
  },
  schema_invalid: {
    en: ["Some structured data is invalid", "{n} JSON-LD block(s) could not be parsed.", "Validate the JSON-LD blocks and fix syntax errors such as trailing commas.", "Invalid markup is ignored by search and AI systems"],
    zh: ["部分结构化数据无效", "有 {n} 个 JSON-LD 代码块无法解析。", "验证 JSON-LD 代码块并修正语法错误，例如多余的逗号。", "无效标记会被搜索和 AI 系统忽略"],
  },
  no_sameas: {
    en: ["Organization markup links to fewer than two profiles", "{n} external profile(s) are listed in sameAs.", "List the official social, Wikipedia and Wikidata pages in the Organization sameAs array.", "Connects the website to the brand's other profiles"],
    zh: ["Organization 标记关联的外部资料少于两个", "sameAs 中只列出了 {n} 个外部资料链接。", "在 Organization 的 sameAs 数组中列出官方社交媒体、维基百科和维基数据页面。", "把网站与品牌的其他资料页关联起来"],
  },
  no_website_schema: {
    en: ["WebSite markup is missing", "No WebSite JSON-LD was found.", "Add WebSite JSON-LD with the site name and URL to the global template.", "Small gain in entity clarity"],
    zh: ["缺少 WebSite 标记", "未发现 WebSite JSON-LD。", "在全站模板中加入包含网站名称和网址的 WebSite JSON-LD。", "略微提升实体清晰度"],
  },
  no_breadcrumb: {
    en: ["No breadcrumb markup", "None of the {total} audited pages has BreadcrumbList markup.", "Add BreadcrumbList JSON-LD to category and detail pages.", "Helps AI understand how pages relate"],
    zh: ["没有面包屑标记", "已审计的 {total} 个页面都没有 BreadcrumbList 标记。", "在分类页和详情页加入 BreadcrumbList JSON-LD。", "帮助 AI 理解页面之间的关系"],
  },
  no_sitemap: {
    en: ["No XML sitemap", "No sitemap was found at /sitemap.xml or in robots.txt.", "Generate a sitemap of the public pages, publish it, add a Sitemap: line to robots.txt, and submit it in Google Search Console and Bing Webmaster Tools.", "Faster, fuller indexing; lifts the crawlability score"],
    zh: ["没有 XML 站点地图", "在 /sitemap.xml 和 robots.txt 中都没有找到站点地图。", "生成公开页面的站点地图并发布，在 robots.txt 中加入 Sitemap: 行，并提交到 Google Search Console 和 Bing Webmaster Tools。", "加快并扩大收录，提高可抓取性得分"],
  },
  no_llms: {
    en: ["No llms.txt file", "/llms.txt was not found.", "Publish an llms.txt file with a short summary of the company and links to its key pages.", "Points AI systems to the most useful pages"],
    zh: ["没有 llms.txt 文件", "未找到 /llms.txt。", "发布 llms.txt 文件，简要介绍公司并列出重点页面的链接。", "引导 AI 系统找到最有用的页面"],
  },
  llms_incomplete: {
    en: ["llms.txt is incomplete", "llms.txt exists but is missing a title, a summary or linked sections.", "Add a title, a one-paragraph summary and sections of links to key pages.", "Makes the file useful to AI systems"],
    zh: ["llms.txt 内容不完整", "llms.txt 存在，但缺少标题、摘要或带链接的章节。", "补充标题、一段摘要以及指向重点页面的链接章节。", "让该文件对 AI 系统真正有用"],
  },
  no_bing: {
    en: ["No Bing Webmaster Tools verification found", "Neither the msvalidate.01 meta tag nor /BingSiteAuth.xml was found.", "Verify the site in Bing Webmaster Tools (it can be imported from Google Search Console) and turn on IndexNow.", "Bing's index is used by Copilot and, in part, by ChatGPT search"],
    zh: ["未发现 Bing 站长工具验证", "未找到 msvalidate.01 元标签，也没有 /BingSiteAuth.xml。", "在 Bing 站长工具中验证网站（可从 Google Search Console 导入），并开启 IndexNow。", "Bing 的索引会被 Copilot 使用，ChatGPT 搜索也部分依赖它"],
  },
  robots_no_sitemap_line: {
    en: ["robots.txt does not point to the sitemap", "A sitemap exists but robots.txt has no Sitemap: line.", "Add a Sitemap: line with the full sitemap address to robots.txt.", "Helps crawlers find the sitemap"],
    zh: ["robots.txt 没有指向站点地图", "站点地图存在，但 robots.txt 中没有 Sitemap: 行。", "在 robots.txt 中加入带完整地址的 Sitemap: 行。", "帮助爬虫找到站点地图"],
  },
  no_robots: {
    en: ["No robots.txt file", "/robots.txt was not found.", "Add a robots.txt that allows the AI crawlers you want and points to the sitemap.", "Makes crawler rules explicit"],
    zh: ["没有 robots.txt 文件", "未找到 /robots.txt。", "添加 robots.txt，允许您希望访问的 AI 爬虫，并指向站点地图。", "让爬虫规则更明确"],
  },
  duplicate_titles: {
    en: ["Pages share the same title", "{n} of {total} pages use the same title: \"{value}\".", "Write a unique title (30–65 characters) for every page, built from the page's own topic.", "Distinct titles make each page easier to match to a question"],
    zh: ["多个页面使用相同的标题", "{total} 个页面中有 {n} 个使用相同的标题：\"{value}\"。", "为每个页面撰写唯一的标题（30–65 个字符），内容围绕该页面自己的主题。", "不同的标题让每个页面更容易匹配到相应问题"],
  },
  missing_titles: {
    en: ["Pages have no title", "{n} of {total} pages have no <title> tag.", "Add a unique, descriptive title to every page.", "Titles are the first thing search and AI systems read"],
    zh: ["有页面没有标题", "{total} 个页面中有 {n} 个没有 <title> 标签。", "为每个页面添加唯一且有描述性的标题。", "标题是搜索和 AI 系统最先读取的内容"],
  },
  no_canonical: {
    en: ["Pages have no canonical tag", "{n} of {total} pages have no rel=canonical link.", "Add a self-referencing canonical tag to every page.", "Prevents duplicate versions of a page competing with each other"],
    zh: ["页面缺少 canonical 标签", "{total} 个页面中有 {n} 个没有 rel=canonical 链接。", "为每个页面添加指向自身的 canonical 标签。", "避免同一页面的重复版本互相竞争"],
  },
  missing_meta: {
    en: ["Pages have no meta description", "{n} of {total} pages have no meta description.", "Write a 70–160 character description for each page that states what the page offers.", "Gives AI and search a ready summary of each page"],
    zh: ["有页面没有 meta 描述", "{total} 个页面中有 {n} 个没有 meta 描述。", "为每个页面撰写 70–160 个字符、说明该页面内容的描述。", "为 AI 和搜索引擎提供现成的页面摘要"],
  },
  duplicate_metas: {
    en: ["Pages share the same meta description", "{n} of {total} pages use the same meta description.", "Write a distinct description for each page.", "Distinct summaries help each page match its own questions"],
    zh: ["多个页面使用相同的 meta 描述", "{total} 个页面中有 {n} 个使用相同的 meta 描述。", "为每个页面撰写不同的描述。", "不同的摘要帮助每个页面匹配各自的问题"],
  },
  title_length: {
    en: ["Some titles are too long or too short", "{n} of {total} titles are outside the 30–65 character range.", "Rewrite these titles to between 30 and 65 characters.", "Avoids truncated titles in results"],
    zh: ["部分标题过长或过短", "{total} 个标题中有 {n} 个不在 30–65 个字符的范围内。", "将这些标题改写为 30 到 65 个字符。", "避免标题在结果中被截断"],
  },
  h1_issues: {
    en: ["Heading structure needs fixing", "{none} page(s) have no H1 heading and {many} page(s) have more than one.", "Use exactly one H1 per page that states the page's topic.", "Clear headings help AI extract the right passage"],
    zh: ["标题层级需要修正", "有 {none} 个页面没有 H1 标题，有 {many} 个页面有多个 H1。", "每个页面只使用一个说明页面主题的 H1。", "清晰的标题帮助 AI 提取正确的段落"],
  },
  thin_pages: {
    en: ["Many pages have very little text", "{n} of {total} audited pages have fewer than 300 words.", "Expand key pages with specific facts, answers to common questions and clear details.", "More substance gives AI more to quote"],
    zh: ["许多页面文字很少", "已审计的 {total} 个页面中有 {n} 个不足 300 个词。", "为重点页面补充具体事实、常见问题解答和清晰的细节。", "内容更充实，AI 就有更多可引用的内容"],
  },
  alternate_host_duplicate: {
    en: ["Two web addresses serve the same site", "Both {main} and {other} return the site without redirecting to one of them.", "Redirect (301) one address to the other and keep canonical tags on the preferred one.", "Removes duplicate copies of every page"],
    zh: ["两个网址同时提供同一网站", "{main} 和 {other} 都直接返回网站内容，没有重定向到其中一个。", "将其中一个网址 301 重定向到另一个，并在首选网址上保留 canonical 标签。", "消除每个页面的重复副本"],
  },
  http_not_redirected: {
    en: ["The http:// address does not redirect to https://", "Opening the http:// version of the site does not lead to the https:// version.", "Add a site-wide 301 redirect from http:// to https://.", "Sends all visitors and crawlers to the secure version"],
    zh: ["http:// 地址没有重定向到 https://", "打开网站的 http:// 版本不会跳转到 https:// 版本。", "添加全站 http:// 到 https:// 的 301 重定向。", "让所有访客和爬虫都进入安全版本"],
  },
  trailing_slash_broken: {
    en: ["Addresses with a trailing slash do not resolve cleanly", "Opening {url} with a trailing slash gave: {detail}.", "Fix the rewrite rule so /path/ redirects to /path (or the reverse) and every page has one address.", "Every page keeps a single live address"],
    zh: ["带尾部斜杠的地址无法正常访问", "在 {url} 后加上斜杠后得到的结果是：{detail}。", "修正重写规则，使 /path/ 重定向到 /path（或反之），确保每个页面只有一个有效地址。", "每个页面只保留一个有效地址"],
  },
  security_headers: {
    en: ["Security headers are missing", "The homepage response does not send: {list}.", "Add these headers at the web server or CDN (for example Cloudflare).", "Improves the security score"],
    zh: ["缺少安全响应头", "首页响应没有发送以下响应头：{list}。", "在网页服务器或 CDN（例如 Cloudflare）上添加这些响应头。", "提高安全得分"],
  },
  powered_by_leak: {
    en: ["Server software version is exposed", "The response header X-Powered-By reveals \"{value}\".", "Remove the X-Powered-By header from the server configuration.", "Reduces information available to attackers"],
    zh: ["暴露了服务器软件版本", "响应头 X-Powered-By 显示了 \"{value}\"。", "在服务器配置中移除 X-Powered-By 响应头。", "减少攻击者可获取的信息"],
  },
  heavy_images: {
    en: ["Large images slow the homepage", "{n} homepage image(s) are over 500 KB; the largest is {name} at {size}.", "Convert large images to WebP or AVIF at the size they are shown, and add width and height.", "Faster loading for visitors and crawlers"],
    zh: ["大图片拖慢首页", "首页有 {n} 张图片超过 500 KB，最大的是 {name}，大小 {size}。", "将大图片转换为实际显示尺寸的 WebP 或 AVIF 格式，并添加宽度和高度。", "访客和爬虫的加载速度更快"],
  },
  images_no_dimensions: {
    en: ["Images have no width and height", "{n} of {total} images on the audited pages have no width and height attributes.", "Add width and height to every image so the page does not jump while loading.", "More stable page layout"],
    zh: ["图片没有设置宽度和高度", "已审计页面上的 {total} 张图片中有 {n} 张没有 width 和 height 属性。", "为每张图片添加 width 和 height，避免页面加载时跳动。", "页面布局更稳定"],
  },
  alt_missing: {
    en: ["Images have no alt text", "{n} of {total} images on the audited pages have no alt attribute.", "Add a short description in alt for meaningful images, and alt=\"\" for decorative ones.", "Lets AI and screen readers understand images"],
    zh: ["图片缺少 alt 文字", "已审计页面上的 {total} 张图片中有 {n} 张没有 alt 属性。", "为有意义的图片添加简短的 alt 描述，装饰性图片使用 alt=\"\"。", "让 AI 和读屏软件理解图片"],
  },
  blocking_resources: {
    en: ["Scripts and stylesheets delay the first paint", "The homepage loads {scripts} blocking script(s) and {styles} stylesheet(s) in the <head>.", "Add defer or async to scripts, inline the critical CSS and preload key fonts.", "Faster first paint"],
    zh: ["脚本和样式表延迟首次渲染", "首页在 <head> 中加载了 {scripts} 个阻塞脚本和 {styles} 个样式表。", "为脚本添加 defer 或 async，内联关键 CSS，并预加载关键字体。", "更快的首次渲染"],
  },
  html_not_cached: {
    en: ["Pages are not cached at the edge", "The homepage sends Cache-Control: {value}.", "Let public pages be cached by the CDN and avoid starting a session for anonymous visitors.", "Faster responses for crawlers and visitors"],
    zh: ["页面没有在边缘节点缓存", "首页返回的 Cache-Control 为：{value}。", "允许 CDN 缓存公开页面，并避免为匿名访客创建会话。", "爬虫和访客获得更快的响应"],
  },
  no_viewport: {
    en: ["Pages are not set up for mobile screens", "{n} of {total} pages have no viewport meta tag.", "Add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"> to every page.", "Mobile friendliness is a basic ranking signal"],
    zh: ["页面未针对手机屏幕设置", "{total} 个页面中有 {n} 个没有 viewport 元标签。", "为每个页面添加 <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">。", "移动端适配是基本的排名信号"],
  },
  mixed_content: {
    en: ["Insecure resources load on secure pages", "{n} resource(s) on https pages load from http:// addresses.", "Change these addresses to https://.", "Removes browser security warnings"],
    zh: ["安全页面加载了不安全的资源", "https 页面上有 {n} 个资源从 http:// 地址加载。", "将这些地址改为 https://。", "消除浏览器的安全警告"],
  },
  no_og_image: {
    en: ["No social preview image", "The homepage has no og:image tag.", "Add a 1200×630 brand image as og:image.", "Better link previews when the site is shared"],
    zh: ["没有社交分享预览图", "首页没有 og:image 标签。", "添加 1200×630 的品牌图片作为 og:image。", "分享网站链接时预览效果更好"],
  },
  repeated_copy: {
    en: ["The same sentence is repeated across many pages", "\"{sentence}\" appears on {pages} pages.", "Replace repeated or placeholder text with specific copy written for each page.", "Unique copy gives AI something real to quote"],
    zh: ["同一句话在多个页面重复出现", "\"{sentence}\" 出现在 {pages} 个页面上。", "把重复或占位的文字替换为针对每个页面撰写的具体内容。", "独特的内容才能给 AI 真正可引用的东西"],
  },
  low_citability: {
    en: ["Most passages are too general for AI to quote", "Passage quotability averages {score}/100 across {n} pages. The most quotable passage is under \"{heading}\".", "Add specific facts such as names, figures, dates and prices, and answer common questions in 40–60 words.", "Raises the AI citability score"],
    zh: ["多数段落过于笼统，AI 难以引用", "{n} 个页面的段落可引用性平均为 {score}/100。最适合引用的段落位于 \"{heading}\" 下。", "补充具体事实，例如名称、数字、日期和价格，并用 40–60 个词回答常见问题。", "提高 AI 可引用性得分"],
  },
  eeat_experience: {
    en: ["Little first-hand experience is shown", "Experience scores {score}/25. {evidence}", "Show real people and first-hand detail: named staff or founders, photos, case studies and dated examples.", "Raises the Content E-E-A-T score"],
    zh: ["缺少第一手经验的展示", "“经验”得分为 {score}/25。{evidence}", "展示真实的人物和第一手细节：具名的员工或创始人、照片、案例和带日期的实例。", "提高内容 E-E-A-T 得分"],
  },
  eeat_expertise: {
    en: ["Expertise is not demonstrated", "Expertise scores {score}/25. {evidence}", "Add detailed, accurate explanations, credentials and the qualifications of the people behind the content.", "Raises the Content E-E-A-T score"],
    zh: ["未体现专业性", "“专业性”得分为 {score}/25。{evidence}", "补充详细、准确的说明，并展示内容作者的资质和专业背景。", "提高内容 E-E-A-T 得分"],
  },
  eeat_authority: {
    en: ["Few authority signals on the site", "Authoritativeness scores {score}/25. {evidence}", "Show press coverage, awards, partners, certifications and named sources, and remove claims that cannot be backed.", "Raises the Content E-E-A-T score"],
    zh: ["网站上权威性信号较少", "“权威性”得分为 {score}/25。{evidence}", "展示媒体报道、奖项、合作伙伴和认证，注明来源，并删除无法证实的说法。", "提高内容 E-E-A-T 得分"],
  },
  eeat_trust: {
    en: ["Trust signals are weak", "Trustworthiness scores {score}/25. {evidence}", "Show company registration details, a complete privacy policy, contact details and consistent facts across pages.", "Raises the Content E-E-A-T score"],
    zh: ["信任信号较弱", "“可信度”得分为 {score}/25。{evidence}", "展示公司注册信息、完整的隐私政策、联系方式，并确保各页面的事实一致。", "提高内容 E-E-A-T 得分"],
  },
  no_resources: {
    en: ["No guides, blog or case-study pages", "None of the pages found are a blog post, guide, FAQ or case study.", "Publish helpful content such as FAQs, guides and case studies that answer the questions customers ask.", "Gives AI more pages to cite"],
    zh: ["没有指南、博客或案例页面", "找到的页面中没有博客文章、指南、常见问题或案例。", "发布有用的内容，例如常见问题、指南和案例，回答客户常问的问题。", "让 AI 有更多可引用的页面"],
  },
  entity_missing: {
    en: ["The brand has little public footprint we could find", "{missing}", "Link the real social profiles from the site and list them in sameAs, create or claim a Wikidata entry, and earn coverage from sources AI trusts.", "Helps AI engines recognise the brand as an entity"],
    zh: ["我们能找到的品牌公开资料很少", "{missing}", "在网站上链接真实的社交媒体资料并写入 sameAs，创建或认领维基数据条目，并争取 AI 信任来源的报道。", "帮助 AI 引擎把品牌识别为一个实体"],
  },
};

export const MISSING_TEXT: Record<string, Record<Lang, string>> = {
  wikipedia: { en: "No Wikipedia article", zh: "没有维基百科词条" },
  wikidata: { en: "no Wikidata entry", zh: "没有维基数据条目" },
  social: { en: "no social profiles linked from the site", zh: "网站上没有链接社交媒体资料" },
  fewSocial: { en: "only {n} social profile(s) linked from the site", zh: "网站上只链接了 {n} 个社交媒体资料" },
};

export function renderIssue(id: string, lang: Lang, params: Record<string, string | number> = {}) {
  const template = ISSUES[id];
  if (!template) throw new Error("UNKNOWN_ISSUE_TEMPLATE: " + id);
  const [title, evidence, fix, impact] = template[lang];
  return { title: fill(title, params), evidence: fill(evidence, params), fix: fill(fix, params), impact: fill(impact, params) };
}
