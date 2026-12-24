import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";

const fallbackDevPepper = crypto.randomBytes(32).toString("hex");
const RATE_WINDOW_MS = 15 * 60 * 1000;

export interface RateLimitPolicy {
  scope: string;
  maxRequests: number;
  windowMs: number;
}

export const AUTH_RATE_LIMITS = {
  requestOtp: { scope: "request-otp", maxRequests: 20, windowMs: RATE_WINDOW_MS },
  verifyOtp: { scope: "verify-otp", maxRequests: 30, windowMs: RATE_WINDOW_MS },
  onboarding: { scope: "onboarding", maxRequests: 20, windowMs: RATE_WINDOW_MS },
  switchRole: { scope: "switch-role", maxRequests: 30, windowMs: RATE_WINDOW_MS },
  logout: { scope: "logout", maxRequests: 30, windowMs: RATE_WINDOW_MS },
  me: { scope: "me", maxRequests: 60, windowMs: RATE_WINDOW_MS },
} as const satisfies Record<string, RateLimitPolicy>;

export interface RateLimitMeta {
  limit: number;
  remaining: number;
  resetUnixSeconds: number;
  retryAfterSeconds: number;
}

export type RateLimitOutcome =
  | { allowed: true; meta: RateLimitMeta }
  | { allowed: false; meta: RateLimitMeta; response: NextResponse };

export function getAuthPepper(): string {
  const secret = process.env.AUTH_SECRET?.trim();
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET must be configured in production.");
  }
  return fallbackDevPepper;
}

export function withNoStore(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", "no-store, private");
  response.headers.set("Pragma", "no-cache");
  return response;
}

export function assertSameOrigin(request: Request): NextResponse | null {
  const originHeader = request.headers.get("origin");
  const refererHeader = request.headers.get("referer");
  const source = originHeader ?? refererHeader;
  if (!source) {
    // Non-browser clients (API tests, server-to-server) omit Origin/Referer.
    return null;
  }

  let sourceOrigin: string;
  let targetOrigin: string;
  try {
    sourceOrigin = new URL(source).origin;
    const forwardedHost = request.headers.get("x-forwarded-host");
    const host = forwardedHost ?? request.headers.get("host");
    const reqUrl = new URL(request.url);
    targetOrigin = host ? `${reqUrl.protocol}//${host}` : reqUrl.origin;
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 }),
    );
  }

  if (sourceOrigin !== targetOrigin) {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Cross-origin request blocked." }, { status: 403 }),
    );
  }

  return null;
}

function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "local";
}

function hashIpKey(scope: string, request: Request): string {
  const ipHash = crypto
    .createHmac("sha256", getAuthPepper())
    .update(getClientIp(request))
    .digest("hex");
  return `${scope}:${ipHash}`;
}

export function applyRateLimitHeaders(response: NextResponse, meta: RateLimitMeta): NextResponse {
  response.headers.set("X-RateLimit-Limit", String(meta.limit));
  response.headers.set("X-RateLimit-Remaining", String(meta.remaining));
  response.headers.set("X-RateLimit-Reset", String(meta.resetUnixSeconds));
  if (meta.retryAfterSeconds > 0) {
    response.headers.set("Retry-After", String(meta.retryAfterSeconds));
  }
  return response;
}

function formatWaitTime(seconds: number): string {
  if (seconds < 60) {
    return `${seconds} seconds`;
  }
  const minutes = Math.ceil(seconds / 60);
  return `${minutes} minute${minutes === 1 ? "" : "s"}`;
}

interface UpsertBucketRow {
  count: number;
  expiresAt: Date;
}

export async function enforceIpRateLimit(
  request: Request,
  policy: RateLimitPolicy,
): Promise<RateLimitOutcome> {
  const prisma = getPrismaClient();
  const now = new Date();
  const nextExpiry = new Date(now.getTime() + policy.windowMs);
  const bucketId = hashIpKey(policy.scope, request);

  const rows = await prisma.$queryRaw<UpsertBucketRow[]>`
    INSERT INTO "public"."RateLimitBucket" ("id", "scope", "count", "windowStart", "expiresAt", "updatedAt")
    VALUES (${bucketId}, ${policy.scope}, 1, ${now}, ${nextExpiry}, ${now})
    ON CONFLICT ("id") DO UPDATE
    SET
      "count" = CASE
        WHEN "RateLimitBucket"."expiresAt" <= ${now} THEN 1
        ELSE "RateLimitBucket"."count" + 1
      END,
      "windowStart" = CASE
        WHEN "RateLimitBucket"."expiresAt" <= ${now} THEN ${now}
        ELSE "RateLimitBucket"."windowStart"
      END,
      "expiresAt" = CASE
        WHEN "RateLimitBucket"."expiresAt" <= ${now} THEN ${nextExpiry}
        ELSE "RateLimitBucket"."expiresAt"
      END,
      "updatedAt" = ${now}
    RETURNING "count", "expiresAt";
  `;

  if (Math.random() < 0.02) {
    void prisma.rateLimitBucket.deleteMany({ where: { expiresAt: { lte: now } } }).catch(() => {});
  }

  const current = rows[0];
  const count = Number(current?.count ?? 1);
  const expiresAtDate =
    current?.expiresAt instanceof Date
      ? current.expiresAt
      : new Date(current?.expiresAt ?? nextExpiry);
  const resetUnixSeconds = Math.ceil(expiresAtDate.getTime() / 1000);
  const remaining = Math.max(0, policy.maxRequests - count);
  const allowed = count <= policy.maxRequests;
  const retryAfterSeconds = allowed
    ? 0
    : Math.max(1, Math.ceil((expiresAtDate.getTime() - now.getTime()) / 1000));

  const meta: RateLimitMeta = {
    limit: policy.maxRequests,
    remaining,
    resetUnixSeconds,
    retryAfterSeconds,
  };

  if (allowed) {
    return { allowed: true, meta };
  }

  const response = applyRateLimitHeaders(
    withNoStore(
      NextResponse.json(
        {
          ok: false,
          error: `Too many attempts from this connection. Please wait ${formatWaitTime(retryAfterSeconds)} and try again.`,
          retryAfterSeconds,
        },
        { status: 429 },
      ),
    ),
    meta,
  );
  return { allowed: false, meta, response };
}
