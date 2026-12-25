"use client";

import {
  formatDaysSincePlanting,
  formatPlantingDateLabel,
  type PublicCropPlot,
} from "@/lib/crops/validation";

interface CropPlotCardProps {
  plot: PublicCropPlot;
  busy: boolean;
  onEdit: (plot: PublicCropPlot) => void;
  onToggleArchive: (plot: PublicCropPlot, archived: boolean) => void;
}

export function CropPlotCard({ plot, busy, onEdit, onToggleArchive }: CropPlotCardProps) {
  return (
    <li data-plot-id={plot.id} className="rounded-xl border border-fp-border bg-fp-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-base font-bold text-fp-text">{plot.cropName}</h3>
          {plot.variety ? (
            <p className="truncate text-xs text-fp-text-muted">Variety: {plot.variety}</p>
          ) : null}
        </div>
        <span className="shrink-0 rounded-full bg-fp-green-soft px-3 py-1 text-xs font-semibold text-fp-green">
          {formatDaysSincePlanting(plot.daysSincePlanting)}
        </span>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-fp-text-muted">
        <div>
          <dt className="font-semibold text-fp-text">Size</dt>
          <dd>
            {plot.sizeValue} {plot.sizeUnit}
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-fp-text">Planted</dt>
          <dd>{formatPlantingDateLabel(plot.plantingDate)}</dd>
        </div>
        <div className="col-span-2">
          <dt className="font-semibold text-fp-text">Location</dt>
          <dd>
            {plot.lga}, {plot.state}
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => onEdit(plot)}
          className="inline-flex min-h-12 flex-1 items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-3 text-xs font-semibold text-fp-text hover:bg-fp-green-soft"
        >
          Edit
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onToggleArchive(plot, !plot.archivedAt)}
          className="inline-flex min-h-12 flex-1 items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-3 text-xs font-semibold text-fp-text hover:bg-fp-surface disabled:opacity-50"
        >
          {busy ? "Updating..." : plot.archivedAt ? "Restore" : "Archive"}
        </button>
      </div>
    </li>
  );
}
