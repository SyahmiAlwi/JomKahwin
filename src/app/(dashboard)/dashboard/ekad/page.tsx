"use client";

import { shortName, withDefaultNames } from "@/lib/ekad/default-names";
import { useRef, useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/ui/use-toast";
import { Page, ScreenHeader, Card, Btn, inputSty, Skeleton, Ico } from "@/components/ui/jk";
import { Switch } from "@/components/features/rsvp-share-dialog";
import { useLanguage } from "@/lib/i18n/language-context";
import { useEvents } from "@/lib/supabase/queries/events";
import { useGuests } from "@/lib/supabase/queries/guests";
import { useRsvpSettings, useDefaultCoupleNames, useUpdateRsvpSettings, useUploadEkadCover, rsvpUrl, type RsvpSettings, type RsvpInvite, type EkadScheduleItem, type EkadContact } from "@/lib/supabase/queries/rsvp";
import { INV_THEMES, INV_ORDER, invTheme, NAME_FONTS, BODY_FONTS, invFontStyle, invFontClass, InvCover } from "@/components/features/invitation-art";
import { InvitationView, INV_FONTS_HREF, fmtHari, fmtTarikhLong, type InvStyle, type Th } from "@/components/features/invitation-view";
import { chipBtn, fmtTime } from "@/lib/tentatif";
import { StoryMaker, IgIcon } from "@/components/features/story-maker";

/* Kad Jemputan — 1:1 with the artifact's JemputanScreen (+ FontPicker, WaTemplates), saved to Supabase. */

type Draft = {
  design: string; nameFont: string; bodyFont: string; slots: string;
  brideShort: string; groomShort: string; brideFull: string; groomFull: string; hosts: string; greeting: string;
  title: string; date: string; time: string; venue: string; mapUrl: string; deadline: string; note: string;
  schedule: EkadScheduleItem[]; contacts: EkadContact[]; showWishes: boolean;
};

const toDraft = (s: RsvpSettings): Draft => {
  const st = (s.ekad_style ?? {}) as InvStyle;
  const [a, b] = (s.rsvp_host ?? "").split(/\s*&\s*/);
  return {
    design: [st.design, s.ekad_theme].find((k) => k && (INV_THEMES as Record<string, unknown>)[k]) ?? "blush",
    nameFont: st.nameFont ?? "asal", bodyFont: st.bodyFont ?? "asal", slots: st.slots ?? "",
    brideShort: st.brideShort ?? (a || shortName(s.ekad_bride)), groomShort: st.groomShort ?? (b || shortName(s.ekad_groom)),
    brideFull: s.ekad_bride ?? "", groomFull: s.ekad_groom ?? "", hosts: s.ekad_parents ?? "", greeting: s.ekad_greeting ?? "",
    title: s.rsvp_title ?? "Walimatul Urus", date: s.rsvp_date ?? "", time: s.rsvp_time ?? "", venue: s.rsvp_venue ?? "", mapUrl: s.rsvp_map_url ?? "",
    deadline: s.rsvp_deadline ?? "", note: s.rsvp_note ?? "", schedule: s.ekad_schedule ?? [], contacts: s.ekad_contacts ?? [], showWishes: s.ekad_show_wishes ?? false,
  };
};
// Inputs sit at the bottom of their cell, so they line up even when one label wraps to two lines.
const cell: React.CSSProperties = { display: "flex", flexDirection: "column", justifyContent: "flex-end", minWidth: 0 };
// One height for text, date and select boxes.
const control: React.CSSProperties = { ...inputSty, height: 46, minWidth: 0 };
const txt = (v: string) => (v.trim() ? v.trim() : null);
const lbl: React.CSSProperties = { fontSize: 11, letterSpacing: 0.8, textTransform: "uppercase", color: "#6F8A6C", fontWeight: 600, marginBottom: 4 };

export default function EkadPage() {
  const { toast } = useToast();
  const { lang } = useLanguage();
  const en = lang === "en";
  const L = (ms: string, e: string) => (en ? e : ms);
  const { data: settings, isLoading, error } = useRsvpSettings();
  const { data: names, isLoading: namesLoading } = useDefaultCoupleNames();
  const { data: rawEvents = [] } = useEvents();
  const { data: guests = [] } = useGuests();
  const update = useUpdateRsvpSettings();
  const upload = useUploadEkadCover();
  const fileRef = useRef<HTMLInputElement>(null);
  const [edits, setEdits] = useState<Draft | null>(null);
  const [preview, setPreview] = useState(false);
  const [story, setStory] = useState(false);
  const [copied, setCopied] = useState(false);

  if (isLoading || namesLoading) return <Skeleton rows={6} />;
  if (error || !settings) {
    return (
      <Page>
        <ScreenHeader title={L("Kad Jemputan", "Invitation")} />
        <Card style={{ padding: 20, textAlign: "center", color: "#7A6168", fontSize: 14 }}>{L("Tak dapat muatkan kad. Pastikan migration 010–012 sudah dijalankan dalam Supabase.", "Could not load the card. Make sure migrations 010–012 are applied in Supabase.")}</Card>
      </Page>
    );
  }

  const filled = names ? withDefaultNames(settings, names) : settings;
  const prefilled = filled !== settings;
  const d = edits ?? toDraft(filled);
  // Prefilled names count as unsaved, so the save button shows without any typing.
  const dirty = edits !== null || prefilled;
  const patch = (p: Partial<Draft>) => setEdits({ ...d, ...p });
  const th = invTheme(d.design) as Th;
  const events = [...rawEvents].sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));
  const link = rsvpUrl(settings.rsvp_code);
  const bride = d.brideShort || "Aisyah", groom = d.groomShort || "Ali";
  const dateText = d.date ? fmtTarikhLong(d.date, en) : "";

  const hadir = guests.filter((g) => g.rsvp_status === "hadir");
  const tidak = guests.filter((g) => g.rsvp_status === "tidak").length;
  const pending = guests.filter((g) => g.rsvp_status === "pending").length;
  const pax = hadir.reduce((s, g) => s + (g.pax || 1), 0);

  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* blocked */ } };

  const save = async (open?: boolean) => {
    if (d.mapUrl.trim() && !/^https?:\/\//i.test(d.mapUrl.trim())) { toast({ title: L("Pautan peta mesti bermula dengan https://", "Map link must start with https://"), variant: "error" }); return; }
    const firstSetup = !settings.rsvp_host && !settings.rsvp_venue;
    try {
      await update.mutateAsync({
        ekad_theme: d.design,
        ekad_style: { ...(settings.ekad_style ?? {}), design: d.design, nameFont: d.nameFont, bodyFont: d.bodyFont, slots: d.slots.trim(), brideShort: d.brideShort.trim(), groomShort: d.groomShort.trim() } as RsvpSettings["ekad_style"],
        rsvp_host: d.brideShort.trim() || d.groomShort.trim() ? `${d.brideShort.trim()} & ${d.groomShort.trim()}` : null,
        ekad_bride: txt(d.brideFull), ekad_groom: txt(d.groomFull), ekad_parents: txt(d.hosts), ekad_greeting: txt(d.greeting),
        rsvp_title: txt(d.title), rsvp_date: txt(d.date), rsvp_time: txt(d.time), rsvp_venue: txt(d.venue), rsvp_map_url: txt(d.mapUrl),
        rsvp_deadline: txt(d.deadline), rsvp_note: txt(d.note),
        ekad_schedule: d.schedule.map((s) => ({ time: s.time.trim(), label: s.label.trim() })).filter((s) => s.label),
        ekad_contacts: d.contacts.map((c) => ({ name: c.name.trim(), role: c.role.trim(), phone: c.phone.trim() })).filter((c) => c.name && c.phone),
        ekad_show_wishes: d.showWishes,
        ...(firstSetup || open ? { rsvp_enabled: true } : {}),
      });
      setEdits(null);
      toast({ title: L("Kad jemputan disimpan", "Invitation saved"), variant: "success" });
    } catch (err) {
      toast({ title: L("Ralat", "Error"), description: err instanceof Error ? err.message : "", variant: "error" });
    }
  };

  const pickEvent = (id: string) => {
    const e = events.find((x) => x.id === id);
    if (e) patch({ title: e.name || d.title, date: e.date?.slice(0, 10) ?? d.date, time: e.time ?? d.time, venue: e.venue ?? d.venue });
  };
  const fromAturCara = () => {
    try {
      const raw = JSON.parse(localStorage.getItem("jomkahwin_timetable_slots") || "[]") as { time: string; activity?: string; title?: string; ev?: string }[];
      const ev = events.find((e) => e.date?.slice(0, 10) === d.date);
      const rows = raw.filter((s) => !ev || !s.ev || s.ev === ev.id).sort((a, b) => a.time.localeCompare(b.time)).map((s) => ({ time: /^\d{1,2}:\d{2}$/.test(s.time) ? fmtTime(s.time, en) : s.time, label: s.activity ?? s.title ?? "" })).filter((s) => s.label);
      if (rows.length) patch({ schedule: rows }); else toast({ title: L("Atur Cara masih kosong", "Programme is empty"), variant: "error" });
    } catch { /* ignore */ }
  };

  const onPickCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file) return;
    try { await upload.mutateAsync(file); toast({ title: L("Gambar dikemas kini", "Photo updated"), variant: "success" }); }
    catch (err) { toast({ title: L("Tak dapat muat naik", "Upload failed"), description: err instanceof Error ? err.message : "", variant: "error" }); }
  };

  const previewInvite: RsvpInvite = {
    title: txt(d.title), host: `${bride} & ${groom}`, groom: txt(d.groomFull), bride: txt(d.brideFull), date: txt(d.date), time: txt(d.time), venue: txt(d.venue),
    map_url: txt(d.mapUrl), note: txt(d.note), deadline: txt(d.deadline), closed: false, theme: d.design, parents: txt(d.hosts), greeting: txt(d.greeting),
    schedule: d.schedule.filter((s) => s.label), contacts: d.contacts.filter((c) => c.name && c.phone), cover_url: settings.ekad_cover_url, style: null, wishes: null, guest: null,
  };
  const style: InvStyle = { nameFont: d.nameFont, bodyFont: d.bodyFont, slots: d.slots, brideShort: bride, groomShort: groom };

  const by = d.deadline ? fmtTarikhLong(d.deadline, en) : "";
  const date = d.date ? `${fmtHari(d.date, en)}, ${fmtTarikhLong(d.date, en)}` : "";
  const venue1 = d.venue.split("\n")[0];
  const tpl: [string, string][] = en
    ? [["Invitation", `Assalamualaikum & greetings 🌸\n\nYou are warmly invited to the wedding of ${bride} & ${groom}.\n📅 ${date}\n📍 ${venue1}\n\nInvitation & RSVP: ${link}${by ? `\n\nKindly RSVP by ${by}.` : ""}\n\nThank you 🤍`],
       ["RSVP reminder", `Assalamualaikum 🌸 A gentle reminder to RSVP for ${bride} & ${groom}'s wedding${by ? ` by ${by}` : ""}, so we can plan the food and seating.\n\nRSVP here: ${link}\n\nThank you!`],
       ["Thank you", `Assalamualaikum 🤍 Thank you so much for celebrating with us on ${date}. Your presence and prayers mean the world to us.\n\n— ${bride} & ${groom}`]]
    : [["Jemputan", `Assalamualaikum & salam sejahtera 🌸\n\nDengan segala hormatnya, anda dijemput ke majlis perkahwinan ${bride} & ${groom}.\n📅 ${date}\n📍 ${venue1}\n\nKad jemputan & RSVP: ${link}${by ? `\n\nMohon RSVP sebelum ${by}.` : ""}\n\nTerima kasih 🤍`],
       ["Peringatan RSVP", `Assalamualaikum 🌸 Sekadar peringatan mesra untuk RSVP majlis ${bride} & ${groom}${by ? ` sebelum ${by}` : ""}, supaya kami dapat merancang hidangan dan tempat duduk.\n\nRSVP di sini: ${link}\n\nTerima kasih!`],
       ["Terima kasih", `Assalamualaikum 🤍 Terima kasih kerana sudi meraikan kami pada ${date}. Kehadiran dan doa anda amat bermakna buat kami.\n\n— ${bride} & ${groom}`]];

  const fontRow = (label: string, map: Record<string, string[]>, key: "nameFont" | "bodyFont", sample: string) => (
    <div style={{ marginTop: 10 }}>
      <div style={{ fontSize: 12, color: "#7A6168", fontWeight: 600, marginBottom: 6 }}>{label}</div>
      <div role="radiogroup" aria-label={label} style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4, scrollbarWidth: "none" }}>
        {Object.entries(map).map(([k, [name, fam, kind]]) => {
          const on = d[key] === k;
          return (
            <button key={k} role="radio" aria-checked={on} onClick={() => patch({ [key]: k } as Partial<Draft>)} className="tap"
              style={{ flexShrink: 0, minWidth: 108, padding: "8px 12px", borderRadius: 14, cursor: "pointer", textAlign: "left", border: on ? "2px solid #9C4D63" : "1px solid rgba(156,77,99,0.18)", background: "#fff" }}>
              <div style={{ fontFamily: fam, fontSize: kind === "script" ? 26 : key === "nameFont" ? 21 : 16, color: "#2E1F24", lineHeight: 1.15, whiteSpace: "nowrap", fontStyle: key === "nameFont" && !kind && k !== "cinzel" ? "italic" : "normal" }}>{sample}</div>
              <div style={{ fontSize: 10.5, color: on ? "#9C4D63" : "#7A6168", fontWeight: 600, marginTop: 4, whiteSpace: "nowrap" }}>{k === "asal" ? L("Asal · ", "Default · ") : ""}{name}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
  const field = (label: string, k: keyof Draft, props: React.InputHTMLAttributes<HTMLInputElement> = {}, full = false) => (
    <label style={full ? { ...cell, gridColumn: "1 / -1" } : cell}>
      <div style={lbl}>{label}</div>
      <input value={d[k] as string} onChange={(e) => patch({ [k]: e.target.value } as Partial<Draft>)} style={props.type === "date" ? { ...control, appearance: "none", WebkitAppearance: "none" } : control} {...props} />
    </label>
  );

  return (
    <Page>
      <link rel="stylesheet" href={INV_FONTS_HREF} />
      <style>{`.inv-root .serif{font-family:var(--serif)} .inv-script .serif{font-style:normal !important;font-weight:400 !important;letter-spacing:0 !important;text-transform:none !important}`}</style>
      <div data-screen-label="Jemputan">
        <ScreenHeader title={L("Kad Jemputan", "Invitation")} subtitle={L("Jemputan online dengan RSVP terus ke senarai tetamu", "Online invitation with RSVP straight to your guest list")} />

        <div style={{ ...lbl, marginBottom: 8 }}>{L("Pilih reka bentuk", "Choose a design")}</div>
        <div role="radiogroup" aria-label={L("Reka bentuk", "Design")} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 10 }}>
          {(INV_ORDER as string[]).map((k) => {
            const t2 = invTheme(k) as Th;
            const on = d.design === k;
            return (
              <button key={k} role="radio" aria-checked={on} onClick={() => patch({ design: k })} className="tap inv-root"
                style={{ padding: 0, cursor: "pointer", borderRadius: 16, overflow: "hidden", textAlign: "left", border: on ? "2px solid #9C4D63" : "1px solid rgba(156,77,99,0.15)", background: "#fff", boxShadow: on ? "0 10px 22px rgba(156,77,99,0.18)" : "0 3px 10px rgba(156,77,99,0.05)", ...invFontStyle("asal", "asal") }}>
                <div style={{ height: 150, overflow: "hidden", background: t2.pageColor }}>
                  <InvCover th={t2} bride={bride} groom={groom} dateText={dateText} venue={undefined} compact />
                </div>
                <div style={{ padding: "8px 10px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, fontFamily: "var(--font-body), sans-serif" }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: "#2E1F24" }}>{t2.name}</span>
                  {on && <span style={{ fontSize: 11, color: "#9C4D63", fontWeight: 700 }}>✓</span>}
                </div>
              </button>
            );
          })}
        </div>

        <div style={{ padding: "16px 0 0" }}>
          <div style={{ ...lbl, marginBottom: 2 }}>{L("Gaya tulisan", "Lettering")}</div>
          {fontRow(L("Nama pengantin", "Couple's names"), NAME_FONTS as Record<string, string[]>, "nameFont", bride)}
          {fontRow(L("Teks kad", "Card text"), BODY_FONTS as Record<string, string[]>, "bodyFont", "Walimatul Urus 16.05")}
        </div>

        <div style={{ padding: "16px 0 0", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14, alignItems: "start" }}>
          <div onClick={() => setPreview(true)} className="tap" style={{ cursor: "pointer", borderRadius: 22, overflow: "hidden", position: "relative", border: `1px solid ${th.border}`, boxShadow: "0 14px 30px rgba(156,77,99,0.14)", background: th.card }}>
            <div className={`inv-root ${invFontClass(d.nameFont)}`} style={invFontStyle(d.nameFont, d.bodyFont)}>
              <InvCover th={th} bride={bride} groom={groom} dateText={d.date ? `${fmtHari(d.date, en)}, ${fmtTarikhLong(d.date, en)}` : ""} venue={venue1} compact={false} />
            </div>
            <div style={{ background: th.card, textAlign: "center", padding: "0 20px 20px" }}>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 16px", borderRadius: 999, background: th.btn, color: th.btnInk, fontSize: 13, fontWeight: 600 }}>✉ {L("Buka kad jemputan", "Open invitation")}</div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <Card ornate style={{ padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <div style={lbl}>{L("Pautan jemputan", "Invitation link")}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: "#7A6168" }}>
                  {settings.rsvp_enabled ? L("Dibuka", "Open") : L("Ditutup", "Closed")}
                  <Switch on={settings.rsvp_enabled} onClick={() => update.mutate({ rsvp_enabled: !settings.rsvp_enabled })} label={L("Buka kad kepada tetamu", "Open card to guests")} />
                </div>
              </div>
              {!settings.rsvp_enabled && (
                <div role="status" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, background: "#FBEAEC", border: "1px solid rgba(168,86,108,0.3)", color: "#8A3F52", borderRadius: 10, padding: "10px 12px", fontSize: 12.5, margin: "4px 0 8px" }}>
                  <span>{L("Kad masih ditutup, jadi tetamu akan nampak “Kad tidak aktif”.", "The card is closed, so guests will see “Card inactive”.")}</span>
                  <button type="button" className="tap" disabled={update.isPending} onClick={() => update.mutate({ rsvp_enabled: true }, { onSuccess: () => toast({ title: L("Kad dibuka kepada tetamu", "Card is open to guests"), variant: "success" }), onError: (err) => toast({ title: L("Ralat", "Error"), description: err instanceof Error ? err.message : "", variant: "error" }) })} style={{ flexShrink: 0, minHeight: 32, padding: "0 12px", borderRadius: 999, border: "none", background: "#9C4D63", color: "#FDF5F2", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>{L("Buka sekarang", "Open now")}</button>
                </div>
              )}
              <div style={{ fontSize: 12.5, color: "#4A3539", wordBreak: "break-all", background: "#FDF5F2", borderRadius: 10, padding: "10px 12px", border: "1px solid rgba(156,77,99,0.12)" }}>{link}</div>
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <div style={{ flex: 1 }}><Btn kind="primary" full onClick={copy}>{copied ? L("Disalin ✓", "Copied ✓") : L("Salin pautan", "Copy link")}</Btn></div>
                <div style={{ flex: 1 }}><Btn kind="ghost" full onClick={() => setPreview(true)}>{L("Pratonton", "Preview")}</Btn></div>
              </div>
              <button type="button" className="tap" onClick={() => setStory(true)} style={{ marginTop: 8, width: "100%", minHeight: 44, borderRadius: 12, border: 0, cursor: "pointer", color: "#fff", fontWeight: 600, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: "linear-gradient(90deg,#F58529,#DD2A7B 45%,#8134AF 75%,#515BD4)" }}>
                <IgIcon size={16} /> {L("Template Story Instagram", "Instagram Story template")}
              </button>
            </Card>
            <Card style={{ padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <div style={lbl}>{L("Ringkasan RSVP", "RSVP summary")}</div>
                <Link href="/dashboard/guests" className="tap no-underline" style={{ color: "#6F8A6C", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center" }}>{L("Tetamu", "Guests")}<Ico.chevron size={14} /></Link>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 8, marginTop: 6 }}>
                {([[L("Hadir", "Attending"), `${pax} pax`, "#6F8A6C"], [L("Tidak hadir", "Not attending"), tidak, "#A8566C"], [L("Belum jawab", "No reply"), pending, "#B39CA2"]] as const).map(([l, v, c]) => (
                  <div key={l} style={{ background: "#FDF5F2", borderRadius: 12, padding: "10px 8px", textAlign: "center" }}>
                    <div className="font-heading" style={{ fontSize: 22, fontWeight: 600, color: c, whiteSpace: "nowrap" }}>{v}</div>
                    <div style={{ fontSize: 11, color: "#7A6168", marginTop: 2 }}>{l}</div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>

        <SecHead title={L("Butiran kad", "Card details")} />
        <Card style={{ padding: 16, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
          {prefilled && (
            <p style={{ fontSize: 12.5, color: "#6F8A6C", margin: "0 0 8px", gridColumn: "1 / -1" }}>
              {L("Nama diisi dari profil anda dan pasangan. Ubah kalau perlu, kemudian simpan.", "Names come from your and your partner's profiles. Change them if needed, then save.")}
            </p>
          )}
          {field(L("Nama pendek pengantin perempuan", "Bride's short name"), "brideShort", { placeholder: "Aisyah" })}
          {field(L("Nama pendek pengantin lelaki", "Groom's short name"), "groomShort", { placeholder: "Ali" })}
          {field(L("Nama penuh pengantin perempuan", "Bride's full name"), "brideFull", { placeholder: "Nur Aisyah binti Hassan" })}
          {field(L("Nama penuh pengantin lelaki", "Groom's full name"), "groomFull", { placeholder: "Muhammad Ali bin Ahmad" })}
          {field(L("Tuan rumah (ibu bapa)", "Hosts (parents)"), "hosts", { placeholder: "Encik Hassan & Puan Aminah" })}
          {events.length > 0 && (
            <label style={cell}>
              <div style={lbl}>{L("Majlis pada kad", "Event on the card")}</div>
              <select value={events.find((e) => e.date?.slice(0, 10) === d.date && e.name === d.title)?.id ?? ""} onChange={(e) => pickEvent(e.target.value)} style={control}>
                <option value="">{L("Pilih dari Majlis…", "Pick from Events…")}</option>
                {events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </label>
          )}
          {field(L("Tajuk majlis", "Event title"), "title", { placeholder: "Walimatul Urus" })}
          {field(L("Tarikh", "Date"), "date", { type: "date" })}
          {field(L("Masa", "Time"), "time", { placeholder: L("11 pagi – 4 petang", "11am – 4pm") })}
          {field(L("Lokasi", "Venue"), "venue", { placeholder: "Dewan Seri Melati, Shah Alam" })}
          {field(L("Pautan Google Maps (pilihan)", "Google Maps link (optional)"), "mapUrl", { type: "url", inputMode: "url", placeholder: "https://maps.app.goo.gl/..." })}
          {field(L("Tarikh akhir RSVP", "RSVP by"), "deadline", { type: "date" })}
          {field(L("Slot masa (asingkan dengan koma)", "Time slots (comma separated)"), "slots", { placeholder: "11:00 pagi – 12:30 tgh, 12:30 tgh – 2:00 petang" }, true)}
          <label style={{ gridColumn: "1 / -1" }}>
            <div style={lbl}>{L("Ayat jemputan (pilihan)", "Invitation wording (optional)")}</div>
            <textarea value={d.greeting} onChange={(e) => patch({ greeting: e.target.value })} rows={3} placeholder={L("menjemput Dato' / Datin / Tuan / Puan / Encik / Cik ke majlis perkahwinan puteri kesayangan kami", "invite you to the wedding of our beloved daughter")} style={{ ...inputSty, resize: "vertical" }} />
          </label>
          <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 12 }}>
            {settings.ekad_cover_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={settings.ekad_cover_url} alt="" style={{ width: 48, height: 60, objectFit: "cover", borderRadius: 10 }} />
            )}
            <div style={{ flex: 1 }}>
              <div style={lbl}>{L("Gambar pada kad (pilihan)", "Photo on the card (optional)")}</div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => fileRef.current?.click()} disabled={upload.isPending} className="tap" style={chipBtn(false)}>{upload.isPending ? L("Memuat naik...", "Uploading...") : settings.ekad_cover_url ? L("Tukar", "Change") : L("Muat naik", "Upload")}</button>
                {settings.ekad_cover_url && <button onClick={() => update.mutate({ ekad_cover_url: null })} className="tap" style={chipBtn(false)}>{L("Buang", "Remove")}</button>}
              </div>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPickCover} />
            </div>
          </div>
          <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: "#2E1F24" }}>{L("Papar ucapan tetamu", "Show guest wishes")}</div>
              <div style={{ fontSize: 12, color: "#7A6168" }}>{L("Ucapan dari RSVP dipaparkan pada kad.", "Wishes from RSVPs appear on the card.")}</div>
            </div>
            <Switch on={d.showWishes} onClick={() => patch({ showWishes: !d.showWishes })} label={L("Papar ucapan tetamu", "Show guest wishes")} />
          </div>
        </Card>

        <SecHead title={L("Atur cara pada kad", "Programme on the card")} />
        <Card style={{ padding: 16, display: "flex", flexDirection: "column", gap: 8 }}>
          {d.schedule.map((s, i) => (
            <div key={i} style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input value={s.time} onChange={(e) => patch({ schedule: d.schedule.map((r, j) => (j === i ? { ...r, time: e.target.value } : r)) })} placeholder="11:00 pagi" aria-label={L("Masa", "Time")} style={{ ...inputSty, width: 110, flexShrink: 0 }} />
              <input value={s.label} onChange={(e) => patch({ schedule: d.schedule.map((r, j) => (j === i ? { ...r, label: e.target.value } : r)) })} placeholder={L("Ketibaan tetamu", "Guests arrive")} aria-label={L("Acara", "Item")} style={inputSty} />
              <button onClick={() => patch({ schedule: d.schedule.filter((_, j) => j !== i) })} aria-label={L("Buang", "Remove")} className="tap" style={{ ...chipBtn(false), color: "#B39CA2", flexShrink: 0 }}><Ico.trash size={13} /></button>
            </div>
          ))}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button onClick={() => patch({ schedule: [...d.schedule, { time: "", label: "" }] })} className="tap" style={chipBtn(false)}><Ico.plus size={13} /> {L("Tambah acara", "Add item")}</button>
            <button onClick={fromAturCara} className="tap" style={chipBtn(false)}>{L("Ambil dari Atur Cara", "Copy from Programme")}</button>
          </div>
        </Card>

        <SecHead title={L("Hubungi (wakil keluarga)", "Contacts (family)")} />
        <Card style={{ padding: 16, display: "flex", flexDirection: "column", gap: 8 }}>
          {d.contacts.map((c, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr auto", gap: 8, alignItems: "center" }}>
              <input value={c.name} onChange={(e) => patch({ contacts: d.contacts.map((r, j) => (j === i ? { ...r, name: e.target.value } : r)) })} placeholder={L("Nama", "Name")} style={inputSty} />
              <input value={c.role} onChange={(e) => patch({ contacts: d.contacts.map((r, j) => (j === i ? { ...r, role: e.target.value } : r)) })} placeholder={L("Bapa pengantin", "Bride's father")} style={inputSty} />
              <input value={c.phone} type="tel" inputMode="tel" onChange={(e) => patch({ contacts: d.contacts.map((r, j) => (j === i ? { ...r, phone: e.target.value } : r)) })} placeholder="012-345 6789" style={inputSty} />
              <button onClick={() => patch({ contacts: d.contacts.filter((_, j) => j !== i) })} aria-label={L("Buang", "Remove")} className="tap" style={{ ...chipBtn(false), color: "#B39CA2" }}><Ico.trash size={13} /></button>
            </div>
          ))}
          <div><button onClick={() => patch({ contacts: [...d.contacts, { name: "", role: "", phone: "" }] })} className="tap" style={chipBtn(false)}><Ico.plus size={13} /> {L("Tambah wakil", "Add contact")}</button></div>
        </Card>

        <SecHead title={L("Templat mesej WhatsApp", "WhatsApp message templates")} />
        <TemplateGrid tpl={tpl} en={en} />
      </div>

      {dirty && (
        <div className="sticky z-30 mt-4" style={{ bottom: "calc(72px + env(safe-area-inset-bottom, 0px))" }}>
          <div style={{ display: "flex", gap: 8, borderRadius: 16, padding: 8, background: "rgba(253,245,242,0.96)", boxShadow: "0 6px 20px -8px rgba(156,77,99,0.35)", border: "1px solid rgba(157,181,154,0.35)" }}>
            <Btn kind="ghost" onClick={() => setEdits(null)} disabled={update.isPending}>{L("Batal", "Cancel")}</Btn>
            <div style={{ flex: 1 }}><Btn kind="primary" full onClick={() => save()} disabled={update.isPending}>{update.isPending ? L("Menyimpan...", "Saving...") : L("Simpan kad", "Save card")}</Btn></div>
          </div>
        </div>
      )}

      {story && <StoryMaker bride={d.brideShort || "Pengantin"} groom={d.groomShort || "Pasangan"} title={d.title} date={d.date || null} theme={invTheme(d.design) as Th} link={link} askFrom={false} en={en} onClose={() => setStory(false)} />}
      {preview && <InvitationView invite={previewInvite} code={settings.rsvp_code} token={null} design={d.design} style={style} onClose={() => setPreview(false)} demo />}
    </Page>
  );
}

function SecHead({ title }: { title: string }) {
  return <div className="jk-sec"><span className="jk-sec-line" /><h2 className="jk-sec-label">{title}</h2></div>;
}

function TemplateGrid({ tpl, en }: { tpl: [string, string][]; en: boolean }) {
  const [copied, setCopied] = useState(-1);
  const copy = async (i: number, text: string) => { try { await navigator.clipboard.writeText(text); setCopied(i); setTimeout(() => setCopied(-1), 1500); } catch { /* blocked */ } };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
      {tpl.map(([title, text], i) => (
        <div key={i} style={{ background: "#fff", borderRadius: 16, padding: 14, border: "1px solid rgba(156,77,99,0.1)", display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: "#9C4D63" }}>{title}</div>
          <div style={{ fontSize: 12.5, color: "#4A3539", whiteSpace: "pre-wrap", marginTop: 8, flex: 1, background: "#FDF5F2", borderRadius: 10, padding: 10, lineHeight: 1.5, overflowWrap: "anywhere" }}>{text}</div>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button onClick={() => copy(i, text)} className="tap" style={{ ...chipBtn(false), flex: 1, justifyContent: "center" }}>{copied === i ? (en ? "Copied ✓" : "Disalin ✓") : en ? "Copy" : "Salin"}</button>
            <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" style={{ ...chipBtn(true), flex: 1, justifyContent: "center" }}>WhatsApp</a>
          </div>
        </div>
      ))}
    </div>
  );
}
