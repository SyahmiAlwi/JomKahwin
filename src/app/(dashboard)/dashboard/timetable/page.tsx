"use client";

import { useEffect, useMemo, useState } from "react";
import { Dialog } from "@/components/ui/custom-dialog";
import { useEvents, type DbEvent } from "@/lib/supabase/queries/events";
import { useWedding } from "@/components/providers/wedding-provider";
import { useLanguage } from "@/lib/i18n/language-context";
import { Page, ScreenHeader, Card, Btn, SheetField, inputSty, Skeleton, Ico } from "@/components/ui/jk";
import { TENTATIF, KIND_OF, shiftItems, fmtTime, chipBtn } from "@/lib/tentatif";

/* Atur Cara — 1:1 with the artifact's AturCaraScreen + TentatifSuggest. */

type Slot = { id: number; time: string; activity: string; pic: string; notes?: string; category?: string; ev?: string; done?: boolean };

/** Same key as the Android app (SharedPreferences) so both behave alike. */
const LS_SLOTS = "jomkahwin_timetable_slots";
const GENERAL = "__all";

function loadSlots(): Slot[] {
  try {
    const raw = localStorage.getItem(LS_SLOTS);
    const list = raw ? (JSON.parse(raw) as Slot[]) : null;
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

const HARI = [["Ahad", "Sunday"], ["Isnin", "Monday"], ["Selasa", "Tuesday"], ["Rabu", "Wednesday"], ["Khamis", "Thursday"], ["Jumaat", "Friday"], ["Sabtu", "Saturday"]];
const BULAN = [["Januari", "January"], ["Februari", "February"], ["Mac", "March"], ["April", "April"], ["Mei", "May"], ["Jun", "June"], ["Julai", "July"], ["Ogos", "August"], ["September", "September"], ["Oktober", "October"], ["November", "November"], ["Disember", "December"]];

export default function TimetablePage() {
  const { isLoading: weddingLoading } = useWedding();
  const { lang } = useLanguage();
  const en = lang === "en";
  const L = (ms: string, e: string) => (en ? e : ms);
  const { data: rawEvents = [], isLoading } = useEvents();

  const events = useMemo(() => {
    const evs = [...rawEvents].sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));
    return evs.length ? evs : ([{ id: GENERAL, name: L("Hari Majlis", "Wedding Day"), date: null, type: "Resepsi" }] as unknown as DbEvent[]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawEvents, lang]);
  const firstId = events[0]?.id;

  const [slots, setSlotsState] = useState<Slot[]>([]);
  useEffect(() => setSlotsState(loadSlots()), []);
  const setSlots = (fn: (prev: Slot[]) => Slot[]) => {
    setSlotsState((prev) => {
      const next = fn(prev);
      try { localStorage.setItem(LS_SLOTS, JSON.stringify(next)); } catch { /* storage blocked */ }
      return next;
    });
  };
  const evOf = (s: Slot) => (s.ev && events.some((e) => e.id === s.ev) ? s.ev : firstId);

  const [sel, setSel] = useState<string | null>(null);
  const selId = sel && events.some((e) => e.id === sel) ? sel : (events.find((e) => slots.some((s) => evOf(s) === e.id)) ?? events[0])?.id;
  const ev = events.find((e) => e.id === selId);
  const items = slots.filter((s) => evOf(s) === selId).sort((a, b) => a.time.localeCompare(b.time));
  const done = items.filter((s) => s.done).length;

  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ ev: "", time: "", title: "", who: "" });

  const add = () => {
    setSlots((ss) => [...ss, { id: Math.max(0, ...ss.map((s) => s.id)) + 1, ev: form.ev || selId, time: form.time || "12:00", activity: form.title || "-", pic: form.who, done: false }]);
    setModal(false);
  };

  if (weddingLoading || isLoading) return <Skeleton />;

  const fmtDate = (iso: string) => {
    const d = new Date(iso + "T00:00:00");
    return `${HARI[d.getDay()][en ? 1 : 0]}, ${d.getDate()} ${BULAN[d.getMonth()][en ? 1 : 0]} ${d.getFullYear()}`;
  };

  return (
    <Page>
      <div data-screen-label="Atur Cara">
        <ScreenHeader title={L("Atur Cara", "Schedule")} subtitle={L("Jadual hari kahwin, ikut jam", "Your wedding day, hour by hour")} />

        <div style={{ padding: "0 0 12px", display: "flex", gap: 8, flexWrap: "wrap" }}>
          {events.map((e) => (
            <button key={e.id} onClick={() => setSel(e.id)} className="tap"
              style={{ padding: "8px 14px", borderRadius: 999, cursor: "pointer", fontSize: 12.5, fontWeight: 600, border: selId === e.id ? "1px solid transparent" : "1px solid rgba(156,77,99,0.2)", background: selId === e.id ? "#9C4D63" : "#fff", color: selId === e.id ? "#FDF5F2" : "#2E1F24" }}>
              {e.name}
            </button>
          ))}
        </div>

        {ev && (
          <Card ornate style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: 12 }}>
            <Ico.calendar size={22} color="#9C4D63" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="font-heading" style={{ fontSize: 18, fontStyle: "italic", color: "#9C4D63" }}>{ev.date ? fmtDate(ev.date) : L("Tarikh belum ditetapkan", "Date not set")}</div>
              {ev.venue && <div style={{ fontSize: 12, color: "#7A6168", marginTop: 2 }}>{ev.venue}</div>}
            </div>
            <div style={{ textAlign: "right", flexShrink: 0 }}>
              <div className="font-heading" style={{ fontSize: 18, color: "#6F8A6C" }}>{done}/{items.length}</div>
              <div style={{ fontSize: 10.5, color: "#7A6168" }}>{L("selesai", "done")}</div>
            </div>
          </Card>
        )}

        {ev && (
          <TentatifSuggest key={ev.id} kind={KIND_OF[ev.type ?? ""] ?? "Bersanding"} hasItems={items.length > 0} en={en}
            onApply={(rows, replace) => setSlots((ss) => {
              let id = Math.max(0, ...ss.map((s) => s.id));
              const add = rows.map(([time, activity, pic]) => ({ id: ++id, ev: ev.id, time, activity, pic, done: false }));
              return [...(replace ? ss.filter((s) => evOf(s) !== ev.id) : ss), ...add];
            })} />
        )}

        <div style={{ padding: "14px 0 0", position: "relative" }}>
          {items.length === 0 && <div style={{ textAlign: "center", color: "#7A6168", fontSize: 13, padding: 24 }}>{L("Belum ada atur cara untuk majlis ini.", "No schedule for this event yet.")}</div>}
          {items.map((s, i) => (
            <div key={s.id} style={{ display: "grid", gridTemplateColumns: "78px 22px minmax(0,1fr)", gap: 10, alignItems: "stretch" }}>
              <div className="font-heading" style={{ fontSize: 16, color: s.done ? "#B39CA2" : "#9C4D63", textAlign: "right", paddingTop: 12, whiteSpace: "nowrap" }}>{fmtTime(s.time, en)}</div>
              <div style={{ position: "relative", display: "flex", justifyContent: "center" }}>
                <div style={{ position: "absolute", top: i === 0 ? 18 : 0, bottom: i === items.length - 1 ? "calc(100% - 18px)" : 0, width: 2, background: "rgba(157,181,154,0.6)" }} />
                <button onClick={() => setSlots((ss) => ss.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))} aria-label={L("Tandakan selesai", "Mark done")} aria-pressed={!!s.done} className="tap"
                  style={{ position: "relative", marginTop: 10, width: 18, height: 18, borderRadius: "50%", cursor: "pointer", padding: 0, border: "2px solid " + (s.done ? "#6F8A6C" : "#9C4D63"), background: s.done ? "#6F8A6C" : "#FDF5F2", color: "#FDF5F2", fontSize: 11, lineHeight: "14px" }}>
                  {s.done ? "✓" : ""}
                </button>
              </div>
              <div style={{ background: "#fff", borderRadius: 14, padding: "10px 12px", margin: "4px 0", border: "1px solid rgba(156,77,99,0.08)", display: "flex", gap: 8, alignItems: "flex-start" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: s.done ? "#B39CA2" : "#2E1F24", textDecoration: s.done ? "line-through" : "none" }}>{s.activity}</div>
                  {s.pic && <div style={{ fontSize: 12, color: "#6F8A6C", marginTop: 2 }}>{s.pic}</div>}
                  {s.notes && <div style={{ fontSize: 12, color: "#7A6168", marginTop: 2 }}>{s.notes}</div>}
                </div>
                <button onClick={() => setSlots((ss) => ss.filter((x) => x.id !== s.id))} aria-label={L("Padam", "Delete")} className="tap" style={{ width: 28, height: 28, border: 0, background: "transparent", cursor: "pointer", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Ico.trash size={14} color="#B39CA2" />
                </button>
              </div>
            </div>
          ))}
          <button onClick={() => { setForm({ ev: selId ?? "", time: "", title: "", who: "" }); setModal(true); }} className="tap"
            style={{ marginTop: 12, width: "100%", padding: 14, borderRadius: 16, cursor: "pointer", border: "1.5px dashed rgba(156,77,99,0.3)", background: "rgba(255,255,255,0.5)", color: "#9C4D63", fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <Ico.plus size={18} /> {L("Tambah aktiviti", "Add activity")}
          </button>
        </div>
      </div>

      {/* New activity (artifact NewItemModal 'sched-new') */}
      <Dialog isOpen={modal} onClose={() => setModal(false)} title={L("Aktiviti Baharu", "New Activity")}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <SheetField label={L("Majlis", "Event")}>
            <select style={inputSty} value={form.ev} onChange={(e) => setForm({ ...form, ev: e.target.value })}>
              {events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </SheetField>
          <SheetField label={L("Masa", "Time")}>
            <input style={inputSty} type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
          </SheetField>
          <SheetField label={L("Aktiviti", "Activity")}>
            <input style={inputSty} placeholder={L("cth: Ketibaan pengantin", "e.g. Couple arrives")} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </SheetField>
          <SheetField label={L("Penanggungjawab", "Person in charge")}>
            <input style={inputSty} placeholder={L("cth: Emcee", "e.g. Emcee")} value={form.who} onChange={(e) => setForm({ ...form, who: e.target.value })} />
          </SheetField>
          <div style={{ marginTop: 8 }}><Btn kind="primary" full onClick={add}>{L("Simpan", "Save")}</Btn></div>
        </div>
      </Dialog>
    </Page>
  );
}

function TentatifSuggest({ kind, hasItems, en, onApply }: { kind: string; hasItems: boolean; en: boolean; onApply: (rows: [string, string, string][], replace: boolean) => void }) {
  const L = (ms: string, e: string) => (en ? e : ms);
  const fit = TENTATIF.filter((t) => t.kinds.includes(kind)).sort((a, b) => a.kinds.indexOf(kind) - b.kinds.indexOf(kind));
  const list = fit.length ? [...fit, ...TENTATIF.filter((t) => !fit.includes(t))] : TENTATIF;
  const [open, setOpen] = useState(!hasItems);
  const [showAll, setShowAll] = useState(false);
  const [sel, setSel] = useState(list[0].id);
  const tpl = TENTATIF.find((t) => t.id === sel) ?? list[0];
  const [start, setStart] = useState(tpl.items[0][0]);
  const [done, setDone] = useState<null | "replace" | "add">(null);
  useEffect(() => setStart(tpl.items[0][0]), [tpl]);
  const items = /^\d\d:\d\d$/.test(start) ? shiftItems(tpl.items, start) : tpl.items;
  const apply = (replace: boolean) => { onApply(items, replace); setDone(replace ? "replace" : "add"); setOpen(false); };
  const shown = showAll ? list : list.slice(0, Math.max(fit.length, 3));
  const svc = (w: string) => w === "Emcee";
  return (
    <div style={{ padding: "12px 0 0" }}>
      <div style={{ borderRadius: 18, border: "1px solid rgba(136,163,133,0.45)", background: open ? "#fff" : "rgba(230,238,227,0.6)", overflow: "hidden" }}>
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="tap" style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", border: 0, background: "transparent", cursor: "pointer", textAlign: "left" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6F8A6C" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" /></svg>
          <span style={{ flex: 1 }}>
            <span style={{ display: "block", fontSize: 14, fontWeight: 700, color: "#33403A" }}>{L("Cadangan tentatif", "Suggested programme")}</span>
            <span style={{ display: "block", fontSize: 12, color: "#6F8A6C", marginTop: 1 }}>
              {done === "replace" ? L("Atur cara diganti dengan cadangan ✓", "Schedule replaced with the suggestion ✓") : done === "add" ? L("Cadangan ditambah ke atur cara ✓", "Suggestion added to the schedule ✓") : L("Mula dengan contoh jadual, kemudian ubah ikut majlis anda", "Start from a sample, then adjust it to your event")}
            </span>
          </span>
          <span style={{ display: "flex", transform: open ? "rotate(180deg)" : "none", transition: "transform .2s" }}><Ico.down size={16} color="#6F8A6C" /></span>
        </button>
        {open && (
          <div style={{ padding: "0 14px 14px" }}>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {shown.map((t) => (
                <button key={t.id} onClick={() => setSel(t.id)} aria-pressed={sel === t.id} className="tap"
                  style={{ minHeight: 34, padding: "0 12px", borderRadius: 999, cursor: "pointer", fontSize: 12.5, fontWeight: 600, border: sel === t.id ? "1px solid transparent" : "1px solid rgba(136,163,133,0.5)", background: sel === t.id ? "#6F8A6C" : "#fff", color: sel === t.id ? "#fff" : "#33403A" }}>
                  {en ? t.nameEn : t.name}
                </button>
              ))}
              {!showAll && list.length > shown.length && (
                <button onClick={() => setShowAll(true)} className="tap" style={{ minHeight: 34, padding: "0 10px", border: 0, background: "transparent", color: "#6F8A6C", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>{L("Lagi cadangan", "More suggestions")}</button>
              )}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
              <span style={{ fontSize: 12.5, color: "#7A6168", flex: "1 1 160px" }}>{en ? tpl.noteEn : tpl.note}</span>
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "#4A3539", fontWeight: 600 }}>
                <span>{L("Mula pukul", "Starts at")}</span>
                <input type="time" value={start} onChange={(e) => setStart(e.target.value)} style={{ ...inputSty, width: 120, minHeight: 38, padding: "6px 8px", fontSize: 16 }} />
              </label>
            </div>
            <ol style={{ listStyle: "none", margin: "10px 0 0", padding: 0, borderTop: "0.5px solid rgba(156,77,99,0.1)" }}>
              {items.map(([t, a, w], i) => (
                <li key={i} style={{ display: "grid", gridTemplateColumns: "72px minmax(0,1fr)", gap: 10, padding: "7px 0", borderBottom: "0.5px solid rgba(156,77,99,0.08)" }}>
                  <span className="font-heading" style={{ fontSize: 14.5, color: "#9C4D63", textAlign: "right" }}>{fmtTime(t, en)}</span>
                  <span style={{ fontSize: 13.5, color: "#2E1F24" }}>
                    <span>{a}</span>
                    {w && <span style={{ display: "inline-block", marginLeft: 6, fontSize: 11, fontWeight: 600, borderRadius: 999, padding: "1px 8px", background: svc(w) ? "#F8E9E4" : "rgba(136,163,133,0.15)", color: svc(w) ? "#9C4D63" : "#4F6A4C" }}>{w}</span>}
                  </span>
                </li>
              ))}
            </ol>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
              {hasItems ? (
                <>
                  <button onClick={() => apply(true)} className="tap" style={{ ...chipBtn(true), minHeight: 40 }}>{L("Ganti atur cara", "Replace schedule")}</button>
                  <button onClick={() => apply(false)} className="tap" style={{ ...chipBtn(false), minHeight: 40 }}>{L("Tambah ke atur cara", "Add to schedule")}</button>
                </>
              ) : (
                <button onClick={() => apply(true)} className="tap" style={{ ...chipBtn(true), minHeight: 40 }}>{L("Guna tentatif ini", "Use this programme")}</button>
              )}
            </div>
            <div style={{ fontSize: 11.5, color: "#7A6168", marginTop: 8, lineHeight: 1.5 }}>
              {L("Masa hanya cadangan. Sahkan dengan dewan, katering dan jurunikah, dan laraskan ikut adat keluarga.", "Times are only suggestions. Confirm with the venue, caterer and officiant, and adjust to family custom.")}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
