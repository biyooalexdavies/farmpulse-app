import { z } from "zod";

export const ALLOWED_IMAGE_MIMES = ["image/png", "image/webp", "image/jpeg"] as const;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const MAX_IMAGE_WIDTH_PX = 2000;
const MAX_BASE64_LENGTH = Math.ceil((MAX_IMAGE_BYTES * 4) / 3) + 16;

export const DEFAULT_IMAGE_ANALYSIS_PROMPT =
  "Please inspect this crop photo and tell me what you see.";

const plotContextSchema = z.object({
  cropName: z.string().trim().min(1).max(100).optional(),
  daysSincePlanting: z.number().int().min(0).max(3650).optional(),
  state: z.string().trim().min(1).max(80).optional(),
  lga: z.string().trim().min(1).max(80).optional(),
});

const chatImageSchema = z.object({
  mimeType: z.enum(ALLOWED_IMAGE_MIMES, {
    error: "Only PNG, WEBP, and JPG images are allowed.",
  }),
  dataBase64: z
    .string({ error: "Image data is required." })
    .trim()
    .min(16, { error: "Uploaded image data is invalid." })
    .max(MAX_BASE64_LENGTH, { error: "Image must be 2 MB or smaller after shrinking." }),
  width: z
    .number()
    .int()
    .min(1)
    .max(MAX_IMAGE_WIDTH_PX, { error: "Image width must be 2000px or smaller." }),
  height: z.number().int().min(1).max(8000),
  originalName: z.string().trim().min(1).max(120).optional(),
});

const aiChatRequestSchema = z
  .object({
    message: z
      .string()
      .trim()
      .max(2000, { error: "Keep your message under 2,000 characters." })
      .optional()
      .default(""),
    threadId: z.string().trim().min(1).max(64).optional(),
    tier: z.enum(["auto", "flash", "long"]).optional().default("auto"),
    ageConfirmed18Plus: z.boolean().optional().default(false),
    plotContext: plotContextSchema.optional(),
    image: chatImageSchema.optional(),
  })
  .refine((data) => data.message.length > 0 || Boolean(data.image), {
    message: "Enter a message or upload a crop photo for FarmPulse AI.",
    path: ["message"],
  });

export type AiChatImageInput = z.infer<typeof chatImageSchema>;
export type AiChatInput = z.infer<typeof aiChatRequestSchema>;

export const groundingSourceSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(160),
  institution: z.enum(["IITA", "NAERLS", "FAO"]),
  topic: z.enum(["pest", "disease", "soil_nutrition", "irrigation", "post_harvest"]),
  crop: z.string().trim().min(1).max(40),
});

export type GroundingSource = z.infer<typeof groundingSourceSchema>;

export const escalationCardSchema = z.object({
  officeName: z.string().trim().min(1).max(160),
  state: z.string().trim().min(1).max(80),
  agroZone: z.string().trim().min(1).max(80),
  institutionType: z.enum(["state_adp", "national_naerls"]),
  reason: z.enum(["severe_outbreak", "photo_clarity_failed", "unresolved_multi_turn"]),
  disclaimer: z.string().trim().min(1).max(320),
  phone: z.string().trim().min(1).max(40).nullable(),
  verificationStatus: z.enum(["placeholder_pending_oq4", "verified"]),
  nextSteps: z.array(z.string().trim().min(1).max(200)).min(1).max(5),
});

export type EscalationCard = z.infer<typeof escalationCardSchema>;

function matchesImageMagicBytes(
  buffer: Buffer,
  mimeType: (typeof ALLOWED_IMAGE_MIMES)[number],
): boolean {
  if (mimeType === "image/jpeg") {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  // WEBP: "RIFF" (0..3) and "WEBP" (8..11)
  return (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  );
}

function validateImagePayload(image: AiChatImageInput): string | null {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(image.dataBase64)) {
    return "Uploaded image data is invalid.";
  }
  const buffer = Buffer.from(image.dataBase64, "base64");
  if (buffer.byteLength === 0) {
    return "Uploaded image is empty.";
  }
  if (buffer.byteLength > MAX_IMAGE_BYTES) {
    return "Image must be 2 MB or smaller after shrinking.";
  }
  if (!matchesImageMagicBytes(buffer, image.mimeType)) {
    return "Uploaded file does not match a valid PNG, WEBP, or JPG image.";
  }
  return null;
}

export function parseAiChatInput(
  body: unknown,
): { ok: true; data: AiChatInput } | { ok: false; error: string } {
  const parsed = aiChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid AI chat request.",
    };
  }

  if (parsed.data.image) {
    const imageError = validateImagePayload(parsed.data.image);
    if (imageError) {
      return { ok: false, error: imageError };
    }
  }

  return { ok: true, data: parsed.data };
}
