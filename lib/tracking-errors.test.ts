import test from "node:test";
import { ok, strictEqual } from "node:assert/strict";
import { trackingErrorHint } from "./tracking-errors.ts";

test("explains a rejected API key and points to Settings", () => {
  const hint = trackingErrorHint("12 prompt(s) failed (PROVIDER_HTTP_401: Your API key has been invalidated.)");
  ok(hint && hint.settings && /new key/i.test(hint.en));
});
test("explains quota and rate limits, and stays silent for other errors", () => {
  ok(trackingErrorHint("failed (PROVIDER_HTTP_429: Too many requests)")?.en.includes("limiting"));
  ok(trackingErrorHint("failed (PROVIDER_HTTP_402: insufficient_quota)")?.en.includes("credit"));
  strictEqual(trackingErrorHint("Category did not complete successfully."), null);
  strictEqual(trackingErrorHint(null), null);
});
