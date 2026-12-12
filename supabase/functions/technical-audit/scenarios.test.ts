import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { runAudit } from "./index.ts";
import type { Lang } from "./types.ts";

type Site = { name: string; domain: string; pages: Record<string, string>; robots?: string; headers?: Record<string, string> };

const para = (text: string, n: number) => `<p>${(text + " ").repeat(n)}</p>`;
const page = (title: string, body: string, head = "") => `<!doctype html><html lang="en"><head><title>${title}</title><meta name="viewport" content="width=device-width"><meta name="description" content="${title} - a description long enough to count as a real meta description for the page."><link rel="canonical" href="https://x.test/">${head}</head><body>${body}</body></html>`;

const SITES: Site[] = [
  {
    name: "Chinese corporate site", domain: "kfm.test",
    pages: {
      "/": page("金德精密 - 专业的精密制造商", `<h1>金德精密</h1>${para("我们成立于1998年，为全球客户提供精密零件制造服务，工厂位于香港新界大埔工业村，拥有三百名员工。", 12)}<a href="/about">关于我们</a><a href="/contact">联系我们</a><a href="/products">产品</a>`),
      "/about": page("关于我们 - 金德精密", `<h1>关于我们</h1>${para("金德精密成立于1998年，获得ISO 9001认证，服务超过五十个国家。", 14)}`),
      "/contact": page("联系我们 - 金德精密", `<h1>联系我们</h1><p>电话：+852 2345 6789 地址：香港新界大埔工业村大昌街8号 营业时间：周一至周五 09:00-18:00</p>${para("欢迎垂询，我们会在一个工作日内回复。", 10)}`),
      "/products": page("产品 - 金德精密", `<h1>产品</h1>${para("精密零件、模具和组装服务，价格请联系销售。", 20)}`),
    },
  },
  {
    name: "Ecommerce store", domain: "shop.test",
    pages: {
      "/": page("Momax - Phone accessories", `<h1>Momax</h1>${para("Chargers, cables and power banks designed in Hong Kong. Free shipping over $50.", 12)}<a href="/products/charger">Charger</a><a href="/cart">Cart</a><a href="/returns">Returns</a><a href="/products">All</a>`, `<script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Momax","url":"https://shop.test/","sameAs":["https://facebook.com/momax","https://instagram.com/momax"]}</script><meta name="generator" content="Shopify">`),
      "/products": page("All products - Momax", `<h1>All products</h1>${para("Charger 65W $39.90. Cable 2m $12.90. Power bank 20000mAh $59.", 10)}`),
      "/products/charger": page("65W Charger - Momax", `<h1>65W Charger</h1>${para("A 65W GaN charger with two USB-C ports. Price $39.90. Free returns within 30 days. 2 year warranty.", 12)}`),
      "/returns": page("Returns - Momax", `<h1>Returns</h1>${para("Return any item within 30 days for a full refund. Shipping is free over $50.", 12)}`),
    },
  },
  {
    name: "SaaS healthcare", domain: "mdland.test",
    pages: {
      "/": page("MDLand - Electronic health records", `<h1>MDLand</h1>${para("Cloud EHR software for medical practices with scheduling, billing and patient portal. Book a demo. HIPAA compliant.", 12)}<a href="/pricing">Pricing</a><a href="/features">Features</a><a href="/demo">Demo</a><a href="/docs">Docs</a>`),
      "/pricing": page("Pricing - MDLand", `<h1>Pricing</h1>${para("Plans start at $99 per provider per month. Cancel anytime. SOC 2 report available.", 12)}`),
      "/features": page("Features - MDLand", `<h1>Features</h1>${para("Scheduling, e-prescribing, billing, lab integrations and an API for developers.", 14)}`),
      "/docs": page("Docs - MDLand", `<h1>Docs</h1>${para("API reference, integration guides and changelog for the platform.", 14)}`),
    },
  },
  {
    name: "Script-only single page app", domain: "spa.test",
    pages: { "/": `<!doctype html><html><head><title>App</title></head><body><div id="root"></div><script src="/main.js"></script><script>window.__DATA__={}</script></body></html>` },
  },
  {
    name: "AI services company", domain: "lifewood.test",
    pages: {
      "/": page("Lifewood - AI data services", `<h1>Lifewood</h1>${para("We provide AI data collection, annotation and generation services across 30 countries with 50000 contributors.", 12)}<a href="/services">Services</a><a href="/about">About</a><a href="/careers">Careers</a><a href="/contact">Contact</a>`),
      "/services": page("Services - Lifewood", `<h1>Services</h1>${para("Data annotation, speech collection, text generation and model evaluation.", 14)}`),
      "/about": page("About - Lifewood", `<h1>About</h1>${para("Founded in 2004, Lifewood has offices in Malaysia, Singapore, China and the United States.", 12)}`),
      "/careers": page("Careers - Lifewood", `<h1>Careers</h1>${para("Join our team. We are hiring annotators, engineers and project managers.", 10)}`),
      "/contact": page("Contact - Lifewood", `<h1>Contact</h1><p>Email hello@lifewood.test or call +60 3 1234 5678. Office hours Monday to Friday 9:00-18:00.</p>${para("We reply within one business day.", 10)}`),
    },
  },
  {
    name: "Very large page", domain: "big.test",
    pages: { "/": page("Big", `<h1>Big</h1>${para("Lorem sentence about a thing that is entirely fine and descriptive.", 40_000)}<a href="/a">a</a>`), "/a": page("A", `<h1>A</h1>${para("Short page about a thing.", 30)}`) },
  },
];

function fetcher(site: Site): typeof fetch {
  return ((input: string | URL | Request) => {
    const u = new URL(String(input));
    const host = u.hostname.replace(/^www\./, "");
    if (host !== site.domain) return Promise.resolve(new Response("", { status: 404 }));
    if (u.pathname === "/robots.txt") return Promise.resolve(new Response(site.robots ?? "User-agent: *\nAllow: /\n", { headers: { "content-type": "text/plain" } }));
    const body = site.pages[u.pathname.replace(/\/+$/, "") || "/"];
    return Promise.resolve(body ? new Response(body, { status: 200, headers: { "content-type": "text/html; charset=utf-8", ...(site.headers ?? {}) } }) : new Response("", { status: 404 }));
  }) as typeof fetch;
}

/** Any text that looks like a bug: an unfilled placeholder, undefined, NaN or an object. */
function leaks(value: unknown, path = "report"): string[] {
  if (typeof value === "string") {
    return /\{\w+\}|\bundefined\b|\bNaN\b|\[object|\bnull\b/.test(value) ? [`${path}: ${value.slice(0, 120)}`] : [];
  }
  if (Array.isArray(value)) return value.flatMap((v, i) => leaks(v, `${path}[${i}]`));
  if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => leaks(v, `${path}.${k}`));
  return [];
}

for (const site of SITES) {
  for (const lang of ["en", "zh"] as Lang[]) {
    Deno.test(`scenario: ${site.name} (${lang})`, async () => {
      const saves: Record<string, unknown>[] = [];
      await runAudit({ reportId: "r", companyName: site.name, website: site.domain, language: lang }, {
        fetch: fetcher(site), callAi: () => Promise.reject(new Error("AI_UNAVAILABLE")),
        save: (patch) => { saves.push(patch); return Promise.resolve(); }, logUsage: () => Promise.resolve(), now: () => Date.now(),
        previous: () => Promise.resolve(null),
      });
      const last = saves.at(-1)!;
      assertEquals(last.status, "completed", String(last.error ?? ""));
      const report = last.report as Record<string, any>;
      assertEquals(leaks(report), [], "report contains a leaked placeholder or undefined");
      assert(report.scores.geo === null || (report.scores.geo >= 0 && report.scores.geo <= 100));
      assert(JSON.stringify(report).length < 400_000, "report is too large to store comfortably");
      const ids: string[] = report.issues.map((i: any) => i.id);
      assertEquals(new Set(ids).size, ids.length, "duplicate issue ids");
      for (const issue of report.issues) {
        assert(issue.pages.every((p: string) => p.startsWith("/") || p.startsWith("http")), `odd page value in ${issue.id}`);
        assertEquals(new Set(issue.pages).size, issue.pages.length, `${issue.id} lists a page twice`);
        if (lang === "zh") assert(/[一-鿿]/.test(issue.title), `${issue.id} title not Chinese`);
      }
      const urls: string[] = report.pages.map((p: any) => p.url);
      assertEquals(new Set(urls).size, urls.length, "a page was analysed twice");
      // No finding should contradict what the site plainly has.
      if (site.name === "Ecommerce store") {
        assert(!ids.includes("no_org_schema"), "organization markup was present");
        assert(!ids.includes("no_prices"), "prices were present");
      }
      if (site.name === "Chinese corporate site") assert(!["agency", "local"].includes(report.profile.businessType), "a manufacturer was given a service or local type");
      if (site.name === "Script-only single page app") assert(!/bot protection/.test(report.issues[0].evidence), "a script-only page is not bot protection");
      if (site.name === "Script-only single page app") assert(ids.includes("js_rendering") || ids.includes("thin_pages") || report.reachable === false, "a script-only page should be flagged");
      if (Deno.env.get("DUMPDIR")) Deno.writeTextFileSync(`${Deno.env.get("DUMPDIR")}/${site.domain}-${lang}.json`, JSON.stringify({ report }));
      if (Deno.env.get("DUMP") && lang === "en") console.log(JSON.stringify({ site: site.name, profile: report.profile, missing: (report.topics ?? []).filter((t: any) => !t.covered).map((t: any) => t.key), issues: report.issues.map((i: any) => i.id + ":" + i.severity), summary: report.summary.paragraphs, scores: report.scores }));
      console.log(`  ${site.name}/${lang}: ${report.profile?.businessType} geo=${report.scores.geo} issues=${ids.length} topics=${(report.topics ?? []).filter((t: any) => !t.covered).length} missing`);
    });
  }
}
