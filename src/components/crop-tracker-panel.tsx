"use client";

import { useEffect, useState } from "react";
import { CropPlotCard } from "@/components/crop-plot-card";
import { CropPlotForm, type CropPlotFormPayload } from "@/components/crop-plot-form";
import {
  CROP_LOG_CATEGORY_LABELS,
  formatNgnAmount,
  formatPlantingDateLabel,
  type PublicCropLog,
  type PublicCropPlot,
} from "@/lib/crops/validation";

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

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [plotsRes, logsRes] = await Promise.all([
          fetch("/api/crops?includeArchived=true"),
          fetch("/api/crops/logs"),
        ]);
        if (plotsRes.status === 401 || logsRes.status === 401) {
          if (active) onUnauthorized();
          return;
        }
        const plotsData = (await plotsRes.json()) as PlotApiResponse;
        if (!active) return;
        if (!plotsRes.ok || !plotsData.ok || !plotsData.plots) {
          setLoadError(plotsData.error ?? "Could not load your crop plots.");
          return;
        }
        setPlots(plotsData.plots);

        if (logsRes.ok) {
          const logsData = (await logsRes.json()) as { ok: boolean; logs?: PublicCropLog[] };
          if (active && logsData.ok && logsData.logs) {
            setRecentLogs(logsData.logs);
          }
        }
      } catch {
        if (active) setLoadError("Network error. Check your signal and try again.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [onUnauthorized]);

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
      setPlots((prev) =>
        isEdit ? prev.map((p) => (p.id === savedPlot.id ? savedPlot : p)) : [savedPlot, ...prev],
      );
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
      if (!archived && nextPlots.every((p) => !p.archivedAt)) {
        setShowArchived(false);
      }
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

      {archivedPlots.length > 0 || showArchived ? (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowArchived(false)}
            className={`inline-flex min-h-12 flex-1 items-center justify-center rounded-lg border px-3 text-xs font-semibold ${
              !showArchived
                ? "border-fp-green bg-fp-green-soft text-fp-green"
                : "border-fp-border bg-fp-bg text-fp-text-muted"
            }`}
          >
            Active ({activePlots.length})
          </button>
          <button
            type="button"
            onClick={() => setShowArchived(true)}
            className={`inline-flex min-h-12 flex-1 items-center justify-center rounded-lg border px-3 text-xs font-semibold ${
              showArchived
                ? "border-fp-green bg-fp-green-soft text-fp-green"
                : "border-fp-border bg-fp-bg text-fp-text-muted"
            }`}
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
