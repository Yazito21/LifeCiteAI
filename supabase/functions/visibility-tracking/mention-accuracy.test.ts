import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { mentionText } from "./mention-text.ts";
import { associateSource, citedContext, onOwnSite, ownSiteHost, strongerStatus } from "./source-association.ts";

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
const brands = ["Alpha", "Beta", "Gamma"];
const names = (url: string, title = "") =>
  associateSource(brands, (brand) => (title + " " + url).toLowerCase().includes(brand.toLowerCase()), (brand, text) => text.includes(brand), citedContext(answer, url));

Deno.test("a page is linked only to the brands named beside its citation", () => {
  assertEquals(names("https://news.example/alpha-x"), { brands: ["Alpha"], status: "verified" });
  assertEquals(names("https://guide.example/beta?utm_source=openai", "Guide"), { brands: ["Beta"], status: "verified" });
  assertEquals(names("https://list.example/all"), { brands: ["Gamma"], status: "inferred" });
  assert(citedContext(answer, "https://news.example/alpha").includes("Alpha Clinic"));
  assert(!citedContext(answer, "https://news.example/alpha").includes("Beta"));
  assertEquals(names("https://unseen.example/page"), { brands: [], status: "unverified" });
});

Deno.test("merging keeps the stronger link", () => {
  assertEquals(strongerStatus("inferred", "verified"), "verified");
  assertEquals(strongerStatus("unverified", "inferred"), "inferred");
});

Deno.test("a brand's own website is linked to it, a page inside a larger site is not", () => {
  assertEquals(ownSiteHost("https://www.Alpha.example/"), "alpha.example");
  assertEquals(ownSiteHost("market.example/stores/alpha"), "");
  assert(onOwnSite("shop.alpha.example", ["alpha.example"]));
  assert(!onOwnSite("notalpha.example", ["alpha.example"]));
  assert(!onOwnSite("market.example", [""]));
});
