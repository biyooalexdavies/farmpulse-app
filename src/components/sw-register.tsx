"use client";

import { useEffect } from "react";

export function SwRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      // Never cache mutable next dev HMR chunks; clean up any stale dev SW.
      void navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const reg of regs) {
          void reg.unregister();
        }
      });
      return;
    }
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Service Worker registration failure must never block app usage.
    });
  }, []);

  return null;
}
