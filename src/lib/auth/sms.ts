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
  const isProd = process.env.NODE_ENV === "production";
  const allowStub = !isProd || process.env.FARMPULSE_SMS_MODE === "stub";

  if (allowStub) {
    if (!isProd) {
      console.info(`[FarmPulse Dev SMS] OTP prepared for ${phone}`);
    }
    return { ok: true, devOtp: code };
  }

  return {
    ok: false,
    error: "SMS provider is not configured for production yet.",
  };
}
