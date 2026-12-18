import { LoginForm } from "@/components/auth-forms";
import { AuthShell } from "@/components/auth-shell";

export default function LoginPage() {
  return (
    <AuthShell
      title="Login to FarmPulse"
      subtitle="Sign in to view your crop logs, farming advice, and harvest orders."
    >
      <LoginForm />
    </AuthShell>
  );
}
