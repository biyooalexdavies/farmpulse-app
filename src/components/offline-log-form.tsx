"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  CROP_LOG_CATEGORIES,
  CROP_LOG_CATEGORY_LABELS,
  getTodayIsoUtc,
  type CropLogCategoryValue,
  type PublicCropPlot,
} from "@/lib/crops/validation";
import {
  audioBlobToBase64,
  formatVoiceTimer,
  MAX_OFFLINE_VOICE_BYTES,
  MAX_OFFLINE_VOICE_SECONDS,
  MIN_VOICE_BYTES,
  normalizeAudioMimeType,
  OFFLINE_VOICE_BITRATE_BPS,
  pickSupportedAudioMimeType,
} from "@/lib/offline/voice-recorder";
import { enqueueOfflineTextLog, enqueueOfflineVoiceLog } from "@/lib/offline/sync-queue";

interface OfflineLogFormProps {
  plots: PublicCropPlot[];
  isOnline: boolean;
  onQueued: (message: string) => void;
  onSavedOnline: () => void;
  onUnauthorized: () => void;
}

const INPUT_CLASS =
  "min-h-12 w-full rounded-lg border border-fp-border bg-fp-bg px-3 text-sm text-fp-text focus:border-fp-green focus:outline-none";

function makeClientUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const rand = Math.floor(Math.random() * 16);
    const val = ch === "x" ? rand : (rand & 0x3) | 0x8;
    return val.toString(16);
  });
}

export function OfflineLogForm({
  plots,
  isOnline,
  onQueued,
  onSavedOnline,
  onUnauthorized,
}: OfflineLogFormProps) {
  const [plotId, setPlotId] = useState("");
  const resolvedPlotId =
    plotId && plots.some((p) => p.id === plotId) ? plotId : (plots[0]?.id ?? "");
  const [category, setCategory] = useState<CropLogCategoryValue>("FERTILIZER");
  const [summary, setSummary] = useState("");
  const [amountText, setAmountText] = useState("");
  const [loggedDate, setLoggedDate] = useState(getTodayIsoUtc());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);

  const stopTracksAndTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
  };

  useEffect(() => stopTracksAndTimer, []);

  if (plots.length === 0) return null;

  const targetPlot = plots.find((p) => p.id === resolvedPlotId) ?? plots[0];
  const parsedAmount = amountText.trim() ? Number(amountText.trim()) : null;
  const amountValid = parsedAmount === null || (Number.isFinite(parsedAmount) && parsedAmount >= 0);
  const canSave = resolvedPlotId.length > 0 && summary.trim().length >= 2 && amountValid;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave || saving || !targetPlot) return;
    setSaving(true);
    setError(null);

    const payload = {
      plotId: targetPlot.id,
      plotCropName: targetPlot.cropName,
      category,
      summary: summary.trim(),
      amountNgn: parsedAmount,
      loggedDate,
    };

    try {
      if (!isOnline) {
        await enqueueOfflineTextLog(payload);
        setSummary("");
        setAmountText("");
        onQueued("Saved offline. It will sync automatically when signal returns.");
        return;
      }

      const clientId = makeClientUuid();
      const res = await fetch("/api/crops/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId,
          plotId: payload.plotId,
          category: payload.category,
          summary: payload.summary,
          amountNgn: payload.amountNgn,
          loggedDate: payload.loggedDate,
          source: "manual",
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Could not save log entry.");
        return;
      }
      setSummary("");
      setAmountText("");
      onSavedOnline();
    } catch {
      await enqueueOfflineTextLog(payload);
      setSummary("");
      setAmountText("");
      onQueued("No signal reached. Saved offline and queued to sync automatically.");
    } finally {
      setSaving(false);
    }
  }

  async function handleStartVoice() {
    setError(null);
    if (!targetPlot || typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError("Voice capture is unavailable on this browser. Use text logging instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = pickSupportedAudioMimeType();
      const recorder = new MediaRecorder(stream, {
        ...(mimeType ? { mimeType } : {}),
        audioBitsPerSecond: OFFLINE_VOICE_BITRATE_BPS,
      });
      streamRef.current = stream;
      recorderRef.current = recorder;
      chunksRef.current = [];
      startedAtRef.current = Date.now();
      setElapsedSeconds(0);
      setRecording(true);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const durationSeconds = Math.min(
          MAX_OFFLINE_VOICE_SECONDS,
          Math.max(1, (Date.now() - startedAtRef.current) / 1000),
        );
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        stopTracksAndTimer();
        setRecording(false);
        void (async () => {
          if (blob.size < MIN_VOICE_BYTES) {
            setError("Voice clip was empty. Please try again or type a text log.");
            return;
          }
          if (blob.size >= MAX_OFFLINE_VOICE_BYTES) {
            setError("Voice clip exceeded 100 KB. Record a shorter note.");
            return;
          }
          const normalized = normalizeAudioMimeType(blob.type);
          if (!normalized) {
            setError("Unsupported audio format. Use text logging instead.");
            return;
          }
          const dataBase64 = await audioBlobToBase64(blob);
          const result = await enqueueOfflineVoiceLog({
            plotId: targetPlot.id,
            plotCropName: targetPlot.cropName,
            category,
            loggedDate,
            mimeType: normalized,
            dataBase64,
            sizeBytes: blob.size,
            durationSeconds,
          });
          if (!result.ok) {
            setError(result.error);
            return;
          }
          onQueued("Voice log saved offline (<100 KB). It will transcribe and sync online.");
        })();
      };

      recorder.start();
      timerRef.current = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAtRef.current) / 1000);
        setElapsedSeconds(Math.min(MAX_OFFLINE_VOICE_SECONDS, elapsed));
        if (elapsed >= MAX_OFFLINE_VOICE_SECONDS) recorder.stop();
      }, 250);
    } catch {
      stopTracksAndTimer();
      setRecording(false);
      setError("Could not access microphone. Text logging is still ready.");
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      data-testid="offline-log-form"
      aria-label="Quick crop activity log"
      className="rounded-xl border border-fp-border bg-fp-surface p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-fp-text">Quick Activity Log</h3>
        <span className="text-[11px] font-medium text-fp-text-muted">Works offline & online</span>
      </div>

      {error ? (
        <p role="alert" className="mt-2 text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="quick-log-plot" className="mb-1 block text-xs font-semibold">
            Plot
          </label>
          <select
            id="quick-log-plot"
            value={resolvedPlotId}
            onChange={(e) => setPlotId(e.target.value)}
            className={INPUT_CLASS}
          >
            {plots.map((plot) => (
              <option key={plot.id} value={plot.id}>
                {plot.cropName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="quick-log-category" className="mb-1 block text-xs font-semibold">
            Category
          </label>
          <select
            id="quick-log-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as CropLogCategoryValue)}
            className={INPUT_CLASS}
          >
            {CROP_LOG_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {CROP_LOG_CATEGORY_LABELS[item]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-2">
        <label htmlFor="quick-log-summary" className="mb-1 block text-xs font-semibold">
          What did you do? *
        </label>
        <input
          id="quick-log-summary"
          type="text"
          maxLength={200}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="e.g. Applied 2 bags of NPK fertilizer"
          className={INPUT_CLASS}
        />
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="quick-log-amount" className="mb-1 block text-xs font-semibold">
            Cost (₦)
          </label>
          <input
            id="quick-log-amount"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={amountText}
            onChange={(e) => setAmountText(e.target.value)}
            placeholder="Optional"
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="quick-log-date" className="mb-1 block text-xs font-semibold">
            Date
          </label>
          <input
            id="quick-log-date"
            type="date"
            value={loggedDate}
            onChange={(e) => setLoggedDate(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={!canSave || saving || recording}
          className="inline-flex min-h-12 flex-1 items-center justify-center rounded-lg bg-fp-green px-4 text-xs font-semibold text-fp-on-green hover:bg-fp-green-hover disabled:opacity-50"
        >
          {saving ? "Saving..." : isOnline ? "Save Log" : "Queue Offline Log"}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => (recording ? recorderRef.current?.stop() : void handleStartVoice())}
          className={`inline-flex min-h-12 items-center justify-center rounded-lg border px-3 text-xs font-semibold ${
            recording
              ? "border-red-600 bg-red-600 text-white"
              : "border-fp-border bg-fp-bg text-fp-text hover:bg-fp-surface"
          }`}
        >
          {recording
            ? `Stop (${formatVoiceTimer(elapsedSeconds)}/0:30)`
            : "Record Voice Log (<=30s)"}
        </button>
      </div>
    </form>
  );
}
