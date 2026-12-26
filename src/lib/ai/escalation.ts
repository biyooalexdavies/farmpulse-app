import { buildExtensionEscalationCard } from "@/lib/ai/extension-directory";
import type { ExtractedAiMetadata } from "@/lib/ai/prompts";
import type { EscalationCard } from "@/lib/ai/validation";

const SEVERE_OUTBREAK_PATTERN =
  /(?:\b(?:(?:3[1-9]|[4-9]\d|100)|(?:more\s+than|over)\s+(?:30|thirty))\s*(?:%(?!\d)|percent\b)|\b(?:half\s+(?:of\s+)?(?:my|the)\s+(?:farm|plot|crop|field)|whole\s+(?:farm|plot|field)|entire\s+(?:farm|plot|field)|wiping\s+out|wiped\s+out|spreading\s+(?:very\s+)?fast|dying\s+everywhere)\b)/i;

const PHOTO_BLUR_FALLBACK_PATTERN =
  /\b(?:too\s+(?:blurry|dark|far|distant)|cannot\s+see\s+the\s+(?:spots|leaf|leaves|crop)|not\s+(?:a\s+)?clear\s+(?:crop|photo)|retake\s+(?:a\s+|the\s+|1\s+)?(?:sharp\s+|clear\s+)?(?:daylight\s+)?photo)\b/i;

export const MAX_CLARIFYING_TURNS_BEFORE_ESCALATION = 2;

export function detectSevereOutbreak(message: string): boolean {
  return SEVERE_OUTBREAK_PATTERN.test(message);
}

export function detectPhotoClarityRefusal(replyText: string): boolean {
  return PHOTO_BLUR_FALLBACK_PATTERN.test(replyText);
}

export interface ResolveEscalationInput {
  userMessage: string;
  replyText: string;
  metadata?: ExtractedAiMetadata;
  hasImage: boolean;
  priorClarifyingTurns: number;
  state?: string | null;
  agroZone?: string | null;
}

export function resolveEscalationCard(input: ResolveEscalationInput): EscalationCard | null {
  if (detectSevereOutbreak(input.userMessage)) {
    return buildExtensionEscalationCard({
      state: input.state,
      agroZone: input.agroZone,
      reason: "severe_outbreak",
      disclaimer:
        "I cannot safely diagnose widespread damage affecting over 30% of your plot from chat alone. Please contact a local extension officer for an in-person check.",
    });
  }

  const photoClarityFailed =
    input.metadata?.photo_clarity_failed === true ||
    (input.hasImage && detectPhotoClarityRefusal(input.replyText));
  if (photoClarityFailed) {
    return buildExtensionEscalationCard({
      state: input.state,
      agroZone: input.agroZone,
      reason: "photo_clarity_failed",
      disclaimer:
        "This photo is not clear enough for a safe diagnosis. Send 1 sharp daylight photo taken 15–20 cm away, or ask your local extension officer.",
    });
  }

  const totalClarifyingTurns =
    input.priorClarifyingTurns + (input.metadata?.clarifying_turn === true ? 1 : 0);
  if (
    totalClarifyingTurns >= MAX_CLARIFYING_TURNS_BEFORE_ESCALATION &&
    input.metadata?.needs_human_escalation !== false
  ) {
    return buildExtensionEscalationCard({
      state: input.state,
      agroZone: input.agroZone,
      reason: "unresolved_multi_turn",
      disclaimer:
        "These symptoms are still unclear after 2 follow-up checks. I will not guess further—please inspect the plot with your local extension officer.",
    });
  }

  if (input.metadata?.needs_human_escalation === true) {
    return buildExtensionEscalationCard({
      state: input.state,
      agroZone: input.agroZone,
      reason: input.metadata.escalation_reason ?? "unresolved_multi_turn",
      disclaimer:
        "This issue needs a field inspection before choosing treatment. Please speak with your local extension officer.",
    });
  }

  return null;
}
