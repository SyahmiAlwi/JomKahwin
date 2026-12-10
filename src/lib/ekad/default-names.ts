import type { SupabaseClient } from "@supabase/supabase-js";
import type { RsvpSettings } from "@/lib/supabase/queries/rsvp";

export type CoupleDefaults = { bride: string; groom: string };
export type Person = { name: string; gender: string | null };

/** "Muhammad Ali bin Ahmad" → "Ali" */
export function shortName(full: string | null | undefined): string {
  return (full ?? "").trim().split(/\s+(binti|bin|bte|bt)\s+/i)[0].split(/\s+/).slice(-1)[0] || "";
}

/** Places people by gender; anyone without one fills what is left, in joining order. */
export function assignCouple(people: Person[]): CoupleDefaults {
  const female = people.find((p) => p.gender === "perempuan");
  const male = people.find((p) => p.gender === "lelaki");
  const unknown = people.filter((p) => p.gender !== "perempuan" && p.gender !== "lelaki");
  const bride = female ?? unknown.shift();
  const groom = male ?? unknown.shift();
  return { bride: bride?.name ?? "", groom: groom?.name ?? "" };
}

/** Names of the wedding's members (the user and their partner), taken from their profiles. */
export async function fetchDefaultNames(sb: SupabaseClient, weddingId: string): Promise<CoupleDefaults> {
  const { data: members } = await sb.from("wedding_members").select("user_id, joined_at").eq("wedding_id", weddingId).order("joined_at");
  const ids = (members ?? []).map((m) => m.user_id as string);
  if (!ids.length) return { bride: "", groom: "" };
  const { data: profiles } = await sb.from("profiles").select("id, full_name, gender").in("id", ids);
  const people = ids.map((id) => {
    const p = profiles?.find((x) => x.id === id);
    return { name: ((p?.full_name as string | null) ?? "").trim(), gender: (p?.gender as string | null) ?? null };
  });
  return assignCouple(people.filter((p) => p.name));
}

/** True while the card has never been given any names. */
export const hasNoNames = (s: RsvpSettings) => !s.rsvp_host && !s.ekad_bride && !s.ekad_groom;

/** Fills a card that has no names yet. Nothing is stored until the user saves. */
export function withDefaultNames(s: RsvpSettings, d: CoupleDefaults): RsvpSettings {
  if (!hasNoNames(s) || (!d.bride && !d.groom)) return s;
  const bride = shortName(d.bride), groom = shortName(d.groom);
  return {
    ...s,
    ekad_bride: d.bride || null,
    ekad_groom: d.groom || null,
    rsvp_host: bride && groom ? `${bride} & ${groom}` : null,
  };
}
