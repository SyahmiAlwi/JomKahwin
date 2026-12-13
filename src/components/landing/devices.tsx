"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { InvCover, invTheme } from "@/components/features/invitation-art";

/* The sample dashboard, shown inside a laptop and a phone to prove the planner works on both. */

const BULAN = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"];
const HARI = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];

/** "2027-03-06" → "6 Mac 2027" (with the weekday when asked). */
export function dateLabel(iso: string, weekday = false) {
  const [y, m, d] = iso.split("-").map(Number);
  const day = HARI[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday ? `${day}, ` : ""}${d} ${BULAN[m - 1]} ${y}`;
}

function useCountdown(iso: string) {
  // Starts empty and fills in after mount, so the server and the browser render the same markup.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);
  if (now === null) return null;
  const left = Math.max(0, Date.parse(`${iso}T11:00:00+08:00`) - now);
  return {
    days: Math.floor(left / 864e5),
    hours: Math.floor(left / 36e5) % 24,
    mins: Math.floor(left / 6e4) % 60,
    secs: Math.floor(left / 1e3) % 60,
  };
}

const STATS = [
  { label: "Senarai semak", value: "18 / 40", share: 0.45, tone: "rose" },
  { label: "Bajet", value: "RM21,400 / RM30,000", share: 0.71, tone: "sage" },
  { label: "RSVP tetamu", value: "142 hadir", share: 0.62, tone: "gold" },
] as const;

export type Couple = { me: string; partner: string; date: string };
export const SAMPLE: Couple = { me: "Syahmi", partner: "Syahira", date: "2027-03-06" };

function Dashboard({ phone, couple }: { phone?: boolean; couple: Couple }) {
  const c = useCountdown(couple.date);
  const units = phone
    ? ([["hari", c?.days]] as const)
    : ([["hari", c?.days], ["jam", c?.hours], ["minit", c?.mins], ["saat", c?.secs]] as const);

  return (
    <div className={`lx-dash${phone ? " is-phone" : ""}`}>
      <div className="lx-dash__bar">
        <span className="lx-dash__logo">the.syinfinity</span>
        {!phone && <span className="lx-dash__nav">Utama · Bajet · Tetamu · Kad</span>}
      </div>
      <div className="lx-dash__body">
        <div className="lx-dash__day">
          <span className="lx-dash__label">Hari majlis</span>
          <span className="lx-dash__date">{dateLabel(couple.date)}</span>
          <span className="lx-dash__couple">{couple.me} &amp; {couple.partner}</span>
          <div className="lx-count">
            {units.map(([unit, n]) => (
              <span key={unit} className="lx-count__cell">
                <b>{n === undefined || n === null ? "–" : n}</b>
                <small>{phone ? "hari lagi" : unit}</small>
              </span>
            ))}
          </div>
        </div>
        <div className="lx-dash__stats">
          {STATS.map((s, i) => (
            <div key={s.label} className="lx-stat">
              <div className="lx-stat__row">
                <span>{s.label}</span>
                {!phone && <span className="lx-stat__value">{s.value}</span>}
              </div>
              <span className="lx-bar">
                <motion.i
                  className={`lx-bar__fill is-${s.tone}`}
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: s.share }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.1, delay: 0.6 + i * 0.15, ease: [0.22, 1, 0.36, 1] }}
                />
              </span>
            </div>
          ))}
          {!phone && <span className="lx-dash__note">Contoh dashboard</span>}
        </div>
      </div>
      {phone && (
        <div className="lx-dash__tabs" aria-hidden="true">
          <i className="is-on" /><i /><i /><i />
        </div>
      )}
    </div>
  );
}

/** The invitation as it looks on a guest's phone. */
function CardScreen({ couple, design }: { couple: Couple; design: string }) {
  return (
    <div className="lx-cardscreen inv-root" style={{ background: invTheme(design).coverColor }}>
      <InvCover th={invTheme(design)} bride={couple.me} groom={couple.partner} dateText={dateLabel(couple.date, true)} venue="" compact />
      <span className="lx-cardscreen__rsvp" style={{ background: invTheme(design).btn, color: invTheme(design).btnInk }}>RSVP</span>
    </div>
  );
}

/**
 * A laptop with the dashboard and a phone beside it. The phone shows the dashboard too,
 * or, with `design`, the couple's invitation.
 */
export function DeviceStage({ couple = SAMPLE, design, animate = true, label }: { couple?: Couple; design?: string; animate?: boolean; label?: string }) {
  const ease = [0.22, 1, 0.36, 1] as const;
  const enter = (delay: number, x = 0) =>
    animate ? { initial: { opacity: 0, x, y: 40 }, animate: { opacity: 1, x: 0, y: 0 }, transition: { duration: 0.9, delay, ease } } : {};
  return (
    <div className="lx-stage" role="img" aria-label={label ?? `Contoh dashboard the.syinfinity untuk ${couple.me} dan ${couple.partner}, dalam laptop dan telefon`}>
      <motion.div className="lx-laptop" {...enter(0.35)}>
        <div className="lx-laptop__lid">
          <div className="lx-laptop__screen"><Dashboard couple={couple} /></div>
        </div>
        <div className="lx-laptop__base" />
      </motion.div>
      <motion.div className="lx-phone-wrap" {...enter(0.6, 40)}>
        <div className="lx-phone">
          <div className="lx-phone__screen">{design ? <CardScreen couple={couple} design={design} /> : <Dashboard phone couple={couple} />}</div>
        </div>
      </motion.div>
    </div>
  );
}
