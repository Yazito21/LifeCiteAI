export type CrawlerAccess = "allowed" | "blocked" | "partial";

export type RobotsResult = { exists: boolean; crawlers: Record<string, CrawlerAccess>; sitemaps: string[] };

export type LlmsTxtResult = {
  exists: boolean; hasTitle: boolean; hasSummary: boolean; sectionCount: number; linkCount: number; valid: boolean;
};

/** Response headers worth auditing, lower-cased. */
export const AUDITED_HEADERS = [
  "strict-transport-security", "content-security-policy", "x-frame-options", "x-content-type-options", "referrer-policy",
  "permissions-policy", "x-powered-by", "server", "cache-control", "x-robots-tag", "content-encoding", "set-cookie",
] as const;

export type FetchedHtml = { url: string; status: number; html: string; ms: number; headers?: Record<string, string> };

export type CrawlResult = {
  origin: string;
  reachable: boolean;
  error?: string;
  homepage: FetchedHtml | null;
  pages: FetchedHtml[];
  robotsText: string | null;
  llmsText: string | null;
  sitemapUrls: string[];
};

export type EeatDimension = { score: number; evidence: string };
export type EeatResult = {
  experience: EeatDimension;
  expertise: EeatDimension;
  authoritativeness: EeatDimension;
  trustworthiness: EeatDimension;
};
