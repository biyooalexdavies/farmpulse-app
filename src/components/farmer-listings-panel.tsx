"use client";

import { useEffect, useState } from "react";
import { HarvestListingForm } from "@/components/harvest-listing-form";
import {
  HARVEST_GRADE_LABELS,
  formatCommissionPercent,
  type HarvestGradeValue,
  type HarvestUnit,
  type ListingPhotoInput,
  type PublicHarvestListing,
} from "@/lib/commerce/validation";

interface FarmerListingsPanelProps {
  defaultState: string;
  defaultLga: string;
  onUnauthorized: () => void;
}

const STATUS_STYLES: Readonly<Record<PublicHarvestListing["status"], string>> = {
  ACTIVE: "bg-fp-green-soft text-fp-green",
  PENDING_REVIEW: "bg-amber-100 text-amber-900",
  PAUSED: "bg-gray-200 text-gray-800",
  SOLD_OUT: "bg-gray-200 text-gray-700",
};

const STATUS_LABELS: Readonly<Record<PublicHarvestListing["status"], string>> = {
  ACTIVE: "Live",
  PENDING_REVIEW: "Pending Review",
  PAUSED: "Paused",
  SOLD_OUT: "Sold Out",
};

export function FarmerListingsPanel({
  defaultState,
  defaultLga,
  onUnauthorized,
}: FarmerListingsPanelProps) {
  const [listings, setListings] = useState<PublicHarvestListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await fetch("/api/commerce/listings");
        if (res.status === 401) {
          if (active) onUnauthorized();
          return;
        }
        const data = (await res.json()) as {
          ok: boolean;
          error?: string;
          listings?: PublicHarvestListing[];
        };
        if (!active) return;
        if (!res.ok || !data.ok || !data.listings) {
          setLoadError(data.error ?? "Could not load your listings.");
          return;
        }
        setListings(data.listings);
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

  async function handlePublish(payload: {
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
  }) {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/commerce/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) return onUnauthorized();
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        listing?: PublicHarvestListing;
      };
      if (!res.ok || !data.ok || !data.listing) {
        setSaveError(data.error ?? "Could not publish listing.");
        return;
      }
      setListings((prev) => [data.listing!, ...prev]);
      setFormOpen(false);
    } catch {
      setSaveError("Network error. Check your signal and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePause(listing: PublicHarvestListing) {
    setBusyId(listing.id);
    setLoadError(null);
    const nextStatus = listing.status === "PAUSED" ? "ACTIVE" : "PAUSED";
    try {
      const res = await fetch(`/api/commerce/listings/${encodeURIComponent(listing.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.status === 401) return onUnauthorized();
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        listing?: PublicHarvestListing;
      };
      if (!res.ok || !data.ok || !data.listing) {
        setLoadError(data.error ?? "Could not update listing.");
        return;
      }
      setListings((prev) =>
        prev.map((item) => (item.id === data.listing!.id ? data.listing! : item)),
      );
    } catch {
      setLoadError("Network error. Check your signal and try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section aria-label="Harvest Listings" className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-fp-text">Harvest Listings</h2>
          <p className="text-xs text-fp-text-muted">
            {listings.length} listing{listings.length === 1 ? "" : "s"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSaveError(null);
            setFormOpen(true);
          }}
          className="inline-flex min-h-12 items-center justify-center rounded-lg bg-fp-green px-4 text-sm font-semibold text-fp-on-green hover:bg-fp-green-hover"
        >
          + New Listing
        </button>
      </div>

      {formOpen ? (
        <HarvestListingForm
          defaultState={defaultState}
          defaultLga={defaultLga}
          saving={saving}
          error={saveError}
          onCancel={() => setFormOpen(false)}
          onPublish={(payload) => void handlePublish(payload)}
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
        <p className="text-sm text-fp-text-muted">Loading your listings...</p>
      ) : listings.length === 0 ? (
        <div className="rounded-xl border border-fp-border bg-fp-surface p-5 text-center">
          <p className="text-sm font-semibold text-fp-text">No harvest listings yet.</p>
          <p className="mt-1 text-xs text-fp-text-muted">
            Publish ready crops with a live camera photo to reach verified buyers safely.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {listings.map((item) => (
            <li
              key={item.id}
              data-testid="harvest-listing-card"
              className="rounded-xl border border-fp-border bg-fp-surface p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  {item.photos[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.photos[0].url}
                      alt={item.cropName}
                      className="h-14 w-14 shrink-0 rounded-lg border border-fp-border object-cover"
                    />
                  ) : null}
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-fp-text">{item.cropName}</h3>
                    <p className="text-xs text-fp-text-muted">
                      {HARVEST_GRADE_LABELS[item.grade]} · {item.quantityAvailable} {item.unit}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${STATUS_STYLES[item.status]}`}
                >
                  {STATUS_LABELS[item.status]}
                </span>
              </div>

              <p className="mt-2 text-xs text-fp-text">
                ₦{item.pricePerUnitNgn.toLocaleString("en-NG")}/{item.unit} ·{" "}
                <strong className="text-fp-green">
                  Net ₦{item.netPayoutPerUnitNgn.toLocaleString("en-NG")}/{item.unit}
                </strong>{" "}
                ({formatCommissionPercent(item.commissionRate)} fee)
              </p>
              <p className="mt-0.5 text-xs text-fp-text-muted">
                {item.lga}, {item.state} · {item.harvestWindowStart} to {item.harvestWindowEnd}
              </p>
              {item.description ? (
                <p className="mt-1 text-xs text-fp-text-muted">{item.description}</p>
              ) : null}
              {item.reviewReason ? (
                <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">
                  {item.reviewReason}
                </p>
              ) : null}

              {item.status !== "SOLD_OUT" ? (
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void handleTogglePause(item)}
                  className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-3 text-xs font-semibold text-fp-text hover:bg-fp-surface disabled:opacity-50"
                >
                  {busyId === item.id
                    ? "Updating..."
                    : item.status === "PAUSED"
                      ? "Resume Listing"
                      : "Pause Listing"}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
