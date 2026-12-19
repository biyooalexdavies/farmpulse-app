import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthExperience } from "@/components/auth-experience";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Login",
  description:
    "Sign in, create a free account, or recover access to FarmPulse with your mobile phone number.",
  path: "/auth",
  noIndex: true,
});

export default async function AuthPage() {
  const auth = await getAuthenticatedContext();
  if (auth) {
    redirect(auth.user.onboardingComplete ? "/dashboard" : "/onboarding");
  }

  return <AuthExperience />;
}
