"use client";

import { useEffect, useRef, type ChangeEvent, type FormEvent } from "react";
import { CropLogConfirmCard } from "@/components/crop-log-confirm-card";
import { ExtensionEscalationCard } from "@/components/extension-escalation-card";
import type { EscalationCard, GroundingSource } from "@/lib/ai/validation";
import type { PendingCropLogCard, PublicCropPlot } from "@/lib/crops/validation";
import { formatFileSize, type CompressedCropImage } from "@/lib/offline/image-compression";
import { formatVoiceTimer, MAX_VOICE_SECONDS } from "@/lib/offline/voice-recorder";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  imagePreviewUrl?: string;
  blocked?: boolean;
  requiresAgeConfirmation?: boolean;
  originalPrompt?: string;
  pendingLogCard?: PendingCropLogCard | null;
  groundingSources?: GroundingSource[];
  escalationCard?: EscalationCard | null;
  isError?: boolean;
}

export interface AiChatApiResponse {
  ok: boolean;
  threadId?: string;
  threadTitle?: string;
  assistantMessageId?: string;
  imageUrl?: string;
  reply?: string;
  error?: string;
  blocked?: boolean;
  requiresAgeConfirmation?: boolean;
  pendingLogCard?: PendingCropLogCard | null;
  groundingSources?: GroundingSource[];
  escalationCard?: EscalationCard | null;
  safetyNotice?: string;
  retryAfterSeconds?: number;
}

interface AiChatMessagesProps {
  messages: ChatMessage[];
  activePlots: PublicCropPlot[];
  busy: boolean;
  playingId: string | null;
  loadingSpeechId: string | null;
  cachedAudioIds: Set<string>;
  speechError: string | null;
  onConfirm18Plus: (messageId: string, originalPrompt: string) => void;
  onLogSaved: (messageId: string, savedCard: PendingCropLogCard) => void;
  onLogDismissed: (messageId: string) => void;
  onToggleSpeak: (messageId: string, text: string) => void;
  onUnauthorized: () => void;
}

export function AiChatMessages({
  messages,
  activePlots,
  busy,
  playingId,
  loadingSpeechId,
  cachedAudioIds,
  speechError,
  onConfirm18Plus,
  onLogSaved,
  onLogDismissed,
  onToggleSpeak,
  onUnauthorized,
}: AiChatMessagesProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length === 0 && !busy) return;
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, busy]);

  if (messages.length === 0 && !busy) return null;

  return (
    <div
      role="log"
      aria-live="polite"
      aria-relevant="additions"
      aria-label="FarmPulse AI conversation"
      className="mx-auto flex w-full max-w-3xl flex-col gap-3"
    >
      {messages.map((message) => {
        const isUser = message.role === "user";
        const bubbleClass = isUser
          ? "self-end bg-fp-green text-fp-on-green"
          : message.isError
            ? "self-start border border-red-300 bg-red-50 text-red-900"
            : message.blocked || message.requiresAgeConfirmation
              ? "self-start border border-fp-border bg-fp-surface text-fp-text"
              : "self-start border border-fp-border bg-fp-bg text-fp-text";

        return (
          <div
            key={message.id}
            data-testid={isUser ? "chat-user-message" : "chat-assistant-message"}
            className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words ${bubbleClass}`}
          >
            {message.imagePreviewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={message.imagePreviewUrl}
                alt="Uploaded crop photo"
                className="mb-2 max-h-56 w-auto rounded-lg object-cover"
              />
            ) : null}
            <p>{message.content}</p>
            {!isUser && message.content.includes("Safety notice:") ? (
              <p
                data-testid="chat-ppe-notice-badge"
                className="mt-2 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-950"
              >
                PPE & pre-harvest waiting period required. Follow label dosage only.
              </p>
            ) : null}
            {!isUser && message.groundingSources && message.groundingSources.length > 0 ? (
              <div
                data-testid="chat-grounding-sources"
                className="mt-2 flex flex-wrap items-center gap-1.5"
              >
                <span className="text-[10px] font-semibold uppercase tracking-wide text-fp-text-muted">
                  Sources:
                </span>
                {message.groundingSources.map((src) => (
                  <span
                    key={src.id}
                    className="rounded-full bg-fp-green-soft px-2 py-0.5 text-[10px] font-semibold text-fp-green"
                  >
                    {src.institution} · {src.title}
                  </span>
                ))}
              </div>
            ) : null}
            {!isUser && message.escalationCard ? (
              <ExtensionEscalationCard card={message.escalationCard} />
            ) : null}
            {message.requiresAgeConfirmation && message.originalPrompt ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => onConfirm18Plus(message.id, message.originalPrompt ?? "")}
                className="mt-3 inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-lg bg-fp-green px-4 text-sm font-semibold text-fp-on-green transition-colors hover:bg-fp-green-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                I am 18 or older — Show instructions
              </button>
            ) : null}
            {!isUser && !message.isError && message.content ? (
              <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-fp-border/60 pt-2">
                <button
                  type="button"
                  data-testid="chat-listen-button"
                  aria-label={
                    playingId === message.id
                      ? "Stop spoken reply"
                      : loadingSpeechId === message.id
                        ? "Preparing spoken reply"
                        : "Listen to reply"
                  }
                  onClick={() => onToggleSpeak(message.id, message.content)}
                  className="inline-flex min-h-12 cursor-pointer items-center gap-1.5 rounded-lg border border-fp-border bg-fp-surface px-3 text-xs font-semibold text-fp-text hover:bg-fp-green-soft hover:text-fp-green"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M11 5L6 9H2V15H6L11 19V5Z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M15.5 8.5C16.8 9.8 16.8 14.2 15.5 15.5"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span>
                    {playingId === message.id
                      ? "Stop"
                      : loadingSpeechId === message.id
                        ? "Loading..."
                        : "Listen"}
                  </span>
                </button>
                {cachedAudioIds.has(message.id) ? (
                  <span
                    data-testid="chat-audio-cached-badge"
                    className="rounded-full bg-fp-green-soft px-2.5 py-0.5 text-[11px] font-semibold text-fp-green"
                  >
                    Cached offline
                  </span>
                ) : null}
              </div>
            ) : null}
            {!isUser && message.pendingLogCard ? (
              <CropLogConfirmCard
                messageId={message.id}
                card={message.pendingLogCard}
                plots={activePlots}
                onSaved={onLogSaved}
                onDismiss={onLogDismissed}
                onUnauthorized={onUnauthorized}
              />
            ) : null}
          </div>
        );
      })}

      {speechError ? (
        <p role="alert" className="text-xs font-medium text-red-700">
          {speechError}
        </p>
      ) : null}

      {busy ? (
        <div
          role="status"
          data-testid="chat-loading"
          className="self-start rounded-2xl border border-fp-border bg-fp-surface px-4 py-3 text-sm text-fp-text-muted"
        >
          Thinking...
        </div>
      ) : null}

      <div ref={endRef} />
    </div>
  );
}

interface AiChatComposerProps {
  prompt: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  busy: boolean;
  compressing: boolean;
  recording: boolean;
  transcribing: boolean;
  elapsedSeconds: number;
  attachedImage: CompressedCropImage | null;
  imageError: string | null;
  voiceError: string | null;
  onPromptChange: (value: string) => void;
  onPromptBlur: () => void;
  onFileSelected: (file: File) => void;
  onRemoveImage: () => void;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onCancelRecording: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function AiChatComposer({
  prompt,
  inputRef,
  busy,
  compressing,
  recording,
  transcribing,
  elapsedSeconds,
  attachedImage,
  imageError,
  voiceError,
  onPromptChange,
  onPromptBlur,
  onFileSelected,
  onRemoveImage,
  onStartRecording,
  onStopRecording,
  onCancelRecording,
  onSubmit,
}: AiChatComposerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canSend =
    !busy &&
    !compressing &&
    !recording &&
    !transcribing &&
    (prompt.trim().length > 0 || attachedImage !== null);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) onFileSelected(file);
  }

  return (
    <div className="border-t border-fp-border bg-fp-bg px-4 py-3">
      <div className="mx-auto max-w-3xl space-y-2">
        {imageError || voiceError ? (
          <p
            role="alert"
            data-testid={imageError ? "chat-image-error" : "chat-voice-error"}
            className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-900"
          >
            {imageError ?? voiceError}
          </p>
        ) : null}

        {compressing ? (
          <p role="status" className="text-xs font-medium text-fp-text-muted">
            Shrinking photo for faster upload...
          </p>
        ) : null}

        {transcribing ? (
          <p
            role="status"
            data-testid="chat-voice-transcribing"
            className="text-xs font-medium text-fp-text-muted"
          >
            Transcribing your voice note...
          </p>
        ) : null}

        {recording ? (
          <div
            data-testid="chat-voice-bar"
            className="flex items-center justify-between gap-2 rounded-lg border border-fp-green bg-fp-green-soft px-3 py-2"
          >
            <span className="flex items-center gap-2 text-xs font-semibold text-fp-green tabular-nums">
              <span className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-red-600" />
              Recording {formatVoiceTimer(elapsedSeconds)} / {formatVoiceTimer(MAX_VOICE_SECONDS)}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCancelRecording}
                className="inline-flex min-h-12 cursor-pointer items-center rounded-lg border border-fp-border bg-fp-bg px-3 text-xs font-semibold text-fp-text hover:bg-fp-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onStopRecording}
                className="inline-flex min-h-12 cursor-pointer items-center rounded-lg bg-fp-green px-3 text-xs font-semibold text-fp-on-green hover:bg-fp-green-hover"
              >
                Stop & Transcribe
              </button>
            </div>
          </div>
        ) : null}

        {attachedImage ? (
          <div
            data-testid="chat-image-preview"
            className="flex items-center justify-between gap-3 rounded-lg border border-fp-border bg-fp-surface p-2"
          >
            <div className="flex min-w-0 items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={attachedImage.previewUrl}
                alt="Selected crop photo preview"
                className="h-12 w-12 shrink-0 rounded-md object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-fp-text">
                  {attachedImage.originalName}
                </p>
                <p data-testid="chat-image-meta" className="text-xs text-fp-text-muted">
                  {attachedImage.width}×{attachedImage.height}px ·{" "}
                  {formatFileSize(attachedImage.sizeBytes)}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Remove attached photo"
              disabled={busy}
              onClick={onRemoveImage}
              className="inline-flex min-h-12 min-w-12 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-fp-border bg-fp-bg text-sm font-semibold text-fp-text hover:bg-fp-surface disabled:opacity-60"
            >
              ×
            </button>
          </div>
        ) : null}

        <form
          onSubmit={onSubmit}
          aria-label="FarmPulse AI chat"
          aria-busy={busy || compressing || transcribing}
          className="flex items-center gap-2"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/webp,image/jpeg,.png,.webp,.jpg,.jpeg"
            aria-label="Upload crop photo"
            data-testid="chat-image-input"
            onChange={handleFileChange}
            className="sr-only"
          />
          <button
            type="button"
            aria-label="Attach crop photo"
            disabled={busy || compressing || recording || transcribing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-12 min-w-12 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-fp-border bg-fp-bg text-fp-text transition-colors hover:bg-fp-surface disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M4 7H7L9 4H15L17 7H20C21.1 7 22 7.9 22 9V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V9C2 7.9 2.9 7 4 7Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="13.5" r="3.5" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>

          <div
            data-testid="chat-input-wrapper"
            className="flex min-h-12 min-w-0 flex-1 items-center rounded-lg border border-fp-border bg-fp-bg pr-1 focus-within:border-fp-green focus-within:outline-2 focus-within:outline-fp-green"
          >
            <label htmlFor="dashboard-chat-input" className="sr-only">
              Ask FarmPulse AI
            </label>
            <input
              ref={inputRef}
              id="dashboard-chat-input"
              name="prompt"
              type="text"
              value={prompt}
              disabled={busy || transcribing}
              onChange={(event) => onPromptChange(event.target.value)}
              onBlur={onPromptBlur}
              placeholder="Ask about your crops or use voice..."
              className="min-h-12 min-w-0 flex-1 bg-transparent px-3 text-base text-fp-text placeholder:text-fp-text-muted focus:outline-none disabled:opacity-60"
            />
            <button
              type="button"
              aria-label={recording ? "Stop voice recording" : "Record voice prompt"}
              data-testid="chat-mic-button"
              disabled={busy || compressing || transcribing}
              onClick={recording ? onStopRecording : onStartRecording}
              className={`inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                recording
                  ? "bg-red-600 text-white hover:bg-red-700"
                  : "text-fp-text-muted hover:bg-fp-surface hover:text-fp-green"
              }`}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect
                  x="9"
                  y="3"
                  width="6"
                  height="11"
                  rx="3"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="M5 11C5 14.866 8.134 18 12 18C15.866 18 19 14.866 19 11M12 18V21M9 21H15"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>

          <button
            type="submit"
            disabled={!canSend}
            className="inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-fp-green px-5 text-base font-semibold text-fp-on-green transition-colors hover:bg-fp-green-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Sending..." : "Send"}
          </button>
        </form>
      </div>
    </div>
  );
}
