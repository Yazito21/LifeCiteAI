import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { runAudit } from "./index.ts";
import { ISSUES } from "./templates.ts";
import type { Lang } from "./types.ts";

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

Deno.test("every issue has English and Chinese text with the same placeholders", () => {
  for (const [id, template] of Object.entries(ISSUES)) {
    for (let i = 0; i < 4; i++) {
      assertEquals(placeholders(template.zh[i]), placeholders(template.en[i]), `${id} field ${i}`);
      assert(template.en[i].trim() && template.zh[i].trim(), `${id} field ${i} empty`);
    }
    assert(/[一-鿿]/.test(template.zh[0]), `${id} zh title has no Chinese`);
  }
});

const HOME = `<!doctype html><html lang="en"><head><title>Acme</title><meta name="viewport" content="width=device-width"></head>
<body><h1>Acme</h1><p>${"We make widgets for customers every day and ship them worldwide. ".repeat(20)}</p>
<script>var cfg = {"apiKey":"abcdefghijklmnopqrstuvwxyz123456"};</script><a href="/about">About</a></body></html>`;
const ABOUT = `<!doctype html><html><head><title>Acme</title></head><body><h1>About</h1><p>${"Acme was founded in 2010 and employs 40 people. ".repeat(15)}</p></body></html>`;

function mockFetch(url: string | URL | Request): Promise<Response> {
  const u = new URL(String(url));
  const html = (body: string) => new Response(body, { status: 200, headers: { "content-type": "text/html", server: "nginx", "x-powered-by": "PHP/7.4" } });
  if (u.hostname === "www.acme.test") return Promise.resolve(html(HOME));
  if (u.hostname !== "acme.test") return Promise.resolve(new Response("", { status: 404 }));
  if (u.pathname === "/" || u.pathname === "") return Promise.resolve(html(HOME));
  if (u.pathname === "/about") return Promise.resolve(html(ABOUT));
  if (u.pathname === "/robots.txt") return Promise.resolve(new Response("User-agent: GPTBot\nDisallow: /\n", { headers: { "content-type": "text/plain" } }));
  return Promise.resolve(new Response("", { status: 404 }));
}

async function run(language: Lang) {
  const saves: Record<string, unknown>[] = [];
  await runAudit({ reportId: "r1", companyName: "Acme", website: "acme.test", language }, {
    fetch: mockFetch as typeof fetch,
    callAi: () => Promise.reject(new Error("AI_UNAVAILABLE")),
    save: (patch) => {
      saves.push(patch);
      return Promise.resolve();
    },
    logUsage: () => Promise.resolve(),
    now: () => Date.now(),
    previous: () => Promise.resolve({ generatedAt: new Date(Date.now() - 5 * 86_400_000).toISOString(), geo: 20, issues: [{ id: "crawlers_blocked", title: "x", severity: "critical" }, { id: "gone_issue", title: "Old problem", severity: "high" }] }),
  });
  return saves;
}

for (const lang of ["en", "zh"] as Lang[]) {
  Deno.test(`runAudit completes in ${lang} without AI and has no visibility data`, async () => {
    const saves = await run(lang);
    const last = saves.at(-1)!;
    assertEquals(last.status, "completed");
    const report = last.report as Record<string, any>;
    assertEquals(report.language, lang);
    assert(report.issues.length > 3);
    assert(report.issues.some((i: any) => i.id === "crawlers_blocked"));
    assert(report.issues.some((i: any) => i.id === "secrets_possible" || i.id === "secrets_exposed"));
    assert(!JSON.stringify(report).includes("abcdefghijklmnopqrstuvwxyz123456"), "secret value leaked into the report");
    assert(!("aiVisibility" in report) && !("competitors" in report));
    assert(report.summary.paragraphs.length > 0);
    assert(report.notices.length > 0);
    assert(typeof report.profile.businessType === "string" && report.profile.businessLabel);
    assert(Array.isArray(report.topics) && report.topics.every((t: any) => t.label && typeof t.covered === "boolean"));
    assert(report.schemaChecks.length >= 4 && report.schemaChecks.every((c: any) => typeof c.present === "boolean"));
    assert(report.passages && Array.isArray(report.passages.best));
    assertEquals(report.progress.daysSince, 5);
    assertEquals(report.progress.rows.find((r: any) => r.id === "gone_issue").status, "fixed");
    assertEquals(report.progress.rows.find((r: any) => r.id === "crawlers_blocked").status, "present");
    assert(report.issues.every((i: any) => ["developer", "marketing", "content", "operations"].includes(i.owner)));
    if (lang === "zh") assert(/[一-鿿]/.test(report.issues[0].title));
    else assert(!/[一-鿿]/.test(report.issues[0].title));
  });
}

Deno.test("an unreachable website still produces a report", async () => {
  const saves: Record<string, unknown>[] = [];
  await runAudit({ reportId: "r2", companyName: "Acme", website: "missing.test", language: "en" }, {
    fetch: (() => Promise.resolve(new Response("", { status: 500 }))) as typeof fetch,
    callAi: () => Promise.reject(new Error("AI_UNAVAILABLE")),
    save: (patch) => {
      saves.push(patch);
      return Promise.resolve();
    },
    logUsage: () => Promise.resolve(),
    now: () => Date.now(),
  });
  const last = saves.at(-1)!;
  assertEquals(last.status, "completed");
  assertEquals((last.report as any).issues[0].id, "site_unreachable");
  assertEquals((last.report as any).scores.geo, null);
});

Deno.test("repeated sentences ignore Title Case menus and footers but keep real repeated copy", async () => {
  const { repeatedSentences } = await import("./checks.ts");
  const nav = "<footer>Connect With Us Services Skin Mind Longevity All Services Explore Knowledge Centre In The News About Us Doctors Location.</footer>";
  const copy = "<p>Lorem ipsum dolor sit amet, we will update this text with the real details of our treatment soon.</p>";
  const pages = ["a", "b", "c"].map((u) => ({ url: `/${u}`, html: `<main>${nav}${copy}</main>` }));
  const found = repeatedSentences(pages);
  assertEquals(found.length, 1);
  assertEquals(found[0].sentence.startsWith("Lorem ipsum"), true);
});

Deno.test("repeated sentences skip legal and medical disclaimers", async () => {
  const { repeatedSentences } = await import("./checks.ts");
  const html = "<p>Information on this site is for educational purposes only and is not a substitute for professional medical advice.</p>";
  assertEquals(repeatedSentences(["a", "b", "c"].map((u) => ({ url: `/${u}`, html }))).length, 0);
});

Deno.test("repeated sentences skip consult-our-doctors notices", async () => {
  const { repeatedSentences } = await import("./checks.ts");
  const html = "<p>Treatment suitability varies by individual, so please consult our doctors.</p>";
  assertEquals(repeatedSentences(["a", "b", "c"].map((u) => ({ url: `/${u}`, html }))).length, 0);
});

Deno.test("repeated sentences skip call-to-action banners", async () => {
  const { repeatedSentences } = await import("./checks.ts");
  const html = "<p>Book a Consultation Doctor-led care for a healthier, better you, across Skin, Mind and Longevity.</p>";
  assertEquals(repeatedSentences(["a", "b", "c"].map((u) => ({ url: `/${u}`, html }))).length, 0);
});

Deno.test("repeated sentences skip Chinese call-to-action banners", async () => {
  const { repeatedSentences } = await import("./checks.ts");
  const html = "<p>预约咨询 医生主导的护理，助您在皮肤、身心与长效抗老方面拥有更健康、更美好的自己。</p>";
  assertEquals(repeatedSentences(["a", "b", "c"].map((u) => ({ url: `/${u}`, html }))).length, 0);
});

import { pickWebsite } from "./index.ts";
import { fallbackSummary } from "./narrative.ts";

Deno.test("the audited website is the company's own, not a marketplace or social profile", () => {
  assertEquals(pickWebsite(["r.grab.com", "lovnscoffee.com"]), "lovnscoffee.com");
  assertEquals(pickWebsite(["https://www.facebook.com/x", "https://www.acme.com/"]), "https://www.acme.com/");
  assertEquals(pickWebsite(["lifewood.com", "lifewood.ai"]), "lifewood.com");
  assertEquals(pickWebsite(["facebook.com/acme"]), "facebook.com/acme");
  assertEquals(pickWebsite([]), null);
  assertEquals(pickWebsite(null), null);
});

Deno.test("the summary says one page, not 1 pages", () => {
  const scores = { geo: 30, citability: 30, company: 0, eeat: null, technical: 50, schema: 0, platform: 20 };
  assert(fallbackSummary("Acme", scores as never, "Critical", { critical: 1, high: 2 }, 1, [], "en").paragraphs[0].includes("across 1 page."));
  assert(fallbackSummary("Acme", scores as never, "Critical", { critical: 1, high: 2 }, 4, [], "en").paragraphs[0].includes("across 4 pages."));
});

Deno.test("page addresses in the report never carry a query string", async () => {
  const saves: Record<string, unknown>[] = [];
  await runAudit({ reportId: "r9", companyName: "Acme", website: "acme.test", language: "en" }, {
    fetch: ((input: string | URL | Request) => {
      const u = new URL(String(input));
      if (u.pathname === "/robots.txt") return Promise.resolve(new Response("User-agent: *\nAllow: /\n", { headers: { "content-type": "text/plain" } }));
      if (u.pathname === "/" || u.pathname === "") return Promise.resolve(new Response(HOME.replace("/about", "/go"), { status: 200, headers: { "content-type": "text/html" } }));
      if (u.pathname === "/go") return Promise.resolve(new Response(null, { status: 302, headers: { location: "https://acme.test/landing?token=abc123secret" } }));
      if (u.pathname === "/landing") return Promise.resolve(new Response(ABOUT, { status: 200, headers: { "content-type": "text/html" } }));
      return Promise.resolve(new Response("", { status: 404 }));
    }) as typeof fetch,
    callAi: () => Promise.reject(new Error("AI_UNAVAILABLE")), save: (patch) => { saves.push(patch); return Promise.resolve(); },
    logUsage: () => Promise.resolve(), now: () => Date.now(), previous: () => Promise.resolve(null),
  });
  const json = JSON.stringify(saves.at(-1)!.report);
  assert(!json.includes("abc123secret") && !json.includes("token="), "a query string reached the report");
});
