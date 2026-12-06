// AI answer engines and their selectable models. llm-key-management validates against the same list.
// Global engines first, then the engines used in China. Tracking runs one engine at a time.
export const providers = [["chatgpt", "ChatGPT"], ["gemini", "Gemini"], ["perplexity", "Perplexity"], ["claude", "Claude"], ["deepseek", "DeepSeek"], ["doubao", "Doubao"], ["kimi", "Kimi"], ["qwen", "Qwen"]] as const;
export const globalProviderIds = ["chatgpt", "gemini", "perplexity", "claude"];
export const chinaProviderIds = ["deepseek", "doubao", "kimi", "qwen"];
export const modelOptions: Record<string, { value: string; label: string }[]> = {
  chatgpt: [{ value: "gpt-6-luna", label: "GPT-6 Luna" }, { value: "gpt-4o-mini", label: "GPT-4o mini (legacy)" }],
  gemini: [{ value: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite" }, { value: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash-Lite (legacy)" }],
  perplexity: [{ value: "sonar", label: "Sonar" }, { value: "sonar-pro", label: "Sonar Pro" }],
  claude: [{ value: "claude-haiku-5-5", label: "Claude Haiku 5.5" }],
  deepseek: [{ value: "deepseek-flash", label: "DeepSeek Flash" }, { value: "deepseek-v4-pro", label: "DeepSeek V4 Pro" }],
  doubao: [{ value: "doubao-seed-2-1-pro", label: "Doubao Seed 2.1 Pro" }, { value: "doubao-seed-1-6-251015", label: "Doubao Seed 1.6" }],
  kimi: [{ value: "kimi-k2.6", label: "Kimi K2.6" }],
  qwen: [{ value: "qwen3.7-max", label: "Qwen 3.7 Max" }, { value: "qwen3-max", label: "Qwen 3 Max" }],
};
export const defaultModels: Record<string, string> = { chatgpt: "gpt-6-luna", gemini: "gemini-3.5-flash-lite", perplexity: "sonar", claude: "claude-haiku-5-5", deepseek: "deepseek-flash", doubao: "doubao-seed-2-1-pro", kimi: "kimi-k2.6", qwen: "qwen3.7-max" };
