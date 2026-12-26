import { inferNigeriaAgroZone } from "@/lib/ai/prompts";
import type { EscalationCard } from "@/lib/ai/validation";

const STATE_ADP_NAMES: Readonly<Record<string, string>> = {
  abia: "Abia State Agricultural Development Programme (ADP)",
  adamawa: "Adamawa State Agricultural Development Programme (ADP)",
  "akwa ibom": "Akwa Ibom State Agricultural Development Programme (AKADEP)",
  anambra: "Anambra State Agricultural Development Programme (ADP)",
  bauchi: "Bauchi State Agricultural Development Programme (BSADP)",
  bayelsa: "Bayelsa State Agricultural Development Programme (ADP)",
  benue: "Benue State Agricultural and Rural Development Authority (BNARDA)",
  borno: "Borno State Agricultural Development Programme (BOSADP)",
  "cross river": "Cross River State Agricultural Development Programme (CRADP)",
  delta: "Delta State Agricultural Development Programme (DTADP)",
  ebonyi: "Ebonyi State Agricultural Development Programme (EBADEP)",
  edo: "Edo State Agricultural Development Programme (ADP)",
  ekiti: "Ekiti State Agricultural Development Programme (ADP)",
  enugu: "Enugu State Agricultural Development Programme (ENADEP)",
  fct: "FCT Agricultural Development Programme (FCT ADP), Abuja",
  abuja: "FCT Agricultural Development Programme (FCT ADP), Abuja",
  gombe: "Gombe State Agricultural Development Programme (GSADP)",
  imo: "Imo State Agricultural Development Programme (ADP)",
  jigawa: "Jigawa State Agricultural and Rural Development Authority (JARDA)",
  kaduna: "Kaduna State Agricultural Development Agency (KADA)",
  kano: "Kano State Agricultural and Rural Development Authority (KNARDA)",
  katsina: "Katsina State Agricultural and Rural Development Authority (KTARDA)",
  kebbi: "Kebbi State Agricultural and Rural Development Authority (KARDA)",
  kogi: "Kogi State Agricultural Development Programme (ADP)",
  kwara: "Kwara State Agricultural Development Programme (KWADP)",
  lagos: "Lagos State Agricultural Development Authority (LSADA)",
  nasarawa: "Nasarawa State Agricultural Development Programme (NADP)",
  niger: "Niger State Agricultural and Mechanization Development Authority (NAMDA)",
  ogun: "Ogun State Agricultural Development Programme (OGADEP)",
  ondo: "Ondo State Agricultural Development Programme (ADP)",
  osun: "Osun State Agricultural Development Programme (OSSADEP)",
  oyo: "Oyo State Agricultural Development Programme (OYSADEP)",
  plateau: "Plateau State Agricultural Development Programme (PADP)",
  rivers: "Rivers State Agricultural Development Programme (RISADEP)",
  sokoto: "Sokoto State Agricultural Development Programme (SADP)",
  taraba: "Taraba State Agricultural Development Programme (TADP)",
  yobe: "Yobe State Agricultural Development Programme (YOSADP)",
  zamfara: "Zamfara State Agricultural Development Programme (ZADP)",
};

function normalizeStateKey(state?: string | null): string {
  return (state ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+state$/, "");
}

export interface LookupExtensionOfficeInput {
  state?: string | null;
  agroZone?: string | null;
  reason: EscalationCard["reason"];
  disclaimer: string;
}

export function buildExtensionEscalationCard(input: LookupExtensionOfficeInput): EscalationCard {
  const key = normalizeStateKey(input.state);
  const officeName =
    STATE_ADP_NAMES[key] ??
    "Your State Agricultural Development Programme (ADP) or Local Government Agriculture Unit";
  const stateLabel = input.state?.trim() || "Nigeria (set State/LGA in Profile)";
  const agroZone = input.agroZone?.trim() || inferNigeriaAgroZone(input.state) || "All zones";

  return {
    officeName,
    state: stateLabel,
    agroZone,
    institutionType: STATE_ADP_NAMES[key] ? "state_adp" : "national_naerls",
    reason: input.reason,
    disclaimer: input.disclaimer,
    // Strictly null until verified ADP hotline numbers are confirmed (PRD OQ4).
    phone: null,
    verificationStatus: "placeholder_pending_oq4",
    nextSteps: [
      "Take 2 sharp daylight photos (whole affected plant plus close-up leaf or fruit).",
      "Visit your Local Government Agriculture Department or nearest State ADP extension agent.",
      "Do not mix or apply extra chemical sprays while waiting for in-person inspection.",
    ],
  };
}
