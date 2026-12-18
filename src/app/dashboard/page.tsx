import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cache } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { serializeUser } from "@/lib/auth/serialize";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { buildPageMetadata } from "@/lib/seo";

const loadDashboardAuth = cache(() => getAuthenticatedContext());

export async function generateMetadata(): Promise<Metadata> {
  const auth = await loadDashboardAuth();
  if (!auth) {
    return buildPageMetadata({
      title: "Dashboard",
      description: "Access your FarmPulse workspace.",
      path: "/dashboard",
      noIndex: true,
    });
  }

  const isBuyer = auth.user.activeRole === "BUYER";
  return buildPageMetadata({
    title: isBuyer ? "Buyer Marketplace" : "Farmer Dashboard",
    description: isBuyer
      ? "Browse live-verified harvest listings and manage escrow orders on FarmPulse."
      : "Manage your crops, offline logs, farming advice, and harvest listings on FarmPulse.",
    path: "/dashboard",
    noIndex: true,
  });
}

export default async function DashboardPage() {
  const auth = await loadDashboardAuth();
  if (!auth) {
    redirect("/login");
  }
  if (!auth.user.onboardingComplete) {
    redirect("/onboarding");
  }

  return <DashboardShell initialUser={serializeUser(auth.user)} />;
}
