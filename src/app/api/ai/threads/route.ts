import { NextResponse } from "next/server";
import { getUserThreadMessages, listUserThreads } from "@/lib/ai";
import {
  applyRateLimitHeaders,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import { getAuthenticatedContext } from "@/lib/auth/session";

const AI_THREADS_RATE_LIMIT: RateLimitPolicy = {
  scope: "ai-threads",
  maxRequests: 60,
  windowMs: 15 * 60 * 1000,
};

export async function GET(request: Request): Promise<NextResponse> {
  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, AI_THREADS_RATE_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json(
        { ok: false, error: "Could not load chat history right now." },
        { status: 500 },
      ),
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

  const threadId = new URL(request.url).searchParams.get("threadId")?.trim();

  try {
    if (threadId) {
      const result = await getUserThreadMessages(auth.user.id, threadId);
      if (!result) {
        return finalize(
          NextResponse.json({ ok: false, error: "Conversation not found." }, { status: 404 }),
        );
      }
      return finalize(NextResponse.json({ ok: true, ...result }));
    }

    const threads = await listUserThreads(auth.user.id);
    return finalize(NextResponse.json({ ok: true, threads }));
  } catch {
    return finalize(
      NextResponse.json(
        { ok: false, error: "Could not load chat history right now." },
        { status: 500 },
      ),
    );
  }
}
