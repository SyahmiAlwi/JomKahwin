import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useWedding } from "@/components/providers/wedding-provider";

export type DbEvent = {
  id: string;
  user_id: string;
  wedding_id: string | null;
  name: string;
  date: string | null;
  type: string | null;
  /* Migration 013 — absent until it is applied */
  time?: string | null;
  venue?: string | null;
  guests?: number | null;
  budget?: number | null;
  created_at: string;
};

export type EventDetails = { time?: string | null; venue?: string | null; guests?: number | null; budget?: number | null };

export type NewEvent = {
  name: string;
  date: string;
  type: string;
} & EventDetails;

const DETAIL_KEYS = ["time", "venue", "guests", "budget"] as const;
/** Postgres/PostgREST "column does not exist" — migration 013 not applied yet. */
const missingColumn = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === "42703" || e.code === "PGRST204" || /column/i.test(e.message ?? ""));
const withoutDetails = <T extends Record<string, unknown>>(o: T) => {
  const c: Record<string, unknown> = { ...o };
  DETAIL_KEYS.forEach((k) => delete c[k]);
  return c;
};

// ── Queries ──────────────────────────────────────────────────

export function useEvents() {
  const { weddingId } = useWedding();
  return useQuery({
    queryKey: ["events", weddingId],
    enabled: !!weddingId,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("wedding_id", weddingId!)
        .order("date", { ascending: true });
      if (error) throw error;
      return (data ?? []) as DbEvent[];
    },
  });
}

// ── Mutations ─────────────────────────────────────────────────

export function useAddEvent() {
  const queryClient = useQueryClient();
  const { weddingId } = useWedding();
  return useMutation({
    mutationFn: async (event: NewEvent) => {
      if (!weddingId) throw new Error("Wedding not loaded");
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const row = { ...event, user_id: user.id, wedding_id: weddingId };
      let { data, error } = await supabase.from("events").insert(row).select().single();
      if (missingColumn(error)) ({ data, error } = await supabase.from("events").insert(withoutDetails(row)).select().single());
      if (error) throw error;
      return data as DbEvent;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events", weddingId] });
    },
  });
}

export function useUpdateEvent() {
  const queryClient = useQueryClient();
  const { weddingId } = useWedding();
  return useMutation({
    mutationFn: async (updates: {
      id: string;
      name?: string;
      date?: string;
      type?: string;
    } & EventDetails) => {
      const supabase = createClient();
      const { id, ...rest } = updates;
      let { data, error } = await supabase.from("events").update(rest).eq("id", id).select().single();
      if (missingColumn(error)) ({ data, error } = await supabase.from("events").update(withoutDetails(rest)).eq("id", id).select().single());
      if (error) throw error;
      return data as DbEvent;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events", weddingId] });
    },
  });
}

export function useDeleteEvent() {
  const queryClient = useQueryClient();
  const { weddingId } = useWedding();
  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = createClient();
      const { error } = await supabase.from("events").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events", weddingId] });
    },
  });
}

// ── Helpers ───────────────────────────────────────────────────

/** Returns days remaining until the given ISO date string (negative if past). */
export function calcDaysLeft(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

/** Formats an ISO date string to Malay-friendly display (e.g. "15 Mac 2025"). */
export function formatDateMY(dateStr: string): string {
  const bulan = [
    "Jan", "Feb", "Mac", "Apr", "Mei", "Jun",
    "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis",
  ];
  const d = new Date(dateStr);
  return `${d.getDate()} ${bulan[d.getMonth()]} ${d.getFullYear()}`;
}

/** Formats an ISO date string to English (UK) display (e.g. "15 Mar 2025"). */
export function formatDateEN(dateStr: string): string {
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const d = new Date(dateStr);
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

/** Formats a date based on the caller's current language (ms or en). */
export function formatDate(dateStr: string, lang: "ms" | "en"): string {
  return lang === "en" ? formatDateEN(dateStr) : formatDateMY(dateStr);
}
