export type RoleSelection = "FARMER" | "BUYER" | "BOTH";
export type ActiveRoleValue = "FARMER" | "BUYER";

export type ValidationResult<T> = { ok: true; data: T } | { ok: false; error: string };

export interface OnboardingPayload {
  name: string;
  state: string;
  lga: string;
  roleSelection: RoleSelection;
  lowDataMode: boolean;
}

export function normalizePhone(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { ok: false, error: "Enter a valid phone number." };
  }

  const compact = raw.replace(/[\s\-()]/g, "").trim();
  let normalized = compact;

  if (/^0\d{10}$/.test(compact)) {
    normalized = `+234${compact.slice(1)}`;
  } else if (/^234\d{10}$/.test(compact)) {
    normalized = `+${compact}`;
  }

  if (!/^\+\d{10,15}$/.test(normalized)) {
    return { ok: false, error: "Enter a valid phone number (for example, 0801 234 5678)." };
  }

  return { ok: true, data: normalized };
}

export function normalizeEmail(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { ok: false, error: "Enter a valid email address" };
  }

  const trimmed = raw.trim().toLowerCase();
  if (
    trimmed.length === 0 ||
    trimmed.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)
  ) {
    return { ok: false, error: "Enter a valid email address" };
  }

  return { ok: true, data: trimmed };
}

export function parseOtpCode(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { ok: false, error: "Enter the 6-digit code sent to your phone." };
  }

  const trimmed = raw.trim();
  if (!/^\d{6}$/.test(trimmed)) {
    return { ok: false, error: "OTP code must be exactly 6 digits." };
  }

  return { ok: true, data: trimmed };
}

function parseTextField(
  raw: unknown,
  label: string,
  minLen: number,
  maxLen: number,
): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { ok: false, error: `${label} is required.` };
  }
  const trimmed = raw.trim();
  if (trimmed.length < minLen || trimmed.length > maxLen) {
    return { ok: false, error: `${label} must be between ${minLen} and ${maxLen} characters.` };
  }
  return { ok: true, data: trimmed };
}

export function parseOnboardingInput(body: unknown): ValidationResult<OnboardingPayload> {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Invalid request payload." };
  }
  const input = body as Record<string, unknown>;

  const name = parseTextField(input.name, "Name", 2, 80);
  if (!name.ok) return name;

  const state = parseTextField(input.state, "State", 2, 60);
  if (!state.ok) return state;

  const lga = parseTextField(input.lga, "LGA", 2, 80);
  if (!lga.ok) return lga;

  const roleSelection = input.roleSelection;
  if (roleSelection !== "FARMER" && roleSelection !== "BUYER" && roleSelection !== "BOTH") {
    return { ok: false, error: "Choose Farmer, Buyer, or Both." };
  }

  const lowDataMode = Boolean(input.lowDataMode);
  return {
    ok: true,
    data: {
      name: name.data,
      state: state.data,
      lga: lga.data,
      roleSelection,
      lowDataMode,
    },
  };
}

export function parseRoleSwitchInput(body: unknown): ValidationResult<ActiveRoleValue> {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Invalid request payload." };
  }
  const role = (body as Record<string, unknown>).role;
  if (role !== "FARMER" && role !== "BUYER") {
    return { ok: false, error: "Role must be FARMER or BUYER." };
  }
  return { ok: true, data: role };
}
