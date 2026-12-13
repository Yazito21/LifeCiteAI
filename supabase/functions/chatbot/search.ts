// Keyword search over the knowledge file. English is split into words; Chinese into overlapping
// two-character pieces (no word list needed). Scores follow the BM25 formula, with matches in the
// title counted double.

export type Chunk = {
  id: string;
  source: "guide" | "metric" | "ui" | "error" | "navigation";
  lang: "en" | "zh" | "both";
  title: string;
  url?: string;
  text: string;
};

export type Hit = { chunk: Chunk; score: number };

const STOP = new Set(["the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "is", "are", "was", "were", "it", "this", "that", "with", "as", "at", "by", "be", "do", "does", "how", "what", "why", "when", "where", "which", "who", "can", "i", "my", "me", "you", "your", "we", "our", "so", "if", "from", "than", "then", "there", "here"]);
const CJK = /[㐀-鿿]/;

export function tokenize(text: string): string[] {
  const tokens: string[] = [];
  const lower = text.toLowerCase();
  for (const word of lower.match(/[a-z0-9_]+/g) ?? []) {
    if (word.length < 2 || STOP.has(word)) continue;
    tokens.push(word);
    // Light stemming so "mentions" finds "mention" and "calculated" finds "calculate".
    if (word.length > 4 && word.endsWith("s") && !word.endsWith("ss")) tokens.push(word.slice(0, -1));
    else if (word.length > 5 && word.endsWith("ed")) tokens.push(word.slice(0, -2), word.slice(0, -1));
    else if (word.length > 5 && word.endsWith("ing")) tokens.push(word.slice(0, -3));
  }
  for (const run of lower.match(/[㐀-鿿]+/g) ?? []) {
    if (run.length === 1) { tokens.push(run); continue; }
    for (let i = 0; i < run.length - 1; i++) tokens.push(run.slice(i, i + 2));
  }
  return tokens;
}

export function createIndex(chunks: Chunk[]) {
  const docs = chunks.map((chunk) => {
    const counts = new Map<string, number>();
    for (const token of tokenize(chunk.text)) counts.set(token, (counts.get(token) ?? 0) + 1);
    for (const token of tokenize(chunk.title)) counts.set(token, (counts.get(token) ?? 0) + 2);
    let length = 0;
    for (const n of counts.values()) length += n;
    return { chunk, counts, length };
  });
  const average = docs.reduce((sum, d) => sum + d.length, 0) / Math.max(1, docs.length);
  const frequency = new Map<string, number>();
  for (const doc of docs) for (const token of doc.counts.keys()) frequency.set(token, (frequency.get(token) ?? 0) + 1);

  return function search(query: string, limit = 5, options: { language?: "en" | "zh" } = {}): Hit[] {
    const terms = [...new Set(tokenize(query))];
    if (!terms.length) return [];
    const k1 = 1.4;
    const b = 0.75;
    const wantsChinese = CJK.test(query);
    const hits: Hit[] = [];
    for (const doc of docs) {
      let score = 0;
      for (const term of terms) {
        const tf = doc.counts.get(term);
        if (!tf) continue;
        const df = frequency.get(term) ?? 1;
        const idf = Math.log(1 + (docs.length - df + 0.5) / (df + 0.5));
        score += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * doc.length) / average)));
      }
      if (score <= 0) continue;
      // Prefer text in the language of the question; the other language still ranks when it is the only match.
      const language = options.language ?? (wantsChinese ? "zh" : "en");
      if (doc.chunk.lang === language || doc.chunk.lang === "both") score *= 1.25;
      hits.push({ chunk: doc.chunk, score });
    }
    return hits.sort((a, b) => b.score - a.score).slice(0, limit);
  };
}
