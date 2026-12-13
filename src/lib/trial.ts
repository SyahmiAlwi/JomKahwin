import type { SupabaseClient } from "@supabase/supabase-js";

/*
 * "Cuba sekarang" on the landing page lets a visitor try the planner before signing up.
 * What they typed is kept in this browser, then written to their wedding once, after sign-up,
 * and only into fields that are still empty. Nothing is sent anywhere before that.
 */

const KEY = "syinfinity_trial";

export type Trial = { me: string; partner: string; date: string; design: string };

export function saveTrial(t: Trial) {
  try {
    localStorage.setItem(KEY, JSON.stringify(t));
  } catch {
    /* private mode or storage full: the visitor simply starts fresh */
  }
}

function readTrial(): Trial | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const t = JSON.parse(raw) as Partial<Trial>;
    const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
    return {
      me: clean(t.me, 40),
      partner: clean(t.partner, 40),
      date: /^\d{4}-\d{2}-\d{2}$/.test(clean(t.date, 10)) ? clean(t.date, 10) : "",
      design: clean(t.design, 20),
    };
  } catch {
    return null;
  }
}

/** Copies a saved trial into the user's own wedding, then forgets it. Owners only; never overwrites. */
export async function applyTrial(sb: SupabaseClient, weddingId: string, isOwner: boolean, designs: readonly string[]) {
  const t = readTrial();
  if (!t) return;
  localStorage.removeItem(KEY);
  if (!isOwner) return;

  const { data: w } = await sb.from("weddings").select("rsvp_host, rsvp_date, ekad_style").eq("id", weddingId).single();
  if (!w) return;

  const updates: Record<string, unknown> = {};
  if (!w.rsvp_host && t.me && t.partner) updates.rsvp_host = `${t.me} & ${t.partner}`;
  if (!w.rsvp_date && t.date) updates.rsvp_date = t.date;
  const style = (w.ekad_style ?? {}) as Record<string, unknown>;
  if (!style.design && designs.includes(t.design)) {
    updates.ekad_theme = t.design;
    updates.ekad_style = { ...style, design: t.design };
  }
  if (Object.keys(updates).length) await sb.from("weddings").update(updates).eq("id", weddingId);
}
