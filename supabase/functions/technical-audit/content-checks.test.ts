import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capEeat, stripFutureYearClaims, contentFacts, detectBusinessType, schemaChecklist } from "./content-checks.ts";
import { buildProgress, passageTables } from "./report-extras.ts";
import type { Issue } from "./types.ts";

const page = (url: string, body: string, head = "<title>Lovns Coffee – Make Every Cup Meaningful</title>") => ({ url, html: `<!doctype html><html><head>${head}</head><body>${body}</body></html>` });

const SITE = [
  page("https://a.test/", `<h1>LOVNS Coffee</h1><p>Best Coffee in Malaysia | Lovns Coffee – No.1 Coffee Brand in KL.</p><p>Our latte and espresso are made by a barista. Order our coffee menu.</p>
    <a class="fa fa-facebook" href="#.">f</a><a href="#" aria-label="Instagram">i</a><a href="https://a.test/our-story ">Explore the Journey</a>
    <p>Lovns Coffee serves coffee. LOVNS is open. Lovns Coffee again. LOVNS again.</p>`,
  `<title>Lovns Coffee</title><meta name="csrf-token" content="x">`),
  page("https://a.test/menu/cakes", "<h2>Cakes</h2><p>No products available</p><p>A delightful beverage crafted with quality and love.</p>"),
  page("https://a.test/menu/combo", "<h2>Combo</h2><p>Coming soon</p>"),
  page("https://a.test/privacy-policy", "<p>Contact us: [Your Contact Number] and [Insert Business Address].</p><p>Call 0199312681 or tel +6012-4814782.</p>"),
];

Deno.test("content facts read the site like a consultant", () => {
  const f = contentFacts(SITE, "LOVNS Coffee", []);
  assertEquals(f.businessType, "food");
  assert(f.placeholders.length >= 1, "template placeholders");
  assert(f.unfinished.some((u) => /no products/i.test(u.phrase)) && f.unfinished.some((u) => /coming soon/i.test(u.phrase)));
  assert(f.claims.some((c) => /no\.?1/i.test(c.text)), "unsupported claim");
  assertEquals(f.deadSocial.count, 2);
  assertEquals(f.spacedLinks.length, 1);
  assert(f.phoneStyles !== null, "mixed phone styles");
  assert(f.brandCasing?.includes("LOVNS") && f.brandCasing.includes("Lovns"));
  assertEquals(f.pricing, { pages: 2, priced: 0 });
  assertEquals(f.platform, "Laravel");
  assert(f.topics.filter((t) => !t.covered).length >= 3);
});

Deno.test("a clean site raises none of the content findings", () => {
  const clean = [
    page("https://b.test/", `<h1>Acme Clinic</h1><p>Acme Clinic is a doctor-led clinic. Book an appointment. MBBS qualified doctors. Our prices start from RM 120. Side effects and recovery are explained. Opening hours Monday 09:00 – 18:00. FAQ: frequently asked questions. Insurance and payment options. Accredited by the ministry of health.</p>
      <a href="https://instagram.com/acme">Instagram</a><a href="tel:+60123456789">Call +60 12 345 6789</a>`),
    page("https://b.test/doctors", "<h2>Our doctors</h2><p>Dr Lim, MBBS, treats patients at the clinic.</p>"),
  ];
  const f = contentFacts(clean, "Acme Clinic", []);
  assertEquals(f.businessType, "healthcare");
  assertEquals([f.placeholders.length, f.unfinished.length, f.claims.length, f.deadSocial.count, f.spacedLinks.length], [0, 0, 0, 0, 0]);
  assertEquals(f.phoneStyles, null);
  assertEquals(f.brandCasing, null);
  assertEquals(f.topics.filter((t) => !t.covered).length, 0);
});

Deno.test("claims with a source nearby are not flagged", () => {
  const f = contentFacts([page("https://c.test/", "<p>Ranked No.1 clinic in KL according to the 2025 Patient Choice survey.</p>")], "C Clinic", []);
  assertEquals(f.claims.length, 0);
});

Deno.test("business type falls back to general and schema checklist follows the type", () => {
  assertEquals(detectBusinessType([page("https://d.test/", "<p>Hello.</p>")]), "general");
  const checks = schemaChecklist("food", ["Organization", "WebSite"], 0);
  const byType = Object.fromEntries(checks.map((c) => [c.type, c.present]));
  assertEquals(byType["Organization + sameAs"], false); // sameAs is empty
  assertEquals(byType["CafeOrCoffeeShop / Restaurant"], false);
  assertEquals(byType["WebSite"], true);
  assert(schemaChecklist("food", ["CafeOrCoffeeShop", "Organization"], 3).every((c) => ["FAQPage", "Menu / MenuItem", "BreadcrumbList", "WebSite"].includes(c.type) || c.present));
});

Deno.test("E-E-A-T is capped when copy is unfinished or claims are unproven", () => {
  const eeat = { experience: { score: 20, evidence: "" }, expertise: { score: 20, evidence: "" }, authoritativeness: { score: 20, evidence: "" }, trustworthiness: { score: 20, evidence: "" } };
  const capped = capEeat(eeat, { placeholders: [{ phrase: "[Your Contact Number]", pages: ["x"] }], claims: [{ text: "a", page: "p" }, { text: "b", page: "p" }] });
  assertEquals([capped.trustworthiness.score, capped.authoritativeness.score, capped.experience.score], [12, 12, 20]);
  assertEquals(eeat.trustworthiness.score, 20); // the input is not changed
});

const issue = (id: string, severity: Issue["severity"]): Issue => ({ id, severity, category: "seo", phase: 2, effort: "quick", owner: "developer", title: id, evidence: "", fix: "", impact: "", pages: [] });

Deno.test("progress compares findings with the previous audit", () => {
  const now = Date.parse("2026-12-10T00:00:00Z");
  const previous = { generatedAt: "2026-12-02T00:00:00Z", geo: 30, issues: [{ id: "a", title: "A", severity: "high" as const }, { id: "b", title: "B", severity: "critical" as const }, { id: "c", title: "C", severity: "low" as const }] };
  const p = buildProgress(previous, [issue("b", "critical"), issue("d", "medium")], now)!;
  assertEquals([p.daysSince, p.fixed, p.remaining], [8, 2, 1]);
  assertEquals(p.rows.map((r) => `${r.id}:${r.status}`), ["b:present", "a:fixed", "c:fixed"]);
  assertEquals(p.newIssues.map((i) => i.id), ["d"]);
  assertEquals(buildProgress(null, [], now), null);
});

Deno.test("passage tables list the most and least quotable passages with a reason", () => {
  const strong = "Acme Clinic is a doctor-led clinic in Kuala Lumpur. It was founded in 2014 and treats 5,000 patients every year, according to its 2025 annual report. Consultations cost RM 120 and last 30 minutes.";
  const weak = "We are passionate about delivering exceptional experiences that make a real difference for everyone who walks through our doors every single day of the year because we care.";
  const pages = [{ url: "https://a.test/", score: 50, passages: 2, best: [{ heading: "About", text: strong, score: 70 }], worst: [{ heading: null, text: weak, score: 15 }] }];
  const t = passageTables(pages, 1);
  assertEquals(t.best[0].score, 70);
  assertEquals(t.weakest[0].score, 15);
  assert(t.best[0].excerpt.startsWith("Acme Clinic"));
  assert(typeof t.weakest[0].weakest === "string");
});

Deno.test("claim quotes start and end on whole words", () => {
  const body = "Visit our flagship outlet today. Lovns Coffee is the No.1 Coffee Brand in KL and PJ and everyone should come and see.";
  const facts = contentFacts([page("https://a.test/", `<p>${body}</p>`)], "Lovns", []);
  assert(facts.claims.length > 0);
  for (const claim of facts.claims) {
    const text = claim.text.replace(/…$/, "");
    assert(body.includes(text), `not a clean slice: ${text}`);
    const at = body.indexOf(text);
    assert(at === 0 || body[at - 1] === " ", `starts mid-word: ${text}`);
  }
});

Deno.test("a copyright year is never called a future date", () => {
  const today = new Date("2026-12-13T00:00:00Z");
  assertEquals(stripFutureYearClaims("Contact numbers are shown. Copyright year is 2026, which is in the future.", today), "Contact numbers are shown.");
  assertEquals(stripFutureYearClaims("The plan runs to 2030 in the future.", today), "The plan runs to 2030 in the future.");
  assertEquals(stripFutureYearClaims("No problems here.", today), "No problems here.");
});

import { findExposedSecrets } from "./checks.ts";

Deno.test("a Shopify storefront token is possible, not a critical exposure", () => {
  const shop = `<html><head><link href="https://cdn.shopify.com/x.css"></head><body><script>var c = {"accessToken":"a1b2c3d4e5f60718293a4b5c6d7e8f90"};</script></body></html>`;
  assertEquals(findExposedSecrets([{ url: "https://a.test/", html: shop }])[0].confidence, "possible");
  const other = `<html><body><script>var c = {"accessToken":"a1b2c3d4e5f60718293a4b5c6d7e8f90"};</script></body></html>`;
  assertEquals(findExposedSecrets([{ url: "https://a.test/", html: other }])[0].confidence, "high");
});

Deno.test("software sold to clinics is typed as software", () => {
  const body = "<p>Our cloud-based platform gives medical practices an EHR, an API and integrations. Request a demo. Physician-developed software for every clinic and patient.</p>";
  assertEquals(detectBusinessType([page("https://m.test/", body), page("https://m.test/doctors/a", body)]), "saas");
});

Deno.test("brand casing ignores common words and lowercase spellings", () => {
  const body = (t: string) => `<p>${t} ${t} ${t}</p>`;
  const clinic = contentFacts([page("https://a.test/", body("Our signature treatment is Signature care. A signature look.")), page("https://a.test/b", body("Signature signature."))], "Dr D Signature Clinic", []);
  assertEquals(clinic.brandCasing, null);
  const shop = contentFacts([page("https://a.test/", body("Lovns Coffee and LOVNS Coffee")), page("https://a.test/b", body("Lovns LOVNS lovns"))], "LOVNS Coffee", []);
  assertEquals(shop.brandCasing?.includes("Lovns"), true);
});

Deno.test("ordinary Chinese wording is not a bold claim", () => {
  const html = (body: string) => page("https://a.test/", `<p>${body}</p>`);
  const plain = contentFacts([html("有时，最好的决定是不治疗。我们唯一的目标是您的健康。")], "诊所", []);
  assertEquals(plain.claims.length, 0);
  const bold = contentFacts([html("我们是行业第一品牌，全球首创。")], "公司", []);
  assert(bold.claims.length > 0);
});
