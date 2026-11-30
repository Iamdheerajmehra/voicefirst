"use client";

import { useCallback, useEffect, useState } from "react";

export interface UseSpeechSynthesisResult {
  supported: boolean;
  isSpeaking: boolean;
  speak: (text: string, detectedLanguage?: string) => void;
  stopSpeaking: () => void;
}

export function useSpeechSynthesis(): UseSpeechSynthesisResult {
  const [supported, setSupported] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const hasSynthesis = "speechSynthesis" in window;
    setSupported(hasSynthesis);

    if (hasSynthesis) {
      // Pre-warm voices list in Chrome
      window.speechSynthesis.getVoices();
    }

    return () => {
      if (hasSynthesis) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
    } finally {
      setIsSpeaking(false);
    }
  }, []);

  const speak = useCallback((text: string, detectedLanguage?: string) => {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      !text.trim()
    ) {
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();

      const hasDevanagari = /[\u0900-\u097F]/.test(text);
      const preferHindi =
        hasDevanagari || detectedLanguage?.toLowerCase() === "hindi";

      if (voices.length > 0) {
        let chosen: SpeechSynthesisVoice | undefined;
        if (preferHindi) {
          chosen = voices.find((v) => v.lang.toLowerCase().startsWith("hi"));
        }
        if (!chosen) {
          chosen =
            voices.find((v) => v.lang.toLowerCase() === "en-in") ||
            voices.find((v) => v.lang.toLowerCase().startsWith("en-")) ||
            voices[0];
        }
        if (chosen) {
          utterance.voice = chosen;
          utterance.lang = chosen.lang;
        }
      } else {
        utterance.lang = preferHindi ? "hi-IN" : "en-IN";
      }

      utterance.rate = 1.0;
      utterance.pitch = 1.0;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
    }
  }, []);

  return {
    supported,
    isSpeaking,
    speak,
    stopSpeaking,
  };
}
