import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import type { Session, User } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";

export const SESSION_COOKIE_NAME = "fp_session";
export const SESSION_ROTATE_INTERVAL_MS = 24 * 60 * 60 * 1000;
export const SESSION_INACTIVITY_MS = 30 * 24 * 60 * 60 * 1000;
export const SESSION_MAX_LIFETIME_MS = 90 * 24 * 60 * 60 * 1000;

function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

function computeNextExpiry(createdAt: Date, now: Date): Date {
  const slidingExpiry = now.getTime() + SESSION_INACTIVITY_MS;
  const absoluteCap = createdAt.getTime() + SESSION_MAX_LIFETIME_MS;
  return new Date(Math.min(slidingExpiry, absoluteCap));
}

export async function createSessionForUser(userId: string): Promise<string> {
  const prisma = getPrismaClient();
  const rawToken = generateSessionToken();
  const now = new Date();
  const expiresAt = computeNextExpiry(now, now);

  await prisma.$transaction([
    prisma.session.deleteMany({
      where: { userId, expiresAt: { lte: now } },
    }),
    prisma.session.create({
      data: {
        userId,
        tokenHash: hashToken(rawToken),
        rotatedAt: now,
        lastActiveAt: now,
        expiresAt,
      },
    }),
  ]);

  return rawToken;
}

export function setSessionCookie(response: NextResponse, rawToken: string): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: rawToken,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_INACTIVITY_MS / 1000,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export interface AuthenticatedContext {
  user: User;
  session: Session;
}

export async function getAuthenticatedContext(): Promise<AuthenticatedContext | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const prisma = getPrismaClient();
  const record = await prisma.session.findUnique({
    where: { tokenHash: hashToken(rawToken) },
    include: { user: true },
  });

  if (!record) return null;

  const now = Date.now();
  const inactiveExpired = now - record.lastActiveAt.getTime() > SESSION_INACTIVITY_MS;
  const absoluteExpired = now - record.createdAt.getTime() > SESSION_MAX_LIFETIME_MS;
  if (record.expiresAt.getTime() <= now || inactiveExpired || absoluteExpired) {
    await prisma.session.delete({ where: { id: record.id } }).catch(() => {});
    return null;
  }

  return { user: record.user, session: record };
}

export async function refreshOrRotateSession(
  session: Session,
  response: NextResponse,
): Promise<void> {
  const prisma = getPrismaClient();
  const now = new Date();
  const nextExpiry = computeNextExpiry(session.createdAt, now);
  const needsRotation = now.getTime() - session.rotatedAt.getTime() >= SESSION_ROTATE_INTERVAL_MS;

  if (needsRotation) {
    const newToken = generateSessionToken();
    await prisma.session.update({
      where: { id: session.id },
      data: {
        tokenHash: hashToken(newToken),
        rotatedAt: now,
        lastActiveAt: now,
        expiresAt: nextExpiry,
      },
    });
    setSessionCookie(response, newToken);
    return;
  }

  await prisma.session.update({
    where: { id: session.id },
    data: { lastActiveAt: now, expiresAt: nextExpiry },
  });
}

export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return;

  const prisma = getPrismaClient();
  await prisma.session.deleteMany({
    where: { tokenHash: hashToken(rawToken) },
  });
}
