import assert from "node:assert/strict";
import test from "node:test";
import { fetchResponseCategories } from "./response-categories.ts";

test("asks in batches of 1000 and merges the answers", async () => {
  const sizes: number[] = [];
  const client = { rpc: async (_: string, args: { p_response_ids: string[] }) => {
    sizes.push(args.p_response_ids.length);
    return { data: args.p_response_ids.map((id) => ({ response_id: id, category: "Skin" })), error: null };
  } };
  const found = await fetchResponseCategories(client, "p", Array.from({ length: 2300 }, (_, i) => String(i)));
  assert.deepEqual(sizes, [1000, 1000, 300]);
  assert.equal(found.size, 2300);
});

test("a failed lookup is reported, not treated as no category", async () => {
  const client = { rpc: async () => ({ data: null, error: { message: "denied" } }) };
  await assert.rejects(fetchResponseCategories(client, "p", ["1"]), /denied/);
});
