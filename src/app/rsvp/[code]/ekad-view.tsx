"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { RsvpInvite } from "@/lib/supabase/queries/rsvp";
import { getTheme, DEFAULT_GREETING, type EkadTheme } from "@/lib/ekad/themes";
import { mapsLink, wazeLink, googleCalendarLink, icsFile } from "@/lib/ekad/links";
import { RsvpForm } from "./rsvp-form";
import { formatDateMY } from "./format";

const isHttp = (u: string | null | undefined): u is string => !!u && /^https?:\/\//i.test(u);

export function EkadView({ code, token, invite }: { code: string; token: string | null; invite: RsvpInvite }) {
  const T = getTheme(invite.theme);
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [wishes, setWishes] = useState(invite.wishes ?? []);

  const title = invite.title || "Walimatul Urus";
  const host = invite.host || "Majlis Perkahwinan";
  const dateLabel = invite.date ? formatDateMY(invite.date) : null;
  const schedule = (invite.schedule ?? []).filter((s) => s.label?.trim());
  const contacts = (invite.contacts ?? []).filter((c) => c.name?.trim() && c.phone?.trim());
  const maps = mapsLink(invite.venue, invite.map_url);
  const waze = wazeLink(invite.venue);
  const cover = isHttp(invite.cover_url) ? invite.cover_url : null;

  // Lock scroll while the cover is up.
  useEffect(() => {
    document.body.style.overflow = open ? "" : "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const onSubmitted = ({ name, message }: { name: string; message: string | null }) => {
    if (!message) return;
    setWishes((w) => [{ name, message }, ...w.filter((x) => x.name !== name)]);
  };

  const nav = [
    contacts.length ? { href: "#hubungi", label: "Hubungi", icon: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z" /> } : null,
    invite.venue ? { href: "#lokasi", label: "Lokasi", icon: <><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></> } : null,
    invite.date ? { href: "#majlis", label: "Tarikh", icon: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18" /></> } : null,
    { href: "#rsvp", label: "RSVP", icon: <path d="M5 12l5 5L20 7" /> },
  ].filter(Boolean) as { href: string; label: string; icon: React.ReactNode }[];

  return (
    <div className="min-h-dvh" style={{ background: T.bg, color: T.ink }}>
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
              <h1 className="font-heading italic text-[44px] leading-[1.05] sm:text-[52px]">{host}</h1>
              {dateLabel && <p className="mt-4 text-sm opacity-90">{dateLabel}</p>}
              {invite.guest && (
                <div className="mt-10">
                  <p className="text-[11px] uppercase tracking-[0.2em] opacity-75">Kepada</p>
                  <p className="font-heading italic mt-1 text-2xl">{invite.guest.name}</p>
                </div>
              )}
              <button
                type="button"
                autoFocus
                onClick={() => setOpen(true)}
                className="mt-12 rounded-full px-7 py-3 text-sm font-semibold cursor-pointer"
                style={{ background: T.accent, color: "#1F1A12", border: 0, boxShadow: "0 8px 24px -8px rgba(0,0,0,0.4)" }}
              >
                Buka kad
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Card ───────────────────────────────────────────── */}
      <main className="mx-auto w-full max-w-md px-3 pt-4 pb-28 sm:pt-10">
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
              <p className="text-[11px] uppercase tracking-[0.26em]" style={{ color: T.accent }}>{title}</p>
              <h2 className="font-heading italic mt-3 text-[38px] leading-tight">{host}</h2>
              {dateLabel && <p className="mt-2 text-sm opacity-90">{dateLabel}</p>}
            </div>
          </header>
          <div style={{ height: 3, background: `linear-gradient(90deg, transparent, ${T.accent}, transparent)` }} />

          {/* Invitation */}
          <section className="px-6 pt-8 text-center">
            <p className="text-[26px] leading-none" style={{ color: T.primary }} lang="ar" dir="rtl">بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>
            <p className="mt-4 text-sm" style={{ color: T.muted }}>Assalamualaikum warahmatullahi wabarakatuh</p>
            {invite.parents && (
              <p className="font-heading mt-6 whitespace-pre-line text-[19px] font-semibold leading-snug" style={{ color: T.ink }}>{invite.parents}</p>
            )}
            <p className="mt-5 whitespace-pre-line text-[14px] leading-relaxed" style={{ color: T.muted }}>
              {invite.greeting || DEFAULT_GREETING}
            </p>
            <p className="font-heading italic mt-6 text-[30px] leading-tight" style={{ color: T.primary }}>{host}</p>
          </section>

          <Divider T={T} />

          {/* Details */}
          <section id="majlis" className="scroll-mt-4 px-6 text-center">
            <SectionTitle T={T}>Butiran Majlis</SectionTitle>
            {dateLabel && <p className="mt-4 text-[17px] font-semibold" style={{ color: T.ink }}>{dateLabel}</p>}
            {invite.time && <p className="mt-1 text-sm" style={{ color: T.muted }}>{invite.time}</p>}
            {invite.date && <CalendarButtons T={T} code={code} title={`${title} · ${host}`} date={invite.date} venue={invite.venue} />}

            {invite.venue && (
              <div id="lokasi" className="scroll-mt-4 mt-7">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: T.accent }}>Lokasi</p>
                <p className="mt-2 whitespace-pre-line text-[15px]" style={{ color: T.ink }}>{invite.venue}</p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {maps && <OutlineLink T={T} href={maps}>Google Maps</OutlineLink>}
                  {waze && <OutlineLink T={T} href={waze}>Waze</OutlineLink>}
                </div>
              </div>
            )}
          </section>

          {invite.date && (
            <>
              <Divider T={T} />
              <Countdown T={T} date={invite.date} />
            </>
          )}

          {schedule.length > 0 && (
            <>
              <Divider T={T} />
              <section className="px-6">
                <SectionTitle T={T}>Aturcara</SectionTitle>
                <ol className="mt-5 flex flex-col">
                  {schedule.map((s, i) => (
                    <li key={i} className="grid grid-cols-[88px_1fr] gap-3 py-2.5" style={{ borderTop: i ? `1px solid ${T.line}` : 0 }}>
                      <span className="text-[13px] font-semibold tabular-nums" style={{ color: T.primary }}>{s.time}</span>
                      <span className="text-[14px]" style={{ color: T.ink }}>{s.label}</span>
                    </li>
                  ))}
                </ol>
              </section>
            </>
          )}

          {invite.note && (
            <>
              <Divider T={T} />
              <section className="px-6 text-center">
                <p className="whitespace-pre-line text-[14px] leading-relaxed" style={{ color: T.muted }}>{invite.note}</p>
              </section>
            </>
          )}

          <Divider T={T} />

          {/* RSVP */}
          <section id="rsvp" className="scroll-mt-4 px-6">
            <SectionTitle T={T}>{invite.guest ? `Salam, ${invite.guest.name}` : "Sahkan Kehadiran"}</SectionTitle>
            <div className="mt-4">
              <RsvpForm code={code} token={token} invite={invite} theme={T} onSubmitted={onSubmitted} />
            </div>
          </section>

          {wishes.length > 0 && (
            <>
              <Divider T={T} />
              <section className="px-6">
                <SectionTitle T={T}>Ucapan</SectionTitle>
                <ul className="mt-4 flex max-h-96 flex-col gap-2.5 overflow-y-auto pr-1">
                  {wishes.map((w, i) => (
                    <li key={`${w.name}-${i}`} className="rounded-xl px-4 py-3" style={{ background: T.line }}>
                      <p className="text-[14px] leading-relaxed" style={{ color: T.ink }}>{w.message}</p>
                      <p className="mt-1.5 text-[12px] font-semibold" style={{ color: T.muted }}>— {w.name}</p>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}

          {contacts.length > 0 && (
            <>
              <Divider T={T} />
              <section id="hubungi" className="scroll-mt-4 px-6">
                <SectionTitle T={T}>Hubungi</SectionTitle>
                <ul className="mt-4 flex flex-col gap-2">
                  {contacts.map((c, i) => (
                    <li key={i} className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ border: `1px solid ${T.line}` }}>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-semibold" style={{ color: T.ink }}>{c.name}</p>
                        {c.role && <p className="truncate text-[12px]" style={{ color: T.muted }}>{c.role}</p>}
                      </div>
                      <IconLink T={T} href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} label={`Telefon ${c.name}`}>
                        <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z" />
                      </IconLink>
                      <IconLink T={T} href={`https://wa.me/${toWa(c.phone)}`} label={`WhatsApp ${c.name}`} external>
                        <path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.3L3 21z" />
                      </IconLink>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}

          <div className="h-10" />
        </article>

        <p className="mt-6 text-center text-[11px]" style={{ color: T.muted }}>
          E-Kad oleh <span className="font-semibold">JomKahwin!</span>
        </p>
      </main>

      {/* ── Sticky nav ─────────────────────────────────────── */}
      {open && (
        <nav
          aria-label="Navigasi kad"
          className="fixed inset-x-0 bottom-0 z-40"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)", background: T.card, borderTop: `1px solid ${T.line}`, boxShadow: "0 -6px 20px -12px rgba(0,0,0,0.25)" }}
        >
          <div className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${nav.length}, 1fr)`, height: 58 }}>
            {nav.map((n) => (
              <a key={n.href} href={n.href} className="flex flex-col items-center justify-center gap-0.5 no-underline" style={{ color: T.primary }}>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{n.icon}</svg>
                <span className="text-[11px] font-semibold">{n.label}</span>
              </a>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}

// ── Pieces ─────────────────────────────────────────────────────

function toWa(phone: string): string {
  const d = phone.replace(/\D/g, "");
  return d.startsWith("0") ? "6" + d : d;
}

function SectionTitle({ T, children }: { T: EkadTheme; children: React.ReactNode }) {
  return <h3 className="font-heading italic text-center text-[26px] leading-tight" style={{ color: T.primary }}>{children}</h3>;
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

function CalendarButtons({ T, code, title, date, venue }: { T: EkadTheme; code: string; title: string; date: string; venue: string | null }) {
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
    <div className="mt-4 grid grid-cols-2 gap-2">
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
function Countdown({ T, date }: { T: EkadTheme; date: string }) {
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
      <SectionTitle T={T}>{diff === 0 ? "Hari yang dinanti" : "Menghitung Hari"}</SectionTitle>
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
