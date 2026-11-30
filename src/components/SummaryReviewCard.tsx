"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Loader2,
  Mic,
  MicOff,
  Send,
} from "lucide-react";
import { ACTIVE_DOMAIN } from "@/lib/domains";
import {
  AIMode,
  FeedbackCategories,
  SentimentLevel,
  StructuredFeedbackSummary,
} from "@/lib/types";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";

interface SummaryReviewCardProps {
  summary: StructuredFeedbackSummary;
  aiMode: AIMode;
  fallbackReason?: string;
  isUpdating: boolean;
  isSaving: boolean;
  onApplyCorrection: (instruction: string) => Promise<void>;
  onDirectEdit: (updated: StructuredFeedbackSummary) => void;
  onConfirmSave: () => Promise<void>;
  onBackToChat: () => void;
}

const SENTIMENT_STYLES: Record<
  SentimentLevel,
  { label: string; dot: string }
> = {
  positive: { label: "Positive", dot: "bg-emerald-500" },
  mixed: { label: "Mixed", dot: "bg-amber-500" },
  neutral: { label: "Neutral", dot: "bg-zinc-400" },
  negative: { label: "Needs attention", dot: "bg-red-500" },
};

export function SummaryReviewCard({
  summary,
  aiMode,
  fallbackReason,
  isUpdating,
  isSaving,
  onApplyCorrection,
  onDirectEdit,
  onConfirmSave,
  onBackToChat,
}: SummaryReviewCardProps) {
  const [correctionText, setCorrectionText] = useState("");
  const [isEditingInline, setIsEditingInline] = useState(false);
  const [draftExperience, setDraftExperience] = useState(
    summary.overallPatientExperience
  );
  const [draftActionable, setDraftActionable] = useState(
    summary.actionableSummary
  );

  const {
    supported: speechSupported,
    isListening,
    interimTranscript,
    error: speechError,
    startListening,
    stopListening,
  } = useSpeechRecognition();

  const sentimentStyle = SENTIMENT_STYLES[summary.overallSentiment];

  const categoryEntries = (
    Object.entries(summary.categories) as Array<
      [keyof FeedbackCategories, string | null]
    >
  ).filter(([, value]) => Boolean(value));

  const handleVoiceCorrection = () => {
    if (isListening) {
      stopListening();
      return;
    }
    startListening((spoken) => {
      setCorrectionText((prev) => (prev ? `${prev} ${spoken}` : spoken));
    });
  };

  const handleSubmitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = correctionText.trim();
    if (!trimmed || isUpdating) return;
    await onApplyCorrection(trimmed);
    setCorrectionText("");
  };

  const handleSaveInlineEdits = () => {
    onDirectEdit({
      ...summary,
      overallPatientExperience:
        draftExperience.trim() || summary.overallPatientExperience,
      actionableSummary: draftActionable.trim() || summary.actionableSummary,
    });
    setIsEditingInline(false);
  };

  return (
    <section
      aria-label="Review and confirm your feedback summary"
      className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-xs space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-zinc-200 pb-4">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-zinc-950">
            Review &amp; Confirm Summary
          </h2>
          <p className="text-xs sm:text-sm text-zinc-600 mt-0.5">
            Verify that everything looks right, or correct details by voice or
            text before saving.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-800">
            <span className={`h-2 w-2 rounded-full ${sentimentStyle.dot}`} />
            {sentimentStyle.label}
          </span>
          {summary.detectedLanguages.map((lang) => (
            <span
              key={lang}
              className="inline-flex items-center rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-600"
            >
              {lang}
            </span>
          ))}
        </div>
      </div>

      {aiMode === "fallback" && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
          <div>
            <span className="font-semibold">Fallback Mode:</span>{" "}
            {fallbackReason ||
              "Generated using deterministic summary rules because Gemini AI was unavailable."}
          </div>
        </div>
      )}

      {/* Overall Summary & Actionable Summary */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Summary
          </h3>
          {!isEditingInline ? (
            <button
              type="button"
              onClick={() => {
                setDraftExperience(summary.overallPatientExperience);
                setDraftActionable(summary.actionableSummary);
                setIsEditingInline(true);
              }}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit text
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditingInline(false)}
                className="rounded-md px-2.5 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveInlineEdits}
                className="rounded-md bg-zinc-950 px-3 py-1 text-xs font-medium text-white hover:bg-zinc-800"
              >
                Save edits
              </button>
            </div>
          )}
        </div>

        {isEditingInline ? (
          <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Overall Experience
              </label>
              <textarea
                rows={2}
                value={draftExperience}
                onChange={(e) => setDraftExperience(e.target.value)}
                className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-teal-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Actionable Summary
              </label>
              <textarea
                rows={2}
                value={draftActionable}
                onChange={(e) => setDraftActionable(e.target.value)}
                className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                Overall Experience
              </p>
              <p className="text-sm text-zinc-900 leading-relaxed">
                {summary.overallPatientExperience}
              </p>
            </div>
            <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                Recommended Action
              </p>
              <p className="text-sm text-zinc-900 leading-relaxed">
                {summary.actionableSummary}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Positives & Issues */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-zinc-200 p-3.5">
          <p className="text-xs font-semibold text-zinc-900 mb-2">
            Positive Aspects
          </p>
          {summary.positiveAspects.length > 0 ? (
            <ul className="space-y-1.5 text-sm text-zinc-700">
              {summary.positiveAspects.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-zinc-500">None mentioned.</p>
          )}
        </div>

        <div className="rounded-lg border border-zinc-200 p-3.5">
          <p className="text-xs font-semibold text-zinc-900 mb-2">
            Issues or Complaints
          </p>
          {summary.issuesOrComplaints.length > 0 ? (
            <ul className="space-y-1.5 text-sm text-zinc-700">
              {summary.issuesOrComplaints.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 rounded-full bg-red-600 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-zinc-500">No complaints reported.</p>
          )}
        </div>
      </div>

      {/* Intelligently Populated Categories */}
      {categoryEntries.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
            Categorized Feedback
          </h3>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {categoryEntries.map(([key, value]) => (
              <div
                key={key}
                className="rounded-lg border border-zinc-200 bg-white p-3"
              >
                <span className="block text-[11px] font-semibold text-teal-700">
                  {ACTIVE_DOMAIN.categoryLabels[key]}
                </span>
                <span className="mt-1 block text-xs text-zinc-800 leading-relaxed">
                  {value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Voice or Text Correction Bar */}
      <form
        onSubmit={handleSubmitCorrection}
        className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="summary-correction-input"
            className="text-xs font-medium text-zinc-700"
          >
            Need a correction? Speak or type what should be updated:
          </label>
          {isListening && (
            <span className="text-xs font-medium text-red-600">
              Listening…
            </span>
          )}
        </div>

        {interimTranscript && (
          <p className="text-xs text-zinc-600 italic bg-white rounded-md px-3 py-1.5 border border-zinc-200">
            &ldquo;{interimTranscript}&rdquo;
          </p>
        )}

        {speechError && (
          <p className="text-xs text-amber-800 bg-amber-50 rounded-md px-3 py-1.5 border border-amber-200">
            {speechError}
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            id="summary-correction-input"
            type="text"
            value={correctionText}
            onChange={(e) => setCorrectionText(e.target.value)}
            placeholder='e.g. "Waiting time was 20 minutes" or "Nurses were helpful"'
            className="flex-1 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none"
          />
          <div className="flex gap-2">
            {speechSupported && (
              <button
                type="button"
                onClick={handleVoiceCorrection}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                  isListening
                    ? "border-red-300 bg-red-50 text-red-700"
                    : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="h-4 w-4" />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" />
                    <span>Speak</span>
                  </>
                )}
              </button>
            )}
            <button
              type="submit"
              disabled={!correctionText.trim() || isUpdating}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-zinc-950 px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {isUpdating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>Apply</span>
            </button>
          </div>
        </div>
      </form>

      {/* Final Action Row */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-zinc-200">
        <button
          type="button"
          onClick={onBackToChat}
          disabled={isSaving}
          className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer"
        >
          Back to conversation
        </button>
        <button
          type="button"
          onClick={onConfirmSave}
          disabled={isSaving || isUpdating}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60 transition-colors cursor-pointer"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving…</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" />
              <span>Confirm &amp; Submit</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
}
