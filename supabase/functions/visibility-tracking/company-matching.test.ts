import { aliasMatcher } from "./company-matching.ts";
import { companyKey } from "./company-key.ts";
import { urlsIn } from "./inline-urls.ts";
import cases from "../../tests/brand_matching_cases.json" with { type: "json" };

function assertSame(actual: unknown, expected: unknown, label: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(label + ": expected " + JSON.stringify(expected) + ", got " + JSON.stringify(actual));
  }
}

for (const item of cases) {
  Deno.test("company matching: " + item.name, () => {
    const matcher = aliasMatcher(item.terms);
    assertSame(matcher ? [...item.text.matchAll(matcher)].length : 0, item.count, item.name);
  });
}

Deno.test("match position refers to the original text", () => {
  assertSame("وأرامكو".search(aliasMatcher(["أرامكو"])!), 1, "Arabic prefix");
  assertSame("推荐ＢＡＩＤＵ".search(aliasMatcher(["Baidu"])!), 2, "full width");
});

Deno.test("company keys keep every language", () => {
  assertSame(["百度 AI", "腾讯 AI", "Nestlé", "Nestl", "ＡＣＭＥ & Co.", "DIGI‑TEXX"].map(companyKey),
    ["百度ai", "腾讯ai", "nestlé", "nestl", "acmeandco", "digitexx"], "keys");
});

Deno.test("links stop at Chinese and full-width punctuation", () => {
  assertSame(urlsIn("详情见 https://example.com/a。更多信息请看（https://b.com/c），然后 https://c.com/路径."),
    ["https://example.com/a", "https://b.com/c", "https://c.com/路径"], "urls");
});
