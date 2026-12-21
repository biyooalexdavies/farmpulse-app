import type { User, UserRole } from "@/generated/prisma/client";

export interface PublicUser {
  id: string;
  phone: string;
  email: string | null;
  name: string | null;
  state: string | null;
  lga: string | null;
  hasFarmerRole: boolean;
  hasBuyerRole: boolean;
  activeRole: UserRole;
  lowDataMode: boolean;
  onboardingComplete: boolean;
}

export function serializeUser(user: User): PublicUser {
  return {
    id: user.id,
    phone: user.phone,
    email: user.email,
    name: user.name,
    state: user.state,
    lga: user.lga,
    hasFarmerRole: user.hasFarmerRole,
    hasBuyerRole: user.hasBuyerRole,
    activeRole: user.activeRole,
    lowDataMode: user.lowDataMode,
    onboardingComplete: user.onboardingComplete,
  };
}
