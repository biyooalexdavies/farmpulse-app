"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  audioBlobToBase64,
  MAX_VOICE_BYTES,
  MAX_VOICE_SECONDS,
  MIN_VOICE_BYTES,
  normalizeAudioMimeType,
  pickSupportedAudioMimeType,
  VOICE_BITRATE_BPS,
} from "@/lib/offline/voice-recorder";

interface TranscribeResponse {
  ok: boolean;
  transcript?: string;
  error?: string;
}

interface UseVoiceRecorderOptions {
  onTranscript: (text: string) => void;
  onUnauthorized: () => void;
}

export function useVoiceRecorder({ onTranscript, onUnauthorized }: UseVoiceRecorderOptions) {
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef<number>(0);
  const cancelledRef = useRef<boolean>(false);
  const timerRef = useRef<number | null>(null);
  const maxTimeoutRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (maxTimeoutRef.current !== null) {
      window.clearTimeout(maxTimeoutRef.current);
      maxTimeoutRef.current = null;
    }
  }, []);

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => {
    // Reset on mount so React 19 Strict Mode dev double-invocation doesn't leave recordings cancelled.
    cancelledRef.current = false;
    return () => {
      cancelledRef.current = true;
      clearTimers();
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      stopTracks();
    };
  }, [clearTimers, stopTracks]);

  const handleRecordingComplete = useCallback(
    async (mimeHint: string) => {
      const durationSeconds = Math.max(0, (Date.now() - startedAtRef.current) / 1000);
      const chunks = chunksRef.current;
      chunksRef.current = [];

      if (cancelledRef.current) return;

      const blob = new Blob(chunks, { type: mimeHint || "audio/webm" });
      if (blob.size < MIN_VOICE_BYTES || durationSeconds < 0.2) {
        setVoiceError("Recording was empty. Please speak clearly and try again.");
        return;
      }
      if (blob.size > MAX_VOICE_BYTES) {
        setVoiceError("Recording is too large. Please keep voice notes under 60 seconds.");
        return;
      }

      const normalizedMime = normalizeAudioMimeType(blob.type || mimeHint) ?? "audio/webm";
      setTranscribing(true);
      setVoiceError(null);

      try {
        const dataBase64 = await audioBlobToBase64(blob);
        const res = await fetch("/api/ai/transcribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mimeType: normalizedMime,
            dataBase64,
            durationSeconds: Math.min(MAX_VOICE_SECONDS, durationSeconds),
          }),
        });
        if (res.status === 401) {
          onUnauthorized();
          return;
        }
        const data = (await res.json()) as TranscribeResponse;
        if (!res.ok || !data.ok || !data.transcript?.trim()) {
          setVoiceError(data.error ?? "Could not transcribe voice recording. Please try again.");
          return;
        }
        onTranscript(data.transcript.trim());
      } catch {
        setVoiceError("Network error while transcribing. Check your signal and try again.");
      } finally {
        setTranscribing(false);
      }
    },
    [onTranscript, onUnauthorized],
  );

  const stopRecording = useCallback(() => {
    clearTimers();
    setRecording(false);
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    stopTracks();
  }, [clearTimers, stopTracks]);

  const cancelRecording = useCallback(() => {
    cancelledRef.current = true;
    clearTimers();
    setRecording(false);
    setElapsedSeconds(0);
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    chunksRef.current = [];
    stopTracks();
  }, [clearTimers, stopTracks]);

  const startRecording = useCallback(async () => {
    setVoiceError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setVoiceError("Voice recording is not supported in this browser. Type your message instead.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const mimeType = pickSupportedAudioMimeType();
      const recorder = new MediaRecorder(stream, {
        ...(mimeType ? { mimeType } : {}),
        audioBitsPerSecond: VOICE_BITRATE_BPS,
      });

      cancelledRef.current = false;
      chunksRef.current = [];
      startedAtRef.current = Date.now();
      setElapsedSeconds(0);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stopTracks();
        void handleRecordingComplete(recorder.mimeType || mimeType || "audio/webm");
      };

      recorder.onerror = () => {
        cancelledRef.current = true;
        clearTimers();
        setRecording(false);
        stopTracks();
        setVoiceError("Microphone recording failed. Please try again.");
      };

      recorderRef.current = recorder;
      recorder.start(1000);
      setRecording(true);

      timerRef.current = window.setInterval(() => {
        const secs = Math.min(MAX_VOICE_SECONDS, (Date.now() - startedAtRef.current) / 1000);
        setElapsedSeconds(secs);
      }, 250);

      maxTimeoutRef.current = window.setTimeout(() => {
        stopRecording();
      }, MAX_VOICE_SECONDS * 1000);
    } catch {
      stopTracks();
      setVoiceError(
        "Microphone permission was denied. Allow microphone access in your browser settings.",
      );
    }
  }, [clearTimers, handleRecordingComplete, stopRecording, stopTracks]);

  return {
    recording,
    transcribing,
    elapsedSeconds,
    voiceError,
    clearVoiceError: () => setVoiceError(null),
    startRecording,
    stopRecording,
    cancelRecording,
  };
}
