"use client";

import { useState, type FormEvent } from "react";
import {
  CROP_SIZE_UNITS,
  getTodayIsoUtc,
  type CropSizeUnit,
  type PublicCropPlot,
} from "@/lib/crops/validation";

export interface CropPlotFormPayload {
  cropName: string;
  variety: string | null;
  sizeValue: number;
  sizeUnit: CropSizeUnit;
  plantingDate: string;
  state: string;
  lga: string;
}

interface CropPlotFormProps {
  initialPlot: PublicCropPlot | null;
  defaultState: string;
  defaultLga: string;
  saving: boolean;
  error: string | null;
  onCancel: () => void;
  onSave: (payload: CropPlotFormPayload) => void;
}

const INPUT_CLASS =
  "min-h-12 w-full rounded-lg border border-fp-border bg-fp-bg px-3 text-sm text-fp-text placeholder:text-fp-text-muted focus:border-fp-green focus:outline-none";

function toSizeUnit(value: string): CropSizeUnit {
  return (CROP_SIZE_UNITS as readonly string[]).includes(value) ? (value as CropSizeUnit) : "acres";
}

function isFormValid(
  cropName: string,
  sizeValue: number,
  plantingDate: string,
  state: string,
  lga: string,
): boolean {
  return (
    cropName.trim().length >= 1 &&
    Number.isFinite(sizeValue) &&
    sizeValue > 0 &&
    sizeValue <= 100000 &&
    /^\d{4}-\d{2}-\d{2}$/.test(plantingDate.trim()) &&
    state.trim().length >= 2 &&
    lga.trim().length >= 2
  );
}

export function CropPlotForm({
  initialPlot,
  defaultState,
  defaultLga,
  saving,
  error,
  onCancel,
  onSave,
}: CropPlotFormProps) {
  const [cropName, setCropName] = useState(initialPlot?.cropName ?? "");
  const [variety, setVariety] = useState(initialPlot?.variety ?? "");
  const [sizeText, setSizeText] = useState(initialPlot ? String(initialPlot.sizeValue) : "1");
  const [sizeUnit, setSizeUnit] = useState<CropSizeUnit>(
    initialPlot ? toSizeUnit(initialPlot.sizeUnit) : "acres",
  );
  const [plantingDate, setPlantingDate] = useState(initialPlot?.plantingDate ?? getTodayIsoUtc());
  const [state, setState] = useState(initialPlot?.state ?? defaultState);
  const [lga, setLga] = useState(initialPlot?.lga ?? defaultLga);

  const parsedSize = Number(sizeText.trim());
  const valid = isFormValid(cropName, parsedSize, plantingDate, state, lga);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || saving) return;
    onSave({
      cropName: cropName.trim(),
      variety: variety.trim() || null,
      sizeValue: parsedSize,
      sizeUnit,
      plantingDate: plantingDate.trim(),
      state: state.trim(),
      lga: lga.trim(),
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-label={initialPlot ? "Edit crop plot" : "Add crop plot"}
      className="rounded-xl border border-fp-border bg-fp-surface p-4"
    >
      <h3 className="text-base font-bold text-fp-text">
        {initialPlot ? "Edit Crop Plot" : "Add New Crop Plot"}
      </h3>
      {error ? (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {error}
        </p>
      ) : null}
      <div className="mt-3 grid gap-3">
        <div>
          <label htmlFor="crop-name" className="mb-1 block text-xs font-semibold text-fp-text">
            Crop name *
          </label>
          <input
            id="crop-name"
            type="text"
            required
            maxLength={80}
            value={cropName}
            onChange={(e) => setCropName(e.target.value)}
            onBlur={() => setCropName((prev) => prev.trim())}
            placeholder="e.g. Roma Tomatoes, Egusi Melon, Cassava"
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="crop-variety" className="mb-1 block text-xs font-semibold text-fp-text">
            Variety (optional)
          </label>
          <input
            id="crop-variety"
            type="text"
            maxLength={80}
            value={variety}
            onChange={(e) => setVariety(e.target.value)}
            onBlur={() => setVariety((prev) => prev.trim())}
            placeholder="e.g. UC 82B, Yellow Pepper"
            className={INPUT_CLASS}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="crop-size" className="mb-1 block text-xs font-semibold text-fp-text">
              Plot size *
            </label>
            <input
              id="crop-size"
              type="number"
              inputMode="decimal"
              required
              min="0.01"
              max="100000"
              step="any"
              value={sizeText}
              onChange={(e) => setSizeText(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="crop-unit" className="mb-1 block text-xs font-semibold text-fp-text">
              Unit *
            </label>
            <select
              id="crop-unit"
              value={sizeUnit}
              onChange={(e) => setSizeUnit(toSizeUnit(e.target.value))}
              className={INPUT_CLASS}
            >
              {CROP_SIZE_UNITS.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="planting-date" className="mb-1 block text-xs font-semibold text-fp-text">
            Planting date *
          </label>
          <input
            id="planting-date"
            type="date"
            required
            value={plantingDate}
            onChange={(e) => setPlantingDate(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="plot-state" className="mb-1 block text-xs font-semibold text-fp-text">
              State *
            </label>
            <input
              id="plot-state"
              type="text"
              required
              maxLength={80}
              value={state}
              onChange={(e) => setState(e.target.value)}
              onBlur={() => setState((prev) => prev.trim())}
              placeholder="e.g. Kaduna"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="plot-lga" className="mb-1 block text-xs font-semibold text-fp-text">
              LGA *
            </label>
            <input
              id="plot-lga"
              type="text"
              required
              maxLength={80}
              value={lga}
              onChange={(e) => setLga(e.target.value)}
              onBlur={() => setLga((prev) => prev.trim())}
              placeholder="e.g. Zaria"
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={!valid || saving}
          className="inline-flex min-h-12 flex-1 items-center justify-center rounded-lg bg-fp-green px-4 text-sm font-semibold text-fp-on-green hover:bg-fp-green-hover disabled:opacity-50"
        >
          {saving ? "Saving..." : initialPlot ? "Save Changes" : "Save Plot"}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className="inline-flex min-h-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-4 text-sm font-semibold text-fp-text hover:bg-fp-surface"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
