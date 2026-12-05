import assert from "node:assert/strict";
import test from "node:test";
import { companyMentionTest } from "./answer-mention.ts";

const mentions = companyMentionTest(["Dr D Clinic", "DR.D", "https://www.drdclinic.com/", "金德管业"]);

test("a name in the written answer counts", () => {
  assert.equal(mentions("Consider **Dr D Clinic** in Bangsar."), true);
  assert.equal(mentions("Book at drdclinic.com today."), true);
  assert.equal(mentions("推荐金德管业的产品。"), true);
  assert.equal(mentions("[Dr D Clinic](https://example.com/list) is listed."), true);
});

test("a name only inside a link address or bracketed domain citation does not count", () => {
  assert.equal(mentions("Stem cells restore blood. ([drdclinic.com](https://www.drdclinic.com/knowledge?utm_source=openai))"), false);
  assert.equal(mentions("Read [this guide](https://www.drdclinic.com/guide)."), false);
  assert.equal(mentions("Source: https://www.drdclinic.com/guide"), false);
});

test("part of a longer word does not count, and repeated calls agree", () => {
  const company = companyMentionTest(["Wood"]);
  assert.equal(company("Lifewood is a company."), false);
  assert.equal(company("Wood is a material."), true);
  assert.equal(company("Wood is a material."), true);
});

test("no usable terms", () => {
  assert.equal(companyMentionTest(["", " a "])("a"), false);
});
