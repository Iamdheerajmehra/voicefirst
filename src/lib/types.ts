export type SentimentLevel = "positive" | "mixed" | "neutral" | "negative";

export type AIMode = "gemini" | "fallback";

export type DomainId =
  | "hospital"
  | "restaurant"
  | "ecommerce"
  | "banking"
  | "airline"
  | "school";

export interface ConversationMessage {
  id: string;
  role: "assistant" | "user";
  content: string;
  timestamp: string;
  inputMethod?: "voice" | "text" | "example";
  corrected?: boolean;
  detectedLanguage?: string;
}

export interface FeedbackCategories {
  waitingTime: string | null;
  doctorExperience: string | null;
  receptionAndAdmin: string | null;
  nursingStaff: string | null;
  cleanliness: string | null;
  facilities: string | null;
}

export interface StructuredFeedbackSummary {
  overallSentiment: SentimentLevel;
  positiveAspects: string[];
  issuesOrComplaints: string[];
  categories: FeedbackCategories;
  overallPatientExperience: string;
  actionableSummary: string;
  detectedLanguages: string[];
}

export interface SavedFeedback extends StructuredFeedbackSummary {
  id: string;
  domain: DomainId;
  transcript: ConversationMessage[];
  aiMode: AIMode;
  fallbackReason?: string;
  isDemoSeed: boolean;
  consentGiven: boolean;
  createdAt: string;
}

export interface ConversationTurnRequest {
  domain?: DomainId;
  messages: Array<{ role: "assistant" | "user"; content: string }>;
  followUpCount: number;
  askedFinalCheck: boolean;
}

export interface ConversationTurnResponse {
  reply: string;
  detectedLanguage: string;
  shouldOfferFinalCheck: boolean;
  readyToSummarize: boolean;
  aiMode: AIMode;
  fallbackReason?: string;
}

export interface SummarizeRequest {
  domain?: DomainId;
  transcript: ConversationMessage[];
  existingSummary?: StructuredFeedbackSummary;
  correctionInstruction?: string;
}

export interface SummarizeResponse {
  summary: StructuredFeedbackSummary;
  aiMode: AIMode;
  fallbackReason?: string;
}
