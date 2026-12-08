import { createClient } from "@supabase/supabase-js";
import { clearRequestCache, createCachingFetch } from "@/lib/request-cache";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
}

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  global: { fetch: createCachingFetch((input, init) => fetch(input, init)) },
});

// Covers sign-outs that happen without a request from this tab (another tab, expired session).
supabase.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT") clearRequestCache();
});