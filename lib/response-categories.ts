// The category of stored answers. Replacing prompts clears ai_responses.prompt_id, so the
// database resolves the category from the tracking run or the stored prompt text instead.

type CategoryRow = { response_id: string; category: string };
type CategoryClient = {
  rpc(name: "get_response_categories", args: { p_project_id: string; p_response_ids: string[] }):
    PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

/** One call returns at most this many rows. */
const BATCH = 1000;

export async function fetchResponseCategories(client: CategoryClient, projectId: string, responseIds: string[]) {
  const categories = new Map<string, string>();
  for (let offset = 0; offset < responseIds.length; offset += BATCH) {
    const { data, error } = await client.rpc("get_response_categories", {
      p_project_id: projectId, p_response_ids: responseIds.slice(offset, offset + BATCH),
    });
    if (error) throw new Error(error.message);
    for (const row of (data ?? []) as CategoryRow[]) categories.set(row.response_id, row.category);
  }
  return categories;
}
