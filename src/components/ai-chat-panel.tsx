"use client";

import { useEffect, useRef, type FormEvent } from "react";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  blocked?: boolean;
  requiresAgeConfirmation?: boolean;
  originalPrompt?: string;
  isError?: boolean;
}

export interface AiChatApiResponse {
  ok: boolean;
  threadId?: string;
  threadTitle?: string;
  reply?: string;
  error?: string;
  blocked?: boolean;
  requiresAgeConfirmation?: boolean;
  safetyNotice?: string;
  retryAfterSeconds?: number;
}

interface AiChatMessagesProps {
  messages: ChatMessage[];
  busy: boolean;
  onConfirm18Plus: (messageId: string, originalPrompt: string) => void;
}

export function AiChatMessages({ messages, busy, onConfirm18Plus }: AiChatMessagesProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length === 0 && !busy) return;
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, busy]);

  if (messages.length === 0 && !busy) {
    return null;
  }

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
            <p>{message.content}</p>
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
          </div>
        );
      })}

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
  busy: boolean;
  onPromptChange: (value: string) => void;
  onPromptBlur: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function AiChatComposer({
  prompt,
  busy,
  onPromptChange,
  onPromptBlur,
  onSubmit,
}: AiChatComposerProps) {
  return (
    <div className="border-t border-fp-border bg-fp-bg px-4 py-3">
      <form
        onSubmit={onSubmit}
        aria-label="FarmPulse AI chat"
        aria-busy={busy}
        className="mx-auto flex max-w-3xl items-center gap-2"
      >
        <label htmlFor="dashboard-chat-input" className="sr-only">
          Ask FarmPulse AI
        </label>
        <input
          id="dashboard-chat-input"
          name="prompt"
          type="text"
          value={prompt}
          disabled={busy}
          onChange={(event) => onPromptChange(event.target.value)}
          onBlur={onPromptBlur}
          placeholder="Ask about your crops or log an activity..."
          className="min-h-12 min-w-0 flex-1 rounded-lg border border-fp-border bg-fp-bg px-3 text-base text-fp-text placeholder:text-fp-text-muted focus:border-fp-green focus:outline-2 focus:outline-fp-green disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={busy || prompt.trim().length === 0}
          className="inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-fp-green px-5 text-base font-semibold text-fp-on-green transition-colors hover:bg-fp-green-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Sending..." : "Send"}
        </button>
      </form>
    </div>
  );
}
