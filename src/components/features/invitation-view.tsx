"use client";

import { shortName } from "@/lib/ekad/default-names";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { rsvpUrl, type RsvpInvite } from "@/lib/supabase/queries/rsvp";
import { StoryMaker, IgIcon } from "./story-maker";
import { mapsLink, wazeLink, googleCalendarLink } from "@/lib/ekad/links";
import { LogoMark } from "@/components/ui/logo-mark";
import { invTheme, invFontStyle, invFontClass, InvMotif, InvOrn, invNameStyle } from "./invitation-art";

/* Full invitation — 1:1 with the artifact's InvitationView, fed by the real E-Kad data.
   RSVP goes to Supabase (submit_rsvp) instead of the artifact's WhatsApp demo. */

export const INV_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400..600;1,400..600&family=Playfair+Display:ital,wght@0,400..600;1,400..600&family=Cinzel:wght@400..600&family=Amiri:ital,wght@0,400;0,700;1,400&family=Great+Vibes&family=Pinyon+Script&family=Lora:ital,wght@0,400..600;1,400..600&family=Montserrat:wght@400..600&family=Quicksand:wght@400..600&display=swap";

/** `design` mirrors ekad_theme so the card still shows the right design before migration 014 is applied. */
export type InvStyle = { design?: string; nameFont?: string; bodyFont?: string; slots?: string; brideShort?: string; groomShort?: string };
export type Th = Record<string, string>;

const HARI = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const BULAN = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const parse = (iso: string) => { const [y, m, d] = iso.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
export const fmtHari = (iso: string, en = false) => (en ? DAYS : HARI)[parse(iso).getDay()];
export const fmtTarikhLong = (iso: string, en = false) => { const d = parse(iso); return `${d.getDate()} ${(en ? MONTHS : BULAN)[d.getMonth()]} ${d.getFullYear()}`; };

const lblBase: React.CSSProperties = { fontSize: 11, letterSpacing: 0.8, textTransform: "uppercase", fontWeight: 600, marginBottom: 4 };
const inputBase: React.CSSProperties = { width: "100%", minHeight: 44, padding: "10px 12px", borderRadius: 12, fontSize: 16, color: "#2E1F24", outline: "none" };
export const invChip = (th: Th, on: boolean): React.CSSProperties => ({
  minHeight: 36, padding: "0 14px", borderRadius: 999, cursor: "pointer", fontSize: 13, fontWeight: 600,
  border: on ? `1.5px solid ${th.btn}` : `1px solid ${th.border}`, background: on ? th.btn : th.field, color: on ? th.btnInk : "#2E1F24",
});

/** Splits "Aisyah & Ali" into the two short names the artifact shows. */
export function coupleNames(invite: Pick<RsvpInvite, "host" | "bride" | "groom">, style: InvStyle | null) {
  const [a, b] = (invite.host ?? "").split(/\s*&\s*/);
  return { bride: style?.brideShort || a || shortName(invite.bride) || "Pengantin", groom: style?.groomShort || b || shortName(invite.groom) || "Pasangan" };
}

function useCountdown(iso: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (!iso) return { d: 0, h: 0, m: 0, s: 0 };
  const diff = Math.max(0, parse(iso).getTime() - now);
  return { d: Math.floor(diff / 864e5), h: Math.floor(diff / 36e5) % 24, m: Math.floor(diff / 6e4) % 60, s: Math.floor(diff / 1e3) % 60 };
}

export function InvitationView({ invite, code, token, design, style, onClose, demo }: {
  invite: RsvpInvite; code: string; token: string | null; design?: string; style?: InvStyle | null; onClose?: () => void; demo?: boolean;
}) {
  const [en, setEn] = useState(false);
  const [story, setStory] = useState(false);
  const L = (ms: string, e: string) => (en ? e : ms);
  const st = (style ?? (invite.style as InvStyle | null)) || {};
  const th = invTheme(design ?? st.design ?? invite.theme) as Th;
  const { bride, groom } = coupleNames(invite, st);
  const t = useCountdown(invite.date);
  const slots = String(st.slots || "").split(",").map((x) => x.trim()).filter(Boolean);
  const items = (invite.schedule ?? []).filter((s) => s.label);
  const maps = mapsLink(invite.venue, invite.map_url);
  const waze = wazeLink(invite.venue);
  const gcal = invite.date ? googleCalendarLink({ title: `Walimatul Urus ${bride} & ${groom}`, date: invite.date, venue: invite.venue }) : null;

  const sect: React.CSSProperties = { padding: "26px 24px", borderTop: `1px solid ${th.line}` };
  const h: React.CSSProperties = { fontSize: 11, letterSpacing: 2.5, textTransform: "uppercase", color: th.label, fontWeight: 600, marginBottom: 12 };
  const btn = (primary: boolean): React.CSSProperties => ({ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 44, borderRadius: 12, textDecoration: "none", fontSize: 14, fontWeight: 600, background: primary ? th.btn : "transparent", color: primary ? th.btnInk : th.accent, border: primary ? "0" : `1px solid ${th.border}`, cursor: "pointer" });

  return (
    <div className={invFontClass(st.nameFont)} style={{ position: onClose ? "fixed" : "relative", inset: onClose ? 0 : undefined, zIndex: onClose ? 400 : undefined, minHeight: "100dvh", overflowY: onClose ? "auto" : undefined, background: th.page, backgroundColor: th.pageColor, animation: "invIn .35s ease", ...invFontStyle(st.nameFont, st.bodyFont) }}>
      <link rel="stylesheet" href={INV_FONTS_HREF} />
      <style>{`@keyframes invIn { from { opacity: 0; } } @media (prefers-reduced-motion: reduce) { * { animation: none !important; } } .inv-root .serif{font-family:var(--serif)} .inv-script .serif{font-style:normal !important;font-weight:400 !important;letter-spacing:0 !important;text-transform:none !important}`}</style>
      <div className="inv-root" style={{ fontFamily: "var(--sans)" }}>
        <div style={{ position: "sticky", top: 0, zIndex: 2, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 14px", pointerEvents: "none" }}>
          <div style={{ pointerEvents: "auto" }}>
            {onClose && (
              <button onClick={onClose} className="tap" style={{ minHeight: 38, padding: "0 14px", borderRadius: 999, border: 0, cursor: "pointer", background: "rgba(46,31,36,0.82)", color: "#FDF5F2", fontSize: 13, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6 }}>
                ‹ {L("Kembali ke app", "Back to app")}
              </button>
            )}
          </div>
          <div style={{ pointerEvents: "auto", display: "flex", background: "rgba(46,31,36,0.82)", borderRadius: 999, padding: 3 }}>
            {(["ms", "en"] as const).map((k) => (
              <button key={k} onClick={() => setEn(k === "en")} aria-pressed={en === (k === "en")} style={{ minHeight: 30, padding: "0 10px", borderRadius: 999, border: 0, cursor: "pointer", fontSize: 11.5, fontWeight: 700, background: en === (k === "en") ? "#FDF5F2" : "transparent", color: en === (k === "en") ? "#2E1F24" : "#FDF5F2" }}>{k === "ms" ? "BM" : "EN"}</button>
            ))}
          </div>
        </div>

        <div style={{ maxWidth: 480, margin: "0 auto", padding: "4px 14px 40px" }}>
          <div style={{ background: th.card, color: th.ink, borderRadius: th.motif === "minimal" ? 6 : 26, overflow: "hidden", boxShadow: "0 24px 60px rgba(46,26,36,0.22)", border: `1px solid ${th.border}`, textAlign: "center" }}>
            {/* Cover */}
            <div style={{ position: "relative", padding: "44px 26px 38px", background: th.cover, backgroundColor: th.coverColor }}>
              <InvMotif th={th} compact={false} />
              <div style={{ height: th.motif === "minimal" ? 18 : th.motif === "envelope" ? 80 : th.motif === "watercolor" ? 56 : 40 }} />
              {invite.cover_url && /^https?:\/\//i.test(invite.cover_url) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={invite.cover_url} alt="" style={{ position: "relative", width: 132, height: 168, objectFit: "cover", borderRadius: th.motif === "minimal" ? 4 : "66px 66px 14px 14px", border: `3px solid ${th.card}`, boxShadow: "0 10px 26px rgba(46,26,36,0.18)", margin: "0 auto 16px", display: "block" }} />
              )}
              <InvOrn th={th} />
              <div style={{ ...h, marginTop: 14, marginBottom: 0, position: "relative" }}>{invite.title || "Walimatul Urus"}</div>
              <div className="serif" style={{ ...invNameStyle(th, 46), marginTop: 18, position: "relative" }}>{bride}</div>
              <div className="serif" style={{ fontSize: 26, color: th.soft, margin: "6px 0", position: "relative" }}>&amp;</div>
              <div className="serif" style={{ ...invNameStyle(th, 46), position: "relative" }}>{groom}</div>
              {invite.date && <div style={{ marginTop: 22, fontSize: 14, color: th.ink, fontWeight: 500, position: "relative" }}>{fmtHari(invite.date, en)} · {fmtTarikhLong(invite.date, en)}</div>}
              <div style={{ marginTop: 18, position: "relative" }}><InvOrn th={th} /></div>
            </div>

            {/* Greeting */}
            <div style={sect}>
              <div style={{ fontSize: 13, color: th.muted }}>{L("Dengan segala hormatnya, kami", "With the greatest respect, we")}</div>
              {invite.parents && <div className="serif" style={{ fontSize: 18, color: th.ink, margin: "8px 0", lineHeight: 1.35, whiteSpace: "pre-line" }}>{invite.parents}</div>}
              <div style={{ fontSize: 13, color: th.muted, lineHeight: 1.6, whiteSpace: "pre-line" }}>
                {invite.greeting || L("menjemput Dato' / Datin / Tuan / Puan / Encik / Cik ke majlis perkahwinan puteri kesayangan kami", "invite Dato' / Datin / Sir / Madam to the wedding of our beloved daughter")}
              </div>
              <div className="serif" style={{ fontSize: 20, fontStyle: th.names === "caps" ? "normal" : "italic", color: th.accent, marginTop: 14 }}>{invite.bride || bride}</div>
              <div style={{ fontSize: 12, color: th.label, margin: "4px 0" }}>{L("dengan pasangannya", "with her partner")}</div>
              <div className="serif" style={{ fontSize: 20, fontStyle: th.names === "caps" ? "normal" : "italic", color: th.accent }}>{invite.groom || groom}</div>
            </div>

            {/* Date & place */}
            <div style={sect}>
              <div style={h}>{L("Tarikh & tempat", "Date & venue")}</div>
              {invite.date && <div className="serif" style={{ fontSize: 22, color: th.ink }}>{fmtHari(invite.date, en)}, {fmtTarikhLong(invite.date, en)}</div>}
              {invite.time && <div style={{ fontSize: 14, color: th.ink, marginTop: 4 }}>{invite.time}</div>}
              {invite.venue && (
                <div style={{ fontSize: 14, color: th.muted, marginTop: 10, display: "flex", justifyContent: "center", gap: 6, whiteSpace: "pre-line" }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={th.accent} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ flexShrink: 0, marginTop: 2 }}><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>
                  {invite.venue}
                </div>
              )}
              {(maps || waze) && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 16 }}>
                  {maps && <a href={maps} target="_blank" rel="noopener noreferrer" style={btn(false)}>Google Maps</a>}
                  {waze && <a href={waze} target="_blank" rel="noopener noreferrer" style={btn(false)}>Waze</a>}
                </div>
              )}
              {gcal && <a href={gcal} target="_blank" rel="noopener noreferrer" style={{ ...btn(false), marginTop: 8 }}>{L("Simpan dalam kalendar", "Save to calendar")}</a>}
            </div>

            {/* Countdown */}
            {invite.date && (
              <div style={{ ...sect, background: th.band, color: th.bandInk, borderTop: 0 }}>
                <div style={{ ...h, color: th.bandInk, opacity: 0.8 }}>{L("Menghitung hari", "Counting down")}</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 8 }}>
                  {([[L("Hari", "Days"), t.d], [L("Jam", "Hrs"), t.h], ["Min", t.m], [L("Saat", "Sec"), t.s]] as const).map(([l, v]) => (
                    <div key={l} style={{ border: `1px solid ${th.bandLine}`, borderRadius: th.motif === "minimal" ? 2 : 12, padding: "10px 4px" }}>
                      <div className="serif" style={{ fontSize: 26, fontVariantNumeric: "tabular-nums", lineHeight: 1 }} suppressHydrationWarning>{String(v).padStart(2, "0")}</div>
                      <div style={{ fontSize: 10, letterSpacing: 1.2, textTransform: "uppercase", opacity: 0.8, marginTop: 4 }}>{l}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Programme */}
            {items.length > 0 && (
              <div style={sect}>
                <div style={h}>{L("Atur cara majlis", "Programme")}</div>
                <div style={{ textAlign: "left", display: "flex", flexDirection: "column" }}>
                  {items.map((s, i) => (
                    <div key={i} style={{ display: "grid", gridTemplateColumns: "84px 1fr", gap: 12, padding: "10px 0", borderBottom: i < items.length - 1 ? `1px dashed ${th.line}` : "none" }}>
                      <div className="serif" style={{ fontSize: 15, color: th.accent, whiteSpace: "nowrap", textAlign: "right" }}>{s.time}</div>
                      <div style={{ fontSize: 14, color: th.ink }}>{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Contacts */}
            {(invite.contacts ?? []).length > 0 && (
              <div style={sect}>
                <div style={h}>{L("Hubungi", "Contact")}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {(invite.contacts ?? []).map((c, i) => {
                    const n = c.phone.replace(/\D/g, "");
                    const wa = n.startsWith("60") ? n : n.startsWith("0") ? "6" + n : n;
                    return (
                      <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, textAlign: "left", background: th.rsvpBg, borderRadius: 12, padding: "10px 12px" }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 14, fontWeight: 600, color: th.ink }}>{c.name}</div>
                          {c.role && <div style={{ fontSize: 12, color: th.muted }}>{c.role}</div>}
                        </div>
                        <a href={`tel:${c.phone}`} style={{ ...btn(false), minHeight: 36, padding: "0 12px", fontSize: 12.5 }}>{L("Telefon", "Call")}</a>
                        <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" style={{ ...btn(true), minHeight: 36, padding: "0 12px", fontSize: 12.5 }}>WhatsApp</a>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* RSVP */}
            <div style={{ ...sect, background: th.rsvpBg }}>
              <div style={h}>RSVP</div>
              <RsvpBlock invite={invite} code={code} token={token} th={th} en={en} slots={slots} demo={demo} />
            </div>

            {/* Wishes */}
            {(invite.wishes ?? []).length > 0 && (
              <div style={sect}>
                <div style={h}>{L("Ucapan tetamu", "Guest wishes")}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10, textAlign: "left" }}>
                  {(invite.wishes ?? []).slice(0, 12).map((w, i) => (
                    <div key={i} style={{ borderLeft: `2px solid ${th.soft}`, padding: "2px 0 2px 12px" }}>
                      <div className="serif" style={{ fontSize: 15, fontStyle: "italic", color: th.ink, lineHeight: 1.45 }}>“{w.message}”</div>
                      <div style={{ fontSize: 12, color: th.muted, marginTop: 3 }}>— {w.name}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Instagram Story */}
            <div style={sect}>
              <div style={h}>{L("Kongsi kegembiraan", "Share the joy")}</div>
              <div style={{ fontSize: 13, color: th.muted, marginBottom: 12, lineHeight: 1.5 }}>{L("Buat Story Instagram dengan nama pengantin, ayat Al-Quran dan ucapan anda.", "Make an Instagram Story with the couple's names, a Quran verse and your wishes.")}</div>
              <button onClick={() => setStory(true)} style={{ ...btn(true), width: "100%" }}><IgIcon size={16} /> {L("Buat Story Instagram", "Make an Instagram Story")}</button>
            </div>

            <div style={{ padding: "18px 24px 22px", fontSize: 11, color: th.muted, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <LogoMark size={34} color={th.accent} dot={th.soft} />
              <div>{L("Kad jemputan digital oleh", "Digital invitation by")} <span style={{ color: th.accent, fontWeight: 600 }}>the.syinfinity</span></div>
            </div>
          </div>
        </div>
      </div>
      {story && <StoryMaker bride={bride} groom={groom} title={invite.title} date={invite.date} theme={th} link={rsvpUrl(code)} en={en} onClose={() => setStory(false)} />}
    </div>
  );
}

function RsvpBlock({ invite, code, token, th, en, slots, demo }: { invite: RsvpInvite; code: string; token: string | null; th: Th; en: boolean; slots: string[]; demo?: boolean }) {
  const L = (ms: string, e: string) => (en ? e : ms);
  const guest = invite.guest;
  const [f, setF] = useState({ nama: "", phone: "", hadir: guest?.status === "tidak" ? "tidak" : "hadir", dewasa: Math.max(1, guest?.pax ?? 2), kanak: 0, slot: "", ucapan: guest?.message ?? "" });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const lbl = { ...lblBase, color: th.label };
  const field: React.CSSProperties = { ...inputBase, background: th.field, border: `1px solid ${th.border}` };
  const step: React.CSSProperties = { width: 36, height: 36, borderRadius: 10, border: `1px solid ${th.border}`, background: th.rsvpBg, color: th.accent, fontSize: 18, cursor: "pointer" };

  if (invite.closed) return <div style={{ fontSize: 13, color: th.muted }}>{L("RSVP telah ditutup. Sila hubungi tuan rumah jika ada perubahan.", "RSVP is closed. Please contact the hosts if anything changes.")}</div>;
  if (done) {
    return (
      <div role="status">
        <div className="serif" style={{ fontSize: 24, fontStyle: "italic", color: th.accent }}>{L("Terima kasih!", "Thank you!")}</div>
        <div style={{ fontSize: 13, color: th.muted, marginTop: 6 }}>{f.hadir === "hadir" ? L(`Kehadiran ${f.dewasa + f.kanak} orang telah direkodkan.`, `${f.dewasa + f.kanak} attending, recorded.`) : L("Doa dan ucapan anda amat dihargai.", "Your wishes are much appreciated.")}</div>
        <button onClick={() => setDone(false)} style={{ marginTop: 12, minHeight: 38, padding: "0 14px", borderRadius: 12, border: `1px solid ${th.border}`, background: "transparent", color: th.accent, fontWeight: 600, cursor: "pointer" }}>{L("Tukar jawapan", "Change answer")}</button>
      </div>
    );
  }

  const submit = async () => {
    setErr(null);
    if (demo) return setErr(L("Ini pratonton. RSVP tidak dihantar.", "This is a preview. RSVP not sent."));
    if (!guest) {
      if (f.nama.trim().length < 2) return setErr(L("Sila masukkan nama penuh.", "Please enter your full name."));
      if (f.phone.replace(/\D/g, "").length < 9) return setErr(L("Sila masukkan nombor telefon yang sah.", "Please enter a valid phone number."));
    }
    setBusy(true);
    try {
      const msg = [f.ucapan.trim(), f.hadir === "hadir" && f.slot ? `(${L("Slot", "Slot")}: ${f.slot})` : ""].filter(Boolean).join(" ") || null;
      const { error } = await createClient().rpc("submit_rsvp", {
        p_code: code, p_token: token, p_name: guest ? guest.name : f.nama.trim(), p_phone: guest ? null : f.phone.trim(),
        p_pax: f.hadir === "hadir" ? f.dewasa + f.kanak : 1, p_status: f.hadir, p_message: msg,
      });
      if (error) throw new Error(error.message);
      setDone(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : L("Tidak berjaya dihantar. Cuba lagi.", "Could not send. Try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div style={{ fontSize: 13, color: th.muted, marginBottom: 4 }}>{guest ? L(`Assalamualaikum ${guest.name}, sila maklumkan kehadiran anda.`, `Hi ${guest.name}, please let us know if you can come.`) : L("Sila maklumkan kehadiran anda.", "Please let us know if you can come.")}</div>
      {invite.deadline && <div style={{ fontSize: 13, color: th.accent, fontWeight: 600, marginBottom: 14 }}>{L("Sebelum", "Before")} {fmtTarikhLong(invite.deadline, en)}</div>}
      <div style={{ textAlign: "left", display: "flex", flexDirection: "column", gap: 12 }}>
        {!guest && (
          <>
            <label><div style={lbl}>{L("Nama", "Name")}</div><input value={f.nama} onChange={(e) => set("nama", e.target.value)} placeholder={L("Nama penuh", "Full name")} style={field} /></label>
            <label><div style={lbl}>{L("No. telefon", "Phone no.")}</div><input value={f.phone} onChange={(e) => set("phone", e.target.value)} type="tel" inputMode="tel" placeholder="012-345 6789" style={field} /></label>
          </>
        )}
        <div role="radiogroup" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {([["hadir", L("Hadir", "Attending")], ["tidak", L("Tidak dapat hadir", "Can't attend")]] as const).map(([k, l]) => (
            <button key={k} role="radio" aria-checked={f.hadir === k} onClick={() => set("hadir", k)} className="tap"
              style={{ minHeight: 44, borderRadius: 12, cursor: "pointer", fontSize: 14, fontWeight: 600, border: f.hadir === k ? `1.5px solid ${th.btn}` : `1px solid ${th.border}`, background: f.hadir === k ? th.btn : th.field, color: f.hadir === k ? th.btnInk : "#2E1F24" }}>{l}</button>
          ))}
        </div>
        {f.hadir === "hadir" && (
          <>
            {([["dewasa", L("Dewasa", "Adults"), 1], ["kanak", L("Kanak-kanak", "Children"), 0]] as const).map(([k, l, min]) => (
              <div key={k} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: th.field, borderRadius: 12, padding: "6px 6px 6px 14px", border: `1px solid ${th.border}` }}>
                <span style={{ fontSize: 14, color: "#2E1F24" }}>{l}</span>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <button aria-label="-" onClick={() => set(k, Math.max(min, f[k] - 1))} style={step}>−</button>
                  <span className="serif" style={{ minWidth: 30, textAlign: "center", fontSize: 18, color: "#2E1F24" }}>{f[k]}</span>
                  <button aria-label="+" onClick={() => set(k, Math.min(20, f[k] + 1))} style={step}>+</button>
                </div>
              </div>
            ))}
            {slots.length > 0 && (
              <div>
                <div style={lbl}>{L("Slot masa kehadiran", "Arrival time slot")}</div>
                <div role="radiogroup" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {slots.map((x) => <button key={x} role="radio" aria-checked={f.slot === x} onClick={() => set("slot", f.slot === x ? "" : x)} className="tap" style={invChip(th, f.slot === x)}>{x}</button>)}
                </div>
                <div style={{ fontSize: 11.5, color: th.muted, marginTop: 6 }}>{L("Membantu tuan rumah elak tetamu datang serentak.", "Helps the hosts avoid everyone arriving at once.")}</div>
              </div>
            )}
          </>
        )}
        <label>
          <div style={lbl}>{L("Ucapan untuk pengantin (pilihan)", "Wishes for the couple (optional)")}</div>
          <textarea value={f.ucapan} onChange={(e) => set("ucapan", e.target.value)} rows={3} placeholder={L("Selamat pengantin baru!", "Congratulations!")} style={{ ...field, resize: "vertical" }} />
        </label>
        {err && <div role="alert" style={{ fontSize: 13, color: "#A8566C" }}>{err}</div>}
        <button onClick={submit} disabled={busy} style={{ ...btn(th, true), minHeight: 48, opacity: busy ? 0.7 : 1 }}>{busy ? L("Menghantar...", "Sending...") : L("Hantar RSVP", "Send RSVP")}</button>
      </div>
    </>
  );
}

const btn = (th: Th, primary: boolean): React.CSSProperties => ({ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 44, borderRadius: 12, textDecoration: "none", fontSize: 14, fontWeight: 600, background: primary ? th.btn : "transparent", color: primary ? th.btnInk : th.accent, border: primary ? "0" : `1px solid ${th.border}`, cursor: "pointer", width: "100%" });
