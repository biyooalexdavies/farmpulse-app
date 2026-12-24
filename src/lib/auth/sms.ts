export interface SmsDeliveryResult {
  ok: true;
  devOtp?: string;
}

export interface SmsDeliveryFailure {
  ok: false;
  error: string;
}

export async function sendOtpSms(
  phone: string,
  code: string,
): Promise<SmsDeliveryResult | SmsDeliveryFailure> {
  // Never expose stub OTP codes in production, even if FARMPULSE_SMS_MODE is misconfigured.
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    console.info(`[FarmPulse Dev SMS] OTP prepared for ${phone}`);
    return { ok: true, devOtp: code };
  }

  return {
    ok: false,
    error: "SMS provider is not configured for production yet.",
  };
}
