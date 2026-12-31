import "server-only";

/**
 * Server-only client for the AI provider (Google Gemini API). The key is read from
 * AI_API_KEY and never leaves the server (SEC-06). AI is advisory only (BR-08).
 *
 * Settings (see .env.example):
 * - AI_API_KEY: Gemini API key from Google AI Studio.
 * - AI_MODEL: a vision-capable Gemini Flash model ID on the free tier.
 * - AI_ENABLED: "false" turns AI off (kill switch, REQ-AI-07). Moves to app_settings in FF-67.
 */

const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

/** PER-03 and REQ-AI-04: the AI call returns within 20 seconds or the caller falls back. */
export const AI_TIMEOUT_MS = 20_000;

export type AiErrorCode = "disabled" | "not_configured" | "timeout" | "provider_error" | "empty_response";

export class AiError extends Error {
  constructor(
    public readonly code: AiErrorCode,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "AiError";
  }
}

/** A text part or an inline image part (base64), matching the Gemini request format. */
export type AiPart = { text: string } | { inlineData: { mimeType: string; data: string } };

export type AiResult = { text: string; model: string; latencyMs: number };

export function isAiEnabled(): boolean {
  return process.env.AI_ENABLED !== "false";
}

function getConfig(): { apiKey: string; model: string } {
  const apiKey = process.env.AI_API_KEY;
  const model = process.env.AI_MODEL;
  if (!apiKey || !model) {
    throw new AiError("not_configured", "AI_API_KEY and AI_MODEL must be set on the server.");
  }
  return { apiKey, model };
}

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
};

/** Sends one request to the model and returns its text. Throws AiError on any failure. */
export async function generateContent(
  parts: AiPart[],
  options: { timeoutMs?: number } = {},
): Promise<AiResult> {
  if (!isAiEnabled()) throw new AiError("disabled", "AI assist is turned off.");
  const { apiKey, model } = getConfig();
  const started = Date.now();

  let response: Response;
  try {
    response = await fetch(`${GEMINI_BASE_URL}/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({ contents: [{ role: "user", parts }] }),
      signal: AbortSignal.timeout(options.timeoutMs ?? AI_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new AiError("timeout", "The AI provider did not respond in time.");
    }
    throw new AiError("provider_error", "Could not reach the AI provider.");
  }

  if (!response.ok) {
    // The provider's error body is not returned to callers; only the status is.
    throw new AiError("provider_error", `The AI provider returned HTTP ${response.status}.`, response.status);
  }

  let data: GeminiResponse;
  try {
    // The time limit also covers reading the body, so this can time out too.
    data = (await response.json()) as GeminiResponse;
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new AiError("timeout", "The AI provider did not respond in time.");
    }
    throw new AiError("provider_error", "The AI provider returned an unreadable response.");
  }
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
  if (!text) throw new AiError("empty_response", "The AI provider returned no text.");

  return { text, model, latencyMs: Date.now() - started };
}
