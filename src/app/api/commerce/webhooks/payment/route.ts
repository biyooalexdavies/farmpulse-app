import { NextResponse } from "next/server";
import {
  applyRateLimitHeaders,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import {
  fundOrderFromWebhook,
  paymentWebhookSchema,
  verifyHmacSha256Signature,
} from "@/lib/commerce";

const PAYMENT_WEBHOOK_LIMIT: RateLimitPolicy = {
  scope: "commerce-webhook-payment",
  maxRequests: 60,
  windowMs: 15 * 60 * 1000,
};

export async function POST(request: Request): Promise<NextResponse> {
  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, PAYMENT_WEBHOOK_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Webhook unavailable." }, { status: 500 }),
    );
  }
  if (!limit.allowed) return limit.response;

  const finalize = (res: NextResponse) => applyRateLimitHeaders(withNoStore(res), limit.meta);

  const secret = process.env.PAYMENT_WEBHOOK_SECRET?.trim();
  if (!secret || secret.length < 16) {
    return finalize(
      NextResponse.json(
        { ok: false, error: "Payment webhook secret is not configured." },
        { status: 503 },
      ),
    );
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not read webhook body." }, { status: 400 }),
    );
  }

  const sigHeader = request.headers.get("x-farmpulse-signature");
  if (!verifyHmacSha256Signature(rawBody, sigHeader, secret)) {
    return finalize(
      NextResponse.json({ ok: false, error: "Invalid webhook signature." }, { status: 401 }),
    );
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return finalize(NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 }));
  }

  const parsed = paymentWebhookSchema.safeParse(json);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid webhook payload.";
    return finalize(NextResponse.json({ ok: false, error: message }, { status: 400 }));
  }

  try {
    const result = await fundOrderFromWebhook(parsed.data);
    if (!result.ok) {
      const status =
        result.code === "NOT_FOUND" ? 404 : result.code === "AMOUNT_MISMATCH" ? 400 : 409;
      return finalize(NextResponse.json({ ok: false, error: result.error }, { status }));
    }
    return finalize(
      NextResponse.json({
        ok: true,
        status: result.status,
        deduplicated: result.deduplicated,
      }),
    );
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not process webhook." }, { status: 500 }),
    );
  }
}
