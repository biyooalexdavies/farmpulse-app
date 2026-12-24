import crypto from "node:crypto";
import { NextResponse } from "next/server";

const fallbackDevPepper = crypto.randomBytes(32).toString("hex");

interface RateBucket {
  count: number;
  resetAt: number;
}

const ipBuckets = new Map<string, RateBucket>();
const MAX_BUCKETS = 5000;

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
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local";
}

function pruneExpiredBuckets(now: number): void {
  if (ipBuckets.size < MAX_BUCKETS) return;
  for (const [key, bucket] of ipBuckets.entries()) {
    if (bucket.resetAt <= now) {
      ipBuckets.delete(key);
    }
  }
}

export function checkIpRateLimit(
  request: Request,
  scope: string,
  maxRequests: number,
  windowMs: number,
): boolean {
  const now = Date.now();
  pruneExpiredBuckets(now);

  const key = `${scope}:${getClientIp(request)}`;
  const existing = ipBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    ipBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (existing.count >= maxRequests) {
    return false;
  }

  existing.count += 1;
  return true;
}
