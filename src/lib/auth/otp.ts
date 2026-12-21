import crypto from "node:crypto";
import type { User } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";
import { sendOtpSms } from "@/lib/auth/sms";

export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_RATE_WINDOW_MS = 15 * 60 * 1000;
export const OTP_MAX_SENDS_PER_WINDOW = 5;
export const OTP_MAX_ATTEMPTS_PER_WINDOW = 5;

function hashOtpCode(code: string, salt: string): string {
  return crypto.createHash("sha256").update(`${salt}:${code}`).digest("hex");
}

function timingSafeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export type RequestOtpResult =
  | { ok: true; expiresInSeconds: number; devOtp?: string }
  | { ok: false; status: number; error: string };

export async function requestOtpForPhone(phone: string): Promise<RequestOtpResult> {
  const prisma = getPrismaClient();
  const windowStart = new Date(Date.now() - OTP_RATE_WINDOW_MS);

  const recentCount = await prisma.otpChallenge.count({
    where: { phone, createdAt: { gte: windowStart } },
  });

  if (recentCount >= OTP_MAX_SENDS_PER_WINDOW) {
    return {
      ok: false,
      status: 429,
      error: "Too many OTP requests. Please wait 15 minutes before trying again.",
    };
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const salt = crypto.randomBytes(16).toString("hex");
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  const delivery = await sendOtpSms(phone, code);
  if (!delivery.ok) {
    return { ok: false, status: 503, error: delivery.error };
  }

  await prisma.otpChallenge.create({
    data: {
      phone,
      salt,
      codeHash: hashOtpCode(code, salt),
      expiresAt,
    },
  });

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

  const recentChallenges = await prisma.otpChallenge.findMany({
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

  await prisma.otpChallenge.update({
    where: { id: latestActive.id },
    data: { attempts: { increment: 1 } },
  });

  if (latestActive.expiresAt.getTime() < now.getTime()) {
    return { ok: false, status: 400, error: "This code has expired. Request a new code." };
  }

  const expectedHash = hashOtpCode(code, latestActive.salt);
  if (!timingSafeEqualHex(expectedHash, latestActive.codeHash)) {
    return { ok: false, status: 400, error: "Incorrect 6-digit code. Please check and try again." };
  }

  if (email) {
    const existingByEmail = await prisma.user.findUnique({ where: { email } });
    if (existingByEmail && existingByEmail.phone !== phone) {
      return {
        ok: false,
        status: 409,
        error: "This email address is already registered to another account.",
      };
    }
  }

  const user = await prisma.$transaction(async (tx) => {
    await tx.otpChallenge.update({
      where: { id: latestActive.id },
      data: { consumedAt: now },
    });

    return tx.user.upsert({
      where: { phone },
      create: { phone, ...(email ? { email } : {}) },
      update: email ? { email } : {},
    });
  });

  return { ok: true, user };
}
