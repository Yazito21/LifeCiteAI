import test from "node:test";
import { strictEqual } from "node:assert/strict";
import { PROMPT_LIMIT } from "./prompt-limit.ts";

test("a project can hold 50 prompts", () => {
  strictEqual(PROMPT_LIMIT, 50);
});
