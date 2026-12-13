import { createClient } from "npm:@supabase/supabase-js@2";
import { CHAT_MODEL, type ChatMsg } from "../_shared/openrouter-chat.ts";
import { KNOWLEDGE_TOOL, runAgent } from "./agent.ts";
import { cleanMessages } from "./messages.ts";
import { buildSystemPrompt, cleanPath, type Language, type UserRole } from "./prompt.ts";
import { createIndex } from "./search.ts";
import { DATA_TOOLS, runDataTool } from "./tools.ts";
import { knowledge } from "./knowledge.generated.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
});

const DEFAULT_DAILY_LIMIT = 60;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const search = createIndex(knowledge);

function getConfiguredKey(primary: string, jsonEnv: string) {
  const direct = Deno.env.get(primary);
  if (direct) return direct;
  const raw = Deno.env.get(jsonEnv);
  if (!raw) return null;
  try { const parsed = JSON.parse(raw); return parsed?.default ? (Deno.env.get(parsed.default) ?? null) : null; } catch { return null; }
}

function dailyLimit() {
  const value = Number(Deno.env.get("CHATBOT_DAILY_LIMIT"));
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : DEFAULT_DAILY_LIMIT;
}

const AI_MESSAGES: Record<string, { status: number; message: string }> = {
  AI_NOT_CONFIGURED: { status: 503, message: "CiteBot isn't set up yet. An administrator needs to add the OpenRouter key." },
  AI_CREDIT_EXHAUSTED: { status: 503, message: "CiteBot is unavailable because the AI credit has run out. Ask an administrator to top up OpenRouter." },
  AI_UNAVAILABLE: { status: 502, message: "CiteBot didn't respond. Please try again." },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const publishableKey = getConfiguredKey("SUPABASE_PUBLISHABLE_KEY", "SUPABASE_PUBLISHABLE_KEYS") ?? Deno.env.get("SUPABASE_ANON_KEY");
    const secretKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? getConfiguredKey("SUPABASE_SECRET_KEY", "SUPABASE_SECRET_KEYS");
    if (!supabaseUrl || !publishableKey || !secretKey) return json({ error: "SUPABASE_CLIENT_CONFIG_MISSING" }, 500);

    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
    if (!token) return json({ error: "AUTHORIZATION_TOKEN_MISSING" }, 401);
    const userResponse = await fetch(supabaseUrl + "/auth/v1/user", { headers: { apikey: publishableKey, Authorization: "Bearer " + token } });
    if (!userResponse.ok) return json({ error: "AUTH_VALIDATION_FAILED" }, 401);
    const userId = (await userResponse.json())?.id;
    if (!userId) return json({ error: "AUTH_USER_MISSING" }, 401);

    const body = await req.json().catch(() => ({}));
    const messages = cleanMessages(body?.messages);
    if (!messages) return json({ error: "INVALID_REQUEST", message: "Type a question first." }, 400);
    const language: Language = body?.language === "zh" ? "zh" : "en";
    const path = cleanPath(body?.path);
    const projectId = typeof body?.project_id === "string" && UUID.test(body.project_id) ? body.project_id : null;

    // Everything CiteBot reads goes through the user's own login, so row-level security applies.
    const userDb = createClient(supabaseUrl, publishableKey, { global: { headers: { Authorization: "Bearer " + token } }, auth: { persistSession: false, autoRefreshToken: false } });
    const admin = createClient(supabaseUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });

    let company: string | null = null;
    let role: UserRole = "unknown";
    if (projectId) {
      const [{ data: project }, { data: profile }, { data: member }] = await Promise.all([
        userDb.from("projects").select("company_name").eq("id", projectId).maybeSingle(),
        userDb.from("profiles").select("role").eq("id", userId).maybeSingle(),
        userDb.from("project_members").select("role").eq("project_id", projectId).eq("user_id", userId).maybeSingle(),
      ]);
      if (!project) return json({ error: "PROJECT_NOT_AVAILABLE", message: "This project is not available to your account." }, 403);
      company = String(project.company_name ?? "");
      role = profile?.role === "superadmin" ? "superadmin" : member?.role === "admin" ? "admin" : "viewer";
    }

    // One usage row per message: it is written first so that parallel requests cannot skip the daily limit.
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const { count } = await admin.from("ai_usage_log").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("action", "chat").gte("created_at", since);
    const limit = dailyLimit();
    if ((count ?? 0) >= limit) {
      return json({ error: "CHAT_DAILY_LIMIT", message: `You have reached today's limit of ${limit} questions. Try again tomorrow, or use the User Guide.` }, 429);
    }
    const { data: usageRow, error: usageError } = await admin.from("ai_usage_log").insert({ project_id: projectId, user_id: userId, action: "chat", model: Deno.env.get("OPENROUTER_CHAT_MODEL") || CHAT_MODEL }).select("id").single();
    // Without a usage row the daily limit would not count this message, so the request stops here.
    if (usageError || !usageRow?.id) {
      console.error("CHATBOT_USAGE_LOG_FAILED", usageError?.message);
      return json({ error: "CHATBOT_USAGE_LOG_FAILED", message: "CiteBot is not available right now. Please try again later." }, 500);
    }
    const remaining = Math.max(0, limit - (count ?? 0) - 1);

    const system = buildSystemPrompt({ language, path, role, company, today: new Date().toISOString().slice(0, 10) });
    const conversation: ChatMsg[] = [{ role: "system", content: system }, ...messages];
    const lastQuestion = messages[messages.length - 1].content;
    const encoder = new TextEncoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: Record<string, unknown>) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        try {
          const result = await runAgent(conversation, projectId ? [KNOWLEDGE_TOOL, ...DATA_TOOLS] : [KNOWLEDGE_TOOL], {
            search: (query) => search(query, 5, { language }),
            runDataTool: (name, args) => projectId ? runDataTool(name, args, { db: userDb, projectId }) : Promise.resolve({ error: "Open a project to look at its data." }),
            send: (event) => send(event),
          }, { userText: messages.map((m) => m.content).join("\n") + "\n" + lastQuestion });
          // Record tokens and cost before the last event: the browser closes the stream as soon as it reads "done",
          // and work after that can be cut off.
          const { error: updateError } = await admin.from("ai_usage_log").update({ model: result.model || CHAT_MODEL, prompt_tokens: result.usage.promptTokens, completion_tokens: result.usage.completionTokens, cost_usd: result.usage.cost }).eq("id", usageRow.id);
          if (updateError) console.error("CHATBOT_USAGE_UPDATE_FAILED", updateError.message);
          if (!result.text.trim()) send({ type: "error", code: "EMPTY_ANSWER", message: AI_MESSAGES.AI_UNAVAILABLE.message });
          else send({ type: "done", sources: result.sources, unverified_numbers: result.unverifiedNumbers, remaining });
        } catch (error) {
          const code = error instanceof Error ? error.message : "";
          const known = AI_MESSAGES[code];
          if (!known) console.error("CHATBOT_FAILED", error);
          send({ type: "error", code: known ? code : "CHATBOT_FAILED", message: (known ?? AI_MESSAGES.AI_UNAVAILABLE).message });
        } finally {
          controller.close();
        }
      },
    });
    return new Response(stream, { headers: { ...corsHeaders, "Content-Type": "text/event-stream", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
  } catch (error) {
    console.error("CHATBOT_FAILED", error);
    return json({ error: "CHATBOT_FAILED", message: "CiteBot failed. Please try again." }, 500);
  }
});
