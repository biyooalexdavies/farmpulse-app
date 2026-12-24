import nodemailer, { type Transporter } from "nodemailer";
import { z } from "zod";

const smtpEnvSchema = z.object({
  SMTP_HOST: z.string().trim().min(1, { error: "SMTP_HOST is required." }),
  SMTP_PORT: z.coerce
    .number({ error: "SMTP_PORT must be a number." })
    .int()
    .min(1)
    .max(65535)
    .default(465),
  SMTP_SECURE: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
  SMTP_USER: z.string().trim().min(1, { error: "SMTP_USER is required." }),
  SMTP_PASS: z.string().min(1, { error: "SMTP_PASS is required." }),
  SMTP_FROM: z.string().trim().min(1, { error: "SMTP_FROM is required." }),
  SMTP_REPLY_TO: z.string().trim().optional(),
});

export interface SendMailInput {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export type SendMailResult = { ok: true; messageId: string } | { ok: false; error: string };

let cachedTransporter: Transporter | null = null;
let cachedConfigKey: string | null = null;

function resolveSmtpConfig() {
  const parsed = smtpEnvSchema.safeParse({
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT,
    SMTP_SECURE: process.env.SMTP_SECURE ?? (process.env.SMTP_PORT === "465" ? "true" : "false"),
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    SMTP_FROM: process.env.SMTP_FROM,
    SMTP_REPLY_TO: process.env.SMTP_REPLY_TO || undefined,
  });

  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "SMTP configuration is incomplete.";
    return { ok: false as const, error: message };
  }

  return { ok: true as const, data: parsed.data };
}

function getTransporter(config: z.infer<typeof smtpEnvSchema>): Transporter {
  const key = `${config.SMTP_HOST}:${config.SMTP_PORT}:${config.SMTP_SECURE}:${config.SMTP_USER}`;
  if (!cachedTransporter || cachedConfigKey !== key) {
    cachedTransporter = nodemailer.createTransport({
      host: config.SMTP_HOST,
      port: config.SMTP_PORT,
      secure: config.SMTP_SECURE,
      auth: {
        user: config.SMTP_USER,
        pass: config.SMTP_PASS,
      },
    });
    cachedConfigKey = key;
  }
  return cachedTransporter;
}

export async function sendMail(input: SendMailInput): Promise<SendMailResult> {
  const configResult = resolveSmtpConfig();
  if (!configResult.ok) {
    return { ok: false, error: configResult.error };
  }

  const config = configResult.data;
  const recipientSchema = z.email({ error: "Recipient email address is invalid." });
  const recipient = recipientSchema.safeParse(input.to.trim().toLowerCase());
  if (!recipient.success) {
    return { ok: false, error: recipient.error.issues[0]?.message ?? "Invalid recipient email." };
  }

  try {
    const transporter = getTransporter(config);
    const info = await transporter.sendMail({
      from: config.SMTP_FROM,
      to: recipient.data,
      subject: input.subject,
      text: input.text,
      html: input.html,
      ...(config.SMTP_REPLY_TO ? { replyTo: config.SMTP_REPLY_TO } : {}),
    });
    return { ok: true, messageId: info.messageId };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send email via SMTP.";
    return { ok: false, error: message };
  }
}
