import { NextRequest, NextResponse } from "next/server";
import { runSummarizeFeedback } from "@/lib/gemini";
import { SummarizeRequest } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as SummarizeRequest;

    if (!body || !Array.isArray(body.transcript) || body.transcript.length === 0) {
      return NextResponse.json(
        { error: "transcript array is required" },
        { status: 400 }
      );
    }

    const result = await runSummarizeFeedback({
      domain: body.domain || "hospital",
      transcript: body.transcript,
      existingSummary: body.existingSummary,
      correctionInstruction: body.correctionInstruction,
    });

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to summarize feedback",
      },
      { status: 500 }
    );
  }
}
