import { NextRequest, NextResponse } from "next/server";
import { runConversationTurn } from "@/lib/gemini";
import { ConversationTurnRequest } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as ConversationTurnRequest;

    if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
      return NextResponse.json(
        { error: "messages array is required" },
        { status: 400 }
      );
    }

    const result = await runConversationTurn({
      domain: body.domain || "hospital",
      messages: body.messages,
      followUpCount: Number(body.followUpCount || 0),
      askedFinalCheck: Boolean(body.askedFinalCheck),
    });

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to process conversation turn",
      },
      { status: 500 }
    );
  }
}
