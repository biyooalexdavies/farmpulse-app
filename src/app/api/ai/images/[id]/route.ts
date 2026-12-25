import { NextResponse } from "next/server";
import {
  applyRateLimitHeaders,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getPrismaClient } from "@/lib/prisma";

const AI_IMAGES_RATE_LIMIT: RateLimitPolicy = {
  scope: "ai-images",
  maxRequests: 120,
  windowMs: 15 * 60 * 1000,
};

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, AI_IMAGES_RATE_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Could not load image right now." }, { status: 500 }),
    );
  }
  if (!limit.allowed) return limit.response;

  const finalize = (res: NextResponse) => applyRateLimitHeaders(withNoStore(res), limit.meta);

  const auth = await getAuthenticatedContext();
  if (!auth) {
    return finalize(
      NextResponse.json({ ok: false, error: "Please log in first." }, { status: 401 }),
    );
  }

  const { id } = await context.params;
  const trimmedId = id.trim();
  if (!trimmedId) {
    return finalize(NextResponse.json({ ok: false, error: "Image not found." }, { status: 404 }));
  }

  try {
    const prisma = getPrismaClient();
    const record = await prisma.uploadedImage.findFirst({
      where: { id: trimmedId, userId: auth.user.id },
      select: {
        storageProvider: true,
        objectKey: true,
        mimeType: true,
        sizeBytes: true,
        data: true,
      },
    });

    if (!record) {
      return finalize(NextResponse.json({ ok: false, error: "Image not found." }, { status: 404 }));
    }

    if (record.storageProvider === "R2") {
      return finalize(
        NextResponse.json(
          { ok: false, error: "Object storage delivery is not configured yet." },
          { status: 501 },
        ),
      );
    }

    if (!record.data) {
      return finalize(NextResponse.json({ ok: false, error: "Image not found." }, { status: 404 }));
    }

    const bytes = new Uint8Array(record.data);
    const response = new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": record.mimeType,
        "Content-Length": String(bytes.byteLength),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600",
      },
    });
    return applyRateLimitHeaders(response, limit.meta);
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not load image right now." }, { status: 500 }),
    );
  }
}
