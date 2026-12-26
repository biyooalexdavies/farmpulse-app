"use client";

import { useState, type FormEvent } from "react";
import {
  calculateOrderTotals,
  type DeliveryModeValue,
  type MarketplaceListingCard,
  type PublicOrder,
} from "@/lib/commerce/validation";

interface OrderCheckoutModalProps {
  listing: MarketplaceListingCard;
  onClose: () => void;
  onOrderPlaced: (order: PublicOrder) => void;
  onUnauthorized: () => void;
}

function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const rand = Math.floor(Math.random() * 16);
    const val = ch === "x" ? rand : (rand & 0x3) | 0x8;
    return val.toString(16);
  });
}

export function OrderCheckoutModal({
  listing,
  onClose,
  onOrderPlaced,
  onUnauthorized,
}: OrderCheckoutModalProps) {
  const [qtyText, setQtyText] = useState("1");
  const [deliveryMode, setDeliveryMode] = useState<DeliveryModeValue>("BOOKED_LOGISTICS");
  const [idempotencyKey] = useState(() => makeUuid());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const qty = Number(qtyText.trim());
  const validQty = Number.isFinite(qty) && qty > 0 && qty <= listing.quantityAvailable;
  const totals = calculateOrderTotals({
    unitPriceNgn: listing.pricePerUnitNgn,
    quantityOrdered: validQty ? qty : 0,
    deliveryMode,
  });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validQty || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/commerce/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: listing.id,
          idempotencyKey,
          quantityOrdered: qty,
          deliveryMode,
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { ok: boolean; error?: string; order?: PublicOrder };
      if (!res.ok || !data.ok || !data.order) {
        setError(data.error ?? "Could not place order.");
        return;
      }
      onOrderPlaced(data.order);
    } catch {
      setError("Network error. Check your signal and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <form
        onSubmit={(e) => void handleSubmit(e)}
        role="dialog"
        aria-modal="true"
        aria-label={`Order ${listing.cropName}`}
        className="w-full max-w-md rounded-2xl border border-fp-border bg-fp-bg p-5 shadow-xl"
      >
        <h3 className="text-lg font-bold text-fp-text">Order {listing.cropName}</h3>
        <p className="mt-0.5 text-xs text-fp-text-muted">
          ₦{listing.pricePerUnitNgn.toLocaleString("en-NG")} / {listing.unit} ·{" "}
          {listing.quantityAvailable} available ({listing.lga}, {listing.state})
        </p>

        {error ? (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800"
          >
            {error}
          </p>
        ) : null}

        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor="checkout-qty" className="mb-1 block text-xs font-semibold text-fp-text">
              Quantity ({listing.unit})
            </label>
            <input
              id="checkout-qty"
              type="number"
              inputMode="decimal"
              min="0.1"
              max={listing.quantityAvailable}
              step="any"
              value={qtyText}
              onChange={(e) => setQtyText(e.target.value)}
              className="min-h-12 w-full rounded-lg border border-fp-border bg-fp-bg px-3 text-sm text-fp-text focus:border-fp-green focus:outline-none"
            />
          </div>

          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-fp-text">Fulfillment</legend>
            <label className="flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border border-fp-border bg-fp-surface px-3 text-xs font-medium text-fp-text">
              <input
                type="radio"
                name="deliveryMode"
                value="BOOKED_LOGISTICS"
                checked={deliveryMode === "BOOKED_LOGISTICS"}
                onChange={() => setDeliveryMode("BOOKED_LOGISTICS")}
                className="accent-fp-green"
              />
              <span>Booked Logistics (₦2,500 est.)</span>
            </label>
            <label className="flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border border-fp-border bg-fp-surface px-3 text-xs font-medium text-fp-text">
              <input
                type="radio"
                name="deliveryMode"
                value="SELF_PICKUP"
                checked={deliveryMode === "SELF_PICKUP"}
                onChange={() => setDeliveryMode("SELF_PICKUP")}
                className="accent-fp-green"
              />
              <span>Self-Pickup (₦0)</span>
            </label>
          </fieldset>

          <dl className="space-y-1 rounded-lg border border-fp-border bg-fp-surface p-3 text-xs">
            <div className="flex justify-between">
              <dt className="text-fp-text-muted">Crop subtotal</dt>
              <dd className="font-semibold text-fp-text">
                ₦{totals.cropSubtotalNgn.toLocaleString("en-NG")}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-fp-text-muted">Delivery fee</dt>
              <dd className="font-semibold text-fp-text">
                ₦{totals.deliveryFeeNgn.toLocaleString("en-NG")}
              </dd>
            </div>
            <div className="flex justify-between border-t border-fp-border pt-1.5 text-sm font-bold text-fp-green">
              <dt>Escrow total</dt>
              <dd>₦{totals.totalChargedNgn.toLocaleString("en-NG")}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="submit"
            disabled={!validQty || submitting}
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-lg bg-fp-green px-4 text-sm font-semibold text-fp-on-green hover:bg-fp-green-hover disabled:opacity-50"
          >
            {submitting ? "Reserving..." : "Place Escrow Order"}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="inline-flex min-h-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-4 text-sm font-semibold text-fp-text"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
