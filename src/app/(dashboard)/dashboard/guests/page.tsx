"use client";

import { useMemo, useState } from "react";
import { Dialog } from "@/components/ui/custom-dialog";
import { useToast } from "@/components/ui/use-toast";
import {
  useGuests,
  useAddGuest,
  useAddGuestsBulk,
  useUpdateGuest,
  useDeleteGuest,
  type DbGuest,
} from "@/lib/supabase/queries/guests";
import { useEvents } from "@/lib/supabase/queries/events";
import { useWedding } from "@/components/providers/wedding-provider";
import { useUser } from "@/components/providers/user-provider";
import { createClient } from "@/lib/supabase/client";
import { logActivity } from "@/lib/activity-log";
import { useLanguage } from "@/lib/i18n/language-context";
import { Page, ScreenHeader, Btn, SheetField, inputSty, Skeleton, Ico, fmtMyr } from "@/components/ui/jk";
import { RsvpShareDialog, WaIcon } from "@/components/features/rsvp-share-dialog";
import { formatDateMY } from "@/lib/supabase/queries/events";
import { useRsvpSettings, rsvpUrl, waLink, inviteMessage } from "@/lib/supabase/queries/rsvp";

/* Senarai Tetamu — 1:1 with the artifact's TetamuScreen, PaxCalc, RsvpToggle and RsvpPasteModal. */

type GroupId = "Keluarga Lelaki" | "Keluarga Perempuan" | "Kawan" | "Rakan Kerja";
const GROUPS: { k: GroupId; ms: string; en: string; tone: string; icon: "person" | "heart" | "users" | "building" }[] = [
  { k: "Keluarga Lelaki", ms: "Keluarga L", en: "Groom's family", tone: "#9C4D63", icon: "person" },
  { k: "Keluarga Perempuan", ms: "Keluarga P", en: "Bride's family", tone: "#A8566C", icon: "heart" },
  { k: "Kawan", ms: "Kawan", en: "Friends", tone: "#B4687D", icon: "users" },
  { k: "Rakan Kerja", ms: "Rakan Kerja", en: "Colleagues", tone: "#6F8A6C", icon: "building" },
];
const ONLINE = { k: "RSVP Online", ms: "RSVP Online", en: "Online RSVP", tone: "#B4687D" };
const groupOf = (name: string | null) => GROUPS.find((g) => g.k === name) ?? null;

function GroupIcon({ kind, color }: { kind: string; color: string }) {
  const p = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (kind === "heart") return <svg {...p}><path d="M12 20s-7-4.5-9-9c-1.4-3 1-7 5-6 1.7.4 3 1.6 4 3 1-1.4 2.3-2.6 4-3 4-1 6.4 3 5 6-2 4.5-9 9-9 9z" /></svg>;
  if (kind === "building") return <svg {...p}><rect x="4" y="3" width="16" height="18" rx="1.5" /><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2" /></svg>;
  return <svg {...p}><circle cx="9" cy="8" r="3.5" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><circle cx="17" cy="9" r="2.8" /><path d="M15 14.5c2.5.4 5 2 5 4.5" /></svg>;
}

/** Reads one or more pasted RSVP messages (BM or EN) back into guest rows. */
function parseRsvp(text: string) {
  const blocks = String(text).split(/(?=Assalamualaikum)/i).map((b) => b.trim()).filter(Boolean);
  const out: { name: string; rsvp: "hadir" | "tidak"; pax: number; note: string }[] = [];
  for (const b of blocks) {
    const get = (...keys: string[]) => {
      for (const k of keys) {
        const m = b.match(new RegExp("^\\s*" + k + "\\s*:\\s*(.+)$", "im"));
        if (m) return m[1].trim();
      }
      return "";
    };
    const name = get("Nama", "Name");
    if (!name || name === "-") continue;
    const no = /tidak|unable|not/.test(get("Kehadiran", "Attendance").toLowerCase());
    const adults = parseInt(get("Dewasa", "Adults"), 10) || (no ? 0 : 1);
    const kids = parseInt(get("Kanak-kanak", "Children"), 10) || 0;
    const evs = get("Majlis", "Events");
    const slot = get("Slot");
    const note = [evs, slot && "Slot " + slot, kids ? kids + " kanak-kanak" : ""].filter(Boolean).join(" · ");
    out.push({ name, rsvp: no ? "tidak" : "hadir", pax: no ? 1 : Math.max(1, adults + kids), note });
  }
  return out;
}

export default function GuestsPage() {
  const { weddingId } = useWedding();
  const { user } = useUser();
  const { toast } = useToast();
  const { lang } = useLanguage();
  const en = lang === "en";
  const L = (ms: string, e: string) => (en ? e : ms);
  const { data: guests = [], isLoading } = useGuests();
  const { data: events = [] } = useEvents();
  const addGuest = useAddGuest();
  const addBulk = useAddGuestsBulk();
  const updateGuest = useUpdateGuest();
  const deleteGuest = useDeleteGuest();
  const { data: rsvp } = useRsvpSettings();

  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState<"new" | "paste" | "share" | null>(null);
  const [form, setForm] = useState({ name: "", relation: "", group: "Kawan" as GroupId, pax: "1", phone: "" });
  const [paste, setPaste] = useState("");

  const list = guests as DbGuest[];
  const totalPax = list.reduce((s, g) => s + (g.pax || 1), 0);
  const confirmedPax = list.filter((g) => g.rsvp_status === "hadir").reduce((s, g) => s + (g.pax || 1), 0);
  const hasOnline = list.some((g) => g.group_name === ONLINE.k);
  const tiles = hasOnline ? [...GROUPS, { ...ONLINE, icon: "users" as const }] : GROUPS;
  const counts = Object.fromEntries(tiles.map((gr) => {
    const gs = list.filter((g) => g.group_name === gr.k);
    return [gr.k, { ketua: gs.length, pax: gs.reduce((s, g) => s + (g.pax || 1), 0) }];
  }));

  const q = query.trim().toLowerCase();
  const filtered = list.filter((g) => {
    if (q) {
      const gl = tiles.find((x) => x.k === g.group_name);
      return g.name.toLowerCase().includes(q) || (g.relation || "").toLowerCase().includes(q) || (gl ? (en ? gl.en : gl.ms).toLowerCase().includes(q) : false);
    }
    if (activeGroup) return g.group_name === activeGroup;
    return false;
  });

  const log = async (name: string) => {
    if (weddingId && user) await logActivity({ supabase: createClient(), weddingId, userId: user.id, action: "guests.add", entityType: "guest", entityName: name });
  };

  const save = async () => {
    if (!form.name.trim()) { toast({ title: L("Sila masukkan nama tetamu", "Please enter the guest's name"), variant: "error" }); return; }
    try {
      await addGuest.mutateAsync({ name: form.name.trim(), group_name: form.group, group_color: "", relation: form.relation.trim(), pax: parseInt(form.pax) || 1, phone: form.phone.trim() });
      toast({ title: L("Tetamu ditambah", "Guest added"), variant: "success" });
      await log(form.name.trim());
      setModal(null);
      setForm({ name: "", relation: "", group: form.group, pax: "1", phone: "" });
    } catch (err) {
      toast({ title: L("Ralat", "Error"), description: err instanceof Error ? err.message : "", variant: "error" });
    }
  };

  const importRsvp = async () => {
    const rows = parseRsvp(paste);
    if (!rows.length) return;
    try {
      for (const r of rows) {
        const hit = list.find((g) => g.name.trim().toLowerCase() === r.name.trim().toLowerCase());
        if (hit) await updateGuest.mutateAsync({ id: hit.id, rsvp_status: r.rsvp, pax: r.pax });
        else {
          const g = await addGuest.mutateAsync({ name: r.name, group_name: ONLINE.k, group_color: "", relation: r.note, pax: r.pax, phone: "" });
          await updateGuest.mutateAsync({ id: g.id, rsvp_status: r.rsvp });
        }
      }
      toast({ title: L(`${rows.length} RSVP disimpan`, `${rows.length} RSVPs saved`), variant: "success" });
      setPaste("");
      setModal(null);
    } catch (err) {
      toast({ title: L("Ralat", "Error"), description: err instanceof Error ? err.message : "", variant: "error" });
    }
  };

  const canPickContacts = typeof navigator !== "undefined" && "contacts" in navigator && typeof window !== "undefined" && "ContactsManager" in window;
  const pickContacts = async () => {
    type Picked = { name?: string[]; tel?: string[] };
    const nav = navigator as unknown as { contacts: { select: (p: string[], o: { multiple: boolean }) => Promise<Picked[]> } };
    let picked: Picked[];
    try { picked = await nav.contacts.select(["name", "tel"], { multiple: true }); } catch { return; }
    const haveNames = new Set(list.map((g) => g.name.trim().toLowerCase()));
    const people = picked.map((c) => ({ name: (c.name?.[0] ?? "").trim(), phone: (c.tel?.[0] ?? "").trim() })).filter((p) => p.name && !haveNames.has(p.name.toLowerCase()));
    if (!people.length) return;
    try {
      await addBulk.mutateAsync({ people, group_name: form.group });
      toast({ title: L(`${people.length} tetamu ditambah`, `${people.length} guests added`), variant: "success" });
      await log(people.length === 1 ? people[0].name : `${people.length} kenalan`);
      setModal(null);
    } catch (err) {
      toast({ title: L("Ralat", "Error"), description: err instanceof Error ? err.message : "", variant: "error" });
    }
  };

  if (isLoading) return <Skeleton rows={6} />;

  const rows = parseRsvp(paste);
  const activeLabel = activeGroup ? tiles.find((g) => g.k === activeGroup) : null;
  const bersanding = events.find((e) => e.type === "Resepsi");

  return (
    <Page>
      <div data-screen-label="05 Tetamu">
        <ScreenHeader title={L("Senarai Tetamu", "Guest List")} subtitle={L("Urus jemputan mengikut kumpulan dan pax.", "Manage invitations by group and headcount.")} />

        <PaxCalc en={en} totalPax={totalPax} confirmed={confirmedPax} invitedDefault={Math.max(totalPax, bersanding?.guests ?? 0)} />

        <div style={{ padding: "0 0 14px", display: "flex", flexWrap: "wrap", gap: 8 }}>
          <button onClick={() => setModal("new")} className="tap"
            style={{ appearance: "none", cursor: "pointer", padding: "10px 18px", borderRadius: 999, border: 0, background: "linear-gradient(135deg, #E5A3AE 0%, #C26F84 100%)", color: "#FDF5F2", fontSize: 13, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 8, boxShadow: "0 6px 16px rgba(212,115,138,0.35)" }}>
            <Ico.plus size={16} color="#FDF5F2" sw={2.2} /> {L("Tambah Tetamu", "Add Guest")}
          </button>
          <button onClick={() => setModal("paste")} className="tap"
            style={{ appearance: "none", cursor: "pointer", padding: "10px 16px", borderRadius: 999, border: "1px solid rgba(156,77,99,0.25)", background: "#fff", color: "#9C4D63", fontSize: 13, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 8 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9C4D63" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
            {L("Tampal RSVP WhatsApp", "Paste WhatsApp RSVP")}
          </button>
          <button onClick={() => setModal("share")} className="tap"
            style={{ appearance: "none", cursor: "pointer", padding: "10px 16px", borderRadius: 999, border: "1px solid rgba(156,77,99,0.25)", background: "#fff", color: "#9C4D63", fontSize: 13, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 8 }}>
            <WaIcon size={15} /> {L("Kongsi E-Kad", "Share E-Card")}
          </button>
        </div>

        {/* Pax hero */}
        <div style={{ borderRadius: 18, overflow: "hidden", position: "relative", background: "linear-gradient(110deg, #A8566C 0%, #BE6A80 50%, #CF8396 100%)", color: "#FDF5F2", padding: "18px 18px 16px", boxShadow: "0 10px 24px rgba(168,86,108,0.25)" }}>
          <div style={{ position: "absolute", right: -30, top: -30, width: 140, height: 140, borderRadius: "50%", background: "radial-gradient(circle, rgba(195,211,190,0.35) 0%, transparent 70%)" }} />
          <div style={{ position: "relative" }}>
            <div style={{ fontSize: 12, letterSpacing: 0.4, color: "rgba(253,245,242,0.9)" }}>{L("Anggaran Kehadiran (Pax)", "Expected Attendance (Pax)")}</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 4 }}>
              <div className="font-heading" style={{ fontSize: 44, fontWeight: 600, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{confirmedPax}</div>
              <div style={{ fontSize: 14, color: "rgba(253,245,242,0.85)" }}>/ {totalPax} {L("Kenalan", "Contacts")}</div>
            </div>
            <div style={{ display: "inline-block", marginTop: 12, padding: "5px 12px", borderRadius: 999, background: "rgba(110,51,73,0.35)", fontSize: 11, fontWeight: 600, letterSpacing: 0.3, border: "0.5px solid rgba(195,211,190,0.4)" }}>
              {L("Jumlah Pax Disahkan", "Confirmed Pax")}
            </div>
          </div>
        </div>

        {/* Group tiles */}
        <div style={{ padding: "14px 0 0", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {tiles.map((gr) => {
            const c = counts[gr.k];
            const active = activeGroup === gr.k;
            return (
              <button key={gr.k} onClick={() => setActiveGroup(active ? null : gr.k)} className="tap" aria-pressed={active}
                style={{ appearance: "none", textAlign: "left", cursor: "pointer", background: active ? "#fff" : "rgba(255,255,255,0.95)", border: active ? `1.5px solid ${gr.tone}` : "1px solid rgba(156,77,99,0.08)", borderRadius: 16, padding: "14px 14px 12px", boxShadow: active ? `0 8px 22px ${gr.tone}22` : "0 4px 14px rgba(156,77,99,0.05)", position: "relative" }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                  <GroupIcon kind={gr.icon} color={gr.tone} />
                  <div style={{ minWidth: 24, height: 22, padding: "0 8px", borderRadius: 999, background: "rgba(0,0,0,0.06)", color: "#7A6168", fontSize: 11, fontWeight: 600, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{c.ketua}</div>
                </div>
                <div style={{ fontSize: 12.5, color: "#7A6168", marginTop: 14, fontWeight: 500 }}>{en ? gr.en : gr.ms}</div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginTop: 2 }}>
                  <span className="font-heading" style={{ fontSize: 24, fontWeight: 700, color: gr.tone, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{c.pax}</span>
                  <span style={{ fontSize: 12, color: "#B39CA2", fontWeight: 500 }}>pax</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div style={{ padding: "14px 0 0" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", background: "#fff", borderRadius: 999, border: "1px solid rgba(156,77,99,0.1)", boxShadow: "0 2px 8px rgba(156,77,99,0.04)" }}>
            <Ico.search size={18} color="#B39CA2" sw={1.8} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={L("Cari nama, hubungan, atau kumpulan...", "Search name, relation or group...")} aria-label={L("Cari tetamu", "Search guests")}
              style={{ flex: 1, border: 0, outline: "none", background: "transparent", fontSize: 13, color: "#2E1F24", minWidth: 0 }} />
            {query && (
              <button onClick={() => setQuery("")} className="tap" aria-label={L("Kosongkan", "Clear")} style={{ appearance: "none", border: 0, background: "transparent", cursor: "pointer", color: "#B39CA2", padding: 0, display: "flex" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            )}
          </div>
        </div>

        {(activeGroup || q) && (
          <>
            <div className="jk-sec">
              <span className="jk-sec-line" />
              <h2 className="jk-sec-label">{q ? `${L("Hasil carian", "Search results")} (${filtered.length})` : activeLabel ? (en ? activeLabel.en : activeLabel.ms) : ""}</h2>
              {!q && activeGroup && (
                <button className="jk-sec-action" onClick={() => setActiveGroup(null)}>{L("Tutup", "Close")}</button>
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {filtered.map((g) => (
                <GuestRow key={g.id} g={g} en={en} rsvpLink={rsvp?.rsvp_enabled && g.rsvp_token ? waLink(inviteMessage({ settings: rsvp, url: rsvpUrl(rsvp.rsvp_code, g.rsvp_token), guestName: g.name, dateLabel: rsvp.rsvp_date ? formatDateMY(rsvp.rsvp_date) : null }), g.phone) : null}
                  onRsvp={(v) => updateGuest.mutate({ id: g.id, rsvp_status: v })}
                  onDelete={() => { if (confirm(L("Padam tetamu ini?", "Delete this guest?"))) deleteGuest.mutate(g.id); }} />
              ))}
              {filtered.length === 0 && (
                <div style={{ padding: 24, textAlign: "center", color: "#7A6168", fontSize: 13 }}>{q ? L("Tiada padanan.", "No matches.") : L("Belum ada tetamu dalam kumpulan ini.", "No guests in this group yet.")}</div>
              )}
            </div>
          </>
        )}
        {!activeGroup && !q && (
          <div style={{ padding: "20px 28px 0", textAlign: "center", color: "#B39CA2", fontSize: 12 }}>{L("Pilih kumpulan di atas untuk lihat senarai tetamu.", "Pick a group above to see its guests.")}</div>
        )}
      </div>

      <RsvpShareDialog isOpen={modal === "share"} onClose={() => setModal(null)} />

      {/* New guest (artifact NewItemModal 'guest-new') */}
      <Dialog isOpen={modal === "new"} onClose={() => setModal(null)} title={L("Tetamu Baharu", "New Guest")}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {canPickContacts && (
            <Btn kind="ghost" full icon={<Ico.users size={15} />} onClick={pickContacts} disabled={addBulk.isPending}>{L("Pilih dari kenalan", "Pick from contacts")}</Btn>
          )}
          <SheetField label={L("Nama tetamu", "Guest name")}>
            <input style={inputSty} placeholder={L("cth: Encik Ahmad bin Ali", "e.g. Mr Ahmad bin Ali")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </SheetField>
          <SheetField label={L("Hubungan", "Relation")}>
            <input style={inputSty} placeholder={L("cth: Pak Cik, Sepupu, Manager", "e.g. Uncle, Cousin, Manager")} value={form.relation} onChange={(e) => setForm({ ...form, relation: e.target.value })} />
          </SheetField>
          <SheetField label={L("Kumpulan", "Group")}>
            <select style={inputSty} value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value as GroupId })}>
              {GROUPS.map((g) => <option key={g.k} value={g.k}>{en ? g.en : g.ms}</option>)}
            </select>
          </SheetField>
          <SheetField label={L("Bilangan pax", "Number of pax")}>
            <input style={inputSty} type="number" inputMode="numeric" min={1} value={form.pax} onChange={(e) => setForm({ ...form, pax: e.target.value })} />
          </SheetField>
          <SheetField label={L("No. telefon (pilihan)", "Phone (optional)")}>
            <input style={inputSty} type="tel" inputMode="tel" placeholder="+60" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </SheetField>
          <div style={{ marginTop: 8 }}>
            <Btn kind="primary" full onClick={save} disabled={addGuest.isPending}>{L("Simpan", "Save")}</Btn>
          </div>
        </div>
      </Dialog>

      {/* Paste RSVP (artifact RsvpPasteModal) */}
      <Dialog isOpen={modal === "paste"} onClose={() => setModal(null)} title={L("Tampal RSVP", "Paste RSVP")}>
        <div style={{ fontSize: 13, color: "#7A6168", lineHeight: 1.5, marginBottom: 10 }}>
          {L("Salin mesej RSVP dari WhatsApp dan tampal di sini. Boleh tampal beberapa mesej sekali gus.", "Copy RSVP messages from WhatsApp and paste them here. You can paste several at once.")}
        </div>
        <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={7} placeholder={"Assalamualaikum, RSVP majlis …\nNama: …\nKehadiran: Hadir\nDewasa: 2"} style={{ ...inputSty, fontSize: 14, resize: "vertical" }} />
        <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 6 }}>
          {rows.map((r, i) => (
            <div key={i} style={{ background: "#fff", borderRadius: 12, padding: "10px 12px", border: "1px solid rgba(156,77,99,0.1)", display: "flex", gap: 10, alignItems: "center" }}>
              <span style={{ fontSize: 15, color: r.rsvp === "hadir" ? "#6F8A6C" : "#A8566C", fontWeight: 700 }}>{r.rsvp === "hadir" ? "✓" : "✗"}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#2E1F24" }}>{r.name}</div>
                <div style={{ fontSize: 12, color: "#7A6168" }}>{r.rsvp === "hadir" ? `${r.pax} pax` : L("Tidak hadir", "Not attending")}{r.note ? ` · ${r.note}` : ""}</div>
              </div>
            </div>
          ))}
          {paste && rows.length === 0 && <div style={{ fontSize: 12.5, color: "#A8566C" }}>{L('Tiada RSVP dikenal pasti. Pastikan mesej ada baris "Nama:".', 'No RSVP found. Make sure the message has a "Name:" line.')}</div>}
        </div>
        <div style={{ marginTop: 14 }}>
          <Btn kind="primary" full onClick={importRsvp} disabled={!rows.length || addGuest.isPending || updateGuest.isPending}>
            {L("Simpan ke senarai tetamu", "Save to guest list")}{rows.length ? ` (${rows.length})` : ""}
          </Btn>
        </div>
      </Dialog>
    </Page>
  );
}

function GuestRow({ g, en, rsvpLink, onRsvp, onDelete }: { g: DbGuest; en: boolean; rsvpLink: string | null; onRsvp: (v: DbGuest["rsvp_status"]) => void; onDelete: () => void }) {
  const tone = groupOf(g.group_name)?.tone ?? ONLINE.tone;
  const initials = g.name.split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase();
  const opts: [DbGuest["rsvp_status"], string, string, string][] = [["hadir", "✓", "#9C4D63", en ? "Attending" : "Hadir"], ["tidak", "✗", "#A8566C", en ? "Not attending" : "Tidak hadir"], ["pending", "?", "#6F8A6C", en ? "No reply" : "Belum jawab"]];
  return (
    <div style={{ background: "#fff", borderRadius: 14, padding: "12px 14px", border: "1px solid rgba(156,77,99,0.06)", display: "flex", alignItems: "center", gap: 12 }}>
      <div className="font-heading" style={{ width: 38, height: 38, borderRadius: "50%", background: `linear-gradient(135deg, ${tone}cc, ${tone})`, display: "flex", alignItems: "center", justifyContent: "center", color: "#FDF5F2", fontWeight: 700, fontSize: 14, flexShrink: 0 }}>{initials}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: "#2E1F24", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{g.name}</div>
        <div style={{ fontSize: 11, color: "#7A6168", marginTop: 1 }}>{g.relation ? `${g.relation} · ` : ""}<span style={{ fontWeight: 600 }}>{g.pax} pax</span></div>
        {g.rsvp_message && <div style={{ fontSize: 11, color: "#6F8A6C", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>“{g.rsvp_message}”</div>}
        <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
          {rsvpLink && <a href={rsvpLink} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11, color: "#B4687D", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}><WaIcon size={11} /> {en ? "Invite" : "Jemput"}</a>}
          {g.phone && <a href={`tel:${g.phone}`} style={{ fontSize: 11, color: "#7A6168", fontWeight: 600 }}>{en ? "Call" : "Telefon"}</a>}
          <button onClick={onDelete} style={{ fontSize: 11, color: "#A8566C", fontWeight: 600, background: "none", border: 0, padding: 0, cursor: "pointer" }}>{en ? "Delete" : "Padam"}</button>
        </div>
      </div>
      <div style={{ display: "flex", gap: 4 }} role="radiogroup" aria-label={`RSVP ${g.name}`}>
        {opts.map(([k, glyph, color, label]) => (
          <button key={k} onClick={() => onRsvp(k)} className="tap" role="radio" aria-checked={g.rsvp_status === k} aria-label={label} title={label}
            style={{ width: 30, height: 30, borderRadius: 8, border: g.rsvp_status === k ? `1.5px solid ${color}` : "1px solid rgba(0,0,0,0.1)", background: g.rsvp_status === k ? color : "#FDF5F2", color: g.rsvp_status === k ? "#FDF5F2" : color, fontSize: 14, fontWeight: 700, cursor: "pointer", lineHeight: 1 }}>
            {glyph}
          </button>
        ))}
      </div>
    </div>
  );
}

function PaxCalc({ en, totalPax, confirmed, invitedDefault }: { en: boolean; totalPax: number; confirmed: number; invitedDefault: number }) {
  const L = (ms: string, e: string) => (en ? e : ms);
  const [open, setOpen] = useState(false);
  const [base, setBase] = useState<"rsvp" | "jemputan">("rsvp");
  const [invited, setInvited] = useState<number | null>(null);
  const [rate, setRate] = useState(80);
  const [buffer, setBuffer] = useState(10);
  const [price, setPrice] = useState(18);
  const [perCard, setPerCard] = useState(3);
  const inv = invited ?? invitedDefault;
  const basePax = base === "rsvp" ? confirmed : Math.round((inv * rate) / 100);
  const food = Math.ceil(basePax * (1 + buffer / 100));
  const cost = food * price;
  const cards = Math.ceil((base === "rsvp" ? totalPax : inv) / Math.max(1, perCard));
  const gifts = Math.ceil(basePax / Math.max(1, perCard));
  const fld = (label: string, v: number, set: (n: number) => void, suffix?: string) => (
    <label style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
      <span style={{ fontSize: 11, color: "#7A6168", fontWeight: 600 }}>{label}</span>
      <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <input type="number" inputMode="numeric" value={v} onChange={(e) => set(Math.max(0, Number(e.target.value) || 0))} style={{ ...inputSty, minHeight: 38, padding: "6px 10px", fontSize: 16, width: "100%" }} />
        {suffix && <span style={{ fontSize: 12, color: "#7A6168" }}>{suffix}</span>}
      </span>
    </label>
  );
  const stat = (n: React.ReactNode, label: string, sub?: string) => (
    <div style={{ background: "#FDF5F2", borderRadius: 12, padding: "10px 12px" }}>
      <div className="font-heading" style={{ fontSize: 24, color: "#9C4D63", fontWeight: 600, lineHeight: 1 }}>{n}</div>
      <div style={{ fontSize: 12, color: "#2E1F24", fontWeight: 600, marginTop: 4 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: "#7A6168", marginTop: 2 }}>{sub}</div>}
    </div>
  );
  return (
    <div style={{ padding: "0 0 12px" }}>
      <div style={{ borderRadius: 18, border: "1px solid rgba(136,163,133,0.45)", background: open ? "#fff" : "rgba(230,238,227,0.6)", overflow: "hidden" }}>
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="tap" style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", border: 0, background: "transparent", cursor: "pointer", textAlign: "left" }}>
          <Ico.wallet size={18} color="#6F8A6C" />
          <span style={{ flex: 1 }}>
            <span style={{ display: "block", fontSize: 14, fontWeight: 700, color: "#33403A" }}>{L("Kalkulator pax & katering", "Pax & catering calculator")}</span>
            <span style={{ display: "block", fontSize: 12, color: "#6F8A6C", marginTop: 1 }}>{L("Anggaran makanan", "Food estimate")}: <b>{food}</b> pax · {fmtMyr(cost)}</span>
          </span>
          <span style={{ display: "flex", transform: open ? "rotate(180deg)" : "none", transition: "transform .2s" }}><Ico.down size={16} color="#6F8A6C" /></span>
        </button>
        {open && (
          <div style={{ padding: "0 14px 14px" }}>
            <div role="tablist" style={{ display: "flex", background: "rgba(136,163,133,0.15)", borderRadius: 999, padding: 3, marginBottom: 12 }}>
              {([["rsvp", L("Ikut RSVP disahkan", "By confirmed RSVP")], ["jemputan", L("Ikut jumlah jemputan", "By invitations")]] as const).map(([k, l]) => (
                <button key={k} role="tab" aria-selected={base === k} onClick={() => setBase(k)} className="tap" style={{ flex: 1, minHeight: 36, borderRadius: 999, border: 0, cursor: "pointer", fontSize: 12.5, fontWeight: 600, background: base === k ? "#fff" : "transparent", color: base === k ? "#4F6A4C" : "#7A6168" }}>{l}</button>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10 }}>
              {base === "rsvp" ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                  <span style={{ fontSize: 11, color: "#7A6168", fontWeight: 600 }}>{L("Pax disahkan hadir", "Confirmed pax")}</span>
                  <span className="font-heading" style={{ fontSize: 22, color: "#2E1F24", paddingTop: 6 }}>{confirmed}</span>
                </div>
              ) : (
                <>
                  {fld(L("Jumlah jemputan (pax)", "Invited (pax)"), inv, setInvited)}
                  {fld(L("Anggaran hadir", "Expected to attend"), rate, setRate, "%")}
                </>
              )}
              {fld(L("Lebihan makanan", "Food buffer"), buffer, setBuffer, "%")}
              {fld(L("Harga katering / pax", "Catering price / pax"), price, setPrice, "RM")}
              {fld(L("Orang per kad / door gift", "People per card / door gift"), perCard, setPerCard)}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 8, marginTop: 12 }}>
              {stat(food, L("Pax makanan", "Food pax"), `${basePax} + ${buffer}%`)}
              {stat(fmtMyr(cost), L("Anggaran kos katering", "Estimated catering cost"))}
              {stat(cards, L("Kad jemputan", "Invitation cards"), L("jika dicetak", "if printed"))}
              {stat(gifts, "Door gift", L("satu untuk setiap keluarga", "one per family"))}
            </div>
            <div style={{ fontSize: 11.5, color: "#7A6168", marginTop: 10, lineHeight: 1.5 }}>
              {L("Anggaran sahaja. Sahkan bilangan akhir dengan katering seminggu sebelum majlis.", "Estimate only. Confirm the final number with your caterer a week before the event.")}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
