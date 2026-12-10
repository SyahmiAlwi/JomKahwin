import { SITE_URL } from "@/lib/site-url";
import { fetchDefaultNames } from "@/lib/ekad/default-names";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useWedding } from "@/components/providers/wedding-provider";
import type { EkadStyle } from "@/lib/ekad/style";

/** Public invite settings stored on `weddings` (migration 010). */
export type RsvpSettings = {
  rsvp_enabled: boolean;
  rsvp_code: string;
  rsvp_title: string | null;
  rsvp_host: string | null;
  rsvp_date: string | null;
  rsvp_time: string | null;
  rsvp_venue: string | null;
  rsvp_map_url: string | null;
  rsvp_note: string | null;
  rsvp_deadline: string | null;
  /* E-Kad (migration 011) */
  ekad_theme: string;
  ekad_parents: string | null;
  ekad_greeting: string | null;
  ekad_schedule: EkadScheduleItem[];
  ekad_contacts: EkadContact[];
  ekad_cover_url: string | null;
  ekad_show_wishes: boolean;
  /* Studio (migration 012) */
  ekad_groom: string | null;
  ekad_bride: string | null;
  ekad_style: EkadStyle;
};

export type EkadScheduleItem = { time: string; label: string };
export type EkadContact = { name: string; role: string; phone: string };

// One literal (not concatenated) so supabase-js can still parse the select type.
export const RSVP_COLUMNS =
  "rsvp_enabled, rsvp_code, rsvp_title, rsvp_host, rsvp_date, rsvp_time, rsvp_venue, rsvp_map_url, rsvp_note, rsvp_deadline, ekad_theme, ekad_parents, ekad_greeting, ekad_schedule, ekad_contacts, ekad_cover_url, ekad_show_wishes, ekad_groom, ekad_bride, ekad_style";

/** What the public page receives from `get_rsvp_invite`. */
export type RsvpInvite = {
  title: string | null;
  host: string | null;
  groom: string | null;
  bride: string | null;
  date: string | null;
  time: string | null;
  venue: string | null;
  map_url: string | null;
  note: string | null;
  deadline: string | null;
  closed: boolean;
  theme: string | null;
  parents: string | null;
  greeting: string | null;
  schedule: EkadScheduleItem[] | null;
  contacts: EkadContact[] | null;
  cover_url: string | null;
  style: EkadStyle | null;
  wishes: { name: string; message: string }[] | null;
  guest: {
    name: string;
    pax: number;
    status: "hadir" | "tidak" | "pending";
    message: string | null;
    has_phone: boolean;
  } | null;
};

// ── Queries ───────────────────────────────────────────────────

export function useRsvpSettings() {
  const { weddingId } = useWedding();
  return useQuery({
    queryKey: ["rsvp-settings", weddingId],
    enabled: !!weddingId,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("weddings")
        .select(RSVP_COLUMNS)
        .eq("id", weddingId!)
        .single();
      if (error) throw error;
      return data as RsvpSettings;
    },
  });
}

/** The user's and partner's names, used to prefill a card that has none yet. */
export function useDefaultCoupleNames() {
  const { weddingId } = useWedding();
  return useQuery({
    queryKey: ["ekad-default-names", weddingId],
    enabled: !!weddingId,
    queryFn: () => fetchDefaultNames(createClient() as unknown as SupabaseClient, weddingId!),
  });
}

/** Bride & groom names from the E-Kad settings, or null until both are set. */
export function useCoupleNames(): { bride: string; groom: string } | null {
  const { data } = useRsvpSettings();
  const bride = data?.ekad_bride?.trim();
  const groom = data?.ekad_groom?.trim();
  return bride && groom ? { bride, groom } : null;
}

export function useUpdateRsvpSettings() {
  const queryClient = useQueryClient();
  const { weddingId } = useWedding();
  return useMutation({
    mutationFn: async (updates: Partial<Omit<RsvpSettings, "rsvp_code">>) => {
      if (!weddingId) throw new Error("Wedding not loaded");
      const supabase = createClient();
      const run = (u: typeof updates) =>
        supabase.from("weddings").update(u).eq("id", weddingId).select(RSVP_COLUMNS).single();
      let { data, error } = await run(updates);
      // Before migration 014 the DB only accepts the old 4 themes. Save everything else;
      // the design is also kept in ekad_style.design, which the card reads first.
      if (error?.code === "23514" && "ekad_theme" in updates) {
        const { ekad_theme: _skip, ...rest } = updates;
        void _skip;
        ({ data, error } = await run(rest));
      }
      if (error) throw error;
      return data as RsvpSettings;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["rsvp-settings", weddingId], data);
    },
  });
}

/** Uploads a cover photo to storage `ekad/<weddingId>/…` and saves its public URL. */
export function useUploadEkadCover() {
  const queryClient = useQueryClient();
  const { weddingId } = useWedding();
  return useMutation({
    mutationFn: async (file: File) => {
      if (!weddingId) throw new Error("Wedding not loaded");
      if (!file.type.startsWith("image/")) throw new Error("Sila pilih fail gambar.");
      if (file.size > 5 * 1024 * 1024) throw new Error("Gambar terlalu besar (maksimum 5MB).");
      const supabase = createClient();
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${weddingId}/cover-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("ekad").upload(path, file, {
        cacheControl: "31536000",
        contentType: file.type,
      });
      if (upErr) throw upErr;
      const { data: { publicUrl } } = supabase.storage.from("ekad").getPublicUrl(path);
      const { data, error } = await supabase
        .from("weddings")
        .update({ ekad_cover_url: publicUrl })
        .eq("id", weddingId)
        .select(RSVP_COLUMNS)
        .single();
      if (error) throw error;
      return data as RsvpSettings;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["rsvp-settings", weddingId], data);
    },
  });
}

// ── Link helpers ──────────────────────────────────────────────

export function rsvpUrl(code: string, token?: string | null): string {
  return `${SITE_URL}/rsvp/${code}${token ? `?g=${token}` : ""}`;
}

/** Malaysian number → wa.me format ("012-345 6789" → "60123456789"). Null if unusable. */
export function waNumber(phone: string | null | undefined): string | null {
  const d = (phone ?? "").replace(/\D/g, "");
  if (d.length < 9) return null;
  if (d.startsWith("60")) return d;
  if (d.startsWith("0")) return "6" + d;
  return d;
}

/** WhatsApp share link. Without a number WhatsApp asks which chat to send to. */
export function waLink(text: string, phone?: string | null): string {
  const n = waNumber(phone);
  return `https://wa.me/${n ?? ""}?text=${encodeURIComponent(text)}`;
}

export function inviteMessage(opts: {
  settings: RsvpSettings;
  url: string;
  guestName?: string;
  dateLabel?: string | null;
}): string {
  const { settings: s, url, guestName, dateLabel } = opts;
  const lines = [
    guestName ? `Assalamualaikum ${guestName},` : "Assalamualaikum dan salam sejahtera,",
    "",
    `Dengan penuh kesyukuran, kami menjemput anda ke ${s.rsvp_title || "majlis perkahwinan"}${s.rsvp_host ? ` ${s.rsvp_host}` : ""}.`,
  ];
  if (dateLabel) lines.push(`🗓 ${dateLabel}${s.rsvp_time ? `, ${s.rsvp_time}` : ""}`);
  if (s.rsvp_venue) lines.push(`📍 ${s.rsvp_venue}`);
  lines.push("", "Mohon sahkan kehadiran di sini:", url);
  return lines.join("\n");
}
