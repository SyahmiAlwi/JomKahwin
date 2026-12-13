"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";

/* "Rancang berdua": two phones share one checklist. Tick a task on one and it appears on the other. */

const TASKS = ["Pilih tarikh nikah", "Senarai tetamu belah lelaki", "Senarai tetamu belah perempuan", "Pilih tema pelamin"];

function Phone({ owner, done, onToggle }: { owner: string; done: boolean[]; onToggle: (i: number) => void }) {
  return (
    <div className="lx-pair__phone">
      <span className="lx-pair__owner">Telefon {owner}</span>
      <div className="lx-phone lx-phone--flat">
        <div className="lx-phone__screen">
          <div className="lx-pair__screen">
            <b>Senarai semak bersama</b>
            <ul className="lx-tasks lx-tasks--small">
              {TASKS.map((t, i) => (
                <li key={t}>
                  <button type="button" className={done[i] ? "is-done" : ""} aria-pressed={done[i]} onClick={() => onToggle(i)}>
                    <span className="lx-tick" aria-hidden="true"><Check size={10} strokeWidth={3} /></span>
                    {t}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Together() {
  const [done, setDone] = useState([true, false, false, false]);
  // Each tick sends a pulse across, from the phone that was tapped to the other one.
  const [pulse, setPulse] = useState<{ id: number; from: "left" | "right" } | null>(null);

  const toggle = (from: "left" | "right") => (i: number) => {
    setDone((d) => d.map((v, j) => (j === i ? !v : v)));
    setPulse((p) => ({ id: (p?.id ?? 0) + 1, from }));
  };

  return (
    <div className="lx-pair">
      <Phone owner="Syahmi" done={done} onToggle={toggle("left")} />
      <div className="lx-pair__link" aria-hidden="true">
        <span className="lx-pair__line" />
        {pulse && (
          <motion.span
            key={pulse.id}
            className="lx-pair__dot"
            initial={{ left: pulse.from === "left" ? "0%" : "100%", opacity: 1 }}
            animate={{ left: pulse.from === "left" ? "100%" : "0%", opacity: [1, 1, 0] }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          />
        )}
        <span className="lx-pair__heart">♥</span>
      </div>
      <Phone owner="Syahira" done={done} onToggle={toggle("right")} />
    </div>
  );
}
