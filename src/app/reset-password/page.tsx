import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth-recovery-forms";
import { AuthShell } from "@/components/auth-shell";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Reset Password",
  description: "Set a new password for your FarmPulse account.",
  path: "/reset-password",
  noIndex: true,
});

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Reset your password"
      subtitle="Choose a new password for your FarmPulse account."
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
