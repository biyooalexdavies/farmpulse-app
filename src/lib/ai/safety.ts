export const AGE_GATE_PROMPT =
  "Confirm you are 18 or older to view chemical instructions. Keep farm chemicals away from children and ask an adult for help if you are under 18.";

export const AGROCHEMICAL_SAFETY_NOTICE =
  "Safety notice: Read the product label dosage and never exceed label rates. Wear gloves, long sleeves, and face or nose cover. Keep children and livestock away during spraying. Respect the pre-harvest waiting period before picking.";

export const MEDICAL_EMERGENCY_REPLY =
  "FarmPulse cannot give human or animal medical advice. For possible poisoning or chemical exposure, go to the nearest clinic or call emergency services right away. Bring the product label if it is safe to do so.";

export const BANNED_CHEMICAL_REPLY =
  "FarmPulse cannot recommend banned or highly hazardous chemicals. Please use safer integrated pest management (IPM) steps instead: 1. Remove heavily affected leaves by hand. 2. Check the crop early in the morning for pests. 3. Use neem-based or extension-approved low-risk options. 4. Ask your local ADP extension officer for approved alternatives.";

const MEDICAL_PATTERN =
  /\b(swallow(?:ed|ing)?|drank|drink(?:ing)?|ingest(?:ed|ing)?|poison(?:ed|ing)?|overdose|vomiting|hospital|first\s*aid|breathed\s+in|in\s+eyes|fainted)\b/i;

const BANNED_CHEMICAL_PATTERN =
  /\b(paraquat|gramoxone|monocrotophos|endosulfan|aldicarb|carbofuran|ddt|methyl\s+parathion|methamidophos|chlorpyrifos|sniper|ddvp|dichlorvos|otapiapia|fipronil)\b/i;

const CHEMICAL_PATTERN =
  /\b(pesticide|herbicide|fungicide|insecticide|agrochemical|weed\s*killer|bug\s+killer|rat\s+poison|chemical\s+spray|spray\s+chemical|fungus\s+spray|pest\s+spray|mix(?:ing)?\s+chemical|paraquat|gramoxone|monocrotophos|endosulfan|aldicarb|carbofuran|ddt|methyl\s+parathion|methamidophos|chlorpyrifos|sniper|ddvp|dichlorvos|otapiapia|fipronil|glyphosate|cypermethrin|lambda[- ]?cyhalothrin|knapsack)\b/i;

export type SafetyDecision =
  | { action: "allow"; safetyNotice?: string }
  | { action: "require_age_gate"; reply: string }
  | { action: "block"; reason: "medical_emergency" | "banned_chemical"; reply: string };

export function evaluateAiSafety(message: string, ageConfirmed18Plus: boolean): SafetyDecision {
  const mentionsChemical = CHEMICAL_PATTERN.test(message);

  if (
    MEDICAL_PATTERN.test(message) &&
    (mentionsChemical || /\b(poison(?:ed|ing)?|overdose|swallow(?:ed)?)\b/i.test(message))
  ) {
    return {
      action: "block",
      reason: "medical_emergency",
      reply: MEDICAL_EMERGENCY_REPLY,
    };
  }

  if (BANNED_CHEMICAL_PATTERN.test(message)) {
    return {
      action: "block",
      reason: "banned_chemical",
      reply: BANNED_CHEMICAL_REPLY,
    };
  }

  if (mentionsChemical) {
    if (!ageConfirmed18Plus) {
      return {
        action: "require_age_gate",
        reply: AGE_GATE_PROMPT,
      };
    }
    return {
      action: "allow",
      safetyNotice: AGROCHEMICAL_SAFETY_NOTICE,
    };
  }

  return { action: "allow" };
}
