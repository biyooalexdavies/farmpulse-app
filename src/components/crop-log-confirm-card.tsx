"use client";

import { useState, type FormEvent } from "react";
import {
  CROP_LOG_CATEGORIES,
  CROP_LOG_CATEGORY_LABELS,
  formatNgnAmount,
  getTodayIsoUtc,
  type CropLogCategoryValue,
  type PendingCropLogCard,
  type PublicCropPlot,
} from "@/lib/crops/validation";

interface CropLogConfirmCardProps {
  messageId: string;
  card: PendingCropLogCard;
  plots: PublicCropPlot[];
  onSaved: (messageId: string, savedCard: PendingCropLogCard) => void;
  onDismiss: (messageId: string) => void;
  onUnauthorized: () => void;
}

const INPUT_CLASS =
  "min-h-12 w-full rounded-lg border border-fp-border bg-fp-bg px-3 text-sm text-fp-text focus:border-fp-green focus:outline-none";

export function CropLogConfirmCard({
  messageId,
  card,
  plots,
  onSaved,
  onDismiss,
  onUnauthorized,
}: CropLogConfirmCardProps) {
  const [plotId, setPlotId] = useState("");
  const resolvedPlotId =
    plotId && plots.some((p) => p.id === plotId)
      ? plotId
      : card.suggestedPlotId && plots.some((p) => p.id === card.suggestedPlotId)
        ? card.suggestedPlotId
        : (plots[0]?.id ?? "");
  const [category, setCategory] = useState<CropLogCategoryValue>(card.category);
  const [summary, setSummary] = useState(card.summary);
  const [amountText, setAmountText] = useState(
    card.amountNgn !== null && card.amountNgn !== undefined ? String(card.amountNgn) : "",
  );
  const [loggedDate, setLoggedDate] = useState(card.loggedDate || getTodayIsoUtc());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (card.status === "saved") {
    return (
      <div
        data-testid="crop-log-saved-badge"
        className="mt-3 rounded-lg border border-fp-green bg-fp-green-soft px-3 py-2 text-xs font-semibold text-fp-green"
      >
        Saved to {card.suggestedPlotName ?? "plot"} ({CROP_LOG_CATEGORY_LABELS[card.category]})
        {card.amountNgn !== null && card.amountNgn !== undefined
          ? ` · ${formatNgnAmount(card.amountNgn)}`
          : ""}
      </div>
    );
  }

  const parsedAmount = amountText.trim() ? Number(amountText.trim()) : null;
  const amountValid = parsedAmount === null || (Number.isFinite(parsedAmount) && parsedAmount >= 0);
  const canSave =
    resolvedPlotId.length > 0 &&
    summary.trim().length >= 2 &&
    amountValid &&
    /^\d{4}-\d{2}-\d{2}$/.test(loggedDate);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave || saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/crops/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plotId: resolvedPlotId,
          category,
          summary: summary.trim(),
          amountNgn: parsedAmount,
          quantity: card.quantity ?? null,
          unit: card.unit ?? null,
          loggedDate,
          source: "chat",
          chatMessageId: messageId,
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        log?: { id: string; plotCropName: string };
      };
      if (!res.ok || !data.ok || !data.log) {
        setError(data.error ?? "Could not save this log entry.");
        return;
      }
      onSaved(messageId, {
        ...card,
        category,
        summary: summary.trim(),
        amountNgn: parsedAmount,
        loggedDate,
        suggestedPlotId: resolvedPlotId,
        suggestedPlotName: data.log.plotCropName,
        status: "saved",
        savedLogId: data.log.id,
      });
    } catch {
      setError("Network error. Check your signal and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      data-testid="crop-log-confirm-card"
      aria-label="Confirm crop log entry"
      className="mt-3 rounded-xl border border-fp-green bg-fp-surface p-3 text-fp-text"
    >
      <p className="text-xs font-bold tracking-wide text-fp-green uppercase">Confirm Log Entry</p>

      {plots.length === 0 ? (
        <p className="mt-2 text-xs text-fp-text-muted">
          Add a crop plot in the Crops tab first so you can save this entry.
        </p>
      ) : (
        <div className="mt-2 grid gap-2">
          <div>
            <label htmlFor={`log-plot-${messageId}`} className="mb-1 block text-xs font-semibold">
              Plot
            </label>
            <select
              id={`log-plot-${messageId}`}
              value={resolvedPlotId}
              onChange={(e) => setPlotId(e.target.value)}
              className={INPUT_CLASS}
            >
              {plots.map((plot) => (
                <option key={plot.id} value={plot.id}>
                  {plot.cropName} ({plot.lga})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor={`log-cat-${messageId}`} className="mb-1 block text-xs font-semibold">
                Category
              </label>
              <select
                id={`log-cat-${messageId}`}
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
            <div>
              <label htmlFor={`log-amt-${messageId}`} className="mb-1 block text-xs font-semibold">
                Amount (₦)
              </label>
              <input
                id={`log-amt-${messageId}`}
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
          </div>
          <div>
            <label htmlFor={`log-sum-${messageId}`} className="mb-1 block text-xs font-semibold">
              Summary
            </label>
            <input
              id={`log-sum-${messageId}`}
              type="text"
              maxLength={200}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor={`log-date-${messageId}`} className="mb-1 block text-xs font-semibold">
              Date
            </label>
            <input
              id={`log-date-${messageId}`}
              type="date"
              value={loggedDate}
              onChange={(e) => setLoggedDate(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      )}

      {error ? (
        <p role="alert" className="mt-2 text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}

      <div className="mt-3 flex gap-2">
        {plots.length > 0 ? (
          <button
            type="submit"
            disabled={!canSave || saving}
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-lg bg-fp-green px-3 text-xs font-semibold text-fp-on-green hover:bg-fp-green-hover disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Log"}
          </button>
        ) : null}
        <button
          type="button"
          disabled={saving}
          onClick={() => onDismiss(messageId)}
          className="inline-flex min-h-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-3 text-xs font-semibold text-fp-text hover:bg-fp-surface"
        >
          Dismiss
        </button>
      </div>
    </form>
  );
}
