import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth-forms";
import { AuthShell } from "@/components/auth-shell";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Login",
  description: "Sign in to FarmPulse with your mobile phone number and a 6-digit SMS code.",
  path: "/login",
  noIndex: true,
});

export default async function LoginPage() {
  const auth = await getAuthenticatedContext();
  if (auth) {
    redirect(auth.user.onboardingComplete ? "/dashboard" : "/onboarding");
  }

  return (
    <AuthShell
      title="Login to FarmPulse"
      subtitle="Enter your phone number to get a 6-digit SMS code. No password needed."
    >
      <LoginForm />
    </AuthShell>
  );
}
