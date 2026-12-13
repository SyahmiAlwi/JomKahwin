"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

/* The sample dashboard, shown inside a laptop and a phone to prove the planner works on both. */

const WEDDING = Date.parse("2027-03-06T11:00:00+08:00");

function useCountdown() {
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
  const left = Math.max(0, WEDDING - now);
  return {
    days: Math.floor(left / 864e5),
    hours: Math.floor(left / 36e5) % 24,
    mins: Math.floor(left / 6e4) % 60,
    secs: Math.floor(left / 1e3) % 60,
  };
}

const STATS = [
  { label: "Senarai semak", value: "18 / 40", share: 0.45, tone: "rose" },
  { label: "Bajet", value: "RM21,400 / RM30,000", short: "RM21.4k", share: 0.71, tone: "sage" },
  { label: "RSVP tetamu", value: "142 hadir", share: 0.62, tone: "gold" },
] as const;

function Dashboard({ phone }: { phone?: boolean }) {
  const c = useCountdown();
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
          <span className="lx-dash__date">6 Mac 2027</span>
          <span className="lx-dash__couple">Syahmi &amp; Syahira</span>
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
                  animate={{ scaleX: s.share }}
                  transition={{ duration: 1.1, delay: 0.9 + i * 0.15, ease: [0.22, 1, 0.36, 1] }}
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

export function DeviceStage() {
  const ease = [0.22, 1, 0.36, 1] as const;
  return (
    <div className="lx-stage" role="img" aria-label="Contoh dashboard the.syinfinity untuk Syahmi dan Syahira, dalam laptop dan telefon">
      <motion.div className="lx-laptop" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.35, ease }}>
        <div className="lx-laptop__lid">
          <div className="lx-laptop__screen"><Dashboard /></div>
        </div>
        <div className="lx-laptop__base" />
      </motion.div>
      <motion.div className="lx-phone-wrap" initial={{ opacity: 0, x: 40, y: 20 }} animate={{ opacity: 1, x: 0, y: 0 }} transition={{ duration: 0.9, delay: 0.6, ease }}>
        <div className="lx-phone">
          <div className="lx-phone__screen"><Dashboard phone /></div>
        </div>
      </motion.div>
    </div>
  );
}
