import { SignupForm } from "@/components/auth-forms";
import { AuthShell } from "@/components/auth-shell";

export default function SignupPage() {
  return (
    <AuthShell
      title="Create your FarmPulse account"
      subtitle="Join as a Farmer, a Buyer, or both inside one lightweight mobile app."
    >
      <SignupForm />
    </AuthShell>
  );
}
