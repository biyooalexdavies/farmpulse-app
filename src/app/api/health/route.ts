import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";

interface HealthWriteBody {
  label?: unknown;
}

function parseLabel(body: unknown): { ok: true; label: string } | { ok: false; error: string } {
  if (body === null || body === undefined) {
    return { ok: true, label: "manual-check" };
  }
  if (typeof body !== "object") {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const rawLabel = (body as HealthWriteBody).label;
  if (rawLabel === undefined) {
    return { ok: true, label: "manual-check" };
  }
  if (typeof rawLabel !== "string") {
    return { ok: false, error: "Field 'label' must be a string." };
  }

  const trimmed = rawLabel.trim();
  if (trimmed.length === 0 || trimmed.length > 120) {
    return { ok: false, error: "Field 'label' must be between 1 and 120 characters." };
  }

  return { ok: true, label: trimmed };
}

export async function GET(): Promise<NextResponse> {
  try {
    const prisma = getPrismaClient();
    const [count, latest] = await Promise.all([
      prisma.healthCheck.count(),
      prisma.healthCheck.findFirst({ orderBy: { createdAt: "desc" } }),
    ]);

    return NextResponse.json({
      ok: true,
      database: "connected",
      count,
      latest,
    });
  } catch {
    return NextResponse.json(
      { ok: false, database: "unavailable", error: "Database connection check failed." },
      { status: 503 },
    );
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown = undefined;
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      body = (await request.json()) as unknown;
    } catch {
      return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
    }
  }

  const parsed = parseLabel(body);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
  }

  try {
    const prisma = getPrismaClient();
    const record = await prisma.healthCheck.create({
      data: { label: parsed.label },
    });

    return NextResponse.json({ ok: true, database: "connected", record }, { status: 201 });
  } catch {
    return NextResponse.json(
      { ok: false, database: "unavailable", error: "Database write check failed." },
      { status: 503 },
    );
  }
}
