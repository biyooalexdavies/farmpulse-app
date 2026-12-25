import { NextResponse } from "next/server";
import { z } from "zod";
import {
  applyRateLimitHeaders,
  assertSameOrigin,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getPrismaClient } from "@/lib/prisma";

const HEALTH_READ_LIMIT: RateLimitPolicy = {
  scope: "health-read",
  maxRequests: 60,
  windowMs: 15 * 60 * 1000,
};

const HEALTH_WRITE_LIMIT: RateLimitPolicy = {
  scope: "health-write",
  maxRequests: 10,
  windowMs: 15 * 60 * 1000,
};

const healthWriteSchema = z
  .object({
    label: z
      .string({ error: "Field 'label' must be a string." })
      .trim()
      .min(1, { error: "Field 'label' must be between 1 and 120 characters." })
      .max(120, { error: "Field 'label' must be between 1 and 120 characters." })
      .optional(),
  })
  .optional();

function parseHealthWrite(
  body: unknown,
): { ok: true; label: string } | { ok: false; error: string } {
  const parsed = healthWriteSchema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Request body must be a JSON object.",
    };
  }
  return { ok: true, label: parsed.data?.label ?? "manual-check" };
}

export async function GET(request: Request): Promise<NextResponse> {
  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, HEALTH_READ_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json(
        { ok: false, database: "unavailable", error: "Database connection check failed." },
        { status: 503 },
      ),
    );
  }
  if (!limit.allowed) return limit.response;

  const finalize = (res: NextResponse) => applyRateLimitHeaders(withNoStore(res), limit.meta);

  try {
    const prisma = getPrismaClient();
    const [count, latest] = await Promise.all([
      prisma.healthCheck.count(),
      prisma.healthCheck.findFirst({ orderBy: { createdAt: "desc" } }),
    ]);

    return finalize(
      NextResponse.json({
        ok: true,
        database: "connected",
        count,
        latest,
      }),
    );
  } catch {
    return finalize(
      NextResponse.json(
        { ok: false, database: "unavailable", error: "Database connection check failed." },
        { status: 503 },
      ),
    );
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, HEALTH_WRITE_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json(
        { ok: false, database: "unavailable", error: "Database write check failed." },
        { status: 503 },
      ),
    );
  }
  if (!limit.allowed) return limit.response;

  const finalize = (res: NextResponse) => applyRateLimitHeaders(withNoStore(res), limit.meta);

  if (process.env.NODE_ENV === "production") {
    return finalize(
      NextResponse.json(
        { ok: false, error: "Health write endpoint is disabled in production." },
        { status: 403 },
      ),
    );
  }

  const auth = await getAuthenticatedContext();
  if (!auth) {
    return finalize(
      NextResponse.json({ ok: false, error: "Please log in first." }, { status: 401 }),
    );
  }

  let body: unknown = undefined;
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      body = (await request.json()) as unknown;
    } catch {
      return finalize(
        NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 }),
      );
    }
  }

  const parsed = parseHealthWrite(body);
  if (!parsed.ok) {
    return finalize(NextResponse.json({ ok: false, error: parsed.error }, { status: 400 }));
  }

  try {
    const prisma = getPrismaClient();
    const record = await prisma.healthCheck.create({
      data: { label: parsed.label },
    });

    return finalize(
      NextResponse.json({ ok: true, database: "connected", record }, { status: 201 }),
    );
  } catch {
    return finalize(
      NextResponse.json(
        { ok: false, database: "unavailable", error: "Database write check failed." },
        { status: 503 },
      ),
    );
  }
}
