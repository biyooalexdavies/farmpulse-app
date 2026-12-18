import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth-recovery-forms";
import { AuthShell } from "@/components/auth-shell";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Forgot Password",
  description: "Recover access to your FarmPulse account.",
  path: "/forgot-password",
  noIndex: true,
});

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your phone number or email to receive a password reset link."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
