-- The help chatbot logs one row per message so a per-user daily limit and the OpenRouter cost can be tracked.
alter table public.ai_usage_log drop constraint if exists ai_usage_log_action_check;
alter table public.ai_usage_log add constraint ai_usage_log_action_check
  check (action in ('analyze', 'generate', 'audit_eeat', 'audit_narrative', 'chat'));

create index if not exists ai_usage_log_user_action_created_idx
  on public.ai_usage_log (user_id, action, created_at desc);
