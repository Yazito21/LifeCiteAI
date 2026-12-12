import type { ReactNode } from "react";
import { SCORE_ORDER, TECH_LABELS, techDate, techRatingTone } from "@/lib/technical-report-labels";
import type { Severity, TechFixes, TechIssue, TechReport } from "@/lib/technical-report-types";

const SEVERITIES: Severity[] = ["critical", "high", "medium", "low"];
const CRAWLER_ORDER = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "PerplexityBot", "Google-Extended"];

function Scorebar({ value }: { value: number | null }) {
  const tone = techRatingTone(value);
  return <span className="tr-bar" aria-hidden="true"><span className={`tr-bar-fill is-${tone}`} style={{ width: `${value ?? 0}%` }} /></span>;
}

function Section({ id, number, title, children }: { id: string; number: number; title: string; children: ReactNode }) {
  return <section id={id} className="tr-section"><h2 className="tr-h2"><span className="tr-num">{number}</span>{title}</h2>{children}</section>;
}

function IssueCard({ issue, index, report }: { issue: TechIssue; index: number; report: TechReport }) {
  const t = TECH_LABELS[report.language];
  return <article className={`tr-issue is-${issue.severity}`}>
    <header className="tr-issue-head">
      <span className="tr-issue-index">{index}</span>
      <h4>{issue.title}</h4>
      <span className="tr-tags"><span className="tr-tag">{t.categories[issue.category]}</span><span className="tr-tag">{t.effort[issue.effort]}</span></span>
    </header>
    <dl>
      <dt>{t.evidence}</dt><dd>{issue.evidence}</dd>
      <dt>{t.fix}</dt><dd>{issue.fix}</dd>
      <dt>{t.impact}</dt><dd>{issue.impact}</dd>
      {issue.pages.length > 0 && <><dt>{t.affected}</dt><dd className="tr-mono">{issue.pages.join("  ·  ")}</dd></>}
    </dl>
  </article>;
}

/** The Technical Audit Report as a flowing A4 document. Everything shown comes from the website audit; there is no tracking data. */
function FixesSection({ fixes, number, language }: { fixes: TechFixes; number: number; language: "en" | "zh" }) {
  const t = TECH_LABELS[language].fx;
  const llms = fixes.llmsTxt;
  return <Section id="tr-fixes-body" number={number} title={t.title}>
    <p className="tr-muted">{t.intro}</p>
    {fixes.notices.length > 0 && <div className="tr-notice">{fixes.notices.join(" ")}</div>}

    <h3 className="tr-h3">{t.contradictions.title}</h3>
    <p className="tr-muted">{t.contradictions.intro}</p>
    {!fixes.contradictions.checked && <p className="tr-muted">{t.contradictions.unchecked}</p>}
    {fixes.contradictions.items.length === 0 ? <p>{t.contradictions.none}</p> : fixes.contradictions.items.map((c) => <article key={c.id} className="tr-fix">
      <h4>{c.title}</h4>
      <p>{c.summary}</p>
      <ul className="tr-list tr-mono">{c.evidence.map((e, i) => <li key={i}><b>{e.url.replace(/^https?:\/\//, "")}</b> — {e.text}</li>)}</ul>
    </article>)}

    <h3 className="tr-h3">{t.rewrites.title}</h3>
    <p className="tr-muted">{t.rewrites.intro}</p>
    {fixes.rewrites.length === 0 ? <p>{t.rewrites.none}</p> : fixes.rewrites.map((r, i) => <article key={i} className="tr-fix">
      <p className="tr-muted tr-mono">{r.url.replace(/^https?:\/\//, "")}{r.heading ? ` · ${r.heading}` : ""}</p>
      <div className="tr-compare">
        <div><h5>{t.rewrites.before} <small>{t.rewrites.score}: {r.beforeScore}</small></h5><p>{r.before}</p></div>
        <div className="is-after"><h5>{t.rewrites.after} <small>{t.rewrites.score}: {r.afterScore}</small></h5><p>{r.after}</p></div>
      </div>
      <p className="tr-muted"><b>{t.rewrites.why}:</b> {r.why}</p>
    </article>)}

    <h3 className="tr-h3">{t.jsonld.title}</h3>
    <p className="tr-muted">{t.jsonld.intro}</p>
    {fixes.jsonld.length === 0 ? <p>{t.jsonld.none}</p> : fixes.jsonld.map((d) => <article key={d.id} className="tr-fix">
      <h4>{d.type}</h4>
      <p>{d.reason}</p>
      <p className="tr-muted tr-mono">{t.jsonld.placeOn}: {d.url.replace(/^https?:\/\//, "")}</p>
      <pre className="tr-code">{d.code}</pre>
    </article>)}

    <h3 className="tr-h3">{t.llms.title}</h3>
    <p className="tr-muted">{t.llms.intro}</p>
    {llms.state === "ok" || !llms.content ? <p>{t.llms.ok}</p> : <article className="tr-fix">
      <p>{llms.state === "invalid" ? t.llms.invalid : t.llms.missing}</p>
      <p className="tr-muted tr-mono">{t.llms.saveAs}: /llms.txt · {llms.pages} {t.llms.basedOn}</p>
      <pre className="tr-code">{llms.content}</pre>
    </article>}
  </Section>;
}

export function TechnicalReportDocument({ report, logoUrl, fixes = null }: { report: TechReport; logoUrl: string | null; fixes?: TechFixes | null }) {
  const t = TECH_LABELS[report.language];
  const lang = report.language;
  const geo = report.scores.geo;
  const tone = techRatingTone(geo);
  const isLifewood = /lifewood/i.test(report.company);
  const byId = new Map(report.issues.map((issue) => [issue.id, issue]));
  const sections = [
    ["summary", t.summary], ["scores", t.scoreBreakdown], ...(report.summary.working.length ? [["working", t.working]] : []),
    ["issues", t.issues], ["deep", t.deepDive], ["quick", t.quickWins], ["plan", t.plan], ...(fixes ? [["fixes", TECH_LABELS[report.language].fx.title]] : []), ["appendix", t.appendix], ["method", t.methodology],
  ] as [string, string][];
  let n = 0;
  const next = () => ++n;
  let issueNumber = 0;

  return <div className="tr-document" lang={lang === "zh" ? "zh-CN" : "en"} data-no-translate="true">
    <section className="tr-cover">
      <header className="tr-cover-top">
        <span className="tr-client-mark">{logoUrl ? <img src={logoUrl} alt={report.company} /> : <span>{report.company.slice(0, 1).toUpperCase()}</span>}</span>
        {!isLifewood && <span className="tr-lifewood-chip"><img className="tr-lifewood" src="/lifewood-logo-color.png" alt="Lifewood" /></span>}
      </header>
      <div className="tr-cover-main">
        <p className="tr-eyebrow">{report.company}</p>
        <h1>{t.coverTitle}</h1>
        <p className="tr-cover-sub">{t.coverSub}</p>
        <div className="tr-cover-score">
          <div className={`tr-ring is-${tone}`}><b>{geo ?? "—"}</b><span>{t.outOf}</span></div>
          <div><p className="tr-cover-label">{t.overall}</p><p className="tr-cover-rating">{geo === null ? t.notMeasured : t.rating[report.rating] ?? report.rating}</p></div>
        </div>
      </div>
      <footer className="tr-cover-meta">
        {report.website && <p><span>{t.website}</span>{report.website.replace(/^https?:\/\//, "")}</p>}
        <p><span>{t.pagesAudited}</span>{report.pagesAudited}</p>
        <p><span>{t.generated}</span>{techDate(report.generatedAt, lang)}</p>
      </footer>
    </section>

    <nav className="tr-toc" aria-label={t.contents}>
      <h2 className="tr-h2">{t.contents}</h2>
      <ol>{sections.map(([id, title], i) => <li key={id}><a href={`#tr-${id}`}><span>{i + 1}</span>{title}</a></li>)}</ol>
    </nav>

    {report.notices.length > 0 && <div className="tr-notice">{report.notices.join(" ")}</div>}

    <div id="tr-summary"><Section id="tr-summary-body" number={next()} title={t.summary}>
      {report.summary.paragraphs.map((p, i) => <p key={i} className="tr-lead">{p}</p>)}
      {report.reachable && <div className="tr-callout">
        {SEVERITIES.map((s) => <div key={s} className={`tr-count is-${s}`}><b>{report.issueCounts[s]}</b><span>{t.severityShort[s]}</span></div>)}
      </div>}
      {report.summary.fallback && <p className="tr-muted">{t.fallbackNotice}</p>}
    </Section></div>

    {report.reachable && <>
      <div id="tr-scores"><Section id="tr-scores-body" number={next()} title={t.scoreBreakdown}>
        <table className="tr-table">
          <thead><tr><th>{t.category}</th><th className="tr-r">{t.score}</th><th /><th className="tr-r">{t.weight}</th><th className="tr-r">{t.weighted}</th></tr></thead>
          <tbody>
            {SCORE_ORDER.map((key) => {
              const score = report.scores[key];
              return <tr key={key}>
                <th>{t.scoreNames[key]}</th>
                <td className="tr-r tr-num-cell">{score ?? t.notMeasured}</td>
                <td className="tr-bar-cell"><Scorebar value={score} /></td>
                <td className="tr-r">{report.weights[key]}%</td>
                <td className="tr-r tr-num-cell">{score === null ? "—" : (score * report.weights[key] / 100).toFixed(1)}</td>
              </tr>;
            })}
            <tr className="tr-total"><th>{t.total}</th><td className="tr-r tr-num-cell">{geo ?? t.notMeasured}</td><td /><td className="tr-r">100%</td><td className="tr-r tr-num-cell">{geo ?? "—"}</td></tr>
          </tbody>
        </table>
        {SCORE_ORDER.some((key) => report.scores[key] === null) && <p className="tr-muted">{t.rescaled}</p>}
        <p className="tr-muted">{t.citabilityFormula}</p>
        {report.citability.score !== null && <table className="tr-table tr-compact"><tbody>
          {[[t.citabilityParts[0], report.citability.passage], [t.citabilityParts[1], report.citability.crawler], [t.citabilityParts[2], report.citability.llms]].map(([label, value]) =>
            <tr key={String(label)}><th>{label}</th><td className="tr-r tr-num-cell">{value ?? "—"}</td></tr>)}
        </tbody></table>}
      </Section></div>

      {report.summary.working.length > 0 && <div id="tr-working"><Section id="tr-working-body" number={next()} title={t.working}>
        <ul className="tr-list">{report.summary.working.map((item, i) => <li key={i}>{item}</li>)}</ul>
      </Section></div>}
    </>}

    <div id="tr-issues"><Section id="tr-issues-body" number={next()} title={t.issues}>
      {report.issues.length === 0 && <p>{t.noIssues}</p>}
      {SEVERITIES.map((severity) => {
        const list = report.issues.filter((i) => i.severity === severity);
        if (!list.length) return null;
        return <div key={severity} className="tr-group">
          <h3 className={`tr-h3 is-${severity}`}>{t.severity[severity]} <small>({list.length})</small></h3>
          {list.map((issue) => <IssueCard key={issue.id} issue={issue} index={++issueNumber} report={report} />)}
        </div>;
      })}
    </Section></div>

    {report.reachable && <div id="tr-deep"><Section id="tr-deep-body" number={next()} title={t.deepDive}>
      <h3 className="tr-h3">{t.technicalAreas}</h3>
      <table className="tr-table">
        <thead><tr>{t.areaHead.map((h, i) => <th key={h} className={i === 1 || i === 2 ? "tr-r" : ""}>{h}</th>)}</tr></thead>
        <tbody>{report.areas.map((a) => <tr key={a.key}><th>{t.areas[a.key]}</th><td className="tr-r tr-num-cell">{a.score}</td><td className="tr-r">{a.weight}%</td><td>{a.finding}</td></tr>)}</tbody>
      </table>

      <h3 className="tr-h3">{t.crawlerAccess}</h3>
      <table className="tr-table tr-compact"><thead><tr><th>{t.crawler}</th><th>{t.access}</th></tr></thead>
        <tbody>{CRAWLER_ORDER.map((name) => {
          const state = report.crawlers[name] ?? "unknown";
          return <tr key={name}><th className="tr-mono">{name}</th><td className={`tr-state is-${state}`}>{t.crawlerState[state]}</td></tr>;
        })}</tbody></table>

      <h3 className="tr-h3">{t.structuredData}</h3>
      <p>{t.blocks}: <b>{report.schema.blocks}</b> · {t.types}: {report.schema.types.length ? report.schema.types.join(", ") : t.none}</p>

      {report.eeat && <>
        <h3 className="tr-h3">{t.eeat}</h3>
        <table className="tr-table"><tbody>{(["experience", "expertise", "authoritativeness", "trustworthiness"] as const).map((key) =>
          <tr key={key}><th>{t.eeatDims[key]}</th><td className="tr-r tr-num-cell">{report.eeat![key].score}/25</td><td>{report.eeat![key].evidence}</td></tr>)}</tbody></table>
      </>}

      <h3 className="tr-h3">{t.entity}</h3>
      <table className="tr-table tr-compact"><tbody>
        <tr><th>{t.wikipedia}</th><td>{report.companyAuthority.wikipedia.found ? t.found : t.notFound}</td></tr>
        <tr><th>{t.wikidata}</th><td>{report.companyAuthority.wikidata.found ? t.found : t.notFound}</td></tr>
        <tr><th>{t.social}</th><td>{Object.entries(report.companyAuthority.social).filter(([, url]) => url).map(([name]) => name).join(", ") || t.none}</td></tr>
      </tbody></table>

      <h3 className="tr-h3">{t.platformReadiness}</h3>
      <table className="tr-table"><thead><tr><th>{t.category}</th><th className="tr-r">{t.score}</th><th>{t.gap}</th></tr></thead>
        <tbody>{report.readiness.map((r) => <tr key={r.key}><th>{t.platforms[r.key]}</th><td className="tr-r tr-num-cell">{r.score}</td><td>{r.gap}</td></tr>)}</tbody></table>

      {report.manualCheckLinks.length > 0 && <>
        <h3 className="tr-h3">{t.manualChecks}</h3>
        <p className="tr-muted">{t.manualNote}</p>
        <ul className="tr-list tr-mono">{report.manualCheckLinks.map((l) => <li key={l.platform}><a href={l.url} target="_blank" rel="noreferrer">{l.platform}</a></li>)}</ul>
      </>}
    </Section></div>}

    <div id="tr-quick"><Section id="tr-quick-body" number={next()} title={t.quickWins}>
      <p className="tr-muted">{t.quickIntro}</p>
      {report.quickWins.length === 0 ? <p>{t.noQuick}</p> : <ol className="tr-steps">{report.quickWins.map((id) => {
        const issue = byId.get(id);
        return issue ? <li key={id}><b>{issue.title}</b><span>{issue.fix}</span></li> : null;
      })}</ol>}
    </Section></div>

    <div id="tr-plan"><Section id="tr-plan-body" number={next()} title={t.plan}>
      <p className="tr-muted">{t.planIntro}</p>
      {report.plan.map((phase) => <div key={phase.phase} className="tr-phase">
        <h3 className="tr-h3">{t.phases[phase.phase].title}</h3>
        <p className="tr-muted">{t.phases[phase.phase].goal}</p>
        <ul className="tr-list">{phase.issues.map((id) => {
          const issue = byId.get(id);
          return issue ? <li key={id}><span className={`tr-dot is-${issue.severity}`} aria-label={t.severity[issue.severity]} />{issue.title}</li> : null;
        })}</ul>
      </div>)}
    </Section></div>

    {fixes && <div id="tr-fixes"><FixesSection fixes={fixes} number={next()} language={lang} /></div>}

    <div id="tr-appendix"><Section id="tr-appendix-body" number={next()} title={t.appendix}>
      <table className="tr-table tr-compact tr-pages">
        <thead><tr>{t.pagesTable.map((h, i) => <th key={h} className={i === 1 || i === 3 ? "tr-r" : ""}>{h}</th>)}</tr></thead>
        <tbody>{report.pages.map((p) => <tr key={p.url}>
          <td className="tr-mono tr-url">{p.url.replace(/^https?:\/\//, "")}</td><td className="tr-r">{p.status}</td><td>{p.title ?? "—"}</td><td className="tr-r">{p.wordCount}</td>
          <td>{p.flags.map((f) => t.flags[f] ?? f).join(", ") || "—"}</td>
        </tr>)}</tbody>
      </table>
    </Section></div>

    <div id="tr-method"><Section id="tr-method-body" number={next()} title={t.methodology}>
      {t.methodologyText.map((p, i) => <p key={i}>{p}</p>)}
      <ul className="tr-list">{t.limitations.map((l, i) => <li key={i}>{l}</li>)}</ul>
    </Section></div>
  </div>;
}
