import { GEO_LABELS } from "@/lib/technical-report-geo-labels";
import { SCORE_ORDER, TECH_LABELS, techDate, techRatingTone } from "@/lib/technical-report-labels";
import type { ScoreKey, Severity, TechFixes, TechIssue, TechReport } from "@/lib/technical-report-types";

const SEVERITIES: Severity[] = ["critical", "high", "medium", "low"];
const SEVERITY_RANK: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };
const CRAWLER_ORDER = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "PerplexityBot", "Google-Extended"];
const DEEP_KEYS = ["citability", "brand", "eeat", "technical", "schema", "platform"] as const;
const SCORE_TO_DEEP: Record<ScoreKey, (typeof DEEP_KEYS)[number]> = { citability: "citability", company: "brand", eeat: "eeat", technical: "technical", schema: "schema", platform: "platform" };

type ViewIssue = TechIssue & { quotes?: string[] };

const SOCIAL_NAME: Record<string, string> = { linkedin: "LinkedIn", youtube: "YouTube", x: "X", facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", github: "GitHub", twitter: "X" };
const pathOf = (url: string) => { try { const u = new URL(url); return (u.pathname + u.search) || "/"; } catch { return url; } };
const bare = (url: string) => url.replace(/^https?:\/\//, "");
const host = (url: string | null) => url ? bare(url).replace(/\/.*$/, "").replace(/^www\./, "") : "";

function Scorebar({ value }: { value: number | null }) {
  const tone = techRatingTone(value);
  return <span className="tr-bar" aria-hidden="true"><span className={`tr-bar-fill is-${tone}`} style={{ width: `${value ?? 0}%` }} /></span>;
}

function H2({ id, num, title }: { id: string; num: string; title: string }) {
  return <h2 id={id} className="tr-h2"><span className="tr-num">{num}</span>{title}</h2>;
}

function H3({ id, num, title, suffix }: { id?: string; num?: string; title: string; suffix?: string }) {
  return <h3 id={id} className="tr-h3">{num && <span className="tr-subnum">{num}</span>}{title}{suffix && <small> {suffix}</small>}</h3>;
}

function IssueCard({ issue, index, report }: { issue: ViewIssue; index: number; report: TechReport }) {
  const t = TECH_LABELS[report.language];
  const g = GEO_LABELS[report.language];
  const owner = issue.owner ? g.owner[issue.owner] : null;
  return <article className={`tr-issue is-${issue.severity}`}>
    <header className="tr-issue-head">
      <span className="tr-issue-index">{index}</span>
      <span className={`tr-sev is-${issue.severity}`}>{t.severity[issue.severity]}</span>
      <span className="tr-tag">{t.categories[issue.category]}</span>
      <h4>{issue.title}</h4>
    </header>
    <p className="tr-issue-body">{issue.evidence}</p>
    {issue.quotes && issue.quotes.length > 0 && <ul className="tr-list tr-mono tr-quotes">{issue.quotes.map((q, i) => <li key={i}>{q}</li>)}</ul>}
    <div className="tr-fixbox"><b>{t.fix}:</b>{owner && <span className="tr-owner">({owner})</span>} {issue.fix}</div>
    <p className="tr-issue-meta">{t.effort[issue.effort]} · {issue.impact}{issue.pages.length > 0 && <> · <span className="tr-mono">{issue.pages.join("  ·  ")}</span></>}</p>
  </article>;
}

/** Contradictions found by the fixes stage read like any other finding, so they join the issue list. */
function withContradictions(report: TechReport, fixes: TechFixes | null): ViewIssue[] {
  const g = GEO_LABELS[report.language];
  const extra: ViewIssue[] = (fixes?.contradictions.items ?? []).map((c) => ({
    id: `fx-${c.id}`, severity: "high", category: "content", phase: 1, effort: "medium", owner: "operations",
    title: c.title, evidence: c.summary, fix: g.contradiction.fix, impact: g.contradiction.impact,
    pages: [...new Set(c.evidence.map((e) => pathOf(e.url)))].slice(0, 6),
    quotes: c.evidence.map((e) => `${bare(e.url)} — ${e.text}`),
  }));
  return [...report.issues, ...extra].map((issue, index) => ({ issue, index }))
    .sort((a, b) => SEVERITY_RANK[a.issue.severity] - SEVERITY_RANK[b.issue.severity] || a.index - b.index).map(({ issue }) => issue);
}

type Entry = { id: string; num: string; title: string; subs: { id: string; num: string; title: string }[] };

/** The Technical Audit Report as a flowing A4 document. Everything shown comes from the website audit; there is no tracking data. */
export function TechnicalReportDocument({ report, logoUrl, fixes = null }: { report: TechReport; logoUrl: string | null; fixes?: TechFixes | null }) {
  const t = TECH_LABELS[report.language];
  const g = GEO_LABELS[report.language];
  const lang = report.language;
  const geo = report.scores.geo;
  const tone = techRatingTone(geo);
  const isLifewood = /lifewood/i.test(report.company);
  const issues = withContradictions(report, fixes);
  const byId = new Map(issues.map((issue) => [issue.id, issue]));
  const counts = Object.fromEntries(SEVERITIES.map((s) => [s, issues.filter((i) => i.severity === s).length])) as Record<Severity, number>;
  const progress = report.progress ?? null;
  const reachable = report.reachable;
  // Keep the progress table short: everything fixed, plus the open critical and high findings.
  const shownProgress = progress ? progress.rows.filter((r) => r.status === "fixed" || r.severity === "critical" || r.severity === "high") : [];
  const hiddenProgress = progress ? progress.rows.length - shownProgress.length : 0;
  const securityIssue = issues.find((i) => i.severity === "critical" && i.category === "security");
  const ratingText = t.rating[report.rating] ?? report.rating;

  // Numbering: 1.0, 1.1 … built once so the contents list and the headings agree.
  const entries: Entry[] = [];
  const add = (id: string, title: string, subs: [string, string][] = []) => {
    const n = entries.length + 1;
    entries.push({ id, num: `${n}.0`, title, subs: subs.map(([sid, stitle], j) => ({ id: sid, num: `${n}.${j + 1}`, title: stitle })) });
  };
  const severitiesPresent = SEVERITIES.filter((s) => counts[s] > 0);
  const phases = report.plan.filter((p) => p.issues.length || (p.phase === 1 && fixes?.contradictions.items.length));
  add("summary", g.sections.summary, [...(reachable ? [["scores", g.sections.scores] as [string, string]] : []), ...(progress ? [["progress", g.sections.progress] as [string, string]] : []), ...(reachable && report.summary.working.length ? [["working", g.sections.working] as [string, string]] : [])]);
  add("issues", g.sections.issues, severitiesPresent.map((s) => [`sev-${s}`, t.severity[s]]));
  if (reachable) add("deep", g.sections.deep, DEEP_KEYS.map((k) => [`deep-${k}`, g.deep[k]]));
  add("quick", t.quickWins);
  add("plan", g.sections.plan, phases.map((p) => [`phase-${p.phase}`, t.phases[p.phase].title.replace(/^Week \d+: |^第 ?\d+ ?周[：:]\s*/, "")]));
  add("appendix", g.sections.appendix, [["pages", g.sections.pages], ["method", g.sections.methodology], ...(fixes ? [["starter", g.sections.starter] as [string, string]] : [])]);
  const num = new Map(entries.flatMap((e) => [[e.id, e.num] as const, ...e.subs.map((s) => [s.id, s.num] as const)]));
  let issueNumber = 0;

  const headline = progress
    ? `${g.headline.progress(progress.daysSince, progress.fixed, progress.fixed + progress.remaining)} ${progress.previousScore !== null && geo !== null && progress.previousScore !== geo ? g.headline.scoreMoved(progress.previousScore, geo) : g.headline.scoreSame(geo ?? 0)}`
    : reachable && geo !== null ? g.headline.plain(report.company, geo, ratingText, counts.critical, counts.high, report.pagesAudited) : "";

  const weakest = <T,>(list: T[], score: (item: T) => number) => list.reduce<T | null>((low, item) => !low || score(item) < score(low) ? item : low, null);
  const driver = (key: ScoreKey): string => {
    switch (key) {
      case "citability": return g.driver.citability(report.citability.passage, report.citability.crawler, report.citability.llms);
      case "company": return g.driver.company(report.companyAuthority.wikipedia.found, report.companyAuthority.wikidata.found, Object.values(report.companyAuthority.social).filter(Boolean).length);
      case "eeat": {
        if (!report.eeat) return "—";
        const low = weakest(Object.entries(report.eeat), ([, v]) => v.score);
        return low ? g.driver.eeat(t.eeatDims[low[0]], low[1].score) : "—";
      }
      case "technical": { const low = weakest(report.areas, (a) => a.score); return low ? g.driver.technical(t.areas[low.key], low.score) : "—"; }
      case "schema": return g.driver.schema(report.schema.blocks, report.schema.types.slice(0, 4).join(", "));
      case "platform": { const low = weakest(report.readiness, (r) => r.score); return low ? g.driver.platform(t.platforms[low.key], low.score) : "—"; }
    }
  };

  const scopeLine = <p><span>{g.scope}</span>{g.scopeText(report.pagesAudited)}</p>;
  const passageRows = (rows: NonNullable<TechReport["passages"]>["best"], kind: "strong" | "weak") => rows.map((r, i) => <tr key={i}>
    <td><span className="tr-mono">{r.url}</span>{r.heading ? ` · ${r.heading}` : ""}<br /><span className="tr-excerpt">“{r.excerpt}”</span></td>
    <td className="tr-r tr-num-cell">{r.score}</td>
    <td>{kind === "strong" ? g.passages.strong[r.strongest] : g.passages.weak[r.weakest]}</td>
  </tr>);

  return <div className="tr-document" lang={lang === "zh" ? "zh-CN" : "en"} data-no-translate="true">
    <section className="tr-cover">
      <header className="tr-cover-top">
        <span className="tr-client-mark">{logoUrl ? <img src={logoUrl} alt={report.company} /> : <span>{report.company.slice(0, 1).toUpperCase()}</span>}</span>
        {!isLifewood && <span className="tr-lifewood-chip"><img className="tr-lifewood" src="/lifewood-logo-color.png" alt="Lifewood" /></span>}
      </header>
      <div className="tr-cover-main">
        <p className="tr-eyebrow">{g.coverEyebrow}</p>
        <h1>{host(report.website) || report.company}</h1>
        <p className="tr-cover-sub">{report.company}</p>
        <div className="tr-cover-score">
          <div className={`tr-ring is-${tone}`}><b>{geo ?? "—"}</b><span>{t.outOf}</span></div>
          <div>
            <p className="tr-cover-rating">{geo === null ? t.notMeasured : ratingText}</p>
            {headline && <p className="tr-cover-headline">{headline}</p>}
          </div>
        </div>
      </div>
      <footer className="tr-cover-meta">
        <p><span>{g.preparedBy}</span>{g.preparedByName}</p>
        <p><span>{g.date}</span>{techDate(report.generatedAt, lang)}</p>
        {reachable && scopeLine}
        {report.profile && <p><span>{g.businessType}</span>{report.profile.businessLabel}</p>}
        {report.profile?.platform && <p><span>{g.platform}</span>{report.profile.platform}</p>}
      </footer>
    </section>

    <nav className="tr-toc" aria-label={t.contents}>
      <h2 className="tr-h2">{t.contents}</h2>
      <ol>{entries.map((e) => <li key={e.id}>
        <a className="tr-toc-main" href={`#tr-${e.id}`}><span>{e.num}</span>{e.title}</a>
        {e.subs.length > 0 && <ul>{e.subs.map((s) => <li key={s.id}><a href={`#tr-${s.id}`}><span>{s.num}</span>{s.title}</a></li>)}</ul>}
      </li>)}</ol>
    </nav>

    {report.notices.length > 0 && <div className="tr-notice">{report.notices.join(" ")}</div>}

    <section className="tr-section">
      <H2 id="tr-summary" num={num.get("summary")!} title={g.sections.summary} />
      {reachable && geo !== null && <div className="tr-sumcard">
        <div className={`tr-scorecard is-${tone}`}><b>{geo}</b><span>/100</span><em>{ratingText}</em></div>
        <ul className="tr-minibars">{SCORE_ORDER.map((key) => <li key={key}>
          <span>{g.deep[SCORE_TO_DEEP[key]]}</span><Scorebar value={report.scores[key]} /><b>{report.scores[key] ?? "—"}</b>
        </li>)}</ul>
      </div>}
      {report.summary.paragraphs.map((p, i) => <p key={i} className="tr-lead">{p}</p>)}
      {securityIssue && <div className="tr-secure"><b>{g.securityTitle}.</b> {securityIssue.evidence}</div>}
      {reachable && <div className="tr-callout">
        {SEVERITIES.map((s) => <div key={s} className={`tr-count is-${s}`}><b>{counts[s]}</b><span>{t.severityShort[s]}</span></div>)}
      </div>}
      {report.summary.fallback && <p className="tr-muted">{t.fallbackNotice}</p>}

      {reachable && <>
        <H3 id="tr-scores" num={num.get("scores")} title={g.sections.scores} />
        <table className="tr-table">
          <thead><tr><th>{t.category}</th><th className="tr-r">{t.score}</th><th className="tr-r">{t.weight}</th><th className="tr-r">{t.weighted}</th><th>{g.mainDriver}</th></tr></thead>
          <tbody>
            {SCORE_ORDER.map((key) => {
              const score = report.scores[key];
              return <tr key={key}>
                <th>{t.scoreNames[key]}</th>
                <td className="tr-r tr-num-cell">{score ?? t.notMeasured}</td>
                <td className="tr-r">{report.weights[key]}%</td>
                <td className="tr-r tr-num-cell">{score === null ? "—" : (score * report.weights[key] / 100).toFixed(1)}</td>
                <td>{driver(key)}</td>
              </tr>;
            })}
            <tr className="tr-total"><th>{t.total}</th><td className="tr-r tr-num-cell">{geo ?? t.notMeasured}</td><td className="tr-r">100%</td><td className="tr-r tr-num-cell">{geo ?? "—"}</td><td /></tr>
          </tbody>
        </table>
        {SCORE_ORDER.some((key) => report.scores[key] === null) && <p className="tr-muted">{t.rescaled}</p>}
        <p className="tr-muted">{t.citabilityFormula}</p>
      </>}

      {progress && <>
        <H3 id="tr-progress" num={num.get("progress")} title={g.sections.progress} />
        <p className="tr-muted">{g.progress.intro(progress.daysSince, progress.previousScore, techDate(progress.previousDate, lang))}</p>
        <table className="tr-table">
          <thead><tr>{g.progress.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{shownProgress.map((r, i) => <tr key={r.id}>
            <td className="tr-num-cell">{i + 1}</td><th>{r.title}</th><td>{t.severity[r.severity]}</td>
            <td><span className={`tr-pill is-${r.status}`}>{r.status === "fixed" ? g.progress.fixed : g.progress.present}</span></td>
          </tr>)}</tbody>
        </table>
        {hiddenProgress > 0 && <p className="tr-muted">{g.progress.moreOpen(hiddenProgress)}</p>}
        {progress.newIssues.length > 0 && <><p className="tr-muted"><b>{g.progress.newTitle}</b></p>
          <ul className="tr-list">{progress.newIssues.map((i) => <li key={i.id}><span className={`tr-dot is-${i.severity}`} />{i.title}</li>)}</ul></>}
      </>}

      {reachable && report.summary.working.length > 0 && <>
        <H3 id="tr-working" num={num.get("working")} title={g.sections.working} />
        <ul className="tr-list">{report.summary.working.map((item, i) => <li key={i}>{item}</li>)}</ul>
      </>}
    </section>

    <section className="tr-section">
      <H2 id="tr-issues" num={num.get("issues")!} title={g.sections.issues} />
      {issues.length === 0 && <p>{t.noIssues}</p>}
      {severitiesPresent.map((severity) => {
        const list = issues.filter((i) => i.severity === severity);
        return <div key={severity} className="tr-group">
          <H3 id={`tr-sev-${severity}`} num={num.get(`sev-${severity}`)} title={t.severity[severity]} suffix={`(${list.length})`} />
          {list.map((issue) => <IssueCard key={issue.id} issue={issue} index={++issueNumber} report={report} />)}
        </div>;
      })}
    </section>

    {reachable && <section className="tr-section">
      <H2 id="tr-deep" num={num.get("deep")!} title={g.sections.deep} />

      <H3 id="tr-deep-citability" num={num.get("deep-citability")} title={g.deep.citability} suffix={report.scores.citability !== null ? `(${report.scores.citability}/100)` : undefined} />
      <table className="tr-table tr-compact"><tbody>
        {[[t.citabilityParts[0], report.citability.passage], [t.citabilityParts[1], report.citability.crawler], [t.citabilityParts[2], report.citability.llms]].map(([label, value]) =>
          <tr key={String(label)}><th>{label}</th><td className="tr-r tr-num-cell">{value ?? "—"}</td></tr>)}
      </tbody></table>
      {report.passages && (report.passages.best.length > 0 || report.passages.weakest.length > 0) && <>
        <p className="tr-muted">{g.passages.intro}</p>
        {report.passages.best.length > 0 && <><p className="tr-subtitle">{g.passages.bestTitle}</p>
          <table className="tr-table"><thead><tr><th>{g.passages.head[0]}</th><th className="tr-r">{g.passages.head[1]}</th><th>{g.passages.head[2]}</th></tr></thead><tbody>{passageRows(report.passages.best, "strong")}</tbody></table></>}
        {report.passages.weakest.length > 0 && <><p className="tr-subtitle">{g.passages.weakTitle}</p>
          <table className="tr-table"><thead><tr><th>{g.passages.head[0]}</th><th className="tr-r">{g.passages.head[1]}</th><th>{g.passages.head[2]}</th></tr></thead><tbody>{passageRows(report.passages.weakest, "weak")}</tbody></table></>}
      </>}
      {fixes && <>
        <p className="tr-subtitle">{t.fx.rewrites.title}</p>
        <p className="tr-muted">{t.fx.rewrites.intro}</p>
        {fixes.rewrites.length === 0 ? <p>{t.fx.rewrites.none}</p> : fixes.rewrites.map((r, i) => <article key={i} className="tr-fix">
          <p className="tr-muted tr-mono">{bare(r.url)}{r.heading ? ` · ${r.heading}` : ""}</p>
          <div className="tr-compare">
            <div><h5>{t.fx.rewrites.before} <small>{t.fx.rewrites.score}: {r.beforeScore}</small></h5><p>{r.before}</p></div>
            <div className="is-after"><h5>{t.fx.rewrites.after} <small>{t.fx.rewrites.score}: {r.afterScore}</small></h5><p>{r.after}</p></div>
          </div>
          <p className="tr-muted"><b>{t.fx.rewrites.why}:</b> {r.why}</p>
        </article>)}
      </>}

      <H3 id="tr-deep-brand" num={num.get("deep-brand")} title={g.deep.brand} suffix={report.scores.company !== null ? `(${report.scores.company}/100)` : undefined} />
      <table className="tr-table"><thead><tr>{g.brand.head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>
        <tr><th>{t.wikipedia}</th><td>{report.companyAuthority.wikipedia.found ? g.brand.found : g.brand.notFound}</td><td className="tr-mono">{report.companyAuthority.wikipedia.url ? bare(report.companyAuthority.wikipedia.url) : "—"}</td></tr>
        <tr><th>{t.wikidata}</th><td>{report.companyAuthority.wikidata.found ? g.brand.found : g.brand.notFound}</td><td className="tr-mono">{report.companyAuthority.wikidata.id ?? "—"}</td></tr>
        {Object.entries(report.companyAuthority.social).map(([name, url]) => <tr key={name}>
          <th>{SOCIAL_NAME[name.toLowerCase()] ?? name}</th><td>{url ? g.brand.linked : g.brand.notLinked}</td><td className="tr-mono">{url ? bare(url) : "—"}</td>
        </tr>)}
      </tbody></table>
      {report.manualCheckLinks.length > 0 && <>
        <p className="tr-subtitle">{t.manualChecks}</p>
        <p className="tr-muted">{t.manualNote}</p>
        <ul className="tr-list tr-mono tr-inline">{report.manualCheckLinks.map((l) => <li key={l.platform}><a href={l.url} target="_blank" rel="noreferrer">{l.platform}</a></li>)}</ul>
      </>}

      <H3 id="tr-deep-eeat" num={num.get("deep-eeat")} title={g.deep.eeat} suffix={report.scores.eeat !== null ? `(${report.scores.eeat}/100)` : undefined} />
      {report.eeat && <table className="tr-table"><tbody>{(["experience", "expertise", "authoritativeness", "trustworthiness"] as const).map((key) =>
        <tr key={key}><th>{t.eeatDims[key]}</th><td className="tr-r tr-num-cell">{report.eeat![key].score}/25</td><td>{report.eeat![key].evidence}</td></tr>)}</tbody></table>}
      {report.topics && report.profile && report.topics.length > 0 && <>
        <p className="tr-subtitle">{g.topics.title(report.profile.businessType === "general" ? g.topics.generalLabel : report.profile.businessLabel)}</p>
        <p className="tr-muted">{g.topics.intro}</p>
        <ul className="tr-topics">{report.topics.map((topic) => <li key={topic.key} className={topic.covered ? "is-covered" : "is-missing"}>
          <span aria-hidden="true">{topic.covered ? "✓" : "✕"}</span>{topic.label}<small>{topic.covered ? g.topics.covered : g.topics.missing}</small>
        </li>)}</ul>
      </>}

      <H3 id="tr-deep-technical" num={num.get("deep-technical")} title={g.deep.technical} suffix={report.scores.technical !== null ? `(${report.scores.technical}/100)` : undefined} />
      <table className="tr-table">
        <thead><tr>{t.areaHead.map((h, i) => <th key={h} className={i === 1 || i === 2 ? "tr-r" : ""}>{h}</th>)}</tr></thead>
        <tbody>{report.areas.map((a) => <tr key={a.key}><th>{t.areas[a.key]}</th><td className="tr-r tr-num-cell">{a.score}</td><td className="tr-r">{a.weight}%</td><td>{a.finding}</td></tr>)}</tbody>
      </table>
      <table className="tr-table tr-compact"><thead><tr><th>{g.technical.head[0]}</th><th>{g.technical.head[1]}</th></tr></thead><tbody>
        <tr><th>{g.technical.robots}</th><td>{report.robotsExists ? g.technical.robotsOk : g.technical.notFound}</td></tr>
        <tr><th>{g.technical.sitemap}</th><td>{report.sitemapUrlCount > 0 ? g.technical.sitemapFound(report.sitemapUrlCount) : g.technical.notFound}</td></tr>
        <tr><th>{g.technical.llms}</th><td>{!report.llms.exists ? g.technical.notFound : report.llms.valid ? g.technical.llmsOk : g.technical.llmsInvalid}</td></tr>
      </tbody></table>
      <p className="tr-subtitle">{t.crawlerAccess}</p>
      <table className="tr-table tr-compact"><thead><tr><th>{t.crawler}</th><th>{t.access}</th></tr></thead>
        <tbody>{CRAWLER_ORDER.map((name) => {
          const state = report.crawlers[name] ?? "unknown";
          return <tr key={name}><th className="tr-mono">{name}</th><td className={`tr-state is-${state}`}>{t.crawlerState[state]}</td></tr>;
        })}</tbody></table>

      <H3 id="tr-deep-schema" num={num.get("deep-schema")} title={g.deep.schema} suffix={report.scores.schema !== null ? `(${report.scores.schema}/100)` : undefined} />
      <p>{t.blocks}: <b>{report.schema.blocks}</b> · {t.types}: {report.schema.types.length ? report.schema.types.join(", ") : t.none}</p>
      {report.schemaChecks && report.schemaChecks.length > 0 && <>
        <p className="tr-muted">{g.schema.intro}</p>
        <table className="tr-table"><thead><tr>{g.schema.head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>
          {report.schemaChecks.map((c) => <tr key={c.type}>
            <th>{c.type}</th><td><span className={`tr-pill ${c.present ? "is-fixed" : "is-present"}`}>{c.present ? g.schema.present : g.schema.missing}</span></td>
            <td>{c.present ? c.note : `${g.schema.impact[c.impact]}: ${c.note}`}</td>
          </tr>)}
        </tbody></table>
      </>}

      <H3 id="tr-deep-platform" num={num.get("deep-platform")} title={g.deep.platform} suffix={report.scores.platform !== null ? `(${report.scores.platform}/100)` : undefined} />
      <table className="tr-table"><thead><tr><th>{t.category}</th><th className="tr-r">{t.score}</th><th>{t.gap}</th></tr></thead>
        <tbody>{report.readiness.map((r) => <tr key={r.key}><th>{t.platforms[r.key]}</th><td className="tr-r tr-num-cell">{r.score}</td><td>{r.gap}</td></tr>)}</tbody></table>
    </section>}

    <section className="tr-section">
      <H2 id="tr-quick" num={num.get("quick")!} title={t.quickWins} />
      <p className="tr-muted">{t.quickIntro}</p>
      {report.quickWins.length === 0 ? <p>{t.noQuick}</p> : <ol className="tr-steps">{report.quickWins.map((id) => {
        const issue = byId.get(id);
        return issue ? <li key={id}><b>{issue.title}</b><span>{issue.fix}</span></li> : null;
      })}</ol>}
    </section>

    <section className="tr-section">
      <H2 id="tr-plan" num={num.get("plan")!} title={g.sections.plan} />
      <p className="tr-muted">{t.planIntro}</p>
      {phases.map((phase) => {
        const ids = phase.phase === 1 ? [...phase.issues, ...issues.filter((i) => i.id.startsWith("fx-")).map((i) => i.id)] : phase.issues;
        return <div key={phase.phase} className="tr-phase">
          <H3 id={`tr-phase-${phase.phase}`} num={num.get(`phase-${phase.phase}`)} title={t.phases[phase.phase].title} />
          <p className="tr-muted">{t.phases[phase.phase].goal}</p>
          <ul className="tr-list">{ids.map((id) => {
            const issue = byId.get(id);
            return issue ? <li key={id}><span className={`tr-dot is-${issue.severity}`} aria-label={t.severity[issue.severity]} />{issue.title}</li> : null;
          })}</ul>
        </div>;
      })}
    </section>

    <section className="tr-section">
      <H2 id="tr-appendix" num={num.get("appendix")!} title={g.sections.appendix} />
      <H3 id="tr-pages" num={num.get("pages")} title={g.sections.pages} />
      <table className="tr-table tr-compact tr-pages">
        <thead><tr>{t.pagesTable.map((h, i) => <th key={h} className={i === 1 || i === 3 ? "tr-r" : ""}>{h}</th>)}</tr></thead>
        <tbody>{report.pages.map((p) => <tr key={p.url}>
          <td className="tr-mono tr-url">{bare(p.url)}</td><td className="tr-r">{p.status}</td><td>{p.title ?? "—"}</td><td className="tr-r">{p.wordCount}</td>
          <td>{p.flags.map((f) => t.flags[f] ?? f).join(", ") || "—"}</td>
        </tr>)}</tbody>
      </table>

      <H3 id="tr-method" num={num.get("method")} title={g.sections.methodology} />
      {t.methodologyText.map((p, i) => <p key={i}>{p}</p>)}
      <ul className="tr-list">{t.limitations.map((l, i) => <li key={i}>{l}</li>)}</ul>

      {fixes && <>
        <H3 id="tr-starter" num={num.get("starter")} title={g.sections.starter} />
        <p className="tr-muted">{g.starterIntro}</p>
        {fixes.notices.length > 0 && <div className="tr-notice">{fixes.notices.join(" ")}</div>}
        {fixes.jsonld.length === 0 ? <p>{t.fx.jsonld.none}</p> : fixes.jsonld.map((d) => <article key={d.id} className="tr-fix">
          <h4>{d.type}</h4>
          <p>{d.reason}</p>
          <p className="tr-muted tr-mono">{t.fx.jsonld.placeOn}: {bare(d.url)}</p>
          <pre className="tr-code">{d.code}</pre>
        </article>)}
        <p className="tr-subtitle">{t.fx.llms.title}</p>
        {fixes.llmsTxt.state === "ok" || !fixes.llmsTxt.content ? <p>{t.fx.llms.ok}</p> : <article className="tr-fix">
          <p>{fixes.llmsTxt.state === "invalid" ? t.fx.llms.invalid : t.fx.llms.missing}</p>
          <p className="tr-muted tr-mono">{t.fx.llms.saveAs}: /llms.txt · {fixes.llmsTxt.pages} {t.fx.llms.basedOn}</p>
          <pre className="tr-code">{fixes.llmsTxt.content}</pre>
        </article>}
      </>}
    </section>
  </div>;
}

