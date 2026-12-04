"use client";

import { useCallback, useEffect, useState } from "react";
import { useWedding } from "@/components/providers/wedding-provider";

/*
 * Small per-wedding store on this device for the planner tools that have no
 * table yet (nikah documents, package comparison, duty roster, song list),
 * the same way the design artifact keeps them. Every hook using the same key
 * stays in step through a window event.
 */

const EVT = "jk-planner";
const fullKey = (weddingId: string | null, key: string) => `jk_planner_${weddingId ?? "local"}_${key}`;

function read<T>(k: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(k);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function usePlanner<T>(key: string, initial: T): [T, (next: T | ((prev: T) => T)) => void] {
  const { weddingId } = useWedding();
  const k = fullKey(weddingId, key);
  const [value, setValue] = useState<T>(initial);

  useEffect(() => {
    setValue(read(k, initial));
    const on = (e: Event) => {
      const d = (e as CustomEvent<string>).detail;
      if (d === k) setValue(read(k, initial));
    };
    const onStorage = (e: StorageEvent) => { if (e.key === k) setValue(read(k, initial)); };
    window.addEventListener(EVT, on);
    window.addEventListener("storage", onStorage);
    return () => { window.removeEventListener(EVT, on); window.removeEventListener("storage", onStorage); };
    // initial is a literal default; re-reading on key change is enough
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k]);

  const set = useCallback((next: T | ((prev: T) => T)) => {
    const prev = read(k, initial);
    const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
    try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full */ }
    setValue(v);
    window.dispatchEvent(new CustomEvent(EVT, { detail: k }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k]);

  return [value, set];
}
