import { ResetPasswordForm } from "@/components/auth-recovery-forms";
import { AuthShell } from "@/components/auth-shell";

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
