// Short-lived, in-memory cache for the reads the app makes through Supabase, so that
// returning to a page or filter already viewed does not wait on the network again.
//
// - Kept only in this browser tab's memory and keyed by the signed-in user's token.
// - Any write through the client (save, delete, upload, tracking run, sign-out) empties it.
// - Entries expire after CACHE_TTL_MS, which bounds how long another person's change can be missed.
// - Only the tables listed here are stored. Roles, job status and raw answers are always fetched.

export const CACHE_TTL_MS = 2 * 60 * 1000;
const MAX_ENTRIES = 150;

const CACHED_TABLES = new Set([
  "projects", "visibility_daily", "category_company_observations", "category_company_assignments",
  "company_registry", "prompts", "citations",
]);

type Stored = { at: number; status: number; headers: [string, string][]; body: string };
type Fetch = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

const entries = new Map<string, Stored>();
const inFlight = new Map<string, Promise<Stored>>();
let generation = 0;

export function clearRequestCache() {
  generation += 1;
  entries.clear();
  inFlight.clear();
}

/** "cache": may be stored. "pass": a read that is never stored. "write": empties the cache. */
export function classifyRequest(method: string, url: string): "cache" | "pass" | "write" {
  const path = new URL(url).pathname;
  const verb = method.toUpperCase();
  const rpc = path.match(/\/rest\/v1\/rpc\/([a-z0-9_]+)$/i)?.[1];
  if (rpc) return rpc.startsWith("get_") ? "cache" : "write";
  if (verb === "GET" || verb === "HEAD") {
    const table = path.match(/\/rest\/v1\/([a-z0-9_]+)$/i)?.[1];
    return verb === "GET" && table && CACHED_TABLES.has(table) ? "cache" : "pass";
  }
  // Listing files or signing a download link is a POST that changes nothing.
  if (/\/storage\/v1\/object\/(list|sign)\//.test(path)) return "pass";
  return "write";
}

const toResponse = (stored: Stored) =>
  new Response(stored.status === 204 ? null : stored.body, { status: stored.status, headers: stored.headers });

export function createCachingFetch(baseFetch: Fetch, now: () => number = Date.now): Fetch {
  return async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const method = init?.method ?? (input instanceof Request ? input.method : "GET");
    const kind = classifyRequest(method, url);

    if (kind === "write") {
      // Empty before and after, so a read that overlaps the write is not kept.
      clearRequestCache();
      try { return await baseFetch(input, init); } finally { clearRequestCache(); }
    }
    // A caller that can cancel its request gets its own request.
    if (kind === "pass" || init?.signal || typeof init?.body === "object" && init.body !== null) return baseFetch(input, init);

    const headers = new Headers(init?.headers);
    const key = [method, url, init?.body ?? "", ...["authorization", "accept", "prefer", "range"].map((name) => headers.get(name) ?? "")].join("\n");

    const hit = entries.get(key);
    if (hit && now() - hit.at < CACHE_TTL_MS) return toResponse(hit);

    let pending = inFlight.get(key);
    if (!pending) {
      const startedIn = generation;
      pending = (async () => {
        const response = await baseFetch(input, init);
        const stored: Stored = { at: now(), status: response.status, headers: [...response.headers], body: await response.text() };
        if (response.ok && startedIn === generation) {
          entries.delete(key);
          entries.set(key, stored);
          if (entries.size > MAX_ENTRIES) entries.delete(entries.keys().next().value as string);
        }
        return stored;
      })();
      inFlight.set(key, pending);
      const settled = pending;
      const forget = () => { if (inFlight.get(key) === settled) inFlight.delete(key); };
      settled.then(forget, forget);
    }
    return toResponse(await pending);
  };
}
