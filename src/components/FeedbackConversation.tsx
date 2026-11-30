"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Edit3,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ACTIVE_DOMAIN } from "@/lib/domains";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { useSpeechSynthesis } from "@/hooks/useSpeechSynthesis";
import {
  AIMode,
  ConversationMessage,
  ConversationTurnResponse,
  StructuredFeedbackSummary,
  SummarizeResponse,
} from "@/lib/types";
import { SummaryReviewCard } from "./SummaryReviewCard";

type Stage = "chat" | "review" | "completed";

export function FeedbackConversation() {
  const [stage, setStage] = useState<Stage>("chat");
  const [consentGiven, setConsentGiven] = useState(false);
  const [consentHighlight, setConsentHighlight] = useState(false);

  const [messages, setMessages] = useState<ConversationMessage[]>([
    {
      id: "welcome-1",
      role: "assistant",
      content: ACTIVE_DOMAIN.openingPrompt,
      timestamp: new Date().toISOString(),
    },
  ]);

  const [draftText, setDraftText] = useState("");
  const [lastInputMethod, setLastInputMethod] = useState<
    "voice" | "text" | "example"
  >("text");
  const [followUpCount, setFollowUpCount] = useState(0);
  const [askedFinalCheck, setAskedFinalCheck] = useState(false);

  const [isSending, setIsSending] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [aiStatus, setAiStatus] = useState<{
    checked: boolean;
    geminiConfigured: boolean;
    activeMode: AIMode;
    fallbackReason?: string;
  }>({
    checked: false,
    geminiConfigured: false,
    activeMode: "fallback",
  });

  const [summary, setSummary] = useState<StructuredFeedbackSummary | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingMsgText, setEditingMsgText] = useState("");
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(true);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const {
    supported: speechSupported,
    isListening,
    interimTranscript,
    error: speechError,
    startListening,
    stopListening,
    clearError: clearSpeechError,
  } = useSpeechRecognition();

  const {
    supported: ttsSupported,
    isSpeaking,
    speak,
    stopSpeaking,
  } = useSpeechSynthesis();

  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((data) => {
        setAiStatus({
          checked: true,
          geminiConfigured: Boolean(data.geminiConfigured),
          activeMode: data.geminiConfigured ? "gemini" : "fallback",
          fallbackReason: data.geminiConfigured
            ? undefined
            : "GEMINI_API_KEY is not configured — using deterministic fallback mode.",
        });
      })
      .catch(() => {
        setAiStatus({
          checked: true,
          geminiConfigured: false,
          activeMode: "fallback",
          fallbackReason: "Health check unavailable — using fallback mode.",
        });
      });
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, isSending, interimTranscript]);

  const userTurnsCount = messages.filter((m) => m.role === "user").length;

  const ensureConsent = (): boolean => {
    if (consentGiven) return true;
    setConsentHighlight(true);
    setErrorBanner(
      "Confirm the anonymous feedback consent checkbox below before speaking or sending."
    );
    return false;
  };

  const handleToggleMic = () => {
    clearSpeechError();
    setErrorBanner(null);

    if (!isListening && !ensureConsent()) {
      return;
    }

    if (isListening) {
      stopListening();
      return;
    }

    stopSpeaking();
    startListening((capturedText) => {
      void sendMessageContent(capturedText, "voice");
    });
  };

  const triggerSummarize = async (
    transcriptToSummarize: ConversationMessage[]
  ) => {
    setIsSummarizing(true);
    setErrorBanner(null);
    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: "hospital",
          transcript: transcriptToSummarize,
        }),
      });
      if (!res.ok) {
        throw new Error("Could not generate feedback summary.");
      }
      const data = (await res.json()) as SummarizeResponse;
      setSummary(data.summary);
      setAiStatus((prev) => ({
        ...prev,
        activeMode: data.aiMode,
        fallbackReason: data.fallbackReason,
      }));
      setStage("review");
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to generate summary."
      );
    } finally {
      setIsSummarizing(false);
    }
  };

  const sendMessageContent = async (
    rawContent: string,
    method: "voice" | "text" | "example",
    bypassConsentState = false
  ) => {
    const content = rawContent.trim();
    if (!content || isSending || isSummarizing) return;
    if (!bypassConsentState && !ensureConsent()) return;

    setErrorBanner(null);

    const userMessage: ConversationMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content,
      timestamp: new Date().toISOString(),
      inputMethod: method,
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setDraftText("");
    setLastInputMethod("text");
    setIsSending(true);

    try {
      const res = await fetch("/api/conversation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: "hospital",
          messages: nextMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          followUpCount,
          askedFinalCheck,
        }),
      });

      if (!res.ok) {
        throw new Error("Unable to process your response right now.");
      }

      const data = (await res.json()) as ConversationTurnResponse;

      const updatedMessagesWithLang = nextMessages.map((m) =>
        m.id === userMessage.id
          ? { ...m, detectedLanguage: data.detectedLanguage }
          : m
      );

      const assistantMessage: ConversationMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data.reply,
        timestamp: new Date().toISOString(),
      };

      const fullMessages = [...updatedMessagesWithLang, assistantMessage];
      setMessages(fullMessages);
      setFollowUpCount((c) => c + 1);
      if (data.shouldOfferFinalCheck) {
        setAskedFinalCheck(true);
      }
      setAiStatus((prev) => ({
        ...prev,
        activeMode: data.aiMode,
        fallbackReason: data.fallbackReason,
      }));

      if (voiceReplyEnabled) {
        speak(data.reply, data.detectedLanguage);
      }

      if (data.readyToSummarize) {
        await triggerSummarize(fullMessages);
      }
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : "Something went wrong sending your message."
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendMessageContent(draftText, lastInputMethod);
  };

  const handleTryExample = async () => {
    if (!consentGiven) {
      setConsentGiven(true);
      setConsentHighlight(false);
    }
    await sendMessageContent(ACTIVE_DOMAIN.exampleUtterance, "example", true);
  };

  const handleSaveEditedBubble = (msgId: string) => {
    const trimmed = editingMsgText.trim();
    if (!trimmed) return;
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId ? { ...m, content: trimmed, corrected: true } : m
      )
    );
    setEditingMsgId(null);
    setEditingMsgText("");
  };

  const handleApplySummaryCorrection = async (instruction: string) => {
    if (!summary) return;
    setIsSummarizing(true);
    setErrorBanner(null);
    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: "hospital",
          transcript: messages,
          existingSummary: summary,
          correctionInstruction: instruction,
        }),
      });
      if (!res.ok) throw new Error("Failed to apply correction.");
      const data = (await res.json()) as SummarizeResponse;
      setSummary(data.summary);
      setAiStatus((prev) => ({
        ...prev,
        activeMode: data.aiMode,
        fallbackReason: data.fallbackReason,
      }));
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Could not update summary."
      );
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleConfirmSave = async () => {
    if (!summary) return;
    setIsSaving(true);
    setErrorBanner(null);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: "hospital",
          ...summary,
          transcript: messages,
          aiMode: aiStatus.activeMode,
          fallbackReason: aiStatus.fallbackReason,
          consentGiven: true,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to save feedback.");
      }
      const data = await res.json();
      setSavedId(data.item?.id || null);
      setStage("completed");
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Could not save feedback."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetSession = () => {
    stopSpeaking();
    setStage("chat");
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: "assistant",
        content: ACTIVE_DOMAIN.openingPrompt,
        timestamp: new Date().toISOString(),
      },
    ]);
    setDraftText("");
    setFollowUpCount(0);
    setAskedFinalCheck(false);
    setSummary(null);
    setSavedId(null);
    setErrorBanner(null);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8 space-y-5">
      {/* Left-Aligned Product Workspace Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            VoiceFirst · Don&apos;t Fill. Just Speak.
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950">
            {ACTIVE_DOMAIN.headline}
          </h1>
          <p className="text-sm text-zinc-600">{ACTIVE_DOMAIN.subheadline}</p>
        </div>

        {aiStatus.checked && (
          <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 shrink-0">
            <span
              className={`h-2 w-2 rounded-full ${
                aiStatus.activeMode === "gemini"
                  ? "bg-emerald-500"
                  : "bg-amber-500"
              }`}
            />
            <span>
              {aiStatus.activeMode === "gemini"
                ? "Gemini Live"
                : "Fallback Mode"}
            </span>
          </div>
        )}
      </section>

      {errorBanner && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Stage 1: Conversation Workspace */}
      {stage === "chat" && (
        <div className="rounded-xl border border-zinc-200 bg-white shadow-xs overflow-hidden">
          {/* Session Toolbar */}
          <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50/70 px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-zinc-900">
                Feedback Session
              </span>
              <span className="text-zinc-300">·</span>
              <span className="text-zinc-500 tabular-nums">
                Step {Math.min(userTurnsCount + 1, 3)} of 3
              </span>
            </div>

            <div className="flex items-center gap-2">
              {ttsSupported && (
                <button
                  type="button"
                  onClick={() => {
                    if (voiceReplyEnabled) {
                      stopSpeaking();
                      setVoiceReplyEnabled(false);
                    } else {
                      setVoiceReplyEnabled(true);
                    }
                  }}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    voiceReplyEnabled
                      ? "border-teal-200 bg-teal-50/70 text-teal-800 hover:bg-teal-100/70"
                      : "border-zinc-200 bg-white text-zinc-500 hover:text-zinc-900"
                  }`}
                  title={
                    voiceReplyEnabled
                      ? "AI voice replies enabled (click to mute)"
                      : "AI voice replies muted (click to enable)"
                  }
                >
                  {voiceReplyEnabled ? (
                    <Volume2 className="h-3 w-3" />
                  ) : (
                    <VolumeX className="h-3 w-3" />
                  )}
                  <span className="hidden sm:inline">
                    {voiceReplyEnabled ? "Voice reply" : "Muted"}
                  </span>
                </button>
              )}
              {isSpeaking && (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                >
                  Stop audio
                </button>
              )}
              {userTurnsCount >= 1 && (
                <button
                  type="button"
                  onClick={() => triggerSummarize(messages)}
                  disabled={isSummarizing || isSending}
                  className="inline-flex items-center gap-1 rounded-md bg-zinc-950 px-2.5 py-1 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {isSummarizing ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <ArrowRight className="h-3 w-3" />
                  )}
                  <span>Finish &amp; summarize</span>
                </button>
              )}
              {userTurnsCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetSession}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-950 transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Inline Consent Bar */}
          <div
            className={`border-b px-4 py-2.5 transition-colors ${
              consentGiven
                ? "border-zinc-200 bg-zinc-50/40"
                : consentHighlight
                  ? "border-amber-300 bg-amber-50"
                  : "border-zinc-200 bg-zinc-50/70"
            }`}
          >
            <label className="flex items-start sm:items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => {
                  setConsentGiven(e.target.checked);
                  if (e.target.checked) {
                    setConsentHighlight(false);
                    setErrorBanner(null);
                  }
                }}
                className="mt-0.5 sm:mt-0 h-4 w-4 rounded border-zinc-300 text-teal-700 focus:ring-teal-600"
              />
              <span className="text-xs text-zinc-700 leading-snug">
                <span className="font-medium text-zinc-950">
                  I consent to share anonymous service feedback
                </span>
                <span className="text-zinc-500">
                  {" "}
                  — please do not include names, phone numbers, or medical IDs.
                </span>
              </span>
            </label>
          </div>

          {/* Message Stream */}
          <div className="max-h-[220px] sm:max-h-[250px] overflow-y-auto px-4 py-3.5 space-y-3.5">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              const isEditing = editingMsgId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  <div className="mb-1 flex items-center gap-2 text-[11px] text-zinc-500">
                    <span className="font-medium text-zinc-700">
                      {isUser ? "You" : "VoiceFirst"}
                    </span>
                    {msg.detectedLanguage && (
                      <span className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0 text-[10px] font-medium text-zinc-600">
                        {msg.detectedLanguage}
                      </span>
                    )}
                    {msg.corrected && (
                      <span className="italic text-zinc-400">edited</span>
                    )}
                    {!isUser && ttsSupported && (
                      <button
                        type="button"
                        onClick={() =>
                          isSpeaking
                            ? stopSpeaking()
                            : speak(msg.content, msg.detectedLanguage)
                        }
                        className="inline-flex items-center gap-0.5 text-zinc-500 hover:text-zinc-900 cursor-pointer"
                        title="Listen to this message"
                      >
                        <Volume2 className="h-3 w-3" />
                        <span>Listen</span>
                      </button>
                    )}
                    {isUser && !isEditing && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMsgId(msg.id);
                          setEditingMsgText(msg.content);
                        }}
                        className="inline-flex items-center gap-0.5 text-zinc-500 hover:text-zinc-900 cursor-pointer"
                      >
                        <Edit3 className="h-2.5 w-2.5" />
                        <span>Edit</span>
                      </button>
                    )}
                  </div>

                  <div
                    className={`max-w-[90%] sm:max-w-[82%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                      isUser
                        ? "bg-zinc-900 text-white"
                        : "bg-zinc-100 text-zinc-900 border border-zinc-200/70"
                    }`}
                  >
                    {isEditing ? (
                      <div className="space-y-2 min-w-[220px]">
                        <textarea
                          rows={3}
                          value={editingMsgText}
                          onChange={(e) => setEditingMsgText(e.target.value)}
                          className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-900 focus:outline-none"
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingMsgId(null)}
                            className="rounded px-2 py-1 text-xs bg-zinc-700 text-white"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEditedBubble(msg.id)}
                            className="inline-flex items-center gap-1 rounded bg-teal-600 px-2.5 py-1 text-xs font-medium text-white"
                          >
                            <Check className="h-3 w-3" />
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p>{msg.content}</p>
                    )}
                  </div>
                </div>
              );
            })}

            {isSending && (
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-700" />
                <span>Processing response…</span>
              </div>
            )}

            {isSummarizing && (
              <div className="flex items-center gap-2 text-xs text-teal-800">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Generating structured summary…</span>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Voice-First Spotlight Composer Dock */}
          <div className="border-t border-zinc-200 bg-zinc-50 px-4 py-5 space-y-4">
            {/* Spotlight Microphone Control */}
            <div className="flex flex-col items-center text-center gap-2.5">
              <button
                type="button"
                onClick={handleToggleMic}
                disabled={isSending || isSummarizing}
                aria-label={
                  isListening
                    ? "Stop listening"
                    : "Tap microphone to speak your feedback"
                }
                className={`flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-full shadow-md transition-all focus:outline-none focus:ring-4 disabled:opacity-50 cursor-pointer active:scale-95 ${
                  isListening
                    ? "bg-red-600 text-white hover:bg-red-700 ring-8 ring-red-100 focus:ring-red-200 scale-105"
                    : "bg-teal-700 text-white hover:bg-teal-800 hover:scale-[1.03] ring-4 ring-teal-700/10 focus:ring-teal-200"
                }`}
                title={
                  speechSupported
                    ? "Tap to speak"
                    : "Voice capture unavailable — type below"
                }
              >
                {isListening ? (
                  <MicOff className="h-8 w-8 sm:h-9 sm:w-9" />
                ) : (
                  <Mic className="h-8 w-8 sm:h-9 sm:w-9" />
                )}
              </button>

              {isListening ? (
                <div className="w-full max-w-md space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-red-700">
                    <span className="flex items-end gap-0.5 h-3.5">
                      <span className="w-1 h-3.5 rounded-full bg-red-600 animate-eq-1" />
                      <span className="w-1 h-3.5 rounded-full bg-red-600 animate-eq-2" />
                      <span className="w-1 h-3.5 rounded-full bg-red-600 animate-eq-3" />
                      <span className="w-1 h-3.5 rounded-full bg-red-600 animate-eq-4" />
                    </span>
                    <span>
                      Listening… pauses auto-send, or tap mic to send now
                    </span>
                  </div>
                  {interimTranscript && (
                    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-900">
                      {interimTranscript}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-zinc-900">
                    {speechSupported
                      ? "Tap to speak — sends automatically when you finish"
                      : "Voice capture unavailable here — type below"}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    Speak naturally in Hindi, English, or Hinglish. AI replies
                    out loud when Voice reply is on.
                  </p>
                </div>
              )}
            </div>

            {speechError && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                {speechError}
              </div>
            )}

            {/* Text Fallback */}
            <form
              onSubmit={handleFormSubmit}
              className="flex items-center gap-2"
            >
              <input
                id="transcript-input"
                type="text"
                value={draftText}
                onChange={(e) => {
                  setDraftText(e.target.value);
                  if (lastInputMethod !== "voice") {
                    setLastInputMethod("text");
                  }
                }}
                placeholder="Or type your response in Hindi, English, or Hinglish…"
                className="h-10 flex-1 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none"
              />

              <button
                type="submit"
                disabled={!draftText.trim() || isSending || isSummarizing}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-zinc-950 px-4 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send</span>
              </button>
            </form>

            {userTurnsCount === 0 && (
              <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-0.5">
                <span>Testing without a microphone?</span>
                <button
                  type="button"
                  onClick={handleTryExample}
                  disabled={isSending}
                  className="font-medium text-teal-700 hover:text-teal-900 underline underline-offset-2 cursor-pointer"
                >
                  Try Hinglish example
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Stage 2: Review & Confirm Summary */}
      {stage === "review" && summary && (
        <SummaryReviewCard
          summary={summary}
          aiMode={aiStatus.activeMode}
          fallbackReason={aiStatus.fallbackReason}
          isUpdating={isSummarizing}
          isSaving={isSaving}
          onApplyCorrection={handleApplySummaryCorrection}
          onDirectEdit={(updated) => setSummary(updated)}
          onConfirmSave={handleConfirmSave}
          onBackToChat={() => setStage("chat")}
        />
      )}

      {/* Stage 3: Thank You / Completion */}
      {stage === "completed" && (
        <section className="rounded-xl border border-zinc-200 bg-white p-8 sm:p-10 shadow-xs space-y-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-bold text-zinc-950">
                Feedback saved. Thank you for speaking with us.
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Your anonymous summary and transcript are now visible on the
                Business Insights Dashboard.
              </p>
              {savedId && (
                <p className="text-xs font-mono text-zinc-400">
                  ID: {savedId}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-zinc-100">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-lg bg-zinc-950 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 transition-colors"
            >
              Open Business Dashboard
            </Link>
            <button
              type="button"
              onClick={handleResetSession}
              className="inline-flex items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer"
            >
              Start another session
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
