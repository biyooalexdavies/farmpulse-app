import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { OnboardingForm } from "@/components/onboarding-form";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Onboarding",
  description: "Complete your FarmPulse Farmer or Buyer profile setup.",
  path: "/onboarding",
  noIndex: true,
});

export default async function OnboardingPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    redirect("/login");
  }
  if (auth.user.onboardingComplete) {
    redirect("/dashboard");
  }

  return (
    <AuthShell
      title="Set up your FarmPulse profile"
      subtitle="Tell us your name, location, and role so we can open the right workspace."
    >
      <OnboardingForm phone={auth.user.phone} />
    </AuthShell>
  );
}
