import crypto from "node:crypto";
import type { User } from "@/generated/prisma/client";
import { getAuthPepper } from "@/lib/auth/security";
import { sendOtpSms } from "@/lib/auth/sms";
import { getPrismaClient } from "@/lib/prisma";

export const OTP_TTL_MS = 2 * 60 * 1000;
export const OTP_RATE_WINDOW_MS = 15 * 60 * 1000;
export const OTP_MAX_SENDS_PER_WINDOW = 5;
export const OTP_MAX_ATTEMPTS_PER_WINDOW = 5;
const TX_OPTIONS = { maxWait: 10_000, timeout: 15_000 };

function hashOtpCode(code: string, salt: string): string {
  return crypto.createHmac("sha256", getAuthPepper()).update(`${salt}:${code}`).digest("hex");
}

function timingSafeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

export type RequestOtpResult =
  | { ok: true; expiresInSeconds: number; devOtp?: string }
  | { ok: false; status: number; error: string };

export async function requestOtpForPhone(phone: string): Promise<RequestOtpResult> {
  const prisma = getPrismaClient();
  const now = new Date();
  const windowStart = new Date(now.getTime() - OTP_RATE_WINDOW_MS);
  const code = String(crypto.randomInt(100000, 1000000));
  const salt = crypto.randomBytes(16).toString("hex");
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS);

  const reserved = await prisma.$transaction(async (tx) => {
    const recentCount = await tx.otpChallenge.count({
      where: { phone, createdAt: { gte: windowStart } },
    });

    if (recentCount >= OTP_MAX_SENDS_PER_WINDOW) {
      return null;
    }

    // Invalidate any prior unconsumed OTPs so only the newest code can be used.
    await tx.otpChallenge.updateMany({
      where: { phone, consumedAt: null },
      data: { consumedAt: now },
    });

    return tx.otpChallenge.create({
      data: {
        phone,
        salt,
        codeHash: hashOtpCode(code, salt),
        expiresAt,
      },
    });
  }, TX_OPTIONS);

  if (!reserved) {
    return {
      ok: false,
      status: 429,
      error: "Too many OTP requests. Please wait 15 minutes before trying again.",
    };
  }

  const delivery = await sendOtpSms(phone, code);
  if (!delivery.ok) {
    await prisma.otpChallenge.delete({ where: { id: reserved.id } }).catch(() => {});
    return { ok: false, status: 503, error: delivery.error };
  }

  return {
    ok: true,
    expiresInSeconds: OTP_TTL_MS / 1000,
    ...(delivery.devOtp ? { devOtp: delivery.devOtp } : {}),
  };
}

export type VerifyOtpResult =
  { ok: true; user: User } | { ok: false; status: number; error: string };

export async function verifyOtpForPhone(
  phone: string,
  code: string,
  email?: string,
): Promise<VerifyOtpResult> {
  const prisma = getPrismaClient();
  const now = new Date();
  const windowStart = new Date(now.getTime() - OTP_RATE_WINDOW_MS);

  try {
    return await prisma.$transaction(async (tx) => {
      const recentChallenges = await tx.otpChallenge.findMany({
        where: { phone, createdAt: { gte: windowStart } },
        orderBy: { createdAt: "desc" },
      });

      const totalAttempts = recentChallenges.reduce((sum, item) => sum + item.attempts, 0);
      if (totalAttempts >= OTP_MAX_ATTEMPTS_PER_WINDOW) {
        return {
          ok: false,
          status: 429,
          error: "Too many verification attempts. Please wait 15 minutes before trying again.",
        };
      }

      const latestActive = recentChallenges.find((item) => item.consumedAt === null);
      if (!latestActive) {
        return { ok: false, status: 400, error: "Request a new 6-digit code first." };
      }

      const incremented = await tx.otpChallenge.updateMany({
        where: {
          id: latestActive.id,
          consumedAt: null,
          attempts: { lt: OTP_MAX_ATTEMPTS_PER_WINDOW },
        },
        data: { attempts: { increment: 1 } },
      });
      if (incremented.count === 0) {
        return { ok: false, status: 400, error: "Request a new 6-digit code first." };
      }

      if (latestActive.expiresAt.getTime() < now.getTime()) {
        return { ok: false, status: 400, error: "This code has expired. Request a new code." };
      }

      const expectedHash = hashOtpCode(code, latestActive.salt);
      if (!timingSafeEqualHex(expectedHash, latestActive.codeHash)) {
        return {
          ok: false,
          status: 400,
          error: "Incorrect 6-digit code. Please check and try again.",
        };
      }

      // Atomic consumption prevents OTP replay under concurrent requests.
      const consumed = await tx.otpChallenge.updateMany({
        where: { id: latestActive.id, consumedAt: null },
        data: { consumedAt: now },
      });
      if (consumed.count === 0) {
        return { ok: false, status: 400, error: "This code has already been used." };
      }

      // Never overwrite an existing account's email without email ownership verification.
      const existingUser = await tx.user.findUnique({ where: { phone } });
      if (existingUser) {
        return { ok: true, user: existingUser };
      }

      const createdUser = await tx.user.create({
        data: { phone, ...(email ? { email } : {}) },
      });
      return { ok: true, user: createdUser };
    }, TX_OPTIONS);
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return {
        ok: false,
        status: 400,
        error: "Could not complete registration with those details. Try logging in instead.",
      };
    }
    throw error;
  }
}
