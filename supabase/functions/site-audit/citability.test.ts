import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { passageLanguage, scorePageCitability, scorePassage } from "./citability.ts";

const A = "Lifewood is a data annotation company founded in 2004 that serves 40% of Fortune 500 AI teams. According to Gartner, demand for labelled data grew 25% in 2024. The company employs 1,200 people across Malaysia, the Philippines and China. For example, Lifewood annotated 3 million images for an autonomous driving client using Labelbox. Our research shows that accurate labels cut model errors by 30%.";
const B = "We are passionate about what we do. It is our mission to make things better for everyone, and we think that this matters a lot to them.";
const C = "What is generative engine optimization? Generative engine optimization means structuring content so AI assistants such as ChatGPT and Perplexity can quote it. First, answer the question directly. Second, add statistics. Finally, cite sources.";

// Expected values produced by geo-seo-claude scripts/citability_scorer.py score_passage on the same text.
Deno.test("matches the Python scorer on a fact-dense passage", () => {
  assertEquals(scorePassage(A, "About Lifewood"), { total: 78, answerBlock: 30, selfContainment: 14, structure: 12, statistics: 12, uniqueness: 10 });
});

Deno.test("matches the Python scorer on a vague passage", () => {
  assertEquals(scorePassage(B, null), { total: 30, answerBlock: 21, selfContainment: 4, structure: 5, statistics: 0, uniqueness: 0 });
});

Deno.test("matches the Python scorer on a question heading with a list", () => {
  assertEquals(scorePassage(C, "What is GEO?"), { total: 50, answerBlock: 30, selfContainment: 14, structure: 6, statistics: 0, uniqueness: 0 });
});

Deno.test("definition passage with a statistic scores higher than vague text", () => {
  const good = scorePassage(A, null).total;
  const vague = scorePassage(B, null).total;
  assertEquals(good > vague + 15, true);
});

Deno.test("page score averages passages", () => {
  const filler = "This sentence adds enough words to pass the twenty word minimum for a content block in the scorer.";
  const html = `<html><body><nav><p>${filler}</p></nav><h2>About Lifewood</h2><p>${A}</p><h2>Why us</h2><p>${B}</p><p>${filler}</p></body></html>`;
  const r = scorePageCitability(html);
  assertEquals(r.passages, 2);
  const expected = Math.round((scorePassage(A, "About Lifewood").total + scorePassage(`${B} ${filler}`, "Why us").total) / 2);
  assertEquals(r.score, expected);
  assertEquals(r.best[0].heading, "About Lifewood");
  assertEquals(r.worst[0].heading, "Why us");
});

Deno.test("empty page scores 0", () => {
  assertEquals(scorePageCitability("<html><body><p>Short.</p></body></html>"), { score: 0, passages: 0, best: [], worst: [] });
});

const ZH = "什么是级进模具？级进模具是一种在一次冲压行程中完成多道工序的精密模具。根据行业数据显示，采用级进模具可使生产效率提升40%。首先，深圳某精密公司拥有120台设备，服务超过300家客户。例如，我们的测试发现，通过CAE分析可将试模次数减少2次。其次，公司通过ISO9001与IATF16949认证。";

Deno.test("scores a fact-dense Chinese passage on the same signals", () => {
  const score = scorePassage(ZH, "什么是级进模具？");
  assertEquals(score.answerBlock, 30);
  assertEquals(score.statistics >= 9, true, JSON.stringify(score));
  assertEquals(score.uniqueness, 10);
  assertEquals(score.total >= 60, true, JSON.stringify(score));
});

Deno.test("a vague Chinese passage scores well below a fact-dense one", () => {
  const vague = "我们一直很用心地做事情，这是我们的态度，也希望这些能让他们感到满意，这个对我们来说很重要，它让这些变得更好。";
  assertEquals(scorePassage(ZH).total > scorePassage(vague).total + 20, true);
});

Deno.test("detects the passage language", () => {
  assertEquals(passageLanguage(ZH), "zh");
  assertEquals(passageLanguage("私たちは精密部品を製造している会社です。"), "other");
  assertEquals(passageLanguage("저희는 정밀 부품을 제조하는 회사입니다."), "other");
  assertEquals(passageLanguage("เราเป็นผู้ผลิตชิ้นส่วนความแม่นยำสูง"), "other");
  assertEquals(passageLanguage("Nous fabriquons des pièces de précision pour des clients dans toute la région.", "fr-FR"), "other");
  assertEquals(passageLanguage("We make precision parts for customers in the region and beyond.", "fr-FR"), "en");
  assertEquals(passageLanguage("Precision parts catalogue", null), "en");
});

Deno.test("uncovered languages are reported, not scored", () => {
  const ja = "私たちは精密部品を製造している会社です。高い品質と短い納期でお客様を支えています。";
  const r = scorePageCitability(`<html lang="ja"><body><h2>会社概要</h2><p>${ja}</p></body></html>`);
  assertEquals(r, { score: 0, passages: 0, best: [], worst: [], unmeasured: 1 });
});
