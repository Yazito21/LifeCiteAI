import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { mentionText } from "./mention-text.ts";
import { associateSource, citedContext, onOwnSite, ownSiteHost } from "./source-association.ts";

Deno.test("link addresses are blanked without moving anything else", async () => {
  const cases = JSON.parse(await Deno.readTextFile(new URL("../../tests/mention_text_cases.json", import.meta.url)));
  for (const item of cases) assertEquals(mentionText(item.text).replace(/ +/g, " "), item.visible.replace(/ +/g, " "), item.name);
  for (const item of cases) assertEquals(mentionText(item.text).length, item.text.length, item.name);
});

const answer = [
  "1. **Alpha Clinic**: laser care.",
  "",
  "   Open daily. ([news.example](https://news.example/alpha))",
  "",
  "2. **Beta Clinic**: skin care. ([guide.example](https://guide.example/beta?utm_source=openai))",
  "",
  "Gamma is also popular.",
  "",
  "([list.example](https://list.example/all))",
].join("\n");
const companies = ["Alpha", "Beta", "Gamma"];
const names = (url: string, title = "") =>
  associateSource(companies, (company) => (title + " " + url).toLowerCase().includes(company.toLowerCase()), (company, text) => text.includes(company), citedContext(answer, url));

Deno.test("a page is linked only to the companies named beside its citation", () => {
  assertEquals(names("https://news.example/alpha-x"), { companies: ["Alpha"], status: "verified" });
  assertEquals(names("https://guide.example/beta?utm_source=openai", "Guide"), { companies: ["Beta"], status: "verified" });
  assertEquals(names("https://list.example/all"), { companies: ["Gamma"], status: "inferred" });
  assert(citedContext(answer, "https://news.example/alpha").includes("Alpha Clinic"));
  assert(!citedContext(answer, "https://news.example/alpha").includes("Beta"));
  assertEquals(names("https://unseen.example/page"), { companies: [], status: "unverified" });
});

Deno.test("a company's own website is linked to it, a page inside a larger site is not", () => {
  assertEquals(ownSiteHost("https://www.Alpha.example/"), "alpha.example");
  assertEquals(ownSiteHost("market.example/stores/alpha"), "");
  assert(onOwnSite("shop.alpha.example", ["alpha.example"]));
  assert(!onOwnSite("notalpha.example", ["alpha.example"]));
  assert(!onOwnSite("market.example", [""]));
});
