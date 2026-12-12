import type { CompanyAuthority } from "../site-audit/company-authority.ts";
import type { PageCitability } from "../site-audit/citability.ts";
import type { SchemaResult } from "../site-audit/schema.ts";
import type { PageCheck } from "../site-audit/technical.ts";
import type { EeatResult, LlmsTxtResult, RobotsResult } from "../site-audit/types.ts";
import type { ContentFacts } from "./content-checks.ts";
import type { DuplicateGroup, ImageWeight, PageExtras, RepeatedSentence, SecretFinding, SecurityHeaders, SiteSignals } from "./checks.ts";

export type Lang = "en" | "zh";
export const LANGS: Lang[] = ["en", "zh"];
export type Severity = "critical" | "high" | "medium" | "low";
export const SEVERITIES: Severity[] = ["critical", "high", "medium", "low"];
/** Who is expected to do the work. */
export type Owner = "developer" | "marketing" | "content" | "operations";
export type Category = "security" | "technical" | "seo" | "schema" | "content" | "authority" | "performance" | "access";

/** 1 = secure and correct, 2 = machine-readable foundations, 3 = content AI can quote, 4 = off-site entity. */
export type Phase = 1 | 2 | 3 | 4;

export type Issue = {
  id: string;
  severity: Severity;
  category: Category;
  phase: Phase;
  effort: "quick" | "medium" | "project";
  title: string;
  evidence: string;
  fix: string;
  impact: string;
  pages: string[];
  owner: Owner;
};

export type ScoreSet = {
  citability: number | null;
  company: number | null;
  eeat: number | null;
  technical: number | null;
  schema: number | null;
  platform: number | null;
  geo: number | null;
};

export type TechnicalArea = { key: "ssr" | "indexability" | "crawlability" | "security" | "performance" | "mobile"; score: number; weight: number; finding: string };
export type PlatformReadiness = { key: "chatgpt" | "perplexity" | "bing" | "google_ai" | "gemini"; score: number; gap: string };

/** Everything measured about the website; the issue list and the report are derived from this. */
export type AuditFacts = {
  origin: string;
  reachable: boolean;
  error?: string;
  https: boolean;
  robots: RobotsResult;
  llms: LlmsTxtResult;
  sitemapUrlCount: number;
  pages: PageCheck[];
  extras: PageExtras[];
  schema: SchemaResult;
  company: CompanyAuthority;
  resourcePages: number;
  eeat: EeatResult | null;
  citability: (PageCitability & { url: string })[];
  headers: SecurityHeaders;
  signals: SiteSignals;
  duplicateTitles: DuplicateGroup[];
  duplicateMetas: DuplicateGroup[];
  repeated: RepeatedSentence[];
  secrets: SecretFinding[];
  heavyImages: ImageWeight[];
  content: ContentFacts;
};
