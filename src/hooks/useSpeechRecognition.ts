"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

export interface UseSpeechRecognitionResult {
  supported: boolean;
  isListening: boolean;
  interimTranscript: string;
  error: string | null;
  startListening: (onFinalText: (text: string) => void) => void;
  stopListening: () => void;
  clearError: () => void;
}

export function useSpeechRecognition(): UseSpeechRecognitionResult {
  const [supported, setSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const finalBufferRef = useRef<string>("");
  const latestTranscriptRef = useRef<string>("");
  const callbackRef = useRef<((text: string) => void) | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    setSupported(Boolean(SpeechRec));

    return () => {
      clearSilenceTimer();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, [clearSilenceTimer]);

  const stopListening = useCallback(() => {
    clearSilenceTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        setIsListening(false);
      }
    }
  }, [clearSilenceTimer]);

  const startListening = useCallback(
    (onFinalText: (text: string) => void) => {
      if (typeof window === "undefined") return;
      const win = window as unknown as {
        SpeechRecognition?: SpeechRecognitionConstructor;
        webkitSpeechRecognition?: SpeechRecognitionConstructor;
      };
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

      if (!SpeechRec) {
        setSupported(false);
        setError(
          "Voice recognition is not supported in this browser. Please type your feedback below."
        );
        return;
      }

      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }

      setError(null);
      setInterimTranscript("");
      finalBufferRef.current = "";
      latestTranscriptRef.current = "";
      callbackRef.current = onFinalText;

      const recognition = new SpeechRec();
      recognition.continuous = true;
      recognition.interimResults = true;
      // en-IN handles Indian English & Romanized Hinglish well in Chrome without forcing a pre-selection screen
      recognition.lang = "en-IN";

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let interim = "";
        let finalized = "";

        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript || "";
          if (result.isFinal) {
            finalized += `${text} `;
          } else {
            interim += text;
          }
        }

        finalBufferRef.current = finalized.trim();
        const combined = [finalBufferRef.current, interim.trim()]
          .filter(Boolean)
          .join(" ");
        latestTranscriptRef.current = combined;
        setInterimTranscript(combined);

        // Auto-stop after 1.6s of silence once speech is captured so it sends seamlessly
        clearSilenceTimer();
        if (combined.trim()) {
          silenceTimerRef.current = setTimeout(() => {
            try {
              recognition.stop();
            } catch {
              // ignore
            }
          }, 1600);
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        clearSilenceTimer();
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setError(
            "Microphone permission was denied. Please allow mic access or type your response below."
          );
        } else if (event.error === "no-speech") {
          setError("No speech detected. Tap the microphone and speak, or type below.");
        } else if (event.error !== "aborted") {
          setError(
            `Speech recognition encountered an issue (${event.error}). You can type your response anytime.`
          );
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        clearSilenceTimer();
        setIsListening(false);
        const captured = (
          finalBufferRef.current || latestTranscriptRef.current
        ).trim();
        setInterimTranscript("");
        if (captured && callbackRef.current) {
          callbackRef.current(captured);
        }
        finalBufferRef.current = "";
        latestTranscriptRef.current = "";
      };

      recognitionRef.current = recognition;

      try {
        recognition.start();
        setIsListening(true);
      } catch {
        setIsListening(false);
        setError(
          "Could not start microphone capture. Please check permissions or use text input."
        );
      }
    },
    [clearSilenceTimer]
  );

  const clearError = useCallback(() => setError(null), []);

  return {
    supported,
    isListening,
    interimTranscript,
    error,
    startListening,
    stopListening,
    clearError,
  };
}
