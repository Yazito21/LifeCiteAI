import type { ReactNode } from "react";

export type ReportCompany = { name: string; logoUrl: string | null };

/** One 16:9 report page: company mark and (for other companies) the Lifewood logo in the header, page number in the footer. */
export function ReportPage({ number, section, title, company, children, variant = "content" }: {
  number: number;
  section?: string;
  title?: string;
  company: ReportCompany;
  children: ReactNode;
  variant?: "content" | "cover" | "closing";
}) {
  // When the audited company is Lifewood itself, its own logo already sits on the left, so the second one is dropped.
  const isLifewood = /lifewood/i.test(company.name);
  return <section className={`report-page report-page-${variant}`} aria-label={title ?? company.name}>
    <header className="report-page-header">
      <span className="report-client-mark">
        {company.logoUrl ? <img src={company.logoUrl} alt={company.name} /> : <span>{company.name.slice(0, 1).toUpperCase()}</span>}
      </span>
      {!isLifewood && <img className="report-lifewood-logo" src="/lifewood-logo.svg" alt="Lifewood" />}
    </header>
    {(section || title) && <div className="report-page-heading">
      {section && <span className="report-section-number">{section}</span>}
      {title && <h2>{title}</h2>}
    </div>}
    <div className="report-page-body">{children}</div>
    {variant === "content" && <footer className="report-page-footer"><span>{company.name} · AI Visibility &amp; GEO Audit</span><span>{number}</span></footer>}
  </section>;
}
