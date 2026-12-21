"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { PublicUser } from "@/lib/auth/serialize";
import type { ActiveRoleValue } from "@/lib/auth/validation";

interface ApiUserResponse {
  ok: boolean;
  user?: PublicUser;
  error?: string;
}

interface AuthContextValue {
  user: PublicUser;
  switchingRole: boolean;
  authError: string | null;
  clearAuthError: () => void;
  refreshUser: () => Promise<void>;
  switchRole: (targetRole: ActiveRoleValue) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  initialUser,
  children,
}: {
  initialUser: PublicUser;
  children: ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser>(initialUser);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { method: "GET" });
      if (res.status === 401) {
        setAuthError("Your session expired. Please sign in again.");
        router.replace("/auth");
        return;
      }
      const data = (await res.json()) as ApiUserResponse;
      if (res.ok && data.ok && data.user) {
        setUser(data.user);
        setAuthError(null);
      } else {
        setAuthError(data.error ?? "Could not refresh your account details.");
      }
    } catch {
      setAuthError("Network error. Check your signal and try again.");
    }
  }, [router]);

  const switchRole = useCallback(
    async (targetRole: ActiveRoleValue) => {
      if (targetRole === user.activeRole) return;
      setSwitchingRole(true);
      setAuthError(null);
      try {
        const res = await fetch("/api/auth/switch-role", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: targetRole }),
        });
        if (res.status === 401) {
          setAuthError("Your session expired. Please sign in again.");
          router.replace("/auth");
          return;
        }
        const data = (await res.json()) as ApiUserResponse;
        if (res.ok && data.ok && data.user) {
          setUser(data.user);
        } else {
          setAuthError(data.error ?? "Could not switch view right now. Please try again.");
        }
      } catch {
        setAuthError("Network error. Could not switch view right now.");
      } finally {
        setSwitchingRole(false);
      }
    },
    [router, user.activeRole],
  );

  const signOut = useCallback(async () => {
    setAuthError(null);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/auth");
    }
  }, [router]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      switchingRole,
      authError,
      clearAuthError,
      refreshUser,
      switchRole,
      signOut,
    }),
    [user, switchingRole, authError, clearAuthError, refreshUser, switchRole, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
}
