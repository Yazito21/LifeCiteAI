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
};

export type TechReportRow = {
  id: string;
  project_id: string;
  language: TechLang;
  website: string | null;
  status: "queued" | "running" | "completed" | "failed";
  step: string | null;
  report: TechReport | null;
  geo_score: number | null;
  error: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
};
