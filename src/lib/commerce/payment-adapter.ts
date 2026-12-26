import crypto from "node:crypto";

export function verifyHmacSha256Signature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string,
): boolean {
  if (!signatureHeader) return false;
  const provided = signatureHeader
    .replace(/^sha256=/i, "")
    .trim()
    .toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(provided)) return false;

  const expected = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const a = Buffer.from(provided, "hex");
  const b = Buffer.from(expected, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyBearerSecret(authHeader: string | null, secret: string): boolean {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  const provided = authHeader.slice("Bearer ".length).trim();
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(secret, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export interface RefundRequest {
  orderId: string;
  paymentRef: string | null;
  amountNgn: number;
  reason: string;
}

export interface RefundResult {
  ok: true;
  refundRef: string;
}

/**
 * Pluggable payment-gateway refund adapter (OQ1).
 * Replace body with Paystack/Flutterwave refund API once custodian is selected.
 */
export async function initiateEscrowRefund(req: RefundRequest): Promise<RefundResult> {
  return {
    ok: true,
    refundRef: `refund_${req.orderId}_${Date.now()}`,
  };
}

/**
 * Pluggable SMS alert adapter for F18 stock-confirmation notifications.
 */
export async function sendOrderSmsAlert(phone: string, message: string): Promise<void> {
  if (process.env.NODE_ENV !== "production") {
    console.info(`[FarmPulse Dev SMS] Order alert prepared for ${phone}: ${message.slice(0, 80)}`);
  }
}
