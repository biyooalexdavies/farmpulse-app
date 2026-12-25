import { z } from "zod";

const plotContextSchema = z.object({
  cropName: z.string().trim().min(1).max(100).optional(),
  daysSincePlanting: z.number().int().min(0).max(3650).optional(),
  state: z.string().trim().min(1).max(80).optional(),
  lga: z.string().trim().min(1).max(80).optional(),
});

const aiChatRequestSchema = z.object({
  message: z
    .string({ error: "Enter a message for FarmPulse AI." })
    .trim()
    .min(1, { error: "Enter a message for FarmPulse AI." })
    .max(2000, { error: "Keep your message under 2,000 characters." }),
  threadId: z.string().trim().min(1).max(64).optional(),
  tier: z.enum(["auto", "flash", "long"]).optional().default("auto"),
  ageConfirmed18Plus: z.boolean().optional().default(false),
  plotContext: plotContextSchema.optional(),
});

export type AiChatInput = z.infer<typeof aiChatRequestSchema>;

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
  return { ok: true, data: parsed.data };
}
