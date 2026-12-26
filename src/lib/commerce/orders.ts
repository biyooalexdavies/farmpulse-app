import type { CropPerishability, EscrowLedgerEntry, Order } from "@/generated/prisma/client";
import { initiateEscrowRefund, sendOrderSmsAlert } from "@/lib/commerce/payment-adapter";
import {
  DRY_WINDOW_HOURS,
  PERISHABLE_WINDOW_HOURS,
  calculateOrderTotals,
  type CreateOrderInput,
  type PaymentWebhookInput,
  type PublicOrder,
} from "@/lib/commerce/validation";
import { getPrismaClient } from "@/lib/prisma";

const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 };

const PERISHABLE_KEYWORDS = [
  "tomato",
  "pepper",
  "leaf",
  "spinach",
  "ugu",
  "okra",
  "cabbage",
  "lettuce",
  "watermelon",
  "mango",
  "pineapple",
  "orange",
  "banana",
  "plantain",
  "fruit",
  "fresh",
  "herb",
  "scent",
  "bitter",
] as const;

export function classifyPerishability(cropName: string): CropPerishability {
  const lower = cropName.trim().toLowerCase();
  return PERISHABLE_KEYWORDS.some((kw) => lower.includes(kw)) ? "PERISHABLE" : "DRY";
}

export function computeConfirmationDeadline(
  perishability: CropPerishability,
  from = new Date(),
): Date {
  const hours = perishability === "PERISHABLE" ? PERISHABLE_WINDOW_HOURS : DRY_WINDOW_HOURS;
  return new Date(from.getTime() + hours * 60 * 60 * 1000);
}

type OrderWithRelations = Order & {
  listing: { state: string; lga: string };
  buyer: { name: string | null; phone: string };
  farmer: { name: string | null; phone: string };
  ledgerEntries: EscrowLedgerEntry[];
};

function serializeOrder(row: OrderWithRelations, viewerId: string): PublicOrder {
  const isFarmer = row.farmerId === viewerId;
  const contactUnlocked = row.status === "CONFIRMED_FOR_PICKUP";
  const otherParty = isFarmer ? row.buyer : row.farmer;

  return {
    id: row.id,
    listingId: row.listingId,
    cropName: row.cropName,
    quantityOrdered: row.quantityOrdered,
    unit: row.unit,
    unitPriceNgn: row.unitPriceNgn,
    cropSubtotalNgn: row.cropSubtotalNgn,
    deliveryFeeNgn: row.deliveryFeeNgn,
    platformFeeNgn: row.platformFeeNgn,
    totalChargedNgn: row.totalChargedNgn,
    deliveryMode: row.deliveryMode,
    perishability: row.perishability,
    status: row.status,
    confirmationDeadlineAt: row.confirmationDeadlineAt?.toISOString() ?? null,
    confirmedAt: row.confirmedAt?.toISOString() ?? null,
    cancelledAt: row.cancelledAt?.toISOString() ?? null,
    cancelReason: row.cancelReason,
    rolePerspective: isFarmer ? "FARMER" : "BUYER",
    counterpartyLabel:
      otherParty.name?.trim() || (isFarmer ? "Verified Buyer" : "FarmPulse Farmer"),
    counterpartyPhone: contactUnlocked ? otherParty.phone : null,
    pickupLocation: `${row.listing.lga}, ${row.listing.state}`,
    ledgerEntries: row.ledgerEntries.map((entry) => ({
      id: entry.id,
      type: entry.type,
      amountNgn: entry.amountNgn,
      note: entry.note,
      createdAt: entry.createdAt.toISOString(),
    })),
    createdAt: row.createdAt.toISOString(),
  };
}

const ORDER_INCLUDE = {
  listing: { select: { state: true, lga: true } },
  buyer: { select: { name: true, phone: true } },
  farmer: { select: { name: true, phone: true } },
  ledgerEntries: { orderBy: { createdAt: "asc" as const } },
};

export type PlaceOrderResult =
  | { ok: true; order: PublicOrder; deduplicated: boolean }
  | {
      ok: false;
      code: "NOT_FOUND" | "SELF_ORDER" | "INSUFFICIENT_STOCK" | "IDEMPOTENCY_CONFLICT";
      error: string;
    };

export async function placeOrderAtomic(
  buyerId: string,
  input: CreateOrderInput,
): Promise<PlaceOrderResult> {
  const prisma = getPrismaClient();

  const existing = await prisma.order.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
    include: ORDER_INCLUDE,
  });
  if (existing) {
    if (existing.buyerId !== buyerId) {
      return { ok: false, code: "IDEMPOTENCY_CONFLICT", error: "Idempotency token conflict." };
    }
    return { ok: true, order: serializeOrder(existing, buyerId), deduplicated: true };
  }

  return prisma.$transaction(async (tx) => {
    const listing = await tx.harvestListing.findUnique({
      where: { id: input.listingId },
      select: {
        id: true,
        userId: true,
        cropName: true,
        unit: true,
        pricePerUnitNgn: true,
        commissionRate: true,
        quantityAvailable: true,
        status: true,
      },
    });
    if (!listing || listing.status !== "ACTIVE") {
      return { ok: false, code: "NOT_FOUND", error: "Active listing not found." };
    }
    if (listing.userId === buyerId) {
      return { ok: false, code: "SELF_ORDER", error: "You cannot buy your own listing." };
    }

    const updatedRows = await tx.$executeRaw`
      UPDATE "public"."HarvestListing"
      SET
        "quantityAvailable" = "quantityAvailable" - ${input.quantityOrdered},
        "status" = CASE
          WHEN "quantityAvailable" - ${input.quantityOrdered} <= 0 THEN 'SOLD_OUT'::"public"."HarvestListingStatus"
          ELSE "status"
        END,
        "updatedAt" = CURRENT_TIMESTAMP
      WHERE "id" = ${listing.id}
        AND "status" = 'ACTIVE'::"public"."HarvestListingStatus"
        AND "quantityAvailable" >= ${input.quantityOrdered};
    `;

    if (Number(updatedRows) === 0) {
      return {
        ok: false,
        code: "INSUFFICIENT_STOCK",
        error: "Requested quantity is no longer available.",
      };
    }

    const totals = calculateOrderTotals({
      unitPriceNgn: listing.pricePerUnitNgn,
      quantityOrdered: input.quantityOrdered,
      deliveryMode: input.deliveryMode,
      commissionRate: listing.commissionRate,
    });
    const perishability = classifyPerishability(listing.cropName);

    const created = await tx.order.create({
      data: {
        idempotencyKey: input.idempotencyKey,
        listingId: listing.id,
        buyerId,
        farmerId: listing.userId,
        cropName: listing.cropName,
        quantityOrdered: input.quantityOrdered,
        unit: listing.unit,
        unitPriceNgn: listing.pricePerUnitNgn,
        cropSubtotalNgn: totals.cropSubtotalNgn,
        deliveryFeeNgn: totals.deliveryFeeNgn,
        platformFeeNgn: totals.platformFeeNgn,
        totalChargedNgn: totals.totalChargedNgn,
        deliveryMode: input.deliveryMode,
        perishability,
        status: "AWAITING_PAYMENT",
      },
      include: ORDER_INCLUDE,
    });

    return { ok: true, order: serializeOrder(created, buyerId), deduplicated: false };
  }, TX_OPTIONS);
}

export async function listUserOrders(
  userId: string,
  role: "BUYER" | "FARMER",
): Promise<PublicOrder[]> {
  const prisma = getPrismaClient();
  const rows = await prisma.order.findMany({
    where: role === "FARMER" ? { farmerId: userId } : { buyerId: userId },
    orderBy: { createdAt: "desc" },
    take: 40,
    include: ORDER_INCLUDE,
  });
  return rows.map((row) => serializeOrder(row, userId));
}

export type FundWebhookResult =
  | { ok: true; status: string; deduplicated: boolean }
  | { ok: false; code: "NOT_FOUND" | "AMOUNT_MISMATCH" | "INVALID_STATE"; error: string };

export async function fundOrderFromWebhook(input: PaymentWebhookInput): Promise<FundWebhookResult> {
  const prisma = getPrismaClient();

  const alreadyProcessed = await prisma.order.findUnique({
    where: { webhookEventId: input.eventId },
    select: { id: true, status: true },
  });
  if (alreadyProcessed) {
    return { ok: true, status: alreadyProcessed.status, deduplicated: true };
  }

  let notifyFarmerPhone: string | null = null;
  let notifyText: string | null = null;

  const outcome = await prisma.$transaction(async (tx): Promise<FundWebhookResult> => {
    const order = await tx.order.findUnique({
      where: { id: input.orderId },
      include: { farmer: { select: { phone: true } } },
    });
    if (!order) {
      return { ok: false, code: "NOT_FOUND", error: "Order not found." };
    }
    if (order.status !== "AWAITING_PAYMENT") {
      return { ok: false, code: "INVALID_STATE", error: `Order is already ${order.status}.` };
    }
    if (input.status === "failed") {
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "CANCELLED_REFUNDED",
          webhookEventId: input.eventId,
          cancelledAt: new Date(),
          cancelReason: "Payment failed at gateway.",
        },
      });
      await tx.harvestListing.update({
        where: { id: order.listingId },
        data: {
          quantityAvailable: { increment: order.quantityOrdered },
          status: "ACTIVE",
        },
      });
      return { ok: true, status: "CANCELLED_REFUNDED", deduplicated: false };
    }

    if (Math.abs(input.amountNgn - order.totalChargedNgn) > 0.01) {
      return { ok: false, code: "AMOUNT_MISMATCH", error: "Webhook amount mismatch." };
    }

    const deadline = computeConfirmationDeadline(order.perishability);
    const hours = order.perishability === "PERISHABLE" ? PERISHABLE_WINDOW_HOURS : DRY_WINDOW_HOURS;

    await tx.order.update({
      where: { id: order.id },
      data: {
        status: "ESCROW_FUNDED",
        paymentRef: input.paymentRef,
        webhookEventId: input.eventId,
        confirmationDeadlineAt: deadline,
      },
    });

    await tx.escrowLedgerEntry.create({
      data: {
        orderId: order.id,
        type: "HOLD",
        amountNgn: order.totalChargedNgn,
        reference: `hold_${input.eventId}`,
        note: `Escrow funded via ${input.paymentRef}. Awaiting farmer stock confirmation (${hours}h window).`,
      },
    });

    notifyFarmerPhone = order.farmer.phone;
    notifyText = `FarmPulse: New paid order for ${order.quantityOrdered} ${order.unit} of ${order.cropName}. Reply YES within ${hours} hours or confirm in-app to lock pickup.`;
    return { ok: true, status: "ESCROW_FUNDED", deduplicated: false };
  }, TX_OPTIONS);

  if (outcome.ok && notifyFarmerPhone && notifyText) {
    await sendOrderSmsAlert(notifyFarmerPhone, notifyText).catch(() => {});
  }
  return outcome;
}

export type ConfirmStockResult =
  | { ok: true; order: PublicOrder }
  | { ok: false; code: "NOT_FOUND" | "INVALID_STATE" | "EXPIRED"; error: string };

export async function confirmFarmerStock(
  farmerId: string,
  orderId: string,
): Promise<ConfirmStockResult> {
  const prisma = getPrismaClient();
  const order = await prisma.order.findFirst({
    where: { id: orderId, farmerId },
    include: ORDER_INCLUDE,
  });
  if (!order) {
    return { ok: false, code: "NOT_FOUND", error: "Order not found." };
  }
  if (order.status !== "ESCROW_FUNDED") {
    return {
      ok: false,
      code: "INVALID_STATE",
      error: `Cannot confirm order in ${order.status} status.`,
    };
  }
  if (order.confirmationDeadlineAt && order.confirmationDeadlineAt.getTime() < Date.now()) {
    return { ok: false, code: "EXPIRED", error: "Confirmation window has expired." };
  }

  const updated = await prisma.order.update({
    where: { id: order.id },
    data: { status: "CONFIRMED_FOR_PICKUP", confirmedAt: new Date() },
    include: ORDER_INCLUDE,
  });
  return { ok: true, order: serializeOrder(updated, farmerId) };
}

export async function confirmStockViaSmsYes(fromPhone: string): Promise<ConfirmStockResult> {
  const prisma = getPrismaClient();
  const normalizedPhone = fromPhone.trim();
  const farmer = await prisma.user.findUnique({
    where: { phone: normalizedPhone },
    select: { id: true },
  });
  if (!farmer) {
    return { ok: false, code: "NOT_FOUND", error: "Farmer phone not found." };
  }
  const pending = await prisma.order.findFirst({
    where: { farmerId: farmer.id, status: "ESCROW_FUNDED" },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  if (!pending) {
    return { ok: false, code: "NOT_FOUND", error: "No pending escrow orders for this phone." };
  }
  return confirmFarmerStock(farmer.id, pending.id);
}

export async function expireUnconfirmedOrders(now = new Date()): Promise<number> {
  const prisma = getPrismaClient();
  const overdue = await prisma.order.findMany({
    where: {
      status: "ESCROW_FUNDED",
      confirmationDeadlineAt: { lte: now },
    },
    take: 50,
  });

  let refundedCount = 0;
  for (const order of overdue) {
    const refund = await initiateEscrowRefund({
      orderId: order.id,
      paymentRef: order.paymentRef,
      amountNgn: order.totalChargedNgn,
      reason: "Farmer stock confirmation window expired.",
    });

    const applied = await prisma.$transaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: { id: order.id, status: "ESCROW_FUNDED" },
        data: {
          status: "CANCELLED_REFUNDED",
          cancelledAt: now,
          cancelReason: "Farmer did not confirm stock in time. 100% escrow refunded.",
        },
      });
      if (updated.count === 0) return false;

      await tx.escrowLedgerEntry.create({
        data: {
          orderId: order.id,
          type: "REFUND",
          amountNgn: order.totalChargedNgn,
          reference: refund.refundRef,
          note: "Automatic 100% escrow refund after confirmation timeout.",
        },
      });

      // PRD Edge Case #8: restore stock and pause listing so farmer reviews quantity.
      await tx.harvestListing.update({
        where: { id: order.listingId },
        data: {
          quantityAvailable: { increment: order.quantityOrdered },
          status: "PAUSED",
        },
      });
      return true;
    }, TX_OPTIONS);

    if (applied) refundedCount += 1;
  }

  return refundedCount;
}
