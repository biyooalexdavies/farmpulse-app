import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth-forms";
import { AuthShell } from "@/components/auth-shell";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Sign Up",
  description:
    "Create a free FarmPulse account with your mobile phone number to log crops or buy verified harvests.",
  path: "/signup",
  noIndex: true,
});

export default async function SignupPage() {
  const auth = await getAuthenticatedContext();
  if (auth) {
    redirect(auth.user.onboardingComplete ? "/dashboard" : "/onboarding");
  }

  return (
    <AuthShell
      title="Create your FarmPulse account"
      subtitle="Sign up in under a minute with your mobile phone number and a 6-digit SMS code."
    >
      <SignupForm />
    </AuthShell>
  );
}
