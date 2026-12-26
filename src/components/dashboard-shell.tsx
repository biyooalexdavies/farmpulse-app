"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  AiChatComposer,
  AiChatMessages,
  type AiChatApiResponse,
  type ChatMessage,
} from "@/components/ai-chat-panel";
import { AuthProvider, useAuth } from "@/components/auth-provider";
import { BuyerMarketplacePanel } from "@/components/buyer-marketplace-panel";
import { CropTrackerPanel } from "@/components/crop-tracker-panel";
import {
  DashboardSidebar,
  type BuyerDashboardTab,
  type FarmerDashboardTab,
} from "@/components/dashboard-sidebar";
import { FarmerListingsPanel } from "@/components/farmer-listings-panel";
import { OrdersPanel } from "@/components/orders-panel";
import { useReplySpeech } from "@/components/use-reply-speech";
import { useVoiceRecorder } from "@/components/use-voice-recorder";
import type { ChatThreadSummary, PersistedChatMessage } from "@/lib/ai/chat-history";
import type { PendingCropLogCard, PublicCropPlot } from "@/lib/crops/validation";
import { compressCropImage, type CompressedCropImage } from "@/lib/offline/image-compression";
import type { PublicUser } from "@/lib/auth/serialize";
import type { ActiveRoleValue } from "@/lib/auth/validation";

const FARMER_BOTTOM_TABS = ["AI Chat", "Crops", "Listings", "Orders"] as const;
const BUYER_BOTTOM_TABS = ["Marketplace", "Orders", "Saved", "Profile"] as const;

function makeMessageId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function mapPersistedMessages(rows: PersistedChatMessage[]): ChatMessage[] {
  return rows.map((row) => ({
    id: row.id,
    role: row.role,
    content: row.content,
    imagePreviewUrl: row.imageUrl ?? undefined,
    blocked: row.blocked,
    requiresAgeConfirmation: row.requiresAgeConfirmation,
    originalPrompt: row.originalPrompt ?? undefined,
    pendingLogCard: row.pendingLogCard ?? null,
    groundingSources: row.groundingSources,
    escalationCard: row.escalationCard ?? null,
  }));
}

function upsertThread(
  list: ChatThreadSummary[],
  threadId: string,
  title: string,
): ChatThreadSummary[] {
  const nowIso = new Date().toISOString();
  const existing = list.find((item) => item.id === threadId);
  const updated: ChatThreadSummary = {
    id: threadId,
    title: existing?.title || title,
    createdAt: existing?.createdAt ?? nowIso,
    updatedAt: nowIso,
  };
  return [updated, ...list.filter((item) => item.id !== threadId)];
}

function DashboardShellContent() {
  const router = useRouter();
  const { user, switchingRole, authError, clearAuthError, switchRole, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [farmerTab, setFarmerTab] = useState<FarmerDashboardTab>("chat");
  const [buyerTab, setBuyerTab] = useState<BuyerDashboardTab>("marketplace");
  const [prompt, setPrompt] = useState("");
  const [threads, setThreads] = useState<ChatThreadSummary[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activePlots, setActivePlots] = useState<PublicCropPlot[]>([]);
  const [attachedImage, setAttachedImage] = useState<CompressedCropImage | null>(null);
  const [compressingImage, setCompressingImage] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [chatBusy, setChatBusy] = useState(false);
  const chatInputRef = useRef<HTMLInputElement>(null);

  const handleVoiceTranscript = useCallback((transcript: string) => {
    setPrompt((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
    window.setTimeout(() => chatInputRef.current?.focus(), 0);
  }, []);

  const handleUnauthorized = useCallback(() => {
    router.push("/auth");
  }, [router]);

  const voice = useVoiceRecorder({
    onTranscript: handleVoiceTranscript,
    onUnauthorized: handleUnauthorized,
  });

  const speech = useReplySpeech({
    lowDataMode: user.lowDataMode,
    onUnauthorized: handleUnauthorized,
  });

  const canSwitch = user.hasFarmerRole && user.hasBuyerRole;
  const bottomTabs = user.activeRole === "BUYER" ? BUYER_BOTTOM_TABS : FARMER_BOTTOM_TABS;

  const loadThreadMessages = useCallback(
    async (threadId: string) => {
      try {
        const res = await fetch(`/api/ai/threads?threadId=${encodeURIComponent(threadId)}`);
        if (res.status === 401) {
          router.push("/auth");
          return;
        }
        const data = (await res.json()) as {
          ok: boolean;
          messages?: PersistedChatMessage[];
        };
        if (!res.ok || !data.ok || !data.messages) return;
        setActiveThreadId(threadId);
        setMessages(mapPersistedMessages(data.messages));
      } catch {
        // Ignore transient offline history load failures.
      }
    },
    [router],
  );

  useEffect(() => {
    if (user.activeRole !== "FARMER") return;
    let active = true;
    void (async () => {
      try {
        const res = await fetch("/api/ai/threads");
        if (res.status === 401) {
          router.push("/auth");
          return;
        }
        const data = (await res.json()) as { ok: boolean; threads?: ChatThreadSummary[] };
        if (!active || !res.ok || !data.ok || !data.threads) return;
        setThreads(data.threads);
        if (data.threads[0]) {
          await loadThreadMessages(data.threads[0].id);
        }
      } catch {
        // Ignore transient offline history load failures.
      }
    })();
    return () => {
      active = false;
    };
  }, [user.activeRole, router, loadThreadMessages]);

  useEffect(() => {
    if (user.activeRole !== "FARMER") return;
    let active = true;
    void (async () => {
      try {
        const res = await fetch("/api/crops");
        if (!active || !res.ok) return;
        const data = (await res.json()) as { ok: boolean; plots?: PublicCropPlot[] };
        if (active && data.ok && data.plots) {
          setActivePlots(data.plots);
        }
      } catch {
        // Ignore transient offline plot load failures.
      }
    })();
    return () => {
      active = false;
    };
  }, [user.activeRole, farmerTab]);

  async function handleFileSelected(file: File) {
    setImageError(null);
    setCompressingImage(true);
    try {
      const result = await compressCropImage(file);
      if (!result.ok) {
        setAttachedImage(null);
        setImageError(result.error);
        return;
      }
      setAttachedImage(result.data);
    } finally {
      setCompressingImage(false);
    }
  }

  async function sendChatMessage(
    text: string,
    ageConfirmed18Plus: boolean,
    image: CompressedCropImage | null,
  ) {
    setChatBusy(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          ageConfirmed18Plus,
          ...(activeThreadId ? { threadId: activeThreadId } : {}),
          ...(image
            ? {
                image: {
                  mimeType: image.mimeType,
                  dataBase64: image.dataBase64,
                  width: image.width,
                  height: image.height,
                  originalName: image.originalName.slice(0, 120),
                },
              }
            : {}),
        }),
      });
      if (res.status === 401) {
        router.push("/auth");
        return;
      }
      const data = (await res.json()) as AiChatApiResponse;
      if (!res.ok || !data.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: makeMessageId(),
            role: "assistant",
            content: data.error ?? "Could not reach FarmPulse AI. Please try again.",
            isError: true,
          },
        ]);
        return;
      }
      if (data.threadId) {
        setActiveThreadId(data.threadId);
        setThreads((prev) => upsertThread(prev, data.threadId!, data.threadTitle ?? text));
      }
      const replyId = data.assistantMessageId ?? makeMessageId();
      const replyText = data.reply ?? "";
      setMessages((prev) => [
        ...prev,
        {
          id: replyId,
          role: "assistant",
          content: replyText,
          blocked: data.blocked,
          requiresAgeConfirmation: data.requiresAgeConfirmation,
          originalPrompt: data.requiresAgeConfirmation ? text : undefined,
          pendingLogCard: data.pendingLogCard ?? null,
          groundingSources: data.groundingSources,
          escalationCard: data.escalationCard ?? null,
        },
      ]);
      if (speech.autoPlayEnabled && replyText) {
        void speech.toggleSpeak(replyId, replyText);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: makeMessageId(),
          role: "assistant",
          content: "Network error. Check your signal and try again.",
          isError: true,
        },
      ]);
    } finally {
      setChatBusy(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = prompt.trim();
    if ((!trimmed && !attachedImage) || chatBusy || compressingImage) return;
    const imageToSend = attachedImage;
    setPrompt("");
    setAttachedImage(null);
    setImageError(null);
    setMessages((prev) => [
      ...prev,
      {
        id: makeMessageId(),
        role: "user",
        content: trimmed || "Please inspect this crop photo.",
        imagePreviewUrl: imageToSend?.previewUrl,
      },
    ]);
    void sendChatMessage(trimmed, false, imageToSend);
  }

  function handleConfirm18Plus(messageId: string, originalPrompt: string) {
    if (!originalPrompt || chatBusy) return;
    setMessages((prev) =>
      prev.map((item) =>
        item.id === messageId ? { ...item, requiresAgeConfirmation: false } : item,
      ),
    );
    void sendChatMessage(originalPrompt, true, null);
  }

  function handleLogSaved(messageId: string, savedCard: PendingCropLogCard) {
    setMessages((prev) =>
      prev.map((item) => (item.id === messageId ? { ...item, pendingLogCard: savedCard } : item)),
    );
  }

  function handleLogDismissed(messageId: string) {
    setMessages((prev) =>
      prev.map((item) => (item.id === messageId ? { ...item, pendingLogCard: null } : item)),
    );
  }

  function handleNewChat() {
    speech.stopSpeech();
    voice.cancelRecording();
    voice.clearVoiceError();
    setActiveThreadId(null);
    setMessages([]);
    setPrompt("");
    setAttachedImage(null);
    setImageError(null);
  }

  async function handleSwitchRole(targetRole: ActiveRoleValue) {
    setRoleMenuOpen(false);
    await switchRole(targetRole);
  }

  return (
    <div className="flex h-dvh min-h-screen w-full overflow-hidden bg-fp-bg text-fp-text">
      <DashboardSidebar
        user={user}
        mobileOpen={mobileOpen}
        desktopCollapsed={desktopCollapsed}
        switchingRole={switchingRole}
        farmerTab={farmerTab}
        threads={threads}
        activeThreadId={activeThreadId}
        onSelectFarmerTab={setFarmerTab}
        onNewChat={() => {
          setFarmerTab("chat");
          handleNewChat();
        }}
        onSelectThread={(threadId) => {
          setFarmerTab("chat");
          void loadThreadMessages(threadId);
        }}
        onCloseMobile={() => setMobileOpen(false)}
        onToggleDesktop={() => setDesktopCollapsed((prev) => !prev)}
        onSwitchRole={(role) => void handleSwitchRole(role)}
        onSignOut={() => void signOut()}
      />

      <div className="flex min-w-0 flex-1 flex-col bg-fp-bg">
        <header className="relative flex items-center justify-between gap-2 border-b border-fp-border bg-fp-bg px-4 py-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-expanded={mobileOpen}
              aria-controls="mobile-dashboard-sidebar"
              aria-label="Open sidebar"
              onClick={() => setMobileOpen(true)}
              className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg text-fp-text hover:bg-fp-surface md:hidden"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 7H20M4 12H20M4 17H20"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            {desktopCollapsed ? (
              <button
                type="button"
                aria-label="Expand sidebar"
                onClick={() => setDesktopCollapsed(false)}
                className="hidden min-h-12 min-w-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg text-fp-text hover:bg-fp-surface md:inline-flex"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M9 6L15 12L9 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            ) : null}

            <h1 className="text-base font-bold text-fp-text">
              {user.activeRole === "BUYER" ? "Buyer Marketplace" : "Farmer Dashboard"}
            </h1>
          </div>

          {user.activeRole === "FARMER" && farmerTab === "chat" ? (
            <button
              type="button"
              data-testid="voice-mode-toggle"
              aria-pressed={speech.voiceMode}
              onClick={() => speech.setVoiceMode((prev) => !prev)}
              className={`inline-flex min-h-12 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${
                speech.voiceMode
                  ? "border-fp-green bg-fp-green-soft text-fp-green"
                  : "border-fp-border bg-fp-bg text-fp-text-muted hover:bg-fp-surface"
              }`}
            >
              <span>{speech.voiceMode ? "Voice: On" : "Voice: Off"}</span>
            </button>
          ) : null}

          {canSwitch ? (
            <div className="relative">
              <button
                type="button"
                aria-expanded={roleMenuOpen}
                aria-haspopup="menu"
                aria-controls="profile-role-menu"
                aria-label="Profile role menu"
                disabled={switchingRole}
                onClick={() => setRoleMenuOpen((prev) => !prev)}
                className="inline-flex min-h-12 items-center gap-1 rounded-lg border border-fp-green bg-fp-green-soft px-3 text-sm font-semibold text-fp-green"
              >
                <span>{user.activeRole === "BUYER" ? "Buyer" : "Farmer"}</span>
                <span aria-hidden="true">▾</span>
              </button>

              {roleMenuOpen ? (
                <div
                  id="profile-role-menu"
                  role="menu"
                  aria-label="Switch account role"
                  className="absolute right-0 z-30 mt-2 w-48 rounded-lg border border-fp-border bg-fp-bg p-1 shadow-md"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleSwitchRole("FARMER")}
                    className="flex min-h-12 w-full items-center rounded-md px-3 text-left text-sm font-medium text-fp-text hover:bg-fp-surface"
                  >
                    Farmer View
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleSwitchRole("BUYER")}
                    className="flex min-h-12 w-full items-center rounded-md px-3 text-left text-sm font-medium text-fp-text hover:bg-fp-surface"
                  >
                    Buyer View
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </header>

        <div
          role="alert"
          aria-live="assertive"
          aria-atomic="true"
          className={
            authError
              ? "flex items-center justify-between gap-2 border-b border-fp-border bg-fp-surface px-4 py-2 text-sm text-fp-text"
              : "sr-only"
          }
        >
          <span>{authError ?? ""}</span>
          {authError ? (
            <button
              type="button"
              onClick={clearAuthError}
              className="inline-flex min-h-12 shrink-0 items-center rounded-lg px-3 text-xs font-semibold text-fp-green hover:underline"
            >
              Dismiss
            </button>
          ) : null}
        </div>

        <main
          aria-label="Dashboard main content"
          data-active-role={user.activeRole}
          className="flex-1 overflow-y-auto bg-fp-bg px-4 py-6"
        >
          {user.activeRole === "FARMER" ? (
            farmerTab === "crops" ? (
              <CropTrackerPanel
                defaultState={user.state ?? ""}
                defaultLga={user.lga ?? ""}
                onUnauthorized={handleUnauthorized}
              />
            ) : farmerTab === "listings" ? (
              <FarmerListingsPanel
                defaultState={user.state ?? ""}
                defaultLga={user.lga ?? ""}
                onUnauthorized={handleUnauthorized}
              />
            ) : farmerTab === "orders" ? (
              <OrdersPanel role="FARMER" onUnauthorized={handleUnauthorized} />
            ) : (
              <AiChatMessages
                messages={messages}
                activePlots={activePlots}
                busy={chatBusy}
                playingId={speech.playingId}
                loadingSpeechId={speech.loadingId}
                cachedAudioIds={speech.cachedIds}
                speechError={speech.speechError}
                onConfirm18Plus={handleConfirm18Plus}
                onLogSaved={handleLogSaved}
                onLogDismissed={handleLogDismissed}
                onToggleSpeak={(id, text) => void speech.toggleSpeak(id, text)}
                onUnauthorized={handleUnauthorized}
              />
            )
          ) : buyerTab === "orders" ? (
            <OrdersPanel role="BUYER" onUnauthorized={handleUnauthorized} />
          ) : (
            <BuyerMarketplacePanel
              lowDataMode={user.lowDataMode}
              onOrderPlaced={() => setBuyerTab("orders")}
              onUnauthorized={handleUnauthorized}
            />
          )}
        </main>

        {user.activeRole === "FARMER" && farmerTab === "chat" ? (
          <AiChatComposer
            prompt={prompt}
            inputRef={chatInputRef}
            busy={chatBusy}
            compressing={compressingImage}
            recording={voice.recording}
            transcribing={voice.transcribing}
            elapsedSeconds={voice.elapsedSeconds}
            attachedImage={attachedImage}
            imageError={imageError}
            voiceError={voice.voiceError}
            onPromptChange={setPrompt}
            onPromptBlur={() => setPrompt((prev) => prev.trim())}
            onFileSelected={(file) => void handleFileSelected(file)}
            onRemoveImage={() => {
              setAttachedImage(null);
              setImageError(null);
            }}
            onStartRecording={() => void voice.startRecording()}
            onStopRecording={voice.stopRecording}
            onCancelRecording={voice.cancelRecording}
            onSubmit={handleSubmit}
          />
        ) : null}

        <nav
          aria-label="Bottom navigation"
          className="grid grid-cols-4 border-t border-fp-border bg-fp-bg md:hidden"
        >
          {bottomTabs.map((tab) => {
            const isFarmer = user.activeRole === "FARMER";
            const isActive = isFarmer
              ? (tab === "AI Chat" && farmerTab === "chat") ||
                (tab === "Crops" && farmerTab === "crops") ||
                (tab === "Listings" && farmerTab === "listings") ||
                (tab === "Orders" && farmerTab === "orders")
              : (tab === "Marketplace" && buyerTab === "marketplace") ||
                (tab === "Orders" && buyerTab === "orders");
            const handleTabClick = () => {
              if (isFarmer) {
                if (tab === "AI Chat") setFarmerTab("chat");
                if (tab === "Crops") setFarmerTab("crops");
                if (tab === "Listings") setFarmerTab("listings");
                if (tab === "Orders") setFarmerTab("orders");
              } else {
                if (tab === "Marketplace") setBuyerTab("marketplace");
                if (tab === "Orders") setBuyerTab("orders");
              }
            };
            return (
              <button
                key={tab}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={handleTabClick}
                className={`flex min-h-12 cursor-pointer items-center justify-center px-1 text-xs font-semibold ${
                  isActive ? "bg-fp-green-soft text-fp-green" : "text-fp-text-muted"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export function DashboardShell({ initialUser }: { initialUser: PublicUser }) {
  return (
    <AuthProvider initialUser={initialUser}>
      <DashboardShellContent />
    </AuthProvider>
  );
}
