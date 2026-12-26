"use client";

import { useEffect, useState } from "react";
import type { PublicOrder } from "@/lib/commerce/validation";

interface OrdersPanelProps {
  role: "BUYER" | "FARMER";
  onUnauthorized: () => void;
}

const STATUS_LABELS: Readonly<Record<PublicOrder["status"], string>> = {
  AWAITING_PAYMENT: "Awaiting Payment",
  ESCROW_FUNDED: "Escrow Funded",
  CONFIRMED_FOR_PICKUP: "Confirmed for Pickup",
  CANCELLED_REFUNDED: "Cancelled / Refunded",
};

const STATUS_STYLES: Readonly<Record<PublicOrder["status"], string>> = {
  AWAITING_PAYMENT: "bg-gray-200 text-gray-800",
  ESCROW_FUNDED: "bg-amber-100 text-amber-900",
  CONFIRMED_FOR_PICKUP: "bg-fp-green-soft text-fp-green",
  CANCELLED_REFUNDED: "bg-red-100 text-red-800",
};

export function OrdersPanel({ role, onUnauthorized }: OrdersPanelProps) {
  const [orders, setOrders] = useState<PublicOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await fetch(`/api/commerce/orders?role=${role}`);
        if (res.status === 401) {
          if (active) onUnauthorized();
          return;
        }
        const data = (await res.json()) as {
          ok: boolean;
          error?: string;
          orders?: PublicOrder[];
        };
        if (!active) return;
        if (!res.ok || !data.ok || !data.orders) {
          setError(data.error ?? "Could not load orders.");
          return;
        }
        setOrders(data.orders);
      } catch {
        if (active) setError("Network error. Check your signal and try again.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [role, onUnauthorized]);

  async function handleConfirm(orderId: string) {
    setBusyId(orderId);
    setError(null);
    try {
      const res = await fetch(`/api/commerce/orders/${encodeURIComponent(orderId)}/confirm`, {
        method: "POST",
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { ok: boolean; error?: string; order?: PublicOrder };
      if (!res.ok || !data.ok || !data.order) {
        setError(data.error ?? "Could not confirm stock.");
        return;
      }
      setOrders((prev) => prev.map((item) => (item.id === data.order!.id ? data.order! : item)));
    } catch {
      setError("Network error. Check your signal and try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section aria-label="Orders" className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div>
        <h2 className="text-lg font-bold text-fp-text">
          {role === "FARMER" ? "Incoming Orders" : "My Orders"}
        </h2>
        <p className="text-xs text-fp-text-muted">
          {orders.length} order{orders.length === 1 ? "" : "s"}
        </p>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-fp-text-muted">Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-fp-border bg-fp-surface p-5 text-center">
          <p className="text-sm font-semibold text-fp-text">No orders yet.</p>
          <p className="mt-1 text-xs text-fp-text-muted">
            {role === "FARMER"
              ? "Orders paid into escrow for your listings will appear here."
              : "Browse the Marketplace and place an escrow-protected order."}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {orders.map((order) => (
            <li
              key={order.id}
              data-testid="order-card"
              className="rounded-xl border border-fp-border bg-fp-surface p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-fp-text">
                    {order.cropName} · {order.quantityOrdered} {order.unit}
                  </h3>
                  <p className="text-xs text-fp-text-muted">
                    {order.pickupLocation} ·{" "}
                    {order.deliveryMode === "SELF_PICKUP" ? "Self-Pickup" : "Booked Logistics"}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${STATUS_STYLES[order.status]}`}
                >
                  {STATUS_LABELS[order.status]}
                </span>
              </div>

              <p className="mt-2 text-sm font-bold text-fp-green">
                ₦{order.totalChargedNgn.toLocaleString("en-NG")}
              </p>

              {order.confirmationDeadlineAt && order.status === "ESCROW_FUNDED" ? (
                <p className="mt-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">
                  Stock confirmation due ({order.perishability === "PERISHABLE" ? "6h" : "12h"}{" "}
                  window): {new Date(order.confirmationDeadlineAt).toLocaleString("en-GB")}
                </p>
              ) : null}

              {order.counterpartyPhone ? (
                <p className="mt-1 text-xs font-medium text-fp-text">
                  {order.counterpartyLabel}: {order.counterpartyPhone}
                </p>
              ) : null}

              {order.cancelReason ? (
                <p className="mt-1 text-xs text-red-700">{order.cancelReason}</p>
              ) : null}

              {role === "FARMER" && order.status === "ESCROW_FUNDED" ? (
                <button
                  type="button"
                  disabled={busyId === order.id}
                  onClick={() => void handleConfirm(order.id)}
                  className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-fp-green px-4 text-sm font-semibold text-fp-on-green hover:bg-fp-green-hover disabled:opacity-50"
                >
                  {busyId === order.id ? "Confirming..." : "Confirm Stock Ready"}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
