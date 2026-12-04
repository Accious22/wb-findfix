import { NextResponse } from "next/server";

/**
 * Server-side AI photo pre-assessment (advisory only). AI_API_KEY is read here and never
 * sent to the browser. AI_ENABLED=false turns the feature off (kill switch).
 * Implemented in Sprint 6. See SRS Section 3.9.
 */
export async function POST() {
  if (process.env.AI_ENABLED === "false") {
    return NextResponse.json({ enabled: false, message: "AI assist is turned off." }, { status: 503 });
  }
  return NextResponse.json({ enabled: true, message: "Not implemented yet." }, { status: 501 });
}
