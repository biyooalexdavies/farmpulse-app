import { ForgotPasswordForm } from "@/components/auth-recovery-forms";
import { AuthShell } from "@/components/auth-shell";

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
