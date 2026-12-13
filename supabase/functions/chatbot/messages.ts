const MAX_HISTORY = 8;
const MAX_MESSAGE_CHARS = 1500;

/** Keeps the last few turns, trims each, and makes sure the conversation ends with a user message. */
export function cleanMessages(value: unknown): { role: "user" | "assistant"; content: string }[] | null {
  if (!Array.isArray(value)) return null;
  const messages = value
    .filter((m): m is { role: "user" | "assistant"; content: string } => !!m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, MAX_MESSAGE_CHARS) }))
    .filter((m) => m.content)
    .slice(-MAX_HISTORY);
  while (messages.length && messages[0].role !== "user") messages.shift();
  return messages.length && messages[messages.length - 1].role === "user" ? messages : null;
}
