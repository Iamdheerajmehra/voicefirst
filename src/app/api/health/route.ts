import { NextResponse } from "next/server";
import { hasGeminiKeyConfigured } from "@/lib/gemini";

export async function GET() {
  const geminiConfigured = hasGeminiKeyConfigured();
  return NextResponse.json({
    ok: true,
    service: "voicefirst",
    geminiConfigured,
    mode: geminiConfigured ? "gemini" : "fallback",
    timestamp: new Date().toISOString(),
  });
}
