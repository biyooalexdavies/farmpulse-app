"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  DEFAULT_COMMISSION_RATE,
  HARVEST_GRADES,
  HARVEST_GRADE_LABELS,
  HARVEST_UNITS,
  MAX_LISTING_PHOTOS,
  computeNetPayout,
  formatCommissionPercent,
  getListingTodayIsoUtc,
  type HarvestGradeValue,
  type HarvestUnit,
  type ListingPhotoInput,
} from "@/lib/commerce/validation";
import { compressCropImage } from "@/lib/offline/image-compression";

interface SelectedPhoto extends ListingPhotoInput {
  id: string;
  previewUrl: string;
}

interface HarvestListingFormProps {
  defaultState: string;
  defaultLga: string;
  saving: boolean;
  error: string | null;
  onCancel: () => void;
  onPublish: (payload: {
    cropName: string;
    grade: HarvestGradeValue;
    quantityAvailable: number;
    unit: HarvestUnit;
    pricePerUnitNgn: number;
    harvestWindowStart: string;
    harvestWindowEnd: string;
    state: string;
    lga: string;
    description: string;
    photos: ListingPhotoInput[];
  }) => void;
}

const INPUT_CLASS =
  "min-h-12 w-full rounded-lg border border-fp-border bg-fp-bg px-3 text-sm text-fp-text placeholder:text-fp-text-muted focus:border-fp-green focus:outline-none";

export function HarvestListingForm({
  defaultState,
  defaultLga,
  saving,
  error,
  onCancel,
  onPublish,
}: HarvestListingFormProps) {
  const today = getListingTodayIsoUtc();
  const [cropName, setCropName] = useState("");
  const [grade, setGrade] = useState<HarvestGradeValue>("GRADE_A");
  const [quantityText, setQuantityText] = useState("10");
  const [unit, setUnit] = useState<HarvestUnit>("crates");
  const [priceText, setPriceText] = useState("18000");
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [state, setState] = useState(defaultState);
  const [lga, setLga] = useState(defaultLga);
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<SelectedPhoto[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);

  const liveCameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const quantity = Number(quantityText.trim());
  const price = Number(priceText.trim());
  const hasLivePhoto = photos.some((photo) => photo.isLiveCamera);
  const netPerUnit = Number.isFinite(price) && price > 0 ? computeNetPayout(price) : 0;
  const totalNet = Number.isFinite(quantity) && quantity > 0 ? netPerUnit * quantity : 0;

  const isValid =
    cropName.trim().length >= 1 &&
    Number.isFinite(quantity) &&
    quantity > 0 &&
    Number.isFinite(price) &&
    price > 0 &&
    endDate >= startDate &&
    state.trim().length >= 2 &&
    lga.trim().length >= 2 &&
    photos.length >= 1 &&
    hasLivePhoto;

  async function handleFilePicked(event: ChangeEvent<HTMLInputElement>, isLiveCamera: boolean) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (photos.length >= MAX_LISTING_PHOTOS) {
      setPhotoError(`Maximum ${MAX_LISTING_PHOTOS} photos allowed.`);
      return;
    }
    setPhotoError(null);
    setCompressing(true);
    try {
      const result = await compressCropImage(file);
      if (!result.ok) {
        setPhotoError(result.error);
        return;
      }
      setPhotos((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          mimeType: result.data.mimeType,
          dataBase64: result.data.dataBase64,
          width: result.data.width,
          height: result.data.height,
          isLiveCamera,
          previewUrl: result.data.previewUrl,
        },
      ]);
    } finally {
      setCompressing(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValid || saving) return;
    onPublish({
      cropName: cropName.trim(),
      grade,
      quantityAvailable: quantity,
      unit,
      pricePerUnitNgn: price,
      harvestWindowStart: startDate,
      harvestWindowEnd: endDate,
      state: state.trim(),
      lga: lga.trim(),
      description: description.trim(),
      photos: photos.map(({ mimeType, dataBase64, width, height, isLiveCamera }) => ({
        mimeType,
        dataBase64,
        width,
        height,
        isLiveCamera,
      })),
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Create harvest listing"
      className="rounded-xl border border-fp-border bg-fp-surface p-4"
    >
      <h3 className="text-base font-bold text-fp-text">Publish Harvest Listing</h3>
      {error || photoError ? (
        <p
          role="alert"
          className="mt-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800"
        >
          {error ?? photoError}
        </p>
      ) : null}

      <div className="mt-3 grid gap-3">
        <div>
          <label htmlFor="listing-crop" className="mb-1 block text-xs font-semibold">
            Crop *
          </label>
          <input
            id="listing-crop"
            type="text"
            required
            maxLength={80}
            value={cropName}
            onChange={(e) => setCropName(e.target.value)}
            onBlur={() => setCropName((p) => p.trim())}
            placeholder="e.g. Roma Tomatoes"
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="listing-grade" className="mb-1 block text-xs font-semibold">
              Grade *
            </label>
            <select
              id="listing-grade"
              value={grade}
              onChange={(e) => setGrade(e.target.value as HarvestGradeValue)}
              className={INPUT_CLASS}
            >
              {HARVEST_GRADES.map((g) => (
                <option key={g} value={g}>
                  {HARVEST_GRADE_LABELS[g]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="listing-unit" className="mb-1 block text-xs font-semibold">
              Unit *
            </label>
            <select
              id="listing-unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value as HarvestUnit)}
              className={INPUT_CLASS}
            >
              {HARVEST_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="listing-qty" className="mb-1 block text-xs font-semibold">
              Available qty *
            </label>
            <input
              id="listing-qty"
              type="number"
              inputMode="decimal"
              min="0.1"
              step="any"
              required
              value={quantityText}
              onChange={(e) => setQuantityText(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="listing-price" className="mb-1 block text-xs font-semibold">
              Price per {unit} (₦) *
            </label>
            <input
              id="listing-price"
              type="number"
              inputMode="decimal"
              min="1"
              step="any"
              required
              value={priceText}
              onChange={(e) => setPriceText(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div
          data-testid="listing-payout-preview"
          className="rounded-lg border border-fp-green bg-fp-green-soft px-3 py-2 text-xs text-fp-green"
        >
          <p className="font-semibold">
            Net payout: ₦{netPerUnit.toLocaleString("en-NG")} / {unit} (after{" "}
            {formatCommissionPercent(DEFAULT_COMMISSION_RATE)} platform fee)
          </p>
          <p className="mt-0.5">Estimated total payout: ₦{totalNet.toLocaleString("en-NG")}</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="listing-start" className="mb-1 block text-xs font-semibold">
              Harvest from *
            </label>
            <input
              id="listing-start"
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="listing-end" className="mb-1 block text-xs font-semibold">
              Harvest until *
            </label>
            <input
              id="listing-end"
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="listing-state" className="mb-1 block text-xs font-semibold">
              Pickup state *
            </label>
            <input
              id="listing-state"
              type="text"
              required
              maxLength={80}
              value={state}
              onChange={(e) => setState(e.target.value)}
              onBlur={() => setState((p) => p.trim())}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="listing-lga" className="mb-1 block text-xs font-semibold">
              Pickup LGA *
            </label>
            <input
              id="listing-lga"
              type="text"
              required
              maxLength={80}
              value={lga}
              onChange={(e) => setLga(e.target.value)}
              onBlur={() => setLga((p) => p.trim())}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label htmlFor="listing-desc" className="mb-1 block text-xs font-semibold">
            Notes (optional)
          </label>
          <textarea
            id="listing-desc"
            rows={2}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Freshly harvested. Phone numbers are masked automatically."
            className="w-full rounded-lg border border-fp-border bg-fp-bg px-3 py-2 text-sm text-fp-text placeholder:text-fp-text-muted focus:border-fp-green focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-fp-text">
            Photos (1–{MAX_LISTING_PHOTOS}, at least 1 live camera photo required) *
          </p>
          <input
            ref={liveCameraRef}
            data-testid="listing-live-photo-input"
            type="file"
            accept="image/png,image/webp,image/jpeg"
            capture="environment"
            onChange={(e) => void handleFilePicked(e, true)}
            className="sr-only"
          />
          <input
            ref={galleryRef}
            data-testid="listing-gallery-photo-input"
            type="file"
            accept="image/png,image/webp,image/jpeg"
            onChange={(e) => void handleFilePicked(e, false)}
            className="sr-only"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={compressing || photos.length >= MAX_LISTING_PHOTOS}
              onClick={() => liveCameraRef.current?.click()}
              className="inline-flex min-h-12 flex-1 items-center justify-center rounded-lg border border-fp-green bg-fp-green-soft px-3 text-xs font-semibold text-fp-green disabled:opacity-50"
            >
              Take Live Photo
            </button>
            <button
              type="button"
              disabled={compressing || photos.length >= MAX_LISTING_PHOTOS}
              onClick={() => galleryRef.current?.click()}
              className="inline-flex min-h-12 flex-1 items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-3 text-xs font-semibold text-fp-text disabled:opacity-50"
            >
              Add Gallery Photo
            </button>
          </div>
          {compressing ? <p className="text-xs text-fp-text-muted">Shrinking photo...</p> : null}
          {photos.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {photos.map((photo) => (
                <div key={photo.id} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.previewUrl}
                    alt="Harvest preview"
                    className="h-16 w-16 rounded-lg object-cover border border-fp-border"
                  />
                  <span className="absolute bottom-0.5 left-0.5 rounded bg-black/70 px-1 text-[9px] font-semibold text-white">
                    {photo.isLiveCamera ? "Live" : "Gallery"}
                  </span>
                  <button
                    type="button"
                    aria-label="Remove photo"
                    onClick={() => setPhotos((prev) => prev.filter((p) => p.id !== photo.id))}
                    className="absolute -top-2 -right-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={!isValid || saving || compressing}
          className="inline-flex min-h-12 flex-1 items-center justify-center rounded-lg bg-fp-green px-4 text-sm font-semibold text-fp-on-green hover:bg-fp-green-hover disabled:opacity-50"
        >
          {saving ? "Publishing..." : "Publish Listing"}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className="inline-flex min-h-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-4 text-sm font-semibold text-fp-text"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
