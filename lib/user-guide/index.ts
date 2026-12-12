import type { GuidePage } from "./types";
import { overview } from "./pages/overview";
import { aiVisibility } from "./pages/ai-visibility";
import { aiEngines } from "./pages/ai-engines";
import { gettingStarted } from "./pages/getting-started";
import { dataCollection } from "./pages/data-collection";
import { dataProcessing } from "./pages/data-processing";
import { dataAnalysis } from "./pages/data-analysis";
import { workspaceTour } from "./pages/using-the-workspace";
import { reportsAndAudits } from "./pages/reports-and-audits";
import { interpretingResults } from "./pages/interpreting-results";
import { limitations } from "./pages/limitations";
import { faq } from "./pages/faq";
import { glossary } from "./pages/glossary";

/** Reading order. The sidebar and the previous/next links follow this list. */
export const guidePages: GuidePage[] = [
  overview, aiVisibility, aiEngines, gettingStarted, dataCollection, dataProcessing, dataAnalysis,
  workspaceTour, reportsAndAudits, interpretingResults, limitations, faq, glossary,
];

export function pageBySlug(slug: string) {
  return guidePages.find((page) => page.slug === slug);
}
