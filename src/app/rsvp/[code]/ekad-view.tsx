"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { RsvpInvite, EkadScheduleItem, EkadContact } from "@/lib/supabase/queries/rsvp";
import { getTheme, DEFAULT_GREETING, type EkadTheme } from "@/lib/ekad/themes";
import { mapsLink, wazeLink, googleCalendarLink, icsFile } from "@/lib/ekad/links";
import { ekadFontVars } from "@/lib/ekad/fonts";
import {
  fontCss,
  label as labelOf,
  sectionOrder,
  SECTION_LABELS,
  type EkadStyle,
  type LabelKey,
  type Look,
  type SectionKey,
} from "@/lib/ekad/style";
import { RsvpForm } from "./rsvp-form";
import { formatDateMY } from "./format";

const isHttp = (u: string | null | undefined): u is string => !!u && /^https?:\/\//i.test(u);

/** Card fields the studio can change by typing on the card. */
export type FieldKey = "title" | "host" | "groom" | "bride" | "parents" | "greeting" | "date" | "time" | "venue" | "map_url" | "note";

/** Present only in the studio: turns the card into an editor. */
export type EkadEditor = {
  setField: (k: FieldKey, v: string) => void;
  setLabel: (k: LabelKey, v: string) => void;
  setSchedule: (items: EkadScheduleItem[]) => void;
  setContacts: (items: EkadContact[]) => void;
  moveSection: (k: SectionKey, dir: -1 | 1) => void;
  toggleSection: (k: SectionKey) => void;
  selected: string | null;
  select: (lookKey: string | null) => void;
};

type Ctx = { T: EkadTheme; style: EkadStyle; ed?: EkadEditor; heading: React.CSSProperties };

export function EkadView({
  code,
  token,
  invite,
  editor,
  preview,
}: {
  code: string;
  token: string | null;
  invite: RsvpInvite;
  editor?: EkadEditor;
  /** Studio preview: real look, but RSVP doesn't submit. */
  preview?: boolean;
}) {
  const T = getTheme(invite.theme);
  const style: EkadStyle = invite.style ?? {};
  const ed = editor;
  const editing = !!ed;
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(editing);
  const [wishes, setWishes] = useState(invite.wishes ?? []);
  const L = (k: LabelKey) => labelOf(style, k);
  const heading: React.CSSProperties = { fontFamily: fontCss(style.font), ...(style.font === "skrip" ? { fontStyle: "normal" } : {}) };
  const ctx: Ctx = { T, style, ed, heading };

  const title = invite.title || "Walimatul Urus";
  const host = invite.host || "Majlis Perkahwinan";
  const dateLabel = invite.date ? formatDateMY(invite.date) : null;
  const schedule = invite.schedule ?? [];
  const contacts = invite.contacts ?? [];
  const shownSchedule = editing ? schedule : schedule.filter((s) => s.label?.trim());
  const shownContacts = editing ? contacts : contacts.filter((c) => c.name?.trim() && c.phone?.trim());
  const maps = mapsLink(invite.venue, invite.map_url);
  const waze = wazeLink(invite.venue);
  const cover = isHttp(invite.cover_url) ? invite.cover_url : null;
  const hasNames = !!(invite.groom?.trim() || invite.bride?.trim());
  const shownWishes = editing && wishes.length === 0
    ? [{ name: "Contoh tetamu", message: "Selamat pengantin baru! Semoga berbahagia hingga ke jannah." }]
    : wishes;

  // Lock scroll while the cover is up.
  useEffect(() => {
    if (editing) return;
    document.body.style.overflow = open ? "" : "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [open, editing]);

  const onSubmitted = ({ name, message }: { name: string; message: string | null }) => {
    if (!message) return;
    setWishes((w) => [{ name, message }, ...w.filter((x) => x.name !== name)]);
  };

  const field = (k: FieldKey) => (v: string) => ed?.setField(k, v);
  const lbl = (k: LabelKey) => (v: string) => ed?.setLabel(k, v);

  // Which sections render (the editor shows empty and hidden ones so they can be filled or brought back).
  const hidden = new Set(style.hidden ?? []);
  const hasContent: Record<SectionKey, boolean> = {
    invitation: true,
    details: true,
    countdown: !!invite.date,
    schedule: shownSchedule.length > 0,
    note: !!invite.note?.trim(),
    rsvp: true,
    wishes: shownWishes.length > 0,
    contacts: shownContacts.length > 0,
  };
  const order = sectionOrder(style).filter((k) => editing || (!hidden.has(k) && hasContent[k]));

  const sections: Record<SectionKey, React.ReactNode> = {
    invitation: (
      <section className="px-6 text-center">
        <Txt c={ctx} look="bismillah" value={L("bismillah")} onCommit={lbl("bismillah")} base={26} className="leading-none" color={T.primary} lang="ar" dir="rtl" />
        <Txt c={ctx} look="salam" value={L("salam")} onCommit={lbl("salam")} base={14} className="mt-4" color={T.muted} />
        <Txt c={ctx} look="parents" value={invite.parents ?? ""} onCommit={field("parents")} placeholder="Nama ibu bapa (satu baris setiap keluarga)" multiline hideEmpty base={19} className="mt-6 font-semibold leading-snug" color={T.ink} isHeading />
        <Txt c={ctx} look="greeting" value={editing ? invite.greeting ?? "" : invite.greeting || DEFAULT_GREETING} onCommit={field("greeting")} placeholder={DEFAULT_GREETING} multiline base={14} className="mt-5 leading-relaxed" color={T.muted} />
        {hasNames || editing ? (
          <div className="mt-6">
            <Txt c={ctx} look="names" value={invite.groom ?? ""} onCommit={field("groom")} placeholder="Nama penuh pengantin lelaki" base={28} className="italic leading-tight" color={T.primary} isHeading />
            <Txt c={ctx} look="and" value={L("and")} onCommit={lbl("and")} base={22} className="my-1 italic" color={T.accent} isHeading />
            <Txt c={ctx} look="names" value={invite.bride ?? ""} onCommit={field("bride")} placeholder="Nama penuh pengantin perempuan" base={28} className="italic leading-tight" color={T.primary} isHeading />
          </div>
        ) : (
          <Txt c={ctx} look="names" value={host} base={30} className="mt-6 italic leading-tight" color={T.primary} isHeading />
        )}
      </section>
    ),
    details: (
      <section id="majlis" className="scroll-mt-4 px-6 text-center">
        <SectionTitle c={ctx} k="detailsTitle" />
        {editing ? (
          <DatePick T={T} value={invite.date} onChange={field("date")} />
        ) : (
          dateLabel && <p className="mt-4 text-[17px] font-semibold" style={{ color: T.ink }}>{dateLabel}</p>
        )}
        <Txt c={ctx} look="time" value={invite.time ?? ""} onCommit={field("time")} placeholder="Masa, cth. 11 pagi – 4 petang" hideEmpty base={14} className="mt-1" color={T.muted} />
        {invite.date && <CalendarButtons T={T} code={code} title={`${title} · ${host}`} date={invite.date} venue={invite.venue} inert={editing} />}

        {(invite.venue || editing) && (
          <div id="lokasi" className="scroll-mt-4 mt-7">
            <Txt c={ctx} look="locationLabel" value={L("locationLabel")} onCommit={lbl("locationLabel")} base={11} className="font-semibold uppercase tracking-[0.18em]" color={T.accent} />
            <Txt c={ctx} look="venue" value={invite.venue ?? ""} onCommit={field("venue")} placeholder="Nama dewan dan alamat" multiline base={15} className="mt-2" color={T.ink} />
            {editing && (
              <input
                className="mt-3 w-full rounded-lg px-3 py-2 text-[13px]"
                style={{ background: T.field, color: T.ink, border: `1px dashed ${T.accent}` }}
                placeholder="Pautan Google Maps (pilihan)"
                inputMode="url"
                defaultValue={invite.map_url ?? ""}
                onBlur={(e) => ed!.setField("map_url", e.target.value)}
              />
            )}
            <div className={`mt-4 grid grid-cols-2 gap-2 ${editing ? "pointer-events-none opacity-70" : ""}`}>
              {maps && <OutlineLink T={T} href={maps}>Google Maps</OutlineLink>}
              {waze && <OutlineLink T={T} href={waze}>Waze</OutlineLink>}
            </div>
          </div>
        )}
      </section>
    ),
    countdown: invite.date ? (
      <Countdown c={ctx} date={invite.date} />
    ) : (
      <p className="px-6 text-center text-[13px]" style={{ color: T.muted }}>Kiraan detik muncul bila tarikh majlis diisi.</p>
    ),
    schedule: (
      <section className="px-6">
        <SectionTitle c={ctx} k="scheduleTitle" />
        <ol className="mt-5 flex flex-col">
          {shownSchedule.map((s, i) => {
            const set = (p: Partial<EkadScheduleItem>) => ed?.setSchedule(schedule.map((x, j) => (j === i ? { ...x, ...p } : x)));
            return (
              <li key={i} className="grid grid-cols-[88px_1fr_auto] items-start gap-3 py-2.5" style={{ borderTop: i ? `1px solid ${T.line}` : 0 }}>
                <Txt c={ctx} look="schTime" value={s.time} onCommit={(v) => set({ time: v })} placeholder="Masa" base={13} className="font-semibold tabular-nums" color={T.primary} align="left" />
                <Txt c={ctx} look="schLabel" value={s.label} onCommit={(v) => set({ label: v })} placeholder="Acara" base={14} color={T.ink} align="left" />
                {editing ? <RemoveBtn T={T} onClick={() => ed!.setSchedule(schedule.filter((_, j) => j !== i))} /> : <span />}
              </li>
            );
          })}
        </ol>
        {editing && <AddBtn T={T} onClick={() => ed!.setSchedule([...schedule, { time: "", label: "" }])}>Tambah acara</AddBtn>}
      </section>
    ),
    note: (
      <section className="px-6 text-center">
        <Txt c={ctx} look="note" value={invite.note ?? ""} onCommit={field("note")} placeholder="Nota untuk tetamu, cth. kod pakaian" multiline base={14} className="leading-relaxed" color={T.muted} />
      </section>
    ),
    rsvp: (
      <section id="rsvp" className="scroll-mt-4 px-6">
        {invite.guest ? (
          <h3 className="italic text-center text-[26px] leading-tight" style={{ color: T.primary, ...heading }}>{`Salam, ${invite.guest.name}`}</h3>
        ) : (
          <SectionTitle c={ctx} k="rsvpTitle" />
        )}
        <div className={`mt-4 ${editing ? "pointer-events-none opacity-80" : ""}`}>
          <RsvpForm code={code} token={token} invite={invite} theme={T} onSubmitted={onSubmitted} demo={editing || preview} />
        </div>
      </section>
    ),
    wishes: (
      <section className="px-6">
        <SectionTitle c={ctx} k="wishesTitle" />
        <ul className="mt-4 flex max-h-96 flex-col gap-2.5 overflow-y-auto pr-1">
          {shownWishes.map((w, i) => (
            <li key={`${w.name}-${i}`} className="rounded-xl px-4 py-3" style={{ background: T.line }}>
              <p className="text-[14px] leading-relaxed" style={{ color: T.ink }}>{w.message}</p>
              <p className="mt-1.5 text-[12px] font-semibold" style={{ color: T.muted }}>— {w.name}</p>
            </li>
          ))}
        </ul>
        {editing && wishes.length === 0 && (
          <p className="mt-2 text-center text-[11.5px]" style={{ color: T.muted }}>Contoh sahaja. Ucapan sebenar muncul bila tetamu RSVP.</p>
        )}
      </section>
    ),
    contacts: (
      <section id="hubungi" className="scroll-mt-4 px-6">
        <SectionTitle c={ctx} k="contactsTitle" />
        <ul className="mt-4 flex flex-col gap-2">
          {shownContacts.map((ct, i) => {
            const set = (p: Partial<EkadContact>) => ed?.setContacts(contacts.map((x, j) => (j === i ? { ...x, ...p } : x)));
            return (
              <li key={i} className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ border: `1px solid ${T.line}` }}>
                <div className="min-w-0 flex-1">
                  <Txt c={ctx} look="ctName" value={ct.name} onCommit={(v) => set({ name: v })} placeholder="Nama wakil" base={14} className="font-semibold" color={T.ink} align="left" truncate />
                  <Txt c={ctx} look="ctRole" value={ct.role} onCommit={(v) => set({ role: v })} placeholder="Hubungan" hideEmpty base={12} color={T.muted} align="left" truncate />
                  {editing && (
                    <Txt c={ctx} look="ctPhone" value={ct.phone} onCommit={(v) => set({ phone: v })} placeholder="No. telefon" base={12} color={T.muted} align="left" />
                  )}
                </div>
                {editing ? (
                  <RemoveBtn T={T} onClick={() => ed!.setContacts(contacts.filter((_, j) => j !== i))} />
                ) : (
                  <>
                    <IconLink T={T} href={`tel:${ct.phone.replace(/[^\d+]/g, "")}`} label={`Telefon ${ct.name}`}>
                      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z" />
                    </IconLink>
                    <IconLink T={T} href={`https://wa.me/${toWa(ct.phone)}`} label={`WhatsApp ${ct.name}`} external>
                      <path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.3L3 21z" />
                    </IconLink>
                  </>
                )}
              </li>
            );
          })}
        </ul>
        {editing && <AddBtn T={T} onClick={() => ed!.setContacts([...contacts, { name: "", role: "", phone: "" }])}>Tambah wakil</AddBtn>}
      </section>
    ),
  };

  const nav = [
    hasContent.contacts && !hidden.has("contacts") ? { href: "#hubungi", label: L("contactsTitle"), icon: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z" /> } : null,
    invite.venue && !hidden.has("details") ? { href: "#lokasi", label: L("locationLabel"), icon: <><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></> } : null,
    invite.date && !hidden.has("details") ? { href: "#majlis", label: "Tarikh", icon: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18" /></> } : null,
    !hidden.has("rsvp") ? { href: "#rsvp", label: "RSVP", icon: <path d="M5 12l5 5L20 7" /> } : null,
  ].filter(Boolean) as { href: string; label: string; icon: React.ReactNode }[];

  return (
    <div className={`min-h-dvh ${ekadFontVars}`} style={{ background: T.bg, color: T.ink }}>
      {/* ── Cover gate ─────────────────────────────────────── */}
      <AnimatePresence>
        {!open && (
          <motion.div
            key="cover"
            className="fixed inset-0 z-50 flex flex-col items-center justify-center px-8 text-center"
            style={{ background: T.hero, color: cover ? "#FFF8EC" : T.heroText }}
            exit={reduce ? { opacity: 0 } : { y: "-100%" }}
            transition={{ duration: reduce ? 0.2 : 0.7, ease: [0.65, 0, 0.35, 1] }}
          >
            {cover && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.55) 100%)" }} />
              </>
            )}
            <div className="relative flex flex-col items-center">
              <p className="text-[11px] uppercase tracking-[0.28em]" style={{ color: T.accent }}>{title}</p>
              <Flourish color={T.accent} className="my-5" />
              <h1 className="italic text-[44px] leading-[1.05] sm:text-[52px]" style={{ ...heading, ...lookCss(style.look?.host, 44) }}>{host}</h1>
              {dateLabel && <p className="mt-4 text-sm opacity-90">{dateLabel}</p>}
              {invite.guest && (
                <div className="mt-10">
                  <p className="text-[11px] uppercase tracking-[0.2em] opacity-75">{L("toLabel")}</p>
                  <p className="italic mt-1 text-2xl" style={heading}>{invite.guest.name}</p>
                </div>
              )}
              <button
                type="button"
                autoFocus
                onClick={() => setOpen(true)}
                className="mt-12 rounded-full px-7 py-3 text-sm font-semibold cursor-pointer"
                style={{ background: T.accent, color: "#1F1A12", border: 0, boxShadow: "0 8px 24px -8px rgba(0,0,0,0.4)" }}
              >
                {L("openButton")}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Card ───────────────────────────────────────────── */}
      <main className={`mx-auto w-full max-w-md px-3 pt-4 sm:pt-10 ${editing ? "pb-48" : "pb-28"}`}>
        <article className="overflow-hidden rounded-2xl" style={{ background: T.card, boxShadow: "0 1px 2px rgba(0,0,0,0.06), 0 16px 40px -16px rgba(0,0,0,0.3)" }}>
          {/* Hero */}
          <header className="relative text-center" style={{ background: T.hero, color: cover ? "#FFF8EC" : T.heroText }}>
            {cover && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cover} alt={`Gambar ${host}`} className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.1) 30%, rgba(0,0,0,0.6) 100%)" }} />
              </>
            )}
            <div className={`relative px-6 ${cover ? "pt-56 pb-8" : "pt-12 pb-10"}`}>
              <Txt c={ctx} look="title" value={editing ? invite.title ?? "" : title} onCommit={field("title")} placeholder="Walimatul Urus" base={11} className="uppercase tracking-[0.26em]" color={T.accent} />
              <Txt c={ctx} look="host" value={editing ? invite.host ?? "" : host} onCommit={field("host")} placeholder="Aisyah & Ali" base={38} className="mt-3 italic leading-tight" color="inherit" isHeading />
              {dateLabel && <p className="mt-2 text-sm opacity-90">{dateLabel}</p>}
            </div>
          </header>
          <div style={{ height: 3, background: `linear-gradient(90deg, transparent, ${T.accent}, transparent)` }} />

          <div className="pt-8">
            {order.map((k, i) => (
              <div key={k}>
                {i > 0 && <Divider T={T} />}
                {editing ? (
                  <SectionShell
                    T={T}
                    k={k}
                    hidden={hidden.has(k)}
                    first={i === 0}
                    last={i === order.length - 1}
                    onMove={(d) => ed!.moveSection(k, d)}
                    onToggle={() => ed!.toggleSection(k)}
                  >
                    {sections[k]}
                  </SectionShell>
                ) : (
                  sections[k]
                )}
              </div>
            ))}
          </div>

          <div className="h-10" />
        </article>

        <p className="mt-6 text-center text-[11px]" style={{ color: T.muted }}>
          E-Kad oleh <span className="font-semibold">the.syinfinity</span>
        </p>
      </main>

      {/* ── Sticky nav ─────────────────────────────────────── */}
      {open && !editing && nav.length > 0 && (
        <nav
          aria-label="Navigasi kad"
          className="fixed inset-x-0 bottom-0 z-40"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)", background: T.card, borderTop: `1px solid ${T.line}`, boxShadow: "0 -6px 20px -12px rgba(0,0,0,0.25)" }}
        >
          <div className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${nav.length}, 1fr)`, height: 58 }}>
            {nav.map((n) => (
              <a key={n.href} href={n.href} className="flex flex-col items-center justify-center gap-0.5 no-underline" style={{ color: T.primary }}>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{n.icon}</svg>
                <span className="max-w-full truncate px-1 text-[11px] font-semibold">{n.label}</span>
              </a>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}

// ── Editable text ──────────────────────────────────────────────

function lookCss(look: Look | undefined, base: number): React.CSSProperties {
  if (!look) return {};
  return {
    ...(look.size ? { fontSize: Math.round(base * look.size * 10) / 10 } : {}),
    ...(look.color ? { color: look.color } : {}),
    ...(look.align ? { textAlign: look.align } : {}),
  };
}

/**
 * One piece of text on the card. Plain text for guests; in the studio it becomes
 * typeable in place (commits on blur) and selecting it opens the style toolbar.
 */
function Txt({
  c,
  look,
  value,
  onCommit,
  placeholder,
  base,
  className = "",
  color,
  align,
  multiline,
  hideEmpty,
  isHeading,
  truncate,
  lang,
  dir,
}: {
  c: Ctx;
  look: string;
  value: string;
  onCommit?: (v: string) => void;
  placeholder?: string;
  base: number;
  className?: string;
  color: string;
  align?: "left";
  multiline?: boolean;
  hideEmpty?: boolean;
  isHeading?: boolean;
  truncate?: boolean;
  lang?: string;
  dir?: "rtl";
}) {
  const { ed, style, T } = c;
  const css: React.CSSProperties = {
    fontSize: base,
    color,
    ...(align ? { textAlign: align } : {}),
    ...(isHeading ? c.heading : {}),
    ...lookCss(style.look?.[look], base),
  };
  const cls = `${className} ${multiline ? "whitespace-pre-line" : ""} ${truncate && !ed ? "truncate" : ""}`;

  if (!ed || !onCommit) {
    if (!value.trim() && (hideEmpty || ed)) return null;
    return <p className={cls} style={css} lang={lang} dir={dir}>{value}</p>;
  }

  const selected = ed.selected === look;
  return (
    <p
      // Remount after each commit so React never fights the browser's edited DOM.
      key={value}
      className={`${cls} ekad-editable cursor-text rounded-md outline-none`}
      style={{
        ...css,
        boxShadow: selected ? `0 0 0 1.5px ${T.accent}` : `0 0 0 1px ${T.accent}33`,
        background: selected ? `${T.accent}14` : undefined,
        minHeight: "1.2em",
        padding: "1px 4px",
        margin: undefined,
      }}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck={false}
      data-ph={placeholder}
      lang={lang}
      dir={dir}
      role="textbox"
      aria-multiline={multiline || undefined}
      aria-label={placeholder ?? look}
      onFocus={() => ed.select(look)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !multiline) {
          e.preventDefault();
          (e.currentTarget as HTMLElement).blur();
        }
      }}
      onBlur={(e) => {
        const v = e.currentTarget.innerText.replace(/ /g, " ").replace(/\n{3,}/g, "\n\n").trim();
        if (v !== value.trim()) onCommit(v);
      }}
    >
      {value}
    </p>
  );
}

function SectionTitle({ c, k }: { c: Ctx; k: LabelKey }) {
  return (
    <Txt
      c={c}
      look={k}
      value={labelOf(c.style, k)}
      onCommit={(v) => c.ed?.setLabel(k, v)}
      base={26}
      className="italic text-center leading-tight"
      color={c.T.primary}
      isHeading
    />
  );
}

// ── Studio-only chrome ─────────────────────────────────────────

function SectionShell({
  T,
  k,
  hidden,
  first,
  last,
  onMove,
  onToggle,
  children,
}: {
  T: EkadTheme;
  k: SectionKey;
  hidden: boolean;
  first: boolean;
  last: boolean;
  onMove: (d: -1 | 1) => void;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  const btn = "flex h-7 w-7 items-center justify-center rounded-full cursor-pointer disabled:opacity-30";
  const s = { background: T.card, color: T.primary, border: `1px solid ${T.line}` };
  return (
    <div className="relative">
      <div className="mb-3 flex items-center justify-center gap-1.5 px-6">
        <span className="mr-auto text-[10.5px] font-semibold uppercase tracking-wider" style={{ color: T.muted }}>
          {SECTION_LABELS[k]}{hidden ? " · tersorok" : ""}
        </span>
        <button type="button" className={btn} style={s} disabled={first} onClick={() => onMove(-1)} aria-label={`Naikkan ${SECTION_LABELS[k]}`}>
          <Svg><path d="m18 15-6-6-6 6" /></Svg>
        </button>
        <button type="button" className={btn} style={s} disabled={last} onClick={() => onMove(1)} aria-label={`Turunkan ${SECTION_LABELS[k]}`}>
          <Svg><path d="m6 9 6 6 6-6" /></Svg>
        </button>
        <button type="button" className={btn} style={s} onClick={onToggle} aria-label={hidden ? `Papar ${SECTION_LABELS[k]}` : `Sorok ${SECTION_LABELS[k]}`}>
          {hidden ? (
            <Svg><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></Svg>
          ) : (
            <Svg><path d="M9.9 4.2A10 10 0 0 1 12 4c7 0 10 8 10 8a13 13 0 0 1-1.7 2.7M6.6 6.6A13.5 13.5 0 0 0 2 12s3 8 10 8a9.7 9.7 0 0 0 5.4-1.6M2 2l20 20" /></Svg>
          )}
        </button>
      </div>
      <div style={hidden ? { opacity: 0.35, filter: "grayscale(0.6)" } : undefined}>{children}</div>
    </div>
  );
}

function Svg({ children }: { children: React.ReactNode }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

function AddBtn({ T, onClick, children }: { T: EkadTheme; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-3 w-full rounded-xl py-2.5 text-[13px] font-semibold cursor-pointer"
      style={{ border: `1.5px dashed ${T.accent}`, color: T.primary, background: "transparent" }}
    >
      + {children}
    </button>
  );
}

function RemoveBtn({ T, onClick }: { T: EkadTheme; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Buang" className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full cursor-pointer" style={{ color: T.decline, border: `1px solid ${T.line}` }}>
      <Svg><path d="M18 6 6 18M6 6l12 12" /></Svg>
    </button>
  );
}

function DatePick({ T, value, onChange }: { T: EkadTheme; value: string | null; onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <label className="relative mt-4 block cursor-pointer">
      <span className="block rounded-md px-1 text-[17px] font-semibold" style={{ color: value ? T.ink : T.muted, boxShadow: `0 0 0 1px ${T.accent}33` }}>
        {value ? formatDateMY(value) : "Pilih tarikh majlis"}
      </span>
      <input
        ref={ref}
        type="date"
        aria-label="Tarikh majlis"
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        onClick={() => ref.current?.showPicker?.()}
      />
    </label>
  );
}

// ── Pieces ─────────────────────────────────────────────────────

function toWa(phone: string): string {
  const d = phone.replace(/\D/g, "");
  return d.startsWith("0") ? "6" + d : d;
}

function Divider({ T }: { T: EkadTheme }) {
  return (
    <div className="flex items-center justify-center gap-3 px-10 py-8" aria-hidden>
      <span className="h-px flex-1" style={{ background: T.line }} />
      <Flourish color={T.accent} />
      <span className="h-px flex-1" style={{ background: T.line }} />
    </div>
  );
}

function Flourish({ color, className }: { color: string; className?: string }) {
  return (
    <svg width="44" height="14" viewBox="0 0 44 14" fill="none" className={className} aria-hidden>
      <path d="M22 1 L28 7 L22 13 L16 7 Z" stroke={color} strokeWidth="1.1" />
      <path d="M22 4.5 L24.5 7 L22 9.5 L19.5 7 Z" fill={color} />
      <path d="M2 7h11M31 7h11" stroke={color} strokeWidth="1" strokeLinecap="round" />
      <circle cx="13.5" cy="7" r="1" fill={color} />
      <circle cx="30.5" cy="7" r="1" fill={color} />
    </svg>
  );
}

function OutlineLink({ T, href, children }: { T: EkadTheme; href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="rounded-xl py-2.5 text-center text-[13px] font-semibold no-underline"
      style={{ border: `1px solid ${T.primary}`, color: T.primary }}
    >
      {children}
    </a>
  );
}

function IconLink({ T, href, label, external, children }: { T: EkadTheme; href: string; label: string; external?: boolean; children: React.ReactNode }) {
  return (
    <a
      href={href}
      aria-label={label}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="flex flex-shrink-0 items-center justify-center rounded-full"
      style={{ width: 38, height: 38, background: T.primary, color: T.onPrimary }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
    </a>
  );
}

function CalendarButtons({ T, code, title, date, venue, inert }: { T: EkadTheme; code: string; title: string; date: string; venue: string | null; inert?: boolean }) {
  const google = googleCalendarLink({ title, date, venue });
  const downloadIcs = () => {
    const blob = new Blob([icsFile({ title, date, venue, uid: code })], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "majlis.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className={`mt-4 grid grid-cols-2 gap-2 ${inert ? "pointer-events-none opacity-70" : ""}`}>
      <OutlineLink T={T} href={google}>Google Calendar</OutlineLink>
      <button
        type="button"
        onClick={downloadIcs}
        className="rounded-xl py-2.5 text-[13px] font-semibold cursor-pointer"
        style={{ border: `1px solid ${T.primary}`, color: T.primary, background: "transparent" }}
      >
        Kalendar telefon
      </button>
    </div>
  );
}

/** Counts down to midnight Malaysia time (UTC+8) on the wedding date. */
function Countdown({ c, date }: { c: Ctx; date: string }) {
  const { T } = c;
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, []);

  const [y, m, d] = date.slice(0, 10).split("-").map(Number);
  const target = Date.UTC(y, m - 1, d) - 8 * 3600 * 1000;
  const diff = now === null ? null : Math.max(0, target - now);

  const parts = diff === null
    ? null
    : [
        { v: Math.floor(diff / 86400000), l: "Hari" },
        { v: Math.floor((diff % 86400000) / 3600000), l: "Jam" },
        { v: Math.floor((diff % 3600000) / 60000), l: "Minit" },
        { v: Math.floor((diff % 60000) / 1000), l: "Saat" },
      ];

  return (
    <section className="px-6 text-center" aria-label="Kiraan detik">
      {diff === 0 && !c.ed ? (
        <h3 className="italic text-center text-[26px] leading-tight" style={{ color: T.primary, ...c.heading }}>Hari yang dinanti</h3>
      ) : (
        <SectionTitle c={c} k="countdownTitle" />
      )}
      <div className="mt-5 grid grid-cols-4 gap-2">
        {(parts ?? [{ v: 0, l: "Hari" }, { v: 0, l: "Jam" }, { v: 0, l: "Minit" }, { v: 0, l: "Saat" }]).map((p) => (
          <div key={p.l} className="rounded-xl py-3" style={{ background: T.line }}>
            <div className="text-[24px] font-semibold tabular-nums leading-none" style={{ color: T.primary }} suppressHydrationWarning>
              {parts ? String(p.v).padStart(2, "0") : "--"}
            </div>
            <div className="mt-1.5 text-[11px] uppercase tracking-wider" style={{ color: T.muted }}>{p.l}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
