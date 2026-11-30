import { ACTIVE_DOMAIN, DOMAIN_CONFIGS } from "./domains";
import { generateFallbackSummary, generateFallbackTurn } from "./fallbackEngine";
import {
  ConversationTurnRequest,
  ConversationTurnResponse,
  DomainId,
  StructuredFeedbackSummary,
  SummarizeRequest,
  SummarizeResponse,
} from "./types";

const DEFAULT_MODEL = "gemini-3-flash-preview";
const BACKUP_MODELS = [
  "gemini-3.1-flash-lite-preview",
  "gemini-flash-latest",
];

function getGeminiConfig() {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  return { apiKey, model };
}

export function hasGeminiKeyConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

async function callSingleModelJson<T>(
  apiKey: string,
  model: string,
  systemInstruction: string,
  userPrompt: string
): Promise<T> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14000);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstruction }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.35,
          responseMimeType: "application/json",
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(`Gemini API HTTP ${response.status}: ${errText.slice(0, 180)}`);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText || typeof rawText !== "string") {
      throw new Error("Empty Gemini response payload");
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();

    return JSON.parse(cleaned) as T;
  } finally {
    clearTimeout(timeout);
  }
}

async function callGeminiJson<T>(
  systemInstruction: string,
  userPrompt: string
): Promise<T> {
  const { apiKey, model } = getGeminiConfig();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const candidates = Array.from(new Set([model, ...BACKUP_MODELS]));
  let lastError: unknown;

  for (const candidateModel of candidates) {
    try {
      return await callSingleModelJson<T>(
        apiKey,
        candidateModel,
        systemInstruction,
        userPrompt
      );
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("All Gemini model attempts failed");
}

export async function runConversationTurn(
  req: ConversationTurnRequest
): Promise<ConversationTurnResponse> {
  if (!hasGeminiKeyConfigured()) {
    return generateFallbackTurn(
      req,
      "GEMINI_API_KEY is not set — running deterministic fallback mode."
    );
  }

  const domain = DOMAIN_CONFIGS[(req.domain as DomainId) || "hospital"] || ACTIVE_DOMAIN;

  const systemInstruction = `You are VoiceFirst, a warm, empathetic conversational feedback assistant for ${domain.name}.
Rules:
1. Users may speak in English, Hindi, Hinglish (Romanized Hindi+English), or other Indian languages, and may switch languages mid-conversation.
2. Understand what they already told you. NEVER repeat a question or ask about things they already answered clearly.
3. Ask ONE concise, natural, human-sounding follow-up question (1-2 sentences max) tailored to what they said. Mirror or warmly acknowledge their tone/language naturally without being robotic.
4. Keep follow-ups to a maximum of 2 to 3 turns total. Current followUpCount=${req.followUpCount}.
5. When followUpCount >= 2 or the user has covered the key points, ask whether they want to add anything else ("shouldOfferFinalCheck": true).
6. If askedFinalCheck is true and the user says nothing else (e.g., "no", "nahi", "bas itna hi", "that's all"), OR if followUpCount >= 3, set "readyToSummarize": true and write a brief warm closing line before showing the summary.
7. Never ask for patient names, phone numbers, medical record numbers, or clinical diagnoses.
8. Return ONLY valid JSON matching:
{
  "reply": string,
  "detectedLanguage": string,
  "shouldOfferFinalCheck": boolean,
  "readyToSummarize": boolean
}`;

  const historyText = req.messages
    .map((m) => `${m.role === "assistant" ? "Assistant" : "User"}: ${m.content}`)
    .join("\n");

  const userPrompt = `Conversation so far:\n${historyText}\n\nfollowUpCount: ${req.followUpCount}\naskedFinalCheck: ${req.askedFinalCheck}\n\nRespond with the next JSON turn.`;

  try {
    const result = await callGeminiJson<{
      reply: string;
      detectedLanguage: string;
      shouldOfferFinalCheck: boolean;
      readyToSummarize: boolean;
    }>(systemInstruction, userPrompt);

    if (!result.reply) {
      throw new Error("Missing reply field from Gemini");
    }

    return {
      reply: result.reply,
      detectedLanguage: result.detectedLanguage || "English",
      shouldOfferFinalCheck: Boolean(result.shouldOfferFinalCheck),
      readyToSummarize: Boolean(result.readyToSummarize),
      aiMode: "gemini",
    };
  } catch (error) {
    const reason =
      error instanceof Error ? error.message : "Gemini request failed";
    return generateFallbackTurn(
      req,
      `Gemini unavailable (${reason}) — using fallback conversation.`
    );
  }
}

export async function runSummarizeFeedback(
  req: SummarizeRequest
): Promise<SummarizeResponse> {
  if (!hasGeminiKeyConfigured()) {
    return {
      summary: generateFallbackSummary(
        req.transcript,
        req.existingSummary,
        req.correctionInstruction
      ),
      aiMode: "fallback",
      fallbackReason:
        "GEMINI_API_KEY is not set — summary generated via deterministic fallback.",
    };
  }

  const domain = DOMAIN_CONFIGS[(req.domain as DomainId) || "hospital"] || ACTIVE_DOMAIN;

  const systemInstruction = `You extract structured service feedback from a patient conversation for ${domain.name}.
Rules:
1. Only populate category fields that were actually discussed in the conversation or correction. Set unmentioned category fields to null. Do NOT invent details.
2. Write clear, concise English summaries even if the conversation was in Hindi or Hinglish.
3. If an existingSummary and correctionInstruction are provided, apply the user's correction accurately to update the summary.
4. Do not include personal names or medical identifiers.
5. Return ONLY valid JSON matching this exact schema:
{
  "overallSentiment": "positive" | "mixed" | "neutral" | "negative",
  "positiveAspects": string[],
  "issuesOrComplaints": string[],
  "categories": {
    "waitingTime": string | null,
    "doctorExperience": string | null,
    "receptionAndAdmin": string | null,
    "nursingStaff": string | null,
    "cleanliness": string | null,
    "facilities": string | null
  },
  "overallPatientExperience": string,
  "actionableSummary": string,
  "detectedLanguages": string[]
}`;

  const transcriptText = req.transcript
    .map((m) => `${m.role === "assistant" ? "Assistant" : "User"}: ${m.content}`)
    .join("\n");

  const correctionBlock = req.correctionInstruction
    ? `\n\nExisting summary:\n${JSON.stringify(
        req.existingSummary,
        null,
        2
      )}\n\nUser correction to apply:\n"${req.correctionInstruction}"`
    : "";

  const userPrompt = `Transcript:\n${transcriptText}${correctionBlock}\n\nGenerate the structured JSON summary.`;

  try {
    const summary = await callGeminiJson<StructuredFeedbackSummary>(
      systemInstruction,
      userPrompt
    );

    const normalized: StructuredFeedbackSummary = {
      overallSentiment: ["positive", "mixed", "neutral", "negative"].includes(
        summary.overallSentiment
      )
        ? summary.overallSentiment
        : "neutral",
      positiveAspects: Array.isArray(summary.positiveAspects)
        ? summary.positiveAspects
        : [],
      issuesOrComplaints: Array.isArray(summary.issuesOrComplaints)
        ? summary.issuesOrComplaints
        : [],
      categories: {
        waitingTime: summary.categories?.waitingTime || null,
        doctorExperience: summary.categories?.doctorExperience || null,
        receptionAndAdmin: summary.categories?.receptionAndAdmin || null,
        nursingStaff: summary.categories?.nursingStaff || null,
        cleanliness: summary.categories?.cleanliness || null,
        facilities: summary.categories?.facilities || null,
      },
      overallPatientExperience:
        summary.overallPatientExperience || "Feedback recorded.",
      actionableSummary:
        summary.actionableSummary || "Review patient transcript for follow-up.",
      detectedLanguages:
        Array.isArray(summary.detectedLanguages) &&
        summary.detectedLanguages.length > 0
          ? summary.detectedLanguages
          : ["English"],
    };

    return {
      summary: normalized,
      aiMode: "gemini",
    };
  } catch (error) {
    const reason =
      error instanceof Error ? error.message : "Gemini summarization failed";
    return {
      summary: generateFallbackSummary(
        req.transcript,
        req.existingSummary,
        req.correctionInstruction
      ),
      aiMode: "fallback",
      fallbackReason: `Gemini unavailable (${reason}) — summary generated via fallback.`,
    };
  }
}
