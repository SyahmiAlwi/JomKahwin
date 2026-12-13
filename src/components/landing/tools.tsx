"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarHeart, Check, ExternalLink, ListChecks, Mail, MessageCircle, Scale, Users, Wallet } from "lucide-react";
import { InvCover, invTheme } from "@/components/features/invitation-art";

/* "Semua alat": pick a tool on the left, its screen plays on the right. Each screen is a small working sample. */

function ChecklistScreen() {
  const [done, setDone] = useState([true, true, false, false, false]);
  const tasks = ["Hantar borang nikah ke pejabat agama", "Tempah dewan", "Kursus kahwin", "Cuba baju pengantin", "Tempah jurugambar"];
  const count = done.filter(Boolean).length;
  return (
    <div className="lx-screen">
      <div className="lx-screen__head">
        <b>Senarai semak</b>
        <span>{count} / {tasks.length} siap</span>
      </div>
      <span className="lx-bar"><i className="lx-bar__fill is-rose lx-bar__fill--live" style={{ transform: `scaleX(${count / tasks.length})` }} /></span>
      <ul className="lx-tasks">
        {tasks.map((t, i) => (
          <li key={t}>
            <button type="button" className={done[i] ? "is-done" : ""} aria-pressed={done[i]} onClick={() => setDone((d) => d.map((v, j) => (j === i ? !v : v)))}>
              <span className="lx-tick" aria-hidden="true"><Check size={12} strokeWidth={3} /></span>
              {t}
            </button>
          </li>
        ))}
      </ul>
      <p className="lx-screen__hint">Tekan satu tugasan untuk tandakan siap.</p>
    </div>
  );
}

function BudgetScreen() {
  const rows = [
    ["Katering", 12000, 9000],
    ["Dewan", 8000, 8000],
    ["Pelamin", 3500, 2000],
    ["Jurugambar", 2800, 1400],
  ] as const;
  const rm = (n: number) => `RM${n.toLocaleString("en-MY")}`;
  return (
    <div className="lx-screen">
      <div className="lx-screen__head"><b>Bajet</b><span>RM21,400 daripada RM30,000</span></div>
      <ul className="lx-budget">
        {rows.map(([name, total, paid], i) => (
          <li key={name}>
            <div className="lx-stat__row"><span>{name}</span><span className="lx-stat__value">{rm(paid)} / {rm(total)}</span></div>
            <span className="lx-bar">
              <motion.i className="lx-bar__fill is-sage" initial={{ scaleX: 0 }} animate={{ scaleX: paid / total }} transition={{ duration: 0.8, delay: 0.1 + i * 0.08, ease: [0.22, 1, 0.36, 1] }} />
            </span>
          </li>
        ))}
      </ul>
      <p className="lx-screen__hint">Deposit dan baki setiap vendor, dengan tarikh perlu bayar.</p>
    </div>
  );
}

const GUESTS = [
  ["Keluarga Pak Long", "hadir", 5],
  ["Kak Ros pejabat", "tidak", 0],
  ["Kawan sekolah Syahira", "belum", 0],
  ["Mak Teh sekeluarga", "hadir", 6],
  ["Jiran sebelah", "hadir", 4],
  ["Geng futsal Syahmi", "belum", 0],
] as const;
const STATUS = { hadir: "Hadir", tidak: "Tidak hadir", belum: "Belum jawab" } as const;

function GuestsScreen() {
  const [filter, setFilter] = useState<"semua" | keyof typeof STATUS>("semua");
  const shown = GUESTS.filter((g) => filter === "semua" || g[1] === filter);
  return (
    <div className="lx-screen">
      <div className="lx-screen__head"><b>Tetamu &amp; RSVP</b><span>142 hadir · 38 belum jawab</span></div>
      <div className="lx-filters" role="group" aria-label="Tapis tetamu">
        {(["semua", "hadir", "belum", "tidak"] as const).map((f) => (
          <button key={f} type="button" aria-pressed={filter === f} className={filter === f ? "is-on" : ""} onClick={() => setFilter(f)}>
            {f === "semua" ? "Semua" : STATUS[f]}
          </button>
        ))}
      </div>
      <ul className="lx-guests">
        <AnimatePresence initial={false}>
          {shown.map(([name, status, pax]) => (
            <motion.li key={name} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
              <span>{name}</span>
              <span className={`lx-chip is-${status}`}>{STATUS[status]}{pax ? ` · ${pax}` : ""}</span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}

function InviteScreen() {
  return (
    <div className="lx-screen lx-screen--invite">
      <div className="lx-mini-card inv-root"><InvCover th={invTheme("blush")} bride="Syahmi" groom="Syahira" dateText="6 Mac 2027" venue="Dewan Seri Melati" compact /></div>
      <div className="lx-invite-side">
        <b>Satu pautan untuk semua tetamu</b>
        <p>Tetamu buka di telefon, jawab RSVP, dan jawapan terus masuk ke senarai tetamu.</p>
        <span className="lx-wa"><MessageCircle size={16} aria-hidden="true" /> Kongsi di WhatsApp</span>
      </div>
    </div>
  );
}

function PackagesScreen() {
  const [pick, setPick] = useState<"A" | "B">("A");
  const rows = [["Harga", "RM14,500", "RM12,800"], ["Pax", "800", "700"], ["Pelamin", "Ya", "Ya"], ["Jurugambar", "Ya", "Tidak"], ["Door gift", "Ya", "Ya"]];
  return (
    <div className="lx-screen">
      <div className="lx-screen__head"><b>Banding pakej</b><span>Dewan &amp; katering</span></div>
      <table className="lx-compare">
        <thead>
          <tr>
            <th scope="col"><span className="lx-sr">Perkara</span></th>
            {(["A", "B"] as const).map((p) => (
              <th key={p} scope="col" className={pick === p ? "is-on" : ""}>
                <button type="button" aria-pressed={pick === p} onClick={() => setPick(p)}>Pakej {p}</button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([k, a, b]) => (
            <tr key={k}>
              <th scope="row">{k}</th>
              <td className={pick === "A" ? "is-on" : ""}>{a}</td>
              <td className={pick === "B" ? "is-on" : ""}>{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="lx-screen__hint">Pilih satu pakej, terus jadi vendor dalam bajet.</p>
    </div>
  );
}

function DayScreen() {
  const items = [["11:00 pagi", "Ketibaan tetamu", "Mak Ngah"], ["12:30 tgh", "Ketibaan pengantin", "Along"], ["1:00 ptg", "Makan beradab", "Kak Long"], ["4:00 ptg", "Majlis bersurai", ""]];
  return (
    <div className="lx-screen">
      <div className="lx-screen__head"><b>Hari majlis</b><span>Sabtu, 6 Mac 2027</span></div>
      <ol className="lx-timeline">
        {items.map(([time, what, who]) => (
          <li key={time}>
            <span className="lx-timeline__time">{time}</span>
            <span className="lx-timeline__what">{what}</span>
            {who && <span className="lx-timeline__who">{who}</span>}
          </li>
        ))}
      </ol>
      <p className="lx-screen__hint">Atur cara, siapa buat apa, dan senarai lagu.</p>
    </div>
  );
}

const TOOLS = [
  { id: "semak", route: "/dashboard/checklist", name: "Senarai semak", line: "Tugasan ikut fasa, termasuk dokumen nikah", Icon: ListChecks, Screen: ChecklistScreen },
  { id: "bajet", route: "/dashboard/budget", name: "Bajet & vendor", line: "Deposit, baki dan tarikh perlu bayar", Icon: Wallet, Screen: BudgetScreen },
  { id: "tetamu", route: "/dashboard/guests", name: "Tetamu & RSVP", line: "Jawapan tetamu terus masuk ke senarai", Icon: Users, Screen: GuestsScreen },
  { id: "kad", route: "/dashboard/ekad", name: "Kad jemputan", line: "Lapan rekaan, satu pautan", Icon: Mail, Screen: InviteScreen },
  { id: "pakej", route: "/dashboard/pakej", name: "Banding pakej", line: "Pakej vendor sebelah-menyebelah", Icon: Scale, Screen: PackagesScreen },
  { id: "hari", route: "/dashboard/hari-majlis", name: "Hari majlis", line: "Atur cara, tugas dan lagu", Icon: CalendarHeart, Screen: DayScreen },
] as const;

export function ToolShowcase() {
  const [active, setActive] = useState<(typeof TOOLS)[number]["id"]>("semak");
  const [view, setView] = useState<"laptop" | "telefon">("laptop");
  const tool = TOOLS.find((t) => t.id === active)!;
  const Screen = tool.Screen;

  return (
    <div className="lx-tools">
      <div className="lx-tools__list" role="tablist" aria-label="Alat perancang">
        {TOOLS.map(({ id, name, line, Icon }) => {
          const on = id === active;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              id={`tab-${id}`}
              aria-selected={on}
              aria-controls="lx-tool-panel"
              className={`lx-tool${on ? " is-on" : ""}`}
              onClick={() => setActive(id)}
            >
              {on && <motion.span layoutId="lx-tool-bg" className="lx-tool__bg" transition={{ type: "spring", stiffness: 420, damping: 38 }} />}
              <span className="lx-tool__icon"><Icon size={20} aria-hidden="true" /></span>
              <span className="lx-tool__text">
                <b>{name}</b>
                <span>{line}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="lx-tools__view">
      <div className="lx-seg" role="group" aria-label="Paparan">
        {(["laptop", "telefon"] as const).map((v) => (
          <button key={v} type="button" aria-pressed={view === v} className={view === v ? "is-on" : ""} onClick={() => setView(v)}>
            {view === v && <motion.span layoutId="lx-seg-bg" className="lx-seg__bg" transition={{ type: "spring", stiffness: 420, damping: 38 }} />}
            <span>{v === "laptop" ? "Laptop" : "Telefon"}</span>
          </button>
        ))}
      </div>
      <motion.div layout transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className={`lx-window${view === "telefon" ? " is-phone" : ""}`} id="lx-tool-panel" role="tabpanel" aria-labelledby={`tab-${active}`}>
        <div className="lx-window__bar" aria-hidden="true"><i /><i /><i /><span>the.syinfinity</span></div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active}
            className="lx-window__body"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <Screen />
          </motion.div>
        </AnimatePresence>
      </motion.div>
      <a className="lx-link lx-tools__real" href={`${tool.route}?demo=1`} target="_blank" rel="noopener">
        Buka {tool.name} dalam app sebenar<ExternalLink size={15} aria-hidden="true" />
      </a>
      </div>
    </div>
  );
}
