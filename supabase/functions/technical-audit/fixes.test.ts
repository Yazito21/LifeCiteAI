import { assert, assertEquals, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { extractCandidates, judgeMessages, parseVerdicts, ruleBasedContradictions } from "./contradictions.ts";
import { runFixes } from "./fixes.ts";
import { draftJsonLd } from "./jsonld.ts";
import { draftLlmsTxt } from "./llmstxt.ts";
import { parseRewrites, pickPassages } from "./rewrites.ts";
import { extractSchema } from "../site-audit/schema.ts";

const page = (body: string, head = "<title>Acme</title>") => `<!doctype html><html lang="en"><head>${head}</head><body>${body}</body></html>`;
const fetched = (url: string, html: string) => ({ url, status: 200, html, ms: 1 });

Deno.test("founding years that differ across pages are a contradiction; the same year is not", () => {
  const found = extractCandidates([
    { url: "https://a.test/", html: page("<p>Acme was founded in 2010 and serves clients.</p>") },
    { url: "https://a.test/about", html: page("<p>Established in 2014, Acme grew quickly.</p>") },
  ]);
  assertEquals(found.length, 1);
  assertEquals(found[0].kind, "founded");
  assertEquals(ruleBasedContradictions(found, "en")[0].title, "Different founding years");
  assertEquals(ruleBasedContradictions(found, "zh")[0].title, "成立年份不一致");
  const same = extractCandidates([
    { url: "https://a.test/", html: page("<p>Founded in 2010.</p>") },
    { url: "https://a.test/about", html: page("<p>Since 2010 we have grown.</p>") },
  ]);
  assertEquals(same.length, 0);
});

Deno.test("a structured-data phone that appears nowhere on the page is flagged", () => {
  const ld = `<script type="application/ld+json">{"@type":"Organization","telephone":"+60 3 1111 2222"}</script>`;
  const found = extractCandidates([{ url: "https://a.test/", html: page(`${ld}<a href="tel:+60399998888">Call</a>`) }]);
  assertEquals(found.map((c) => c.kind), ["phone_schema"]);
  const match = extractCandidates([{ url: "https://a.test/", html: page(`${ld}<a href="tel:+60311112222">Call</a>`) }]);
  assertEquals(match.length, 0);
});

Deno.test("verdicts keep only confirmed conflicts and ignore unknown ids", () => {
  const candidates = extractCandidates([
    { url: "https://a.test/", html: page("<p>We have 5 clinics across the country today.</p>") },
    { url: "https://a.test/about", html: page("<p>Our 7 clinics welcome patients every day.</p>") },
  ]);
  assertEquals(candidates.length, 1);
  assert(judgeMessages(candidates, "en")[1].content.includes("clinics"));
  const out = parseVerdicts(JSON.stringify({ verdicts: [{ id: "c1", conflict: true, summary: "Two numbers." }, { id: "zz", conflict: true, summary: "x" }] }), candidates, "en");
  assertEquals(out.length, 1);
  assertEquals(out[0].summary, "Two numbers.");
  assertEquals(parseVerdicts(JSON.stringify({ verdicts: [{ id: "c1", conflict: false }] }), candidates, "en").length, 0);
});

const VAGUE = "We are passionate about delivering exceptional experiences that make a real difference for everyone who walks through our doors every single day of the year, because our team believes in caring deeply about what truly matters most to our community.";

Deno.test("rewrites must not add numbers and must score higher", () => {
  const passages = pickPassages([{ url: "https://a.test/", html: page(`<h2>About Acme</h2><p>${VAGUE}</p>`) }]);
  assertEquals(passages.length, 1);
  const good = "Acme is a care provider that welcomes everyone through its doors every day of the year. Its team focuses on caring for the community, which is what matters most to the people it serves.";
  const withNumber = good + " It has served 5000 people.";
  const ok = parseRewrites(JSON.stringify({ rewrites: [{ id: "p1", after: good, why: "Starts with a direct statement." }] }), passages);
  assertEquals(ok.length, 1);
  assert(ok[0].afterScore > ok[0].beforeScore);
  assertEquals(parseRewrites(JSON.stringify({ rewrites: [{ id: "p1", after: withNumber, why: "x" }] }), passages).length, 0);
  assertEquals(parseRewrites(JSON.stringify({ rewrites: [{ id: "p1", after: VAGUE, why: "x" }] }), passages).length, 0);
});

Deno.test("JSON-LD drafts only what is missing and invent nothing", () => {
  const home = fetched("https://a.test/", page(`<h1>Acme</h1><a href="tel:+60311112222">Call</a><a href="https://www.facebook.com/acme">fb</a>`, `<title>Acme</title><meta name="description" content="Acme cares.">`));
  const doctor = fetched("https://a.test/doctors/dr-lee", page(`<h1>Dr Lee</h1>`, `<title>Dr Lee | Acme</title><meta property="og:image" content="/lee.jpg">`));
  const blog = fetched("https://a.test/blog/post-1", page(`<h1>Post one</h1>`, `<title>Post one | Acme</title>`));
  const none = extractSchema(home.html);
  const drafts = draftJsonLd("Acme", "https://a.test", [home, doctor, blog], none, "en");
  assertEquals(drafts.map((d) => d.type), ["WebSite", "Organization", "Physician", "Article"]);
  const org = drafts[1].code;
  assert(org.includes("+60311112222") && org.includes("facebook.com/acme") && org.includes("Acme cares."));
  assert(!org.includes("address") && !org.includes("openingHours"));
  assert(drafts[2].code.includes("https://a.test/lee.jpg"));
  const full = extractSchema(`<script type="application/ld+json">[{"@type":"WebSite","name":"A"},{"@type":"MedicalClinic","name":"A"}]</script>`);
  assertEquals(draftJsonLd("Acme", "https://a.test", [home], full, "en").length, 0);
});

Deno.test("llms.txt draft lists crawled pages and is skipped when a valid file exists", () => {
  const home = fetched("https://a.test/", page("<h1>Acme</h1>", `<title>Acme</title><meta name="description" content="Acme is a clinic.">`));
  const doc = fetched("https://a.test/doctors/dr-lee", page("<h1>Dr Lee</h1>", `<title>Dr Lee | Acme</title><meta name="description" content="Dermatologist.">`));
  const draft = draftLlmsTxt("Acme", [home, doc], { exists: false, hasTitle: false, hasSummary: false, sectionCount: 0, linkCount: 0, valid: false }, "en");
  assertEquals(draft.state, "missing");
  assert(draft.content.startsWith("# Acme\n\n> Acme is a clinic."));
  assert(draft.content.includes("## People\n- [Dr Lee](https://a.test/doctors/dr-lee): Dermatologist."));
  assertEquals(draftLlmsTxt("Acme", [home, doc], { exists: true, hasTitle: true, hasSummary: true, sectionCount: 1, linkCount: 1, valid: true }, "en").content, "");
  assert(draftLlmsTxt("Acme", [home, doc], { exists: false, hasTitle: false, hasSummary: false, sectionCount: 0, linkCount: 0, valid: false }, "zh").content.includes("## 团队"));
});

Deno.test("runFixes saves the four sections without AI and survives an AI failure", async () => {
  const HOME = page(`<h1>Acme</h1><p>${VAGUE}</p><a href="/about">About</a><a href="/doctors/dr-lee">Doctor</a>`, `<title>Acme</title><meta name="description" content="Acme cares.">`);
  const mock = (url: string | URL | Request) => {
    const u = new URL(String(url));
    const html = (b: string) => Promise.resolve(new Response(b, { status: 200, headers: { "content-type": "text/html" } }));
    if (u.hostname !== "acme.test") return Promise.resolve(new Response("", { status: 404 }));
    if (u.pathname === "/" || u.pathname === "") return html(HOME);
    if (u.pathname === "/about") return html(page("<p>Founded in 2010 by caring people.</p>"));
    if (u.pathname === "/doctors/dr-lee") return html(page("<h1>Dr Lee</h1><p>Established in 2014.</p>", "<title>Dr Lee | Acme</title>"));
    return Promise.resolve(new Response("", { status: 404 }));
  };
  const saves: Record<string, unknown>[] = [];
  await runFixes({ reportId: "r1", companyName: "Acme", website: "acme.test", language: "en", previousCostUsd: 0.01 }, {
    fetch: mock as typeof fetch, callAi: () => Promise.reject(new Error("AI_UNAVAILABLE")),
    save: (patch) => { saves.push(patch); return Promise.resolve(); }, logUsage: () => Promise.resolve(), now: () => Date.now(),
  });
  const last = saves.at(-1)!;
  assertEquals(last.fixes_status, "completed");
  const fixes = last.fixes as any;
  assertEquals(fixes.contradictions.checked, false);
  assertEquals(fixes.contradictions.items.length, 1);
  assertEquals(fixes.llmsTxt.state, "missing");
  assert(fixes.jsonld.length >= 2);
  assertEquals(fixes.rewrites.length, 0);
  assert(fixes.notices.length >= 1);

  const unreachable: Record<string, unknown>[] = [];
  await runFixes({ reportId: "r2", companyName: "Acme", website: "nowhere.test", language: "zh", previousCostUsd: 0 }, {
    fetch: (() => Promise.resolve(new Response("", { status: 500 }))) as typeof fetch, callAi: () => Promise.reject(new Error("x")),
    save: (patch) => { unreachable.push(patch); return Promise.resolve(); }, logUsage: () => Promise.resolve(), now: () => Date.now(),
  });
  assertEquals(unreachable.at(-1)!.fixes_status, "completed");
  assertEquals((unreachable.at(-1)!.fixes as any).jsonld.length, 0);
});

import { handleRequest, type HandlerDeps } from "./index.ts";

function handlerDeps(over: Partial<HandlerDeps> = {}, started: unknown[] = []): HandlerDeps {
  return {
    userIdForToken: () => Promise.resolve("u1"),
    roles: () => Promise.resolve({ profileRole: "user", memberRole: "viewer" }),
    project: () => Promise.resolve({ id: "p1", company_name: "Acme", company_domains: ["acme.test"], created_by: "someone" }),
    expireStale: () => Promise.resolve(),
    insertReport: () => Promise.resolve({ id: "x" }),
    startAudit: () => {},
    report: () => Promise.resolve({ id: "r1", project_id: "p1", status: "completed", language: "en", website: "acme.test", ai_cost_usd: 0.02 }),
    claimFixes: () => Promise.resolve(true),
    startFixes: (ctx) => { started.push(ctx); },
    ...over,
  };
}
const call = (deps: HandlerDeps) => handleRequest(new Request("https://x.test", { method: "POST", headers: { Authorization: "Bearer t" }, body: JSON.stringify({ action: "fixes", report_id: "r1" }) }), deps);

Deno.test("fixes action needs edit rights, a finished report, and a free claim", async () => {
  assertEquals((await call(handlerDeps())).status, 403);
  const editor = { roles: () => Promise.resolve({ profileRole: "user", memberRole: "admin" }) };
  const started: unknown[] = [];
  assertEquals((await call(handlerDeps({ ...editor }, started))).status, 200);
  assertEquals(started.length, 1);
  assertEquals((started[0] as any).previousCostUsd, 0.02);
  assertEquals((await call(handlerDeps({ ...editor, report: () => Promise.resolve({ id: "r1", project_id: "p1", status: "running", language: "en", website: null, ai_cost_usd: null }) }))).status, 409);
  assertEquals((await call(handlerDeps({ ...editor, claimFixes: () => Promise.resolve(false) }))).status, 409);
  assertEquals((await call(handlerDeps({ ...editor, report: () => Promise.resolve(null) }))).status, 404);
});

Deno.test("rewrites keep every original number and the passage language", () => {
  const src = "Our clinic is at Unit 8, Level 2, Wisma Care, 59200 Kuala Lumpur. Call 012 705 5571 on weekdays from 10 AM to 7 PM, and we welcome every patient who walks in, because our doctors take real care of the community they serve each day of the year.";
  const passages = pickPassages([{ url: "https://a.test/", html: page(`<h2>Visit us</h2><p>${src}</p>`) }]);
  assertEquals(passages.length, 1);
  const run = (after: string) => parseRewrites(JSON.stringify({ rewrites: [{ id: "p1", after, why: "x" }] }), passages).length;
  const dropsUnit = "Acme Clinic is at Unit 2, Level 2, Wisma Care, 59200 Kuala Lumpur. Call 012 705 5571 on weekdays from 10 AM to 7 PM; every patient is welcome and the doctors care for the community.";
  assertEquals(run(dropsUnit), 0);
  const english = "Acme Clinic is at Unit 8, Level 2, Wisma Care, 59200 Kuala Lumpur. Call 012 705 5571 on weekdays from 10 AM to 7 PM; every patient is welcome and the doctors care for the community.";
  assertEquals(run(english), 1);
  const chinese = "这家诊所位于吉隆坡 Wisma Care 2楼8室，邮编 59200。电话 012 705 5571，周一至周五上午 10 点至晚上 7 点，欢迎每一位患者前来就诊，医生用心照顾社区。";
  assertEquals(run(chinese), 0); // an English passage may not turn into Chinese
});

Deno.test("opening hours: several outlets on one page are not a conflict, two pages that disagree are", () => {
  const outlets = page("<p>Monday 09:00 – 21:30 Tuesday 09:00 – 21:30</p><p>Monday 09:30 – 21:30 Tuesday 09:30 – 21:30</p><p>Monday 07:30 – 20:00</p>");
  assertEquals(extractCandidates([{ url: "https://a.test/stores", html: outlets }]).filter((c) => c.kind === "hours").length, 0);
  const home = page("<p>Open Monday 09:00 – 18:00 every week.</p>");
  const contact = page("<p>Opening hours: Monday 10:00 – 17:00.</p>");
  const out = extractCandidates([{ url: "https://a.test/", html: home }, { url: "https://a.test/contact", html: contact }]);
  assertEquals(out.filter((c) => c.kind === "hours").length, 1);
  const branch = extractCandidates([{ url: "https://a.test/stores/one", html: home }, { url: "https://a.test/stores/two", html: contact }]);
  assertEquals(branch.filter((c) => c.kind === "hours").length, 0);
});

Deno.test("llms.txt draft skips login and legal pages and does not repeat a shared title", () => {
  const html = (title: string, meta: string) => page("<h1>x</h1>", `<title>${title}</title><meta name="description" content="${meta}">`);
  const fetched = (url: string, h: string) => ({ url, status: 200, html: h, ms: 1 });
  const shared = html("Acme Shop – Make Every Cup Meaningful", "Great coffee for everyone in the city today.");
  const draft = draftLlmsTxt("Acme", [
    fetched("https://a.test/", shared), fetched("https://a.test/our-story", shared), fetched("https://www.a.test/our-story/", shared),
    fetched("https://a.test/member/login", html("Member Login", "")), fetched("https://a.test/privacy-policy", shared),
    fetched("https://a.test/menu/cakes", html("Cakes | Acme", "Our cake range, baked fresh every morning in store.")),
  ], { exists: false, hasTitle: false, hasSummary: false, sectionCount: 0, linkCount: 0, valid: false }, "en");
  assert(!draft.content.includes("login") && !draft.content.includes("privacy"));
  assertEquals(draft.content.split("our-story").length - 1, 1); // the www/slash duplicate is one link
  assert(draft.content.includes("[Our story](https://a.test/our-story)"));
  assert(draft.content.includes("[Cakes](https://a.test/menu/cakes): Our cake range"));
});

Deno.test("organization draft suggests a type that fits the business", () => {
  const home = { url: "https://a.test/", status: 200, ms: 1, headers: {}, html: "<html><head><title>Cafe</title></head><body><h1>Cafe</h1></body></html>" };
  const none = extractSchema("<html></html>");
  const org = (type?: string) => draftJsonLd("Acme", "https://a.test", [home], none, "en", type).find((d) => d.type === "Organization")!;
  assertStringIncludes(org("food").reason, "CafeOrCoffeeShop");
  assertEquals(org("food").reason.includes("MedicalClinic"), false);
  assertEquals(org().reason.includes("MedicalClinic"), false);
});

Deno.test("a doctor's career start is not a second founding year", () => {
  const mk = (url: string, body: string) => ({ url, html: `<html><body><p>${body}</p></body></html>` });
  const pages = [mk("https://a.test/", "Dr D Signature Clinic. Established 2014 in Kuala Lumpur. Dr Dinesh has practised aesthetic medicine since 2011."), mk("https://a.test/about", "The clinic was established in 2014. Dr Sarahanna has been practising in aesthetics since 2011.")];
  assertEquals(extractCandidates(pages as never).filter((c) => c.kind === "founded").length, 0);
  const real = [mk("https://a.test/", "Proudly in business since 1998."), mk("https://a.test/about", "Founded in 2004.")];
  assertEquals(extractCandidates(real as never).filter((c) => c.kind === "founded").length, 1);
});

Deno.test("llms.txt draft skips off-site, numbered and query-string pages and trims brand suffixes", () => {
  const mk = (url: string, title: string, desc = "") => ({ url, status: 200, ms: 1, headers: {}, html: `<html><head><title>${title}</title>${desc ? `<meta name="description" content="${desc}">` : ""}</head><body><p>text</p></body></html>` });
  const pages = [
    mk("https://a.test/", "Acme", "Acme makes things for people everywhere."),
    mk("https://a.test/products/", "Products - Acme | Made by makers for makers"),
    mk("https://a.test/322-2/", "322"),
    mk("https://a.test/thanks/", "Thanks"),
    mk("https://a.test/list?page=2", "List"),
    mk("https://shopify.com/authentication/1/oauth/authorize?x=1", "Sign in"),
  ];
  const draft = draftLlmsTxt("Acme", pages as never, { exists: false, valid: false } as never, "en");
  assertStringIncludes(draft.content, "[Products](https://a.test/products/)");
  for (const bad of ["322", "thanks", "page=2", "shopify.com", "Made by makers"]) assertEquals(draft.content.includes(bad), false, bad);
  const noDesc = draftLlmsTxt("Acme", [mk("https://a.test/", "")] as never, { exists: false, valid: false } as never, "en");
  assertEquals(noDesc.content.includes("> "), false);
});

import { looksLikeNavigation } from "./rewrites.ts";

Deno.test("menus and product grids are not offered for rewriting", () => {
  assertEquals(looksLikeNavigation("CHRISTMAS NEW ARRIVALS Creator Tech IPHONE DUO View all NEW ARRIVALS → Safety Assurance Travel Chargers MagSafe GaN Chargers"), true);
  assertEquals(looksLikeNavigation("Creator Tech Travel Chargers MagSafe GaN Chargers CityFlow Collection Flow Series Pin Series Passport Series Projects About us Culture"), true);
  assertEquals(looksLikeNavigation("We make chargers for travellers. Each one is tested for safety before it ships. Returns are free within 30 days."), false);
});
