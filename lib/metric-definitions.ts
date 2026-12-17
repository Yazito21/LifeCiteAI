// Mirrors public.metric_definitions (version v2) so labels render without a round trip.
// Keep the wording in sync with supabase/migrations/20261026120000_metric_pipeline_schema.sql.

export type MetricKey =
  | "visibility_score"
  | "visibility_rank"
  | "share_of_voice"
  | "citation_occurrences"
  | "unique_cited_pages"
  | "unique_cited_domains";

export const METRIC_VERSION = "v2";

export const METRIC_DEFINITIONS: Record<MetricKey, { label: string; short: string; detail: string[] }> = {
  visibility_score: {
    label: "Visibility Score",
    short: "The percentage of valid AI responses that mention the company at least once.",
    detail: [
      "Numerator: the number of distinct valid responses that mention the company. Multiple mentions in one response count only once.",
      "Denominator: the number of distinct, completed and valid responses for the same category, AI engine, date and tracking location.",
      "The company and its competitors are measured using the same calculation.",
      "The Overall score combines responses from all categories published on that day. It is calculated from the pooled responses, not by averaging category scores.",
    ],
  },
  visibility_rank: {
    label: "Visibility Rank",
    short: "The company’s position among the company and competitors with valid observations in the same scope. Rank 1 is the highest position.",
    detail: [
      "The number after the slash is the ranking population: the tracked company and competitors with at least one valid response in the selected scope.",
      "Companies are ordered by visibility score (compared to one decimal, as shown), then by citations, then by company name from A to Z. No two companies share a rank.",
      "Overall rank compares companies using all answers published that day. Category rank uses only answers from the selected category.",
      "Competitors without a valid observation are excluded. They are not treated as having a score of zero.",
      "Rows marked “population unverified” come from older tracking runs that do not have verified run history.",
    ],
  },
  share_of_voice: {
    label: "Share of Voice",
    short: "The company’s share of all eligible company mentions within the selected scope.",
    detail: ["The company’s mentions divided by the total mentions for the company and eligible competitors."],
  },
  citation_occurrences: {
    label: "Citation Occurrences",
    short: "The number of cited URLs attributed to the company. Each canonical URL is counted once per response.",
    detail: [
      "If the same URL appears in multiple responses, it is counted once in each response. Repeated mentions of that URL within a single response count only once.",
      "The company and its competitors follow the same URL attribution rule.",
      "Unique cited pages and unique cited domains are reported separately. These counts are generally lower than citation occurrences.",
    ],
  },
  unique_cited_pages: {
    label: "Unique Cited Pages",
    short: "The number of distinct canonical URLs cited for the company in the selected scope.",
    detail: [],
  },
  unique_cited_domains: {
    label: "Unique Cited Domains",
    short: "The number of distinct canonical domains cited for the company in the selected scope.",
    detail: [],
  },
};
