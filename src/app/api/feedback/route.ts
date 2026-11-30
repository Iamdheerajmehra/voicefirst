import { NextRequest, NextResponse } from "next/server";
import {
  clearDemoSeedFeedback,
  getAllFeedback,
  restoreDemoSeedFeedback,
  saveFeedback,
} from "@/lib/storage";
import { SavedFeedback } from "@/lib/types";

export async function GET() {
  try {
    const items = await getAllFeedback();
    return NextResponse.json({ items });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to load feedback",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<SavedFeedback>;

    if (!body || !body.consentGiven) {
      return NextResponse.json(
        { error: "Explicit user consent is required before saving feedback." },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.transcript) || body.transcript.length === 0) {
      return NextResponse.json(
        { error: "Feedback transcript cannot be empty." },
        { status: 400 }
      );
    }

    const entry: SavedFeedback = {
      id: `vf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      domain: body.domain || "hospital",
      overallSentiment: body.overallSentiment || "neutral",
      positiveAspects: Array.isArray(body.positiveAspects)
        ? body.positiveAspects
        : [],
      issuesOrComplaints: Array.isArray(body.issuesOrComplaints)
        ? body.issuesOrComplaints
        : [],
      categories: {
        waitingTime: body.categories?.waitingTime || null,
        doctorExperience: body.categories?.doctorExperience || null,
        receptionAndAdmin: body.categories?.receptionAndAdmin || null,
        nursingStaff: body.categories?.nursingStaff || null,
        cleanliness: body.categories?.cleanliness || null,
        facilities: body.categories?.facilities || null,
      },
      overallPatientExperience:
        body.overallPatientExperience || "Patient feedback captured.",
      actionableSummary:
        body.actionableSummary || "Review feedback transcript.",
      detectedLanguages:
        Array.isArray(body.detectedLanguages) &&
        body.detectedLanguages.length > 0
          ? body.detectedLanguages
          : ["English"],
      transcript: body.transcript,
      aiMode: body.aiMode === "gemini" ? "gemini" : "fallback",
      fallbackReason: body.fallbackReason,
      isDemoSeed: false,
      consentGiven: true,
      createdAt: new Date().toISOString(),
    };

    const saved = await saveFeedback(entry);
    return NextResponse.json({ item: saved }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to save feedback",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as { action?: string };
    if (body?.action === "clear_demo") {
      const items = await clearDemoSeedFeedback();
      return NextResponse.json({ items });
    }
    if (body?.action === "restore_demo") {
      const items = await restoreDemoSeedFeedback();
      return NextResponse.json({ items });
    }
    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to update demo records",
      },
      { status: 500 }
    );
  }
}
