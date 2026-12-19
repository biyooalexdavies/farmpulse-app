"use client";

import { useEffect, useState } from "react";
import { LoginForm, SignupForm, type AuthView } from "@/components/auth-forms";
import { ForgotPasswordForm, ResetPasswordForm } from "@/components/auth-recovery-forms";
import { AuthShell } from "@/components/auth-shell";

const AUTH_VIEW_META: Record<AuthView, { title: string; subtitle: string; docTitle: string }> = {
  login: {
    title: "Login to FarmPulse",
    subtitle: "Enter your phone number to get a 6-digit SMS code. No password needed.",
    docTitle: "Login | FarmPulse",
  },
  signup: {
    title: "Create your FarmPulse account",
    subtitle: "Sign up in under a minute with your mobile phone number and a 6-digit SMS code.",
    docTitle: "Sign Up | FarmPulse",
  },
  "forgot-password": {
    title: "Forgot your password?",
    subtitle: "Enter your phone number or email to receive a password reset link.",
    docTitle: "Forgot Password | FarmPulse",
  },
  "reset-password": {
    title: "Reset your password",
    subtitle: "Choose a new password for your FarmPulse account.",
    docTitle: "Reset Password | FarmPulse",
  },
};

export function AuthExperience() {
  const [activeView, setActiveView] = useState<AuthView>("login");
  const meta = AUTH_VIEW_META[activeView];

  useEffect(() => {
    document.title = meta.docTitle;
  }, [meta.docTitle]);

  return (
    <AuthShell title={meta.title} subtitle={meta.subtitle}>
      {activeView === "login" ? <LoginForm key="login" onSelectView={setActiveView} /> : null}
      {activeView === "signup" ? <SignupForm key="signup" onSelectView={setActiveView} /> : null}
      {activeView === "forgot-password" ? (
        <ForgotPasswordForm key="forgot-password" onSelectView={setActiveView} />
      ) : null}
      {activeView === "reset-password" ? (
        <ResetPasswordForm key="reset-password" onSelectView={setActiveView} />
      ) : null}
    </AuthShell>
  );
}
