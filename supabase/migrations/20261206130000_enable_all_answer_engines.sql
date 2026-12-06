-- Answer engines: ChatGPT, Gemini, Perplexity and Claude (global); DeepSeek, Doubao, Kimi and Qwen (China).
-- Qwen replaces Google AI Overview in the engine list. 'google_ai_overview' stays allowed so stored data from that
-- engine remains valid; new setups no longer offer it.
alter table public.llm_configs drop constraint if exists llm_configs_provider_check;
alter table public.llm_configs add constraint llm_configs_provider_check check (provider = any (array[
  'chatgpt','gemini','perplexity','google_ai_overview','claude','deepseek','doubao','kimi','qwen']));

alter table public.llm_secrets drop constraint if exists llm_secrets_provider_check;
alter table public.llm_secrets add constraint llm_secrets_provider_check check (provider = any (array[
  'chatgpt','gemini','perplexity','google_ai_overview','claude','deepseek','doubao','kimi','qwen']));

alter table public.ai_responses drop constraint if exists ai_responses_llm_provider_check;
alter table public.ai_responses add constraint ai_responses_llm_provider_check check (llm_provider = any (array[
  'chatgpt','gemini','perplexity','google_ai_overview','claude','deepseek','doubao','kimi','qwen']));

alter table public.tracking_runs drop constraint if exists tracking_runs_provider_check;
alter table public.tracking_runs add constraint tracking_runs_provider_check check (provider = any (array[
  'chatgpt','gemini','perplexity','google_ai_overview','claude','deepseek','doubao','kimi','qwen','Overall']));
