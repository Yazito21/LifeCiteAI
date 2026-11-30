-- Configurable per-project AI model selections.
ALTER TABLE public.llm_configs ADD COLUMN IF NOT EXISTS model_id text;
UPDATE public.llm_configs SET model_id = CASE provider
  WHEN 'chatgpt' THEN 'gpt-6-luna'
  WHEN 'gemini' THEN 'gemini-3.5-flash-lite'
  WHEN 'perplexity' THEN 'sonar'
  WHEN 'google_ai_overview' THEN 'dataforseo'
  WHEN 'claude' THEN 'claude-haiku-5-5'
  ELSE model_id END WHERE model_id IS NULL;
