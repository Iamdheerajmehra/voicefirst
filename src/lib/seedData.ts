import { SavedFeedback } from "./types";

export const DEMO_SEED_FEEDBACK: SavedFeedback[] = [
  {
    id: "demo-seed-1",
    domain: "hospital",
    overallSentiment: "mixed",
    positiveAspects: [
      "Doctor was attentive, clear, and reassuring during consultation",
    ],
    issuesOrComplaints: [
      "Nearly 40-minute wait before consultation",
      "Lack of clear guidance at the reception desk",
    ],
    categories: {
      waitingTime: "40 minutes waiting time before seeing the doctor",
      doctorExperience: "Doctor was polite, thorough, and helpful",
      receptionAndAdmin: "No proper guidance or direction at reception",
      nursingStaff: null,
      cleanliness: null,
      facilities: null,
    },
    overallPatientExperience:
      "Good clinical consultation with the doctor, offset by a 40-minute wait and unhelpful reception guidance.",
    actionableSummary:
      "Improve front-desk wayfinding and triage guidance at reception, and set clearer wait-time expectations when OPD delays exceed 20 minutes.",
    detectedLanguages: ["Hinglish"],
    transcript: [
      {
        id: "demo-1-m1",
        role: "assistant",
        content:
          "Namaste! Tell me how your hospital visit went today — what went well, or anything that felt frustrating.",
        timestamp: "2026-11-29T09:15:00.000Z",
      },
      {
        id: "demo-1-m2",
        role: "user",
        content:
          "Doctor achhe the, lekin mujhe almost 40 minutes wait karna pada. Reception par bhi kisi ne proper guide nahi kiya.",
        timestamp: "2026-11-29T09:15:35.000Z",
        inputMethod: "voice",
        detectedLanguage: "Hinglish",
      },
      {
        id: "demo-1-m3",
        role: "assistant",
        content:
          "I'm glad you were happy with the doctor. Sorry about the wait and the reception experience. Was the waiting time the biggest issue, or was there anything else?",
        timestamp: "2026-11-29T09:15:39.000Z",
      },
      {
        id: "demo-1-m4",
        role: "user",
        content:
          "Haan waiting time aur reception par token counter samajh nahi aa raha tha. Baaki pharmacy fast thi.",
        timestamp: "2026-11-29T09:16:12.000Z",
        inputMethod: "voice",
        detectedLanguage: "Hinglish",
      },
    ],
    aiMode: "fallback",
    fallbackReason: "Demonstration sample record",
    isDemoSeed: true,
    consentGiven: true,
    createdAt: "2026-11-29T09:16:30.000Z",
  },
  {
    id: "demo-seed-2",
    domain: "hospital",
    overallSentiment: "positive",
    positiveAspects: [
      "Nursing staff was caring and checked in regularly",
      "Clean ward and calm waiting lounge",
      "Smooth discharge paperwork",
    ],
    issuesOrComplaints: [],
    categories: {
      waitingTime: "Checked in within 10 minutes",
      doctorExperience: null,
      receptionAndAdmin: "Quick and polite billing & discharge desk",
      nursingStaff: "Very attentive and gentle nursing care throughout the visit",
      cleanliness: "Clean corridors and sanitized rooms",
      facilities: "Comfortable seating and drinking water available",
    },
    overallPatientExperience:
      "Smooth, reassuring visit with supportive nursing staff and clean facilities.",
    actionableSummary:
      "Recognize the OPD nursing and billing teams for maintaining fast turnaround and high hygiene standards.",
    detectedLanguages: ["English"],
    transcript: [
      {
        id: "demo-2-m1",
        role: "assistant",
        content:
          "Namaste! Tell me how your hospital visit went today — what went well, or anything that felt frustrating.",
        timestamp: "2026-11-29T11:30:00.000Z",
      },
      {
        id: "demo-2-m2",
        role: "user",
        content:
          "Everything was really smooth today. The nurses were super kind, the waiting area was spotless, and billing took barely five minutes.",
        timestamp: "2026-11-29T11:30:40.000Z",
        inputMethod: "voice",
        detectedLanguage: "English",
      },
      {
        id: "demo-2-m3",
        role: "assistant",
        content:
          "That's wonderful to hear! Was there anything at all — even a small detail — we could make even better next time?",
        timestamp: "2026-11-29T11:30:44.000Z",
      },
      {
        id: "demo-2-m4",
        role: "user",
        content: "Nothing else, honestly everything worked great.",
        timestamp: "2026-11-29T11:31:05.000Z",
        inputMethod: "text",
        detectedLanguage: "English",
      },
    ],
    aiMode: "fallback",
    fallbackReason: "Demonstration sample record",
    isDemoSeed: true,
    consentGiven: true,
    createdAt: "2026-11-29T11:31:20.000Z",
  },
  {
    id: "demo-seed-3",
    domain: "hospital",
    overallSentiment: "negative",
    positiveAspects: [
      "Lab technician explained the blood test clearly",
    ],
    issuesOrComplaints: [
      "Washrooms near diagnostics wing needed cleaning",
      "AC in waiting area was not working properly",
      "Long queue at diagnostic billing counter",
    ],
    categories: {
      waitingTime: "Slow queue at diagnostic billing",
      doctorExperience: null,
      receptionAndAdmin: "Diagnostic billing counter was understaffed",
      nursingStaff: null,
      cleanliness: "Washrooms near diagnostics wing were unclean",
      facilities: "Waiting area AC not cooling properly",
    },
    overallPatientExperience:
      "Helpful lab staff, but overall experience suffered due to unclean washrooms, warm waiting area, and slow diagnostic billing.",
    actionableSummary:
      "Dispatch housekeeping audit to diagnostics wing washrooms, inspect waiting-area HVAC, and open an express counter during peak lab hours.",
    detectedLanguages: ["Hindi", "Hinglish"],
    transcript: [
      {
        id: "demo-3-m1",
        role: "assistant",
        content:
          "Namaste! Tell me how your hospital visit went today — what went well, or anything that felt frustrating.",
        timestamp: "2026-11-30T08:05:00.000Z",
      },
      {
        id: "demo-3-m2",
        role: "user",
        content:
          "Lab wale staff toh achhe the, par diagnostics ke paas washroom saaf nahi tha aur waiting room mein AC bhi kaam nahi kar raha tha.",
        timestamp: "2026-11-30T08:05:45.000Z",
        inputMethod: "voice",
        detectedLanguage: "Hinglish",
      },
      {
        id: "demo-3-m3",
        role: "assistant",
        content:
          "Thank you for pointing that out, and I'm sorry about the washroom cleanliness and AC issue. Did you face any delays at the lab or billing counters as well?",
        timestamp: "2026-11-30T08:05:49.000Z",
      },
      {
        id: "demo-3-m4",
        role: "user",
        content: "Haan billing counter par sirf ek person tha toh line kaafi slow thi.",
        timestamp: "2026-11-30T08:06:20.000Z",
        inputMethod: "voice",
        detectedLanguage: "Hinglish",
      },
    ],
    aiMode: "fallback",
    fallbackReason: "Demonstration sample record",
    isDemoSeed: true,
    consentGiven: true,
    createdAt: "2026-11-30T08:06:40.000Z",
  },
];
