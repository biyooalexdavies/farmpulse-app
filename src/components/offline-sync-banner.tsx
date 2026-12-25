"use client";

import type { OfflineQueueCounts } from "@/lib/offline/sync-queue";

interface OfflineSyncBannerProps {
  isOnline: boolean;
  counts: OfflineQueueCounts;
  syncing: boolean;
  statusMessage: string | null;
  onSyncNow: () => void;
}

export function OfflineSyncBanner({
  isOnline,
  counts,
  syncing,
  statusMessage,
  onSyncNow,
}: OfflineSyncBannerProps) {
  if (isOnline && counts.total === 0 && !statusMessage) {
    return null;
  }

  const label = `${counts.total} log${counts.total === 1 ? "" : "s"} waiting for signal`;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-sync-banner"
      className="flex flex-col gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-amber-950"
    >
      {!isOnline ? (
        <p className="text-xs font-medium leading-relaxed">
          You are offline. AI advice needs internet, but you can record text or short voice crop
          logs now—they will sync automatically when signal returns.
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        {counts.total > 0 ? (
          <span
            data-testid="offline-pending-badge"
            className="inline-flex items-center rounded-full bg-amber-200 px-3 py-1 text-xs font-bold text-amber-950"
          >
            {label}
          </span>
        ) : null}

        {counts.total > 0 ? (
          <button
            type="button"
            disabled={syncing}
            onClick={onSyncNow}
            className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-lg bg-fp-green px-4 text-xs font-semibold text-fp-on-green hover:bg-fp-green-hover disabled:opacity-60"
          >
            {syncing ? "Syncing..." : "Sync Now"}
          </button>
        ) : null}
      </div>

      {statusMessage ? (
        <p data-testid="offline-sync-status" className="text-xs text-amber-900">
          {statusMessage}
        </p>
      ) : null}
    </div>
  );
}
