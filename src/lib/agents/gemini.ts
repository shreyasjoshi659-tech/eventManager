import "server-only";
import {
  GoogleGenAI,
  HarmBlockThreshold,
  HarmCategory,
} from "@google/genai";
import { z } from "zod";
import { DEFAULT_GEMINI_MODEL, GEMINI_TIMEOUT_MS } from "@/lib/config";
import { AgentError } from "@/lib/errors";
import { containsUnsafeMarkup } from "@/lib/utils/prompt";

let singletonClient: GoogleGenAI | null = null;

/** Returns whether the server should use deterministic mock mode. */
export function isMockMode(): boolean {
  if (process.env.MOCK_AGENTS === "1") return true;
  const key = process.env.GEMINI_API_KEY;
  return !key || key.trim() === "";
}

/** Returns the configured Flash model ID. */
export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

/** Returns or lazily initializes the singleton GoogleGenAI client. */
export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AgentError("GEMINI_API_KEY is not configured.", false);
  }
  if (!singletonClient) {
    singletonClient = new GoogleGenAI({ apiKey });
  }
  return singletonClient;
}

function extractJson(raw: string): string {
  const trimmed = raw.trim();
  const startFence = trimmed.indexOf("```");
  const endFence = trimmed.lastIndexOf("```");
  if (startFence !== -1 && endFence > startFence) {
    const inner = trimmed.slice(startFence + 3, endFence);
    return inner.replace(/^json\s*/i, "").trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

const SAFETY_SETTINGS = [
  {
    category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
    threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
  },
];

async function executeGeminiAttempt<T>(opts: {
  ai: GoogleGenAI;
  model: string;
  systemPrompt: string;
  contents: string;
  temperature: number;
  maxOutputTokens: number;
  schema: z.ZodType<T>;
  timeoutMs: number;
}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs);
  try {
    const response = await opts.ai.models.generateContent({
      model: opts.model,
      contents: opts.contents,
      config: {
        systemInstruction: opts.systemPrompt,
        temperature: opts.temperature,
        maxOutputTokens: opts.maxOutputTokens,
        responseMimeType: "application/json",
        abortSignal: controller.signal,
        safetySettings: SAFETY_SETTINGS,
      },
    });
    const text = response.text ?? "";
    if (containsUnsafeMarkup(text)) {
      throw new AgentError("Model output failed safety moderation check.", true);
    }
    return opts.schema.parse(JSON.parse(extractJson(text)));
  } finally {
    clearTimeout(timer);
  }
}

/** Calls Gemini in strict JSON mode with explicit safety filters, token caps, and 1 retry. */
export async function callGeminiJson<T>({
  systemPrompt,
  userPrompt,
  temperature,
  maxOutputTokens,
  schema,
  timeoutMs = GEMINI_TIMEOUT_MS,
}: {
  systemPrompt: string;
  userPrompt: string;
  temperature: number;
  maxOutputTokens: number;
  schema: z.ZodType<T>;
  timeoutMs?: number;
}): Promise<T> {
  const ai = getGeminiClient();
  const model = getGeminiModel();
  let lastError = "";

  for (let attempt = 0; attempt < 2; attempt++) {
    const contents =
      attempt === 0
        ? userPrompt
        : `${userPrompt}\n\nPREVIOUS OUTPUT FAILED:\n${lastError}\nFix the JSON and return JSON only.`;
    try {
      return await executeGeminiAttempt({
        ai,
        model,
        systemPrompt,
        contents,
        temperature,
        maxOutputTokens,
        schema,
        timeoutMs,
      });
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      if (attempt === 1) {
        throw new AgentError(`Gemini JSON validation failed after retry: ${lastError}`, true);
      }
    }
  }
  throw new AgentError("Unexpected Gemini retry exit", true);
}
