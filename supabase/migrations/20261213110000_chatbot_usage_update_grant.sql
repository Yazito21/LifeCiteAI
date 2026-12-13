-- CiteBot inserts a usage row before answering (so the daily limit counts it) and fills in tokens and cost afterwards.
grant update (model, prompt_tokens, completion_tokens, cost_usd) on public.ai_usage_log to service_role;
