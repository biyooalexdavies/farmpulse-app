import { z } from "zod";

export const roleSelectionSchema = z.enum(["FARMER", "BUYER", "BOTH"], {
  error: "Choose Farmer, Buyer, or Both.",
});

export const activeRoleSchema = z.enum(["FARMER", "BUYER"], {
  error: "Role must be FARMER or BUYER.",
});

export type RoleSelection = z.infer<typeof roleSelectionSchema>;
export type ActiveRoleValue = z.infer<typeof activeRoleSchema>;

export type ValidationResult<T> = { ok: true; data: T } | { ok: false; error: string };

function formatPhoneValue(raw: string): string {
  const compact = raw.replace(/[\s\-()]/g, "").trim();
  if (/^0\d{10}$/.test(compact)) {
    return `+234${compact.slice(1)}`;
  }
  if (/^234\d{10}$/.test(compact)) {
    return `+${compact}`;
  }
  return compact;
}

export const phoneSchema = z
  .string({ error: "Enter a valid phone number." })
  .transform(formatPhoneValue)
  .refine((value) => /^\+\d{10,15}$/.test(value), {
    error: "Enter a valid phone number (for example, 0801 234 5678).",
  });

export const emailSchema = z
  .string({ error: "Enter a valid email address" })
  .trim()
  .toLowerCase()
  .min(1, { error: "Enter a valid email address" })
  .max(254, { error: "Enter a valid email address" })
  .pipe(z.email({ error: "Enter a valid email address" }));

export const otpCodeSchema = z
  .string({ error: "Enter the 6-digit code sent to your phone." })
  .trim()
  .regex(/^\d{6}$/, { error: "OTP code must be exactly 6 digits." });

function textFieldSchema(label: string, minLen: number, maxLen: number) {
  return z
    .string({ error: `${label} is required.` })
    .trim()
    .min(minLen, { error: `${label} must be between ${minLen} and ${maxLen} characters.` })
    .max(maxLen, { error: `${label} must be between ${minLen} and ${maxLen} characters.` });
}

export const requestOtpSchema = z.object({
  phone: phoneSchema,
});

export const verifyOtpSchema = z.object({
  phone: phoneSchema,
  code: otpCodeSchema,
  email: z.preprocess(
    (value) => (value === null || value === "" ? undefined : value),
    emailSchema.optional(),
  ),
});

export const onboardingSchema = z.object({
  name: textFieldSchema("Name", 2, 80),
  state: textFieldSchema("State", 2, 60),
  lga: textFieldSchema("LGA", 2, 80),
  roleSelection: roleSelectionSchema,
  lowDataMode: z.boolean().optional().default(false),
});

export const roleSwitchSchema = z.object({
  role: activeRoleSchema,
});

export type OnboardingPayload = z.infer<typeof onboardingSchema>;

function toValidationResult<T>(
  parsed: z.ZodSafeParseResult<T>,
  fallbackError: string,
): ValidationResult<T> {
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }
  const message = parsed.error.issues[0]?.message ?? fallbackError;
  return { ok: false, error: message };
}

export function normalizePhone(raw: unknown): ValidationResult<string> {
  return toValidationResult(phoneSchema.safeParse(raw), "Enter a valid phone number.");
}

export function normalizeEmail(raw: unknown): ValidationResult<string> {
  return toValidationResult(emailSchema.safeParse(raw), "Enter a valid email address");
}

export function parseOtpCode(raw: unknown): ValidationResult<string> {
  return toValidationResult(
    otpCodeSchema.safeParse(raw),
    "Enter the 6-digit code sent to your phone.",
  );
}

export function parseRequestOtpInput(body: unknown): ValidationResult<{ phone: string }> {
  return toValidationResult(requestOtpSchema.safeParse(body), "Invalid request payload.");
}

export function parseVerifyOtpInput(
  body: unknown,
): ValidationResult<{ phone: string; code: string; email?: string }> {
  return toValidationResult(verifyOtpSchema.safeParse(body), "Invalid request payload.");
}

export function parseOnboardingInput(body: unknown): ValidationResult<OnboardingPayload> {
  return toValidationResult(onboardingSchema.safeParse(body), "Invalid request payload.");
}

export function parseRoleSwitchInput(body: unknown): ValidationResult<ActiveRoleValue> {
  const parsed = roleSwitchSchema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid request payload.",
    };
  }
  return { ok: true, data: parsed.data.role };
}
