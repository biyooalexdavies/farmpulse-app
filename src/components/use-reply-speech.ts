"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  base64ToAudioBlob,
  getCachedReplyAudio,
  listCachedAudioIds,
  putCachedReplyAudio,
} from "@/lib/offline/audio-cache";

interface UseReplySpeechOptions {
  lowDataMode: boolean;
  onUnauthorized: () => void;
}

export function useReplySpeech({ lowDataMode, onUnauthorized }: UseReplySpeechOptions) {
  const [voiceMode, setVoiceMode] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [cachedIds, setCachedIds] = useState<Set<string>>(() => new Set());
  const [speechError, setSpeechError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const stopSpeech = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingId(null);
    setLoadingId(null);
  }, []);

  useEffect(() => {
    let active = true;
    void listCachedAudioIds()
      .then((ids) => {
        if (active) setCachedIds(new Set(ids));
      })
      .catch(() => {});
    return () => {
      active = false;
      stopSpeech();
    };
  }, [stopSpeech]);

  const speakWithBrowser = useCallback((messageId: string, text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSpeechError("Spoken playback is not supported on this device.");
      setPlayingId(null);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-NG";
    utterance.rate = 0.96;
    utterance.onend = () => setPlayingId((prev) => (prev === messageId ? null : prev));
    utterance.onerror = () => setPlayingId((prev) => (prev === messageId ? null : prev));
    setPlayingId(messageId);
    window.speechSynthesis.speak(utterance);
  }, []);

  const playBlob = useCallback((messageId: string, blob: Blob) => {
    const url = URL.createObjectURL(blob);
    objectUrlRef.current = url;
    const audio = new Audio(url);
    audioRef.current = audio;
    audio.onended = () => {
      if (objectUrlRef.current === url) {
        URL.revokeObjectURL(url);
        objectUrlRef.current = null;
      }
      setPlayingId((prev) => (prev === messageId ? null : prev));
    };
    audio.onerror = () => {
      if (objectUrlRef.current === url) {
        URL.revokeObjectURL(url);
        objectUrlRef.current = null;
      }
      setPlayingId((prev) => (prev === messageId ? null : prev));
    };
    setPlayingId(messageId);
    void audio.play().catch(() => {
      setPlayingId((prev) => (prev === messageId ? null : prev));
    });
  }, []);

  const toggleSpeak = useCallback(
    async (messageId: string, text: string) => {
      setSpeechError(null);
      if (playingId === messageId || loadingId === messageId) {
        stopSpeech();
        return;
      }
      stopSpeech();
      setLoadingId(messageId);

      try {
        const cached = await getCachedReplyAudio(messageId).catch(() => null);
        if (cached) {
          setLoadingId(null);
          playBlob(messageId, cached.blob);
          return;
        }

        if (typeof navigator !== "undefined" && !navigator.onLine) {
          setLoadingId(null);
          speakWithBrowser(messageId, text);
          return;
        }

        const res = await fetch("/api/ai/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messageId, text: text.slice(0, 1_200) }),
        });
        if (res.status === 401) {
          setLoadingId(null);
          onUnauthorized();
          return;
        }
        const data = (await res.json()) as {
          ok: boolean;
          mimeType?: string;
          audioBase64?: string;
          fallback?: string;
        };
        if (res.ok && data.ok && data.audioBase64 && data.mimeType) {
          const blob = base64ToAudioBlob(data.audioBase64, data.mimeType);
          await putCachedReplyAudio(messageId, data.mimeType, blob).catch(() => {});
          const nextIds = await listCachedAudioIds().catch(() => []);
          setCachedIds(new Set(nextIds));
          setLoadingId(null);
          playBlob(messageId, blob);
          return;
        }

        setLoadingId(null);
        speakWithBrowser(messageId, text);
      } catch {
        setLoadingId(null);
        speakWithBrowser(messageId, text);
      }
    },
    [loadingId, onUnauthorized, playBlob, playingId, speakWithBrowser, stopSpeech],
  );

  const autoPlayEnabled = voiceMode && !lowDataMode;

  return {
    voiceMode,
    setVoiceMode,
    autoPlayEnabled,
    playingId,
    loadingId,
    cachedIds,
    speechError,
    toggleSpeak,
    stopSpeech,
  };
}
