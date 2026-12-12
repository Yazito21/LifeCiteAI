// Shapes stored by supabase/functions/technical-audit (index.ts `report`). Website measurements only.

export type TechLang = "en" | "zh";
export type Severity = "critical" | "high" | "medium" | "low";
export type CrawlerAccess = "allowed" | "blocked" | "partial";
export type ScoreKey = "citability" | "company" | "eeat" | "technical" | "schema" | "platform";

export type TechIssue = {
  id: string;
  severity: Severity;
  category: "security" | "technical" | "seo" | "schema" | "content" | "authority" | "performance" | "access";
  phase: 1 | 2 | 3 | 4;
  effort: "quick" | "medium" | "project";
  title: string;
  evidence: string;
  fix: string;
  impact: string;
  pages: string[];
  owner?: "developer" | "marketing" | "content" | "operations";
};

export type TechReport = {
  version: 1;
  language: TechLang;
  company: string;
  website: string | null;
  generatedAt: string;
  reachable: boolean;
  error?: string;
  pagesAudited: number;
  scores: Record<ScoreKey, number | null> & { geo: number | null };
  weights: Record<ScoreKey, number>;
  rating: string;
  citability: { passage: number | null; crawler: number; llms: number; score: number | null };
  areas: { key: "ssr" | "indexability" | "crawlability" | "security" | "performance" | "mobile"; score: number; weight: number; finding: string }[];
  readiness: { key: "chatgpt" | "perplexity" | "bing" | "google_ai" | "gemini"; score: number; gap: string }[];
  issues: TechIssue[];
  issueCounts: Record<Severity, number>;
  quickWins: string[];
  plan: { phase: 1 | 2 | 3 | 4; issues: string[] }[];
  summary: { paragraphs: string[]; working: string[]; fallback?: true };
  eeat: Record<"experience" | "expertise" | "authoritativeness" | "trustworthiness", { score: number; evidence: string }> | null;
  schema: { blocks: number; types: string[]; sameAs: string[]; hasOrganization: boolean; hasWebSite: boolean; contentTypes: string[] };
  crawlers: Record<string, CrawlerAccess>;
  robotsExists: boolean;
  llms: { exists: boolean; valid: boolean };
  sitemapUrlCount: number;
  companyAuthority: {
    wikipedia: { found: boolean; title: string | null; url: string | null };
    wikidata: { found: boolean; id: string | null };
    social: Record<string, string | null>;
  };
  manualCheckLinks: { platform: string; url: string }[];
  pages: { url: string; status: number; title: string | null; wordCount: number; flags: string[] }[];
  notices: string[];
  /** Added with the geo-style layout; older reports do not have these. */
  profile?: { businessType: string; businessLabel: string; platform: string | null };
  topics?: { key: string; label: string; covered: boolean }[];
  schemaChecks?: { type: string; present: boolean; impact: Severity; note: string }[];
  passages?: { best: PassageRow[]; weakest: PassageRow[] };
  progress?: TechProgress | null;
};

export type PassageRow = { url: string; heading: string | null; excerpt: string; score: number; strongest: string; weakest: string };
export type TechProgress = {
  previousDate: string; previousScore: number | null; daysSince: number; fixed: number; remaining: number;
  rows: { id: string; title: string; severity: Severity; status: "fixed" | "present" }[];
  newIssues: { id: string; title: string; severity: Severity }[];
};

export type TechReportRow = {
  id: string;
  project_id: string;
  language: TechLang;
  website: string | null;
  status: "queued" | "running" | "completed" | "failed";
  step: string | null;
  report: TechReport | null;
  fixes: TechFixes | null;
  fixes_status: "pending" | "running" | "completed" | "failed" | null;
  fixes_error: string | null;
  geo_score: number | null;
  error: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
};

export type FixEvidence = { url: string; text: string };
export type TechContradiction = { id: string; kind: "founded" | "count" | "hours" | "phone_schema"; title: string; summary: string; evidence: FixEvidence[] };
export type TechRewrite = { url: string; heading: string | null; language: "en" | "zh"; before: string; after: string; why: string; beforeScore: number; afterScore: number };
export type TechJsonLd = { id: string; type: string; url: string; reason: string; code: string };

/** Ready-to-use fixes drafted from the website (supabase/functions/technical-audit/fixes.ts). */
export type TechFixes = {
  version: 1;
  language: TechLang;
  generatedAt: string;
  contradictions: { checked: boolean; items: TechContradiction[] };
  rewrites: TechRewrite[];
  jsonld: TechJsonLd[];
  llmsTxt: { state: "missing" | "invalid" | "ok"; content: string; pages: number };
  notices: string[];
};
