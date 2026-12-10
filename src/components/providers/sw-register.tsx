"use client";

import { useEffect } from "react";

/** Drops cached pages so the next person on this device can't open them offline. */
export async function clearPageCache() {
  if (!("caches" in window)) return;
  const keys = await caches.keys();
  await Promise.all(keys.filter((k) => k.endsWith("-pages")).map((k) => caches.delete(k)));
}

/** Registers /sw.js in production so the PWA is installable and has an offline page. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch((e) => console.warn("[sw] register failed:", e));
  }, []);
  return null;
}
