import { extractJson } from "../_shared/json-extract.ts";
import type { EeatDimension, EeatResult } from "./types.ts";

export type NarrativeInput = { company: string; facts: Record<string, unknown> };

function invalid(): never {
  throw new Error("MODEL_JSON_INVALID");
}

function dimension(value: unknown): EeatDimension {
  const raw = value as { score?: unknown; evidence?: unknown } | null;
  const score = Number(raw?.score);
  if (!raw || !Number.isFinite(score)) invalid();
  return { score: Math.round(Math.max(0, Math.min(25, score))), evidence: typeof raw.evidence === "string" ? raw.evidence.trim().slice(0, 300) : "" };
}

export function parseEeat(text: string): EeatResult {
  const data = extractJson(text) as Record<string, unknown> | null;
  return {
    experience: dimension(data?.experience),
    expertise: dimension(data?.expertise),
    authoritativeness: dimension(data?.authoritativeness),
    trustworthiness: dimension(data?.trustworthiness),
  };
}

const NUMBER = /\d+(?:[.,]\d+)*%?/g;

function normaliseNumber(token: string): string {
  const cleaned = token.replace(/%$/, "").replace(/,(?=\d{3}\b)/g, "");
  const value = Number(cleaned.replace(/,/g, "."));
  return Number.isFinite(value) ? String(value) : cleaned;
}

/** Every number written in a piece of text, normalised (thousands separators and % removed). */
export function numbersIn(text: string): Set<string> {
  return new Set((text.match(NUMBER) ?? []).map(normaliseNumber));
}

function addNumber(set: Set<string>, value: number) {
  if (!Number.isFinite(value)) return;
  for (const n of [value, Math.round(value), Math.round(value * 10) / 10, Math.abs(value), Math.round(Math.abs(value))]) set.add(String(n));
}

/**
 * Numbers the report text may use: numeric values in the input (and their rounded forms) plus numbers
 * written in the deterministic findings. Numbers inside other strings (dates, URLs, prompt text) do not count.
 */
export function allowedNumbers(input: NarrativeInput): Set<string> {
  const allowed = new Set<string>();
  const walk = (value: unknown, inFindings: boolean) => {
    if (typeof value === "number") addNumber(allowed, value);
    else if (typeof value === "string") {
      if (inFindings) for (const n of numbersIn(value)) allowed.add(n);
    } else if (Array.isArray(value)) value.forEach((item) => walk(item, inFindings));
    else if (value && typeof value === "object") {
      for (const [key, child] of Object.entries(value)) walk(child, inFindings || key === "findings");
    }
  };
  walk(input.facts, false);
  return allowed;
}

/** Removes sentences that contain a number not in the allowed set. */
export function stripUnknownNumbers(text: string, allowed: Set<string>): string {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const kept = sentences.filter((sentence) => (sentence.match(NUMBER) ?? []).every((n) => allowed.has(normaliseNumber(n))));
  return kept.map((s) => s.trim()).filter(Boolean).join(" ");
}
