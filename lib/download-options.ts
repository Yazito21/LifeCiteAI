// The choices on the Reports page's Data Downloads section. Kept apart from the builders so the page loads quickly.
export const DOWNLOAD_ENGINES = [
  { id: "chatgpt", label: "ChatGPT" }, { id: "gemini", label: "Gemini" }, { id: "perplexity", label: "Perplexity" }, { id: "claude", label: "Claude" },
  { id: "deepseek", label: "DeepSeek" }, { id: "doubao", label: "Doubao" }, { id: "kimi", label: "Kimi" }, { id: "qwen", label: "Qwen" },
];
export const DOWNLOAD_FILES = [
  { id: "dashboard", label: "Dashboard", description: "Rank cards, daily trends and top cited pages. Rank cards follow the selected engines." },
  { id: "analytics", label: "Analytics", description: "Mean visibility, share of voice and average position by day." },
  { id: "citations", label: "Citations", description: "The company's cited pages and all cited pages." },
  { id: "leaderboards", label: "Leaderboards", description: "The overall table plus one table for each selected category." },
] as const;
export type DownloadFileId = (typeof DOWNLOAD_FILES)[number]["id"];

