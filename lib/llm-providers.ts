// AI answer engines and their selectable models. llm-key-management validates against the same list.
export const providers = [["chatgpt", "ChatGPT"], ["gemini", "Gemini"], ["perplexity", "Perplexity"], ["google_ai_overview", "Google AI Overview"], ["claude", "Claude"]] as const;
export const modelOptions: Record<string, { value: string; label: string }[]> = {
  chatgpt: [{ value: "gpt-6-luna", label: "GPT-6 Luna" }, { value: "gpt-4o-mini", label: "GPT-4o mini (legacy)" }],
  gemini: [{ value: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite" }, { value: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash-Lite (legacy)" }],
  perplexity: [{ value: "sonar", label: "Sonar" }, { value: "sonar-pro", label: "Sonar Pro" }],
  google_ai_overview: [{ value: "dataforseo", label: "DataForSEO SERP API" }, { value: "serpapi", label: "SerpApi" }],
  claude: [{ value: "claude-haiku-5-5", label: "Claude Haiku 5.5" }],
};
export const defaultModels: Record<string, string> = { chatgpt: "gpt-6-luna", gemini: "gemini-3.5-flash-lite", perplexity: "sonar", google_ai_overview: "dataforseo", claude: "claude-haiku-5-5" };
