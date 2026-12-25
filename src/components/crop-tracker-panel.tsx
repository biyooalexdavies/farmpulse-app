"use client";

import { useCallback, useEffect, useState } from "react";
import { CropPlotCard } from "@/components/crop-plot-card";
import { CropPlotForm, type CropPlotFormPayload } from "@/components/crop-plot-form";
import { OfflineLogForm } from "@/components/offline-log-form";
import { OfflineSyncBanner } from "@/components/offline-sync-banner";
import {
  CROP_LOG_CATEGORY_LABELS,
  formatNgnAmount,
  formatPlantingDateLabel,
  type PublicCropLog,
  type PublicCropPlot,
} from "@/lib/crops/validation";
import {
  flushOfflineQueue,
  getOfflineQueueCounts,
  loadOfflineSnapshot,
  saveOfflineSnapshot,
  type OfflineQueueCounts,
} from "@/lib/offline/sync-queue";

interface CropTrackerPanelProps {
  defaultState: string;
  defaultLga: string;
  onUnauthorized: () => void;
}

interface PlotApiResponse {
  ok: boolean;
  error?: string;
  plots?: PublicCropPlot[];
  plot?: PublicCropPlot;
}

const EMPTY_COUNTS: OfflineQueueCounts = { plots: 0, textLogs: 0, voiceLogs: 0, total: 0 };

export function CropTrackerPanel({
  defaultState,
  defaultLga,
  onUnauthorized,
}: CropTrackerPanelProps) {
  const [plots, setPlots] = useState<PublicCropPlot[]>([]);
  const [recentLogs, setRecentLogs] = useState<PublicCropLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingPlot, setEditingPlot] = useState<PublicCropPlot | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [queueCounts, setQueueCounts] = useState<OfflineQueueCounts>(EMPTY_COUNTS);
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  const refreshQueueCounts = useCallback(async () => {
    try {
      setQueueCounts(await getOfflineQueueCounts());
    } catch {
      // Ignore IndexedDB unavailability in restricted browser contexts.
    }
  }, []);

  const refreshFromServer = useCallback(async () => {
    try {
      const [plotsRes, logsRes] = await Promise.all([
        fetch("/api/crops?includeArchived=true"),
        fetch("/api/crops/logs"),
      ]);
      if (plotsRes.status === 401 || logsRes.status === 401) {
        onUnauthorized();
        return;
      }
      const plotsData = (await plotsRes.json()) as PlotApiResponse;
      if (!plotsRes.ok || !plotsData.ok || !plotsData.plots) {
        setLoadError(plotsData.error ?? "Could not load your crop plots.");
        return;
      }
      let nextLogs: PublicCropLog[] = [];
      if (logsRes.ok) {
        const logsData = (await logsRes.json()) as { ok: boolean; logs?: PublicCropLog[] };
        if (logsData.ok && logsData.logs) nextLogs = logsData.logs;
      }
      setPlots(plotsData.plots);
      setRecentLogs(nextLogs);
      setLoadError(null);
      await saveOfflineSnapshot(plotsData.plots, nextLogs).catch(() => {});
    } catch {
      const snapshot = await loadOfflineSnapshot().catch(() => null);
      if (snapshot) {
        setPlots(snapshot.plots);
        setRecentLogs(snapshot.logs);
      }
    } finally {
      setLoading(false);
    }
  }, [onUnauthorized]);

  const runSync = useCallback(async () => {
    setSyncing(true);
    try {
      const result = await flushOfflineQueue();
      setQueueCounts(result.counts);
      if (result.authRequired) {
        setSyncStatus("Please sign in again to sync your saved offline logs.");
        return;
      }
      if (!result.reachable) {
        setSyncStatus("Still waiting for a stable connection.");
        return;
      }
      const syncedTotal = result.syncedPlots + result.syncedTextLogs + result.syncedVoiceLogs;
      if (syncedTotal > 0) {
        setSyncStatus(
          `Synced ${syncedTotal} offline item${syncedTotal === 1 ? "" : "s"}.${result.failedCount > 0 ? ` ${result.failedCount} could not sync yet.` : ""}`,
        );
        await refreshFromServer();
      } else if (result.failedCount > 0) {
        setSyncStatus(`${result.failedCount} item(s) could not sync yet. Will retry online.`);
      } else if (result.counts.total === 0) {
        setSyncStatus(null);
      }
    } finally {
      setSyncing(false);
    }
  }, [refreshFromServer]);

  useEffect(() => {
    let active = true;
    const online = typeof navigator === "undefined" ? true : navigator.onLine;
    void (async () => {
      if (!active) return;
      setIsOnline(online);
      await refreshQueueCounts();
      if (online) {
        await runSync();
        await refreshFromServer();
      } else {
        const snapshot = await loadOfflineSnapshot().catch(() => null);
        if (active && snapshot) {
          setPlots(snapshot.plots);
          setRecentLogs(snapshot.logs);
        }
        if (active) setLoading(false);
      }
    })();

    const onOnline = () => {
      setIsOnline(true);
      void runSync();
    };
    const onOffline = () => setIsOnline(false);
    const onVisible = () => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        setIsOnline(true);
        void runSync();
      }
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refreshFromServer, refreshQueueCounts, runSync]);

  async function handleSave(payload: CropPlotFormPayload) {
    setSaving(true);
    setSaveError(null);
    try {
      const isEdit = Boolean(editingPlot);
      const url = editingPlot ? `/api/crops/${encodeURIComponent(editingPlot.id)}` : "/api/crops";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) return onUnauthorized();
      const data = (await res.json()) as PlotApiResponse;
      if (!res.ok || !data.ok || !data.plot) {
        return setSaveError(data.error ?? "Could not save crop plot.");
      }
      const savedPlot = data.plot;
      const nextPlots = isEdit
        ? plots.map((p) => (p.id === savedPlot.id ? savedPlot : p))
        : [savedPlot, ...plots];
      setPlots(nextPlots);
      await saveOfflineSnapshot(nextPlots, recentLogs).catch(() => {});
      setFormOpen(false);
      setEditingPlot(null);
    } catch {
      setSaveError("Network error. Check your signal and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleArchive(plot: PublicCropPlot, archived: boolean) {
    setBusyId(plot.id);
    setLoadError(null);
    try {
      const res = await fetch(`/api/crops/${encodeURIComponent(plot.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archived }),
      });
      if (res.status === 401) return onUnauthorized();
      const data = (await res.json()) as PlotApiResponse;
      if (!res.ok || !data.ok || !data.plot) {
        return setLoadError(data.error ?? "Could not update crop plot.");
      }
      const updated = data.plot;
      const nextPlots = plots.map((p) => (p.id === updated.id ? updated : p));
      setPlots(nextPlots);
      if (!archived && nextPlots.every((p) => !p.archivedAt)) setShowArchived(false);
      await saveOfflineSnapshot(nextPlots, recentLogs).catch(() => {});
    } catch {
      setLoadError("Network error. Check your signal and try again.");
    } finally {
      setBusyId(null);
    }
  }

  const activePlots = plots.filter((plot) => !plot.archivedAt);
  const archivedPlots = plots.filter((plot) => Boolean(plot.archivedAt));
  const visiblePlots = showArchived ? archivedPlots : activePlots;

  return (
    <section aria-label="Crop Tracker" className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-fp-text">Crop Tracker</h2>
          <p className="text-xs text-fp-text-muted">
            {activePlots.length} active plot{activePlots.length === 1 ? "" : "s"}
            {archivedPlots.length > 0 ? ` · ${archivedPlots.length} archived` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingPlot(null);
            setSaveError(null);
            setFormOpen(true);
          }}
          className="inline-flex min-h-12 items-center justify-center rounded-lg bg-fp-green px-4 text-sm font-semibold text-fp-on-green hover:bg-fp-green-hover"
        >
          + Add Crop
        </button>
      </div>

      <OfflineSyncBanner
        isOnline={isOnline}
        counts={queueCounts}
        syncing={syncing}
        statusMessage={syncStatus}
        onSyncNow={() => void runSync()}
      />

      {archivedPlots.length > 0 || showArchived ? (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowArchived(false)}
            className={`inline-flex min-h-12 flex-1 items-center justify-center rounded-lg border px-3 text-xs font-semibold ${!showArchived ? "border-fp-green bg-fp-green-soft text-fp-green" : "border-fp-border bg-fp-bg text-fp-text-muted"}`}
          >
            Active ({activePlots.length})
          </button>
          <button
            type="button"
            onClick={() => setShowArchived(true)}
            className={`inline-flex min-h-12 flex-1 items-center justify-center rounded-lg border px-3 text-xs font-semibold ${showArchived ? "border-fp-green bg-fp-green-soft text-fp-green" : "border-fp-border bg-fp-bg text-fp-text-muted"}`}
          >
            Archived ({archivedPlots.length})
          </button>
        </div>
      ) : null}

      {formOpen ? (
        <CropPlotForm
          initialPlot={editingPlot}
          defaultState={defaultState}
          defaultLga={defaultLga}
          saving={saving}
          error={saveError}
          onCancel={() => {
            setFormOpen(false);
            setEditingPlot(null);
            setSaveError(null);
          }}
          onSave={(payload) => void handleSave(payload)}
        />
      ) : null}

      {loadError ? (
        <p
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {loadError}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-fp-text-muted">Loading crop plots...</p>
      ) : visiblePlots.length === 0 ? (
        <div className="rounded-xl border border-fp-border bg-fp-surface p-5 text-center">
          <p className="text-sm font-semibold text-fp-text">
            {showArchived ? "No archived plots." : "No crop plots yet."}
          </p>
          <p className="mt-1 text-xs text-fp-text-muted">
            {showArchived
              ? "Archived plots will appear here."
              : "Add any crop you are growing to track its age since planting."}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {visiblePlots.map((plot) => (
            <CropPlotCard
              key={plot.id}
              plot={plot}
              busy={busyId === plot.id}
              onEdit={(target) => {
                setEditingPlot(target);
                setSaveError(null);
                setFormOpen(true);
              }}
              onToggleArchive={(target, archived) => void handleToggleArchive(target, archived)}
            />
          ))}
        </ul>
      )}

      {!loading && activePlots.length > 0 ? (
        <OfflineLogForm
          plots={activePlots}
          isOnline={isOnline}
          onQueued={(msg) => {
            setSyncStatus(msg);
            void refreshQueueCounts();
          }}
          onSavedOnline={() => {
            setSyncStatus("Activity log saved.");
            void refreshFromServer();
          }}
          onUnauthorized={onUnauthorized}
        />
      ) : null}

      {!loading && recentLogs.length > 0 ? (
        <div className="mt-2 border-t border-fp-border pt-4">
          <h3 className="text-sm font-bold text-fp-text">Recent Activity Logs</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {recentLogs.map((log) => (
              <li
                key={log.id}
                data-testid="crop-log-item"
                className="rounded-lg border border-fp-border bg-fp-bg px-3 py-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-fp-text">
                    {log.plotCropName} · {CROP_LOG_CATEGORY_LABELS[log.category]}
                  </span>
                  {log.amountNgn !== null ? (
                    <span className="font-semibold text-fp-green">
                      {formatNgnAmount(log.amountNgn)}
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 text-fp-text-muted">{log.summary}</p>
                <p className="mt-0.5 text-[11px] text-fp-text-muted">
                  {formatPlantingDateLabel(log.loggedDate)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
