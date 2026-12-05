import { connection, NextResponse } from "next/server";
import { AiError, generateContent } from "@/lib/ai";

/**
 * FF-07: one test call to the AI provider from a server route.
 * GET /api/ai/test sends a short text prompt and reports whether the provider answered.
 * Disabled on the production deployment so the public site cannot spend the AI quota.
 */

// Allows the 20-second AI timeout on Vercel, plus a small margin.
export const maxDuration = 30;

const STATUS_BY_CODE: Record<AiError["code"], number> = {
  disabled: 503,
  not_configured: 500,
  timeout: 504,
  provider_error: 502,
  empty_response: 502,
};

export async function GET() {
  // Cache Components is on: without this, the build could prerender the route and serve a
  // stored result. connection() makes it run on every request.
  await connection();

  if (process.env.VERCEL_ENV === "production") {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  try {
    const result = await generateContent([{ text: "Reply with the single word OK." }]);
    return NextResponse.json({
      ok: true,
      model: result.model,
      latencyMs: result.latencyMs,
      reply: result.text.slice(0, 100),
    });
  } catch (error) {
    if (error instanceof AiError) {
      return NextResponse.json(
        { ok: false, error: error.code, message: error.message },
        { status: STATUS_BY_CODE[error.code] },
      );
    }
    return NextResponse.json({ ok: false, error: "unknown", message: "Unexpected error." }, { status: 500 });
  }
}
