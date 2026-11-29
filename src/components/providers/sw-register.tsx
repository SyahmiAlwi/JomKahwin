"use client";

import { useEffect } from "react";

/** Registers /sw.js in production so the PWA is installable and has an offline page. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch((e) => console.warn("[sw] register failed:", e));
  }, []);
  return null;
}
