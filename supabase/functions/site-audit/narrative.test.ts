import { assertEquals, assertThrows } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { allowedNumbers, numbersIn, parseEeat, stripUnknownNumbers } from "./narrative.ts";

Deno.test("strips sentences with unknown numbers", () => {
  assertEquals(
    stripUnknownNumbers("Your score is 42.5. You could reach 80 soon. Rank 3 of 12.", numbersIn("score 42.5 rank 3 of 12")),
    "Your score is 42.5. Rank 3 of 12.",
  );
});

Deno.test("allows thousands separators and percentages", () => {
  assertEquals(stripUnknownNumbers("1,200 citations. Share is 35%.", numbersIn("1200 citations, share 35")), "1,200 citations. Share is 35%.");
});

Deno.test("text without numbers is unchanged", () => {
  assertEquals(stripUnknownNumbers("Strong company. Weak schema!", new Set()), "Strong company. Weak schema!");
});

Deno.test("parseEeat clamps to 25 and rejects missing dimension", () => {
  const e = parseEeat(JSON.stringify({
    experience: { score: 40, evidence: "e" }, expertise: { score: -3, evidence: "x" },
    authoritativeness: { score: 12.4, evidence: "a" }, trustworthiness: { score: "20", evidence: "t" },
  }));
  assertEquals([e.experience.score, e.expertise.score, e.authoritativeness.score, e.trustworthiness.score], [25, 0, 12, 20]);
  assertThrows(() => parseEeat('{"experience":{"score":1,"evidence":""}}'), Error, "MODEL_JSON_INVALID");
});

Deno.test("rounded values are allowed", () => {
  const allowed = allowedNumbers({ company: "A", facts: { score: 23.46 } });
  assertEquals(stripUnknownNumbers("Score is 23%. Exactly 23.5 now.", allowed), "Score is 23%. Exactly 23.5 now.");
});

Deno.test("numbers inside strings and dates are not allowed", () => {
  const allowed = allowedNumbers({ company: "A", facts: { date: "2026-10-30", url: "https://a.com/30", rank: 5 } });
  assertEquals(stripUnknownNumbers("You rank 5. Competitors hold 30 spots.", allowed), "You rank 5.");
});

Deno.test("numbers in findings strings are allowed", () => {
  const allowed = allowedNumbers({ company: "A", facts: { findings: { seo: ["4 of 11 pages have no meta description."] } } });
  assertEquals(stripUnknownNumbers("4 of 11 pages lack a meta description.", allowed), "4 of 11 pages lack a meta description.");
});
