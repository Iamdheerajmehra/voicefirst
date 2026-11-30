import {
  ConversationMessage,
  ConversationTurnRequest,
  ConversationTurnResponse,
  FeedbackCategories,
  SentimentLevel,
  StructuredFeedbackSummary,
} from "./types";

const HINGLISH_MARKERS = [
  "achhe",
  "acche",
  "achha",
  "accha",
  "lekin",
  "nahi",
  "nahin",
  "pada",
  "padi",
  "bahut",
  "bohot",
  "haan",
  "ha",
  "kisi",
  "karna",
  "kiya",
  "tha",
  "thi",
  "the",
  "par",
  "aur",
  "mujhe",
  "mera",
  "meri",
  "mere",
  "kuch",
  "zyada",
  "jyada",
  "thoda",
  "samajh",
  "mila",
  "mili",
  "itna",
  "bas",
  "saaf",
  "ganda",
  "gandi",
  "kaam",
  "kharaab",
  "kharab",
  "bhi",
  "toh",
  "waqt",
  "der",
  "jaldi",
  "bilkul",
  "theek",
  "thik",
  "bhai",
  "ji",
  "hospital",
];

const DONE_PHRASES = [
  "no",
  "nope",
  "nothing",
  "nothing else",
  "that's all",
  "thats all",
  "all good",
  "nahi",
  "nahin",
  "kuch nahi",
  "bas",
  "bas itna hi",
  "itna hi",
  "done",
  "finish",
  "no thanks",
  "na",
];

export function detectLanguageHeuristic(text: string): string {
  if (/[\u0900-\u097F]/.test(text)) {
    return /[a-zA-Z]{3,}/.test(text) ? "Hindi + English" : "Hindi";
  }
  const tokens = text.toLowerCase().split(/\W+/).filter(Boolean);
  const hinglishHits = tokens.filter((t) => HINGLISH_MARKERS.includes(t)).length;
  if (hinglishHits >= 2 || (tokens.length <= 6 && hinglishHits >= 1)) {
    return "Hinglish";
  }
  return "English";
}

function isUserDone(text: string): boolean {
  const normalized = text
    .toLowerCase()
    .replace(/[^\w\s']/g, "")
    .trim();
  if (!normalized) return false;
  return DONE_PHRASES.some(
    (phrase) =>
      normalized === phrase ||
      normalized.startsWith(`${phrase} `) ||
      normalized.endsWith(` ${phrase}`)
  );
}

interface SignalAnalysis {
  mentionsDoctor: boolean;
  doctorPositive: boolean;
  doctorNegative: boolean;
  mentionsWaiting: boolean;
  waitDuration: string | null;
  mentionsReception: boolean;
  receptionPositive: boolean;
  receptionNegative: boolean;
  mentionsNursing: boolean;
  nursingPositive: boolean;
  nursingNegative: boolean;
  mentionsCleanliness: boolean;
  cleanPositive: boolean;
  cleanNegative: boolean;
  mentionsFacilities: boolean;
  facilitiesNegative: boolean;
  facilitiesPositive: boolean;
  overallPositiveHits: number;
  overallNegativeHits: number;
}

function analyzeTextSignals(allUserText: string): SignalAnalysis {
  const lower = allUserText.toLowerCase();

  const waitMatch = lower.match(
    /(\d+\s*(?:minutes|minute|mins|min|hours|hour|hrs|hr|ghante|ghanta))/i
  );

  const mentionsDoctor = /\b(doctor|dr\.?|physician|specialist|consultation|checkup|treatment)\b/.test(lower);
  const doctorPositive =
    mentionsDoctor &&
    /\b(achhe|acche|achha|good|great|kind|polite|helpful|attentive|experienced|caring|nice|best|well)\b/.test(
      lower
    );
  const doctorNegative =
    mentionsDoctor &&
    /\b(rude|rushed|didn't listen|did not listen|careless|bad|unhelpful|ignored|kharab)\b/.test(
      lower
    );

  const mentionsWaiting =
    Boolean(waitMatch) ||
    /\b(wait|waiting|waited|delay|delayed|late|line|queue|token|der|slow)\b/.test(
      lower
    );

  const mentionsReception =
    /\b(reception|front desk|desk|counter|registration|billing|admin|staff|guide|guidance|token)\b/.test(
      lower
    );
  const receptionNegative =
    mentionsReception &&
    /\b(nahi|no|not|rude|slow|confused|confusing|proper guide|unhelpful|understaffed|delay|issue|problem|bura)\b/.test(
      lower
    );
  const receptionPositive =
    mentionsReception &&
    !receptionNegative &&
    /\b(fast|quick|smooth|polite|helpful|good|great|achha|achhe)\b/.test(lower);

  const mentionsNursing = /\b(nurse|nurses|nursing|sister|ward boy|attendant)\b/.test(lower);
  const nursingNegative =
    mentionsNursing && /\b(rude|slow|ignored|rough|bad|nahi|unhelpful)\b/.test(lower);
  const nursingPositive =
    mentionsNursing &&
    !nursingNegative &&
    /\b(kind|caring|gentle|helpful|attentive|good|great|sweet|achhe|achhi)\b/.test(
      lower
    );

  const mentionsCleanliness =
    /\b(clean|cleanliness|hygiene|dirty|unclean|washroom|toilet|bathroom|saaf|ganda|gandi|spotless|dust|smell)\b/.test(
      lower
    );
  const cleanNegative =
    mentionsCleanliness &&
    /\b(dirty|unclean|saaf nahi|ganda|gandi|smell|mess|bad|not clean|unhygienic)\b/.test(
      lower
    );
  const cleanPositive =
    mentionsCleanliness &&
    !cleanNegative &&
    /\b(clean|spotless|hygienic|saaf|neat|well maintained)\b/.test(lower);

  const mentionsFacilities =
    /\b(ac|air condition|fan|chair|seating|parking|water|lift|elevator|room|bed|pharmacy|lab|wifi|canteen|facility|facilities)\b/.test(
      lower
    );
  const facilitiesNegative =
    mentionsFacilities &&
    /\b(not working|broken|kaam nahi|kharab|hot|warm|no water|crowded|less|poor|bad)\b/.test(
      lower
    );
  const facilitiesPositive =
    mentionsFacilities &&
    !facilitiesNegative &&
    /\b(good|comfortable|fast|available|working|achhi|achha)\b/.test(lower);

  const posMatches =
    lower.match(
      /\b(achhe|acche|achha|achhi|good|great|smooth|kind|caring|helpful|polite|clean|spotless|fast|happy|satisfied|wonderful|nice|best)\b/g
    ) || [];
  const negMatches =
    lower.match(
      /\b(wait|waiting|delay|late|slow|rude|dirty|unclean|nahi|not working|kharab|problem|issue|frustrating|bad|poor|long|unhelpful|confusing)\b/g
    ) || [];

  return {
    mentionsDoctor,
    doctorPositive,
    doctorNegative,
    mentionsWaiting,
    waitDuration: waitMatch ? waitMatch[1] : null,
    mentionsReception,
    receptionPositive,
    receptionNegative,
    mentionsNursing,
    nursingPositive,
    nursingNegative,
    mentionsCleanliness,
    cleanPositive,
    cleanNegative,
    mentionsFacilities,
    facilitiesNegative,
    facilitiesPositive,
    overallPositiveHits: posMatches.length,
    overallNegativeHits: negMatches.length,
  };
}

export function generateFallbackTurn(
  req: ConversationTurnRequest,
  fallbackReason: string
): ConversationTurnResponse {
  const userMessages = req.messages.filter((m) => m.role === "user");
  const lastUser = userMessages[userMessages.length - 1]?.content || "";
  const combinedUser = userMessages.map((m) => m.content).join(" ");
  const detectedLanguage = detectLanguageHeuristic(lastUser);
  const signals = analyzeTextSignals(combinedUser);
  const lastSignals = analyzeTextSignals(lastUser);

  if (req.askedFinalCheck || (req.followUpCount >= 1 && isUserDone(lastUser))) {
    return {
      reply:
        "Thank you for sharing everything. Let me put together a clear summary of your feedback so you can review and confirm it.",
      detectedLanguage,
      shouldOfferFinalCheck: false,
      readyToSummarize: true,
      aiMode: "fallback",
      fallbackReason,
    };
  }

  // Turn 1 follow-up: Tailor directly to what user just shared
  if (req.followUpCount === 0) {
    if (lastSignals.doctorPositive && lastSignals.mentionsWaiting && lastSignals.receptionNegative) {
      return {
        reply:
          "I'm glad you were happy with the doctor. Sorry about the wait and the reception experience. Was the waiting time the biggest issue, or was there anything else?",
        detectedLanguage,
        shouldOfferFinalCheck: false,
        readyToSummarize: false,
        aiMode: "fallback",
        fallbackReason,
      };
    }

    if (lastSignals.mentionsWaiting && lastSignals.mentionsReception) {
      return {
        reply:
          "Thank you for sharing that. Was the main delay at registration/reception, or waiting outside the consultation room?",
        detectedLanguage,
        shouldOfferFinalCheck: false,
        readyToSummarize: false,
        aiMode: "fallback",
        fallbackReason,
      };
    }

    if (lastSignals.mentionsWaiting) {
      return {
        reply:
          "Sorry to hear about the waiting time. Did the staff keep you updated during the wait, and how was your experience once you met the doctor?",
        detectedLanguage,
        shouldOfferFinalCheck: false,
        readyToSummarize: false,
        aiMode: "fallback",
        fallbackReason,
      };
    }

    if (lastSignals.cleanNegative || lastSignals.facilitiesNegative) {
      return {
        reply:
          "Thank you for flagging that — cleanliness and comfort matter a lot. Could you share which area or facility needed attention, and how the medical staff treated you?",
        detectedLanguage,
        shouldOfferFinalCheck: false,
        readyToSummarize: false,
        aiMode: "fallback",
        fallbackReason,
      };
    }

    if (lastSignals.doctorPositive || lastSignals.nursingPositive || lastSignals.overallPositiveHits > lastSignals.overallNegativeHits) {
      return {
        reply:
          "That's lovely to hear! Was there anything at all — like waiting time, reception, or facilities — that could have been smoother?",
        detectedLanguage,
        shouldOfferFinalCheck: true,
        readyToSummarize: false,
        aiMode: "fallback",
        fallbackReason,
      };
    }

    return {
      reply:
        "Thank you for telling me about your visit. Which part of the hospital experience stood out most for you — the doctor, nursing care, waiting time, or reception?",
      detectedLanguage,
      shouldOfferFinalCheck: false,
      readyToSummarize: false,
      aiMode: "fallback",
      fallbackReason,
    };
  }

  // Turn 2 follow-up: Ask one remaining relevant detail or move to final check
  if (req.followUpCount === 1) {
    const missingCleanOrNurse =
      !signals.mentionsCleanliness && !signals.mentionsNursing && !isUserDone(lastUser);

    if (missingCleanOrNurse && signals.overallNegativeHits > 0) {
      return {
        reply:
          "Got it, that helps clarify what went wrong. Before I summarize, would you like to add anything else about the staff, cleanliness, or overall visit?",
        detectedLanguage,
        shouldOfferFinalCheck: true,
        readyToSummarize: false,
        aiMode: "fallback",
        fallbackReason,
      };
    }

    return {
      reply:
        "Got it, thank you! Would you like to add anything else before I prepare your feedback summary?",
      detectedLanguage,
      shouldOfferFinalCheck: true,
      readyToSummarize: false,
      aiMode: "fallback",
      fallbackReason,
    };
  }

  // Turn 3+: Wrap up cleanly (max 2-3 follow-up turns)
  if (req.followUpCount === 2 && !req.askedFinalCheck) {
    return {
      reply:
        "Thank you for those details. Is there anything else you'd like to add before I show you the summary?",
      detectedLanguage,
      shouldOfferFinalCheck: true,
      readyToSummarize: false,
      aiMode: "fallback",
      fallbackReason,
    };
  }

  return {
    reply:
      "Thank you for sharing your experience. I've put together your summary below for review.",
    detectedLanguage,
    shouldOfferFinalCheck: false,
    readyToSummarize: true,
    aiMode: "fallback",
    fallbackReason,
  };
}

export function generateFallbackSummary(
  transcript: ConversationMessage[],
  existingSummary?: StructuredFeedbackSummary,
  correctionInstruction?: string
): StructuredFeedbackSummary {
  const userMessages = transcript.filter((m) => m.role === "user");
  const combinedText = [
    ...userMessages.map((m) => m.content),
    correctionInstruction || "",
  ]
    .filter(Boolean)
    .join(" ");

  const signals = analyzeTextSignals(combinedText);
  const languages = Array.from(
    new Set(
      userMessages.map((m) => m.detectedLanguage || detectLanguageHeuristic(m.content))
    )
  );

  const positiveAspects: string[] = [];
  const issuesOrComplaints: string[] = [];
  const categories: FeedbackCategories = {
    waitingTime: null,
    doctorExperience: null,
    receptionAndAdmin: null,
    nursingStaff: null,
    cleanliness: null,
    facilities: null,
  };

  if (signals.doctorPositive) {
    positiveAspects.push("Doctor was attentive and supportive during the consultation");
    categories.doctorExperience = "Positive consultation experience with the doctor";
  } else if (signals.doctorNegative) {
    issuesOrComplaints.push("Consultation with doctor felt rushed or unhelpful");
    categories.doctorExperience = "Patient felt doctor interaction needed improvement";
  } else if (signals.mentionsDoctor) {
    categories.doctorExperience = "Doctor consultation mentioned";
  }

  if (signals.mentionsWaiting) {
    const waitDetail = signals.waitDuration
      ? `Waiting time of around ${signals.waitDuration}`
      : "Notable waiting time before consultation or service";
    const isShortWait =
      /\b(no wait|barely|fast|quick|5 min|five min|10 min|ten min|turant|jaldi)\b/i.test(
        combinedText
      );
    if (isShortWait) {
      positiveAspects.push("Quick check-in with minimal waiting time");
      categories.waitingTime = "Minimal wait time reported";
    } else {
      issuesOrComplaints.push(waitDetail);
      categories.waitingTime = waitDetail;
    }
  }

  if (signals.mentionsReception) {
    if (signals.receptionNegative) {
      issuesOrComplaints.push("Lack of clear guidance or slow process at reception/billing");
      categories.receptionAndAdmin =
        "Reception or administrative guidance needed improvement";
    } else if (signals.receptionPositive) {
      positiveAspects.push("Smooth and polite reception / billing experience");
      categories.receptionAndAdmin = "Polite and efficient reception/billing desk";
    } else {
      categories.receptionAndAdmin = "Reception desk mentioned during visit";
    }
  }

  if (signals.mentionsNursing) {
    if (signals.nursingNegative) {
      issuesOrComplaints.push("Nursing support or responsiveness could be improved");
      categories.nursingStaff = "Nursing responsiveness flagged for improvement";
    } else {
      positiveAspects.push("Caring and supportive nursing staff");
      categories.nursingStaff = "Attentive and helpful nursing care";
    }
  }

  if (signals.mentionsCleanliness) {
    if (signals.cleanNegative) {
      issuesOrComplaints.push("Cleanliness / washroom hygiene needed attention");
      categories.cleanliness = "Cleanliness issue noted by patient";
    } else {
      positiveAspects.push("Clean and hygienic hospital environment");
      categories.cleanliness = "Clean waiting areas and rooms";
    }
  }

  if (signals.mentionsFacilities) {
    if (signals.facilitiesNegative) {
      issuesOrComplaints.push("Facility comfort issue (e.g., AC, seating, or equipment)");
      categories.facilities = "Facility issue reported in waiting or service area";
    } else if (signals.facilitiesPositive) {
      positiveAspects.push("Comfortable facilities and amenities");
      categories.facilities = "Facilities and amenities rated well";
    } else {
      categories.facilities = "Hospital facilities mentioned";
    }
  }

  // Fallback if free-form response didn't hit explicit category keywords
  if (positiveAspects.length === 0 && issuesOrComplaints.length === 0 && userMessages.length > 0) {
    if (signals.overallPositiveHits > signals.overallNegativeHits) {
      positiveAspects.push("Generally positive hospital visit experience");
    } else if (signals.overallNegativeHits > 0) {
      issuesOrComplaints.push("Service friction noted during hospital visit");
    }
  }

  let overallSentiment: SentimentLevel = "neutral";
  if (positiveAspects.length > 0 && issuesOrComplaints.length > 0) {
    overallSentiment = "mixed";
  } else if (positiveAspects.length > 0 && issuesOrComplaints.length === 0) {
    overallSentiment = "positive";
  } else if (issuesOrComplaints.length > 0 && positiveAspects.length === 0) {
    overallSentiment = "negative";
  } else if (signals.overallPositiveHits > signals.overallNegativeHits) {
    overallSentiment = "positive";
  } else if (signals.overallNegativeHits > signals.overallPositiveHits) {
    overallSentiment = "negative";
  }

  // Apply explicit correction note cleanly if provided
  let overallPatientExperience = "";
  if (positiveAspects.length > 0 && issuesOrComplaints.length > 0) {
    overallPatientExperience = `${positiveAspects[0]}, while experiencing ${issuesOrComplaints
      .map((i) => i.toLowerCase())
      .join(" and ")}.`;
  } else if (positiveAspects.length > 0) {
    overallPatientExperience = `Positive overall visit: ${positiveAspects.join("; ")}.`;
  } else if (issuesOrComplaints.length > 0) {
    overallPatientExperience = `Needs improvement: ${issuesOrComplaints.join("; ")}.`;
  } else {
    overallPatientExperience =
      userMessages[0]?.content || "Patient shared general hospital visit feedback.";
  }

  if (correctionInstruction && existingSummary) {
    overallPatientExperience = `${overallPatientExperience} (Updated with correction: "${correctionInstruction.trim()}")`;
  }

  let actionableSummary = "";
  if (issuesOrComplaints.length > 0) {
    actionableSummary = `Address ${issuesOrComplaints
      .slice(0, 2)
      .map((i) => i.toLowerCase())
      .join(" and ")}${
      positiveAspects.length > 0
        ? `; continue reinforcing ${positiveAspects[0].toLowerCase()}`
        : ""
    }.`;
  } else if (positiveAspects.length > 0) {
    actionableSummary = `Share positive recognition with the team for ${positiveAspects
      .slice(0, 2)
      .map((p) => p.toLowerCase())
      .join(" and ")}.`;
  } else {
    actionableSummary = "Review patient transcript for follow-up quality improvements.";
  }

  return {
    overallSentiment,
    positiveAspects,
    issuesOrComplaints,
    categories,
    overallPatientExperience,
    actionableSummary,
    detectedLanguages: languages.length > 0 ? languages : ["English"],
  };
}
