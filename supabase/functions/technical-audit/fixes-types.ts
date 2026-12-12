import type { Lang } from "./types.ts";

export type Evidence = { url: string; text: string };

export type Contradiction = {
  id: string;
  kind: "founded" | "count" | "hours" | "phone_schema";
  title: string;
  summary: string;
  evidence: Evidence[];
};

export type Rewrite = {
  url: string;
  heading: string | null;
  /** Language of the passage, which is also the language of the rewrite. */
  language: "en" | "zh";
  before: string;
  after: string;
  why: string;
  beforeScore: number;
  afterScore: number;
};

export type JsonLdDraft = {
  id: string;
  /** schema.org @type of the draft. */
  type: string;
  /** Page the markup belongs on. */
  url: string;
  reason: string;
  code: string;
};

export type LlmsDraft = {
  /** missing = no file found; invalid = file exists but is missing parts; ok = nothing to do. */
  state: "missing" | "invalid" | "ok";
  content: string;
  pages: number;
};

/** Ready-to-use fixes drafted from the website itself. Stored in technical_audit_reports.fixes. */
export type Fixes = {
  version: 1;
  language: Lang;
  generatedAt: string;
  contradictions: { checked: boolean; items: Contradiction[] };
  rewrites: Rewrite[];
  jsonld: JsonLdDraft[];
  llmsTxt: LlmsDraft;
  notices: string[];
};
