"use client";

import { useEffect, useState, type FormEvent } from "react";
import { OrderCheckoutModal } from "@/components/order-checkout-modal";
import {
  HARVEST_GRADES,
  HARVEST_GRADE_LABELS,
  type MarketplaceListingCard,
  type PublicOrder,
} from "@/lib/commerce/validation";

interface BuyerMarketplacePanelProps {
  lowDataMode: boolean;
  onOrderPlaced: (order: PublicOrder) => void;
  onUnauthorized: () => void;
}

interface FilterState {
  q: string;
  grade: string;
  state: string;
  minQty: string;
  maxPrice: string;
  harvestFrom: string;
  sort: "newest" | "price_asc" | "price_desc";
}

const EMPTY_FILTERS: FilterState = {
  q: "",
  grade: "",
  state: "",
  minQty: "",
  maxPrice: "",
  harvestFrom: "",
  sort: "newest",
};

const INPUT_CLASS =
  "min-h-12 w-full rounded-lg border border-fp-border bg-fp-bg px-3 text-sm text-fp-text placeholder:text-fp-text-muted focus:border-fp-green focus:outline-none";

function buildQuery(filters: FilterState): string {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.grade) params.set("grade", filters.grade);
  if (filters.state.trim()) params.set("state", filters.state.trim());
  if (filters.minQty.trim()) params.set("minQty", filters.minQty.trim());
  if (filters.maxPrice.trim()) params.set("maxPrice", filters.maxPrice.trim());
  if (filters.harvestFrom) params.set("harvestFrom", filters.harvestFrom);
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function BuyerMarketplacePanel({
  lowDataMode,
  onOrderPlaced,
  onUnauthorized,
}: BuyerMarketplacePanelProps) {
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [appliedQuery, setAppliedQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [listings, setListings] = useState<MarketplaceListingCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revealedPhotoIds, setRevealedPhotoIds] = useState<Set<string>>(() => new Set());
  const [checkoutListing, setCheckoutListing] = useState<MarketplaceListingCard | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await fetch(`/api/commerce/marketplace${appliedQuery}`);
        if (res.status === 401) {
          if (active) onUnauthorized();
          return;
        }
        const data = (await res.json()) as {
          ok: boolean;
          error?: string;
          listings?: MarketplaceListingCard[];
        };
        if (!active) return;
        if (!res.ok || !data.ok || !data.listings) {
          setError(data.error ?? "Could not load marketplace listings.");
          return;
        }
        setError(null);
        setListings(data.listings);
      } catch {
        if (active) setError("Network error. Check your signal and try again.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [appliedQuery, onUnauthorized]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setAppliedQuery(buildQuery(filters));
  }

  function handleClear() {
    setFilters(EMPTY_FILTERS);
    setLoading(true);
    setAppliedQuery("");
  }

  const activeFilterCount = [
    filters.grade,
    filters.state.trim(),
    filters.minQty.trim(),
    filters.maxPrice.trim(),
    filters.harvestFrom,
  ].filter(Boolean).length;

  return (
    <section
      aria-label="Marketplace catalog"
      className="mx-auto flex w-full max-w-3xl flex-col gap-4"
    >
      <form onSubmit={handleSearch} className="flex flex-col gap-2">
        <div className="flex gap-2">
          <label htmlFor="marketplace-search" className="sr-only">
            Search crops or location
          </label>
          <input
            id="marketplace-search"
            type="search"
            value={filters.q}
            onChange={(e) => setFilters((prev) => ({ ...prev, q: e.target.value }))}
            placeholder="Search crop, state, or LGA..."
            className={INPUT_CLASS}
          />
          <button
            type="submit"
            className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-lg bg-fp-green px-4 text-sm font-semibold text-fp-on-green hover:bg-fp-green-hover"
          >
            Search
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((prev) => !prev)}
            className="inline-flex min-h-12 items-center gap-1 rounded-lg border border-fp-border bg-fp-bg px-3 text-xs font-semibold text-fp-text hover:bg-fp-surface"
          >
            <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
            <span aria-hidden="true">{filtersOpen ? "▴" : "▾"}</span>
          </button>
          <span className="text-xs text-fp-text-muted">
            {loading
              ? "Searching..."
              : `${listings.length} active listing${listings.length === 1 ? "" : "s"}`}
          </span>
        </div>

        {filtersOpen ? (
          <div className="grid gap-2 rounded-xl border border-fp-border bg-fp-surface p-3 sm:grid-cols-2">
            <div>
              <label htmlFor="mp-grade" className="mb-1 block text-xs font-semibold">
                Grade
              </label>
              <select
                id="mp-grade"
                value={filters.grade}
                onChange={(e) => setFilters((p) => ({ ...p, grade: e.target.value }))}
                className={INPUT_CLASS}
              >
                <option value="">All Grades</option>
                {HARVEST_GRADES.map((g) => (
                  <option key={g} value={g}>
                    {HARVEST_GRADE_LABELS[g]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="mp-state" className="mb-1 block text-xs font-semibold">
                State
              </label>
              <input
                id="mp-state"
                type="text"
                value={filters.state}
                onChange={(e) => setFilters((p) => ({ ...p, state: e.target.value }))}
                placeholder="e.g. Kaduna"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="mp-min-qty" className="mb-1 block text-xs font-semibold">
                Min qty
              </label>
              <input
                id="mp-min-qty"
                type="number"
                inputMode="decimal"
                min="0"
                value={filters.minQty}
                onChange={(e) => setFilters((p) => ({ ...p, minQty: e.target.value }))}
                placeholder="Any"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="mp-max-price" className="mb-1 block text-xs font-semibold">
                Max price (₦)
              </label>
              <input
                id="mp-max-price"
                type="number"
                inputMode="decimal"
                min="0"
                value={filters.maxPrice}
                onChange={(e) => setFilters((p) => ({ ...p, maxPrice: e.target.value }))}
                placeholder="Any"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="mp-harvest-from" className="mb-1 block text-xs font-semibold">
                Harvest ready from
              </label>
              <input
                id="mp-harvest-from"
                type="date"
                value={filters.harvestFrom}
                onChange={(e) => setFilters((p) => ({ ...p, harvestFrom: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="mp-sort" className="mb-1 block text-xs font-semibold">
                Sort by
              </label>
              <select
                id="mp-sort"
                value={filters.sort}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, sort: e.target.value as FilterState["sort"] }))
                }
                className={INPUT_CLASS}
              >
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <button
                type="submit"
                className="inline-flex min-h-12 flex-1 items-center justify-center rounded-lg bg-fp-green px-4 text-xs font-semibold text-fp-on-green"
              >
                Apply Filters
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex min-h-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-4 text-xs font-semibold text-fp-text"
              >
                Clear Filters
              </button>
            </div>
          </div>
        ) : null}
      </form>

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {error}
        </p>
      ) : null}

      {!loading && listings.length === 0 ? (
        <div className="rounded-xl border border-fp-border bg-fp-surface p-6 text-center">
          <p className="text-sm font-semibold text-fp-text">No matching harvest listings.</p>
          <p className="mt-1 text-xs text-fp-text-muted">
            Try widening your search or clearing active filters.
          </p>
          <button
            type="button"
            onClick={handleClear}
            className="mt-3 inline-flex min-h-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-4 text-xs font-semibold text-fp-text hover:bg-fp-green-soft"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {listings.map((item) => {
            const showPhoto =
              Boolean(item.photoUrl) && (!lowDataMode || revealedPhotoIds.has(item.id));
            return (
              <li
                key={item.id}
                data-testid="marketplace-listing-card"
                className="flex flex-col overflow-hidden rounded-xl border border-fp-border bg-fp-surface"
              >
                {item.photoUrl ? (
                  showPhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.photoUrl}
                      alt={item.cropName}
                      className="h-36 w-full object-cover"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setRevealedPhotoIds((prev) => new Set(prev).add(item.id))}
                      className="flex min-h-24 w-full items-center justify-center bg-fp-bg px-3 text-xs font-semibold text-fp-green hover:bg-fp-green-soft"
                    >
                      Low-Data Mode — Tap to show photo
                    </button>
                  )
                ) : null}

                <div className="flex flex-1 flex-col gap-1 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate text-base font-bold text-fp-text">{item.cropName}</h3>
                    <span className="shrink-0 rounded-full bg-fp-green-soft px-2.5 py-0.5 text-[11px] font-semibold text-fp-green">
                      {HARVEST_GRADE_LABELS[item.grade]}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-fp-green">
                    ₦{item.pricePerUnitNgn.toLocaleString("en-NG")} / {item.unit}
                  </p>
                  <p className="text-xs text-fp-text-muted">
                    {item.quantityAvailable} {item.unit} available · {item.lga}, {item.state}
                  </p>
                  <p className="text-xs text-fp-text-muted">
                    Harvest: {item.harvestWindowStart} to {item.harvestWindowEnd}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-fp-text-muted">
                    <span>Seller: {item.sellerDisplayName}</span>
                    {item.hasLivePhoto ? (
                      <span className="rounded bg-fp-green-soft px-1.5 py-0.5 font-semibold text-fp-green">
                        Live Photo
                      </span>
                    ) : null}
                  </div>
                  {item.description ? (
                    <p className="mt-1 line-clamp-2 text-xs text-fp-text-muted">
                      {item.description}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setCheckoutListing(item)}
                    className="mt-auto inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-fp-green px-3 pt-0.5 text-xs font-semibold text-fp-on-green hover:bg-fp-green-hover"
                  >
                    Order with Escrow
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {checkoutListing ? (
        <OrderCheckoutModal
          listing={checkoutListing}
          onClose={() => setCheckoutListing(null)}
          onOrderPlaced={(order) => {
            setCheckoutListing(null);
            onOrderPlaced(order);
          }}
          onUnauthorized={onUnauthorized}
        />
      ) : null}
    </section>
  );
}
