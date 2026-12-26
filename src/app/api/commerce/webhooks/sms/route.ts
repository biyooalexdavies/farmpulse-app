import { NextResponse } from "next/server";
import {
  applyRateLimitHeaders,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import { confirmStockViaSmsYes, smsReplyWebhookSchema, verifyBearerSecret } from "@/lib/commerce";

const SMS_WEBHOOK_LIMIT: RateLimitPolicy = {
  scope: "commerce-webhook-sms",
  maxRequests: 60,
  windowMs: 15 * 60 * 1000,
};

export async function POST(request: Request): Promise<NextResponse> {
  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, SMS_WEBHOOK_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Webhook unavailable." }, { status: 500 }),
    );
  }
  if (!limit.allowed) return limit.response;

  const finalize = (res: NextResponse) => applyRateLimitHeaders(withNoStore(res), limit.meta);

  const secret = process.env.SMS_WEBHOOK_SECRET?.trim();
  if (!secret || secret.length < 16) {
    return finalize(
      NextResponse.json(
        { ok: false, error: "SMS webhook secret is not configured." },
        { status: 503 },
      ),
    );
  }

  if (!verifyBearerSecret(request.headers.get("authorization"), secret)) {
    return finalize(NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return finalize(NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 }));
  }

  const parsed = smsReplyWebhookSchema.safeParse(body);
  if (!parsed.success) {
    return finalize(
      NextResponse.json({ ok: false, error: "Invalid SMS payload." }, { status: 400 }),
    );
  }

  if (!/^yes\b/i.test(parsed.data.body.trim())) {
    return finalize(NextResponse.json({ ok: true, action: "ignored" }));
  }

  try {
    const result = await confirmStockViaSmsYes(parsed.data.fromPhone);
    if (!result.ok) {
      const status = result.code === "NOT_FOUND" ? 404 : 409;
      return finalize(NextResponse.json({ ok: false, error: result.error }, { status }));
    }
    return finalize(NextResponse.json({ ok: true, action: "confirmed", orderId: result.order.id }));
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not process SMS reply." }, { status: 500 }),
    );
  }
}
