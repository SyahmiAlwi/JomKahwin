"use client";

import { useState } from "react";
import { Dialog } from "@/components/ui/custom-dialog";
import { useToast } from "@/components/ui/use-toast";
import { useWedding } from "@/components/providers/wedding-provider";
import { useT } from "@/lib/i18n/language-context";
import { Page, PageHeader, AddButton, Panel, Field, Empty, Skeleton, Ico, JK } from "@/components/ui/jk";

type Category = "Solemnization" | "Resepsi" | "Doa" | "Makan" | "Hiburan" | "Lain-lain";

interface Slot {
    id: number;
    time: string;
    activity: string;
    pic: string;
    notes: string;
    category: Category;
}

const CATEGORY_TONE: Record<Category, string> = {
    Solemnization: "#0F4C3A",
    Resepsi:       "#7A1F1F",
    Doa:           "#1A6650",
    Makan:         "#9A7B2A",
    Hiburan:       "#1F5E7A",
    "Lain-lain":   "#6B6045",
};

const CATEGORIES: Category[] = ["Solemnization", "Resepsi", "Doa", "Makan", "Hiburan", "Lain-lain"];

const initialSlots: Slot[] = [
    { id: 1, time: "09:00", activity: "Akad Nikah", pic: "Tok Kadi", notes: "Sediakan saksi dan wali", category: "Solemnization" },
    { id: 2, time: "10:30", activity: "Doa Selamat", pic: "Ustaz Razak", notes: "Bacaan Al-Fatihah & doa ringkas", category: "Doa" },
    { id: 3, time: "11:00", activity: "Persandingan", pic: "Pengapit", notes: "Pengantin duduk di pelamin", category: "Resepsi" },
    { id: 4, time: "12:00", activity: "Makan Tengah Hari", pic: "Katering", notes: "Hidangan untuk 300 tetamu", category: "Makan" },
    { id: 5, time: "14:00", activity: "Persembahan Kompang", pic: "Kumpulan Kompang Jaya", notes: "30 minit persembahan", category: "Hiburan" },
    { id: 6, time: "15:00", activity: "Sesi Bergambar", pic: "Fotografer", notes: "Gambar keluarga & tetamu rapat", category: "Lain-lain" },
];

/** Same key as the Android app (SharedPreferences) so both behave alike. */
const LS_SLOTS = "jomkahwin_timetable_slots";

function loadSlots(): Slot[] {
    if (typeof window === "undefined") return initialSlots;
    try {
        const raw = localStorage.getItem(LS_SLOTS);
        const list = raw ? (JSON.parse(raw) as Slot[]) : null;
        return Array.isArray(list) ? list : initialSlots;
    } catch {
        return initialSlots;
    }
}

const EMPTY_FORM = { time: "", activity: "", pic: "", notes: "", category: "Resepsi" as Category };

export default function TimetablePage() {
    const { isLoading: weddingLoading } = useWedding();
    const t = useT();
    const [slots, setSlotsState] = useState<Slot[]>(loadSlots);
    const setSlots = (next: Slot[]) => {
        setSlotsState(next);
        try { localStorage.setItem(LS_SLOTS, JSON.stringify(next)); } catch { /* storage full or blocked */ }
    };
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingSlot, setEditingSlot] = useState<Slot | null>(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const { toast } = useToast();

    const sorted = [...slots].sort((a, b) => a.time.localeCompare(b.time));

    const openAdd = () => {
        setEditingSlot(null);
        setForm(EMPTY_FORM);
        setIsDialogOpen(true);
    };

    const openEdit = (slot: Slot) => {
        setEditingSlot(slot);
        setForm({ time: slot.time, activity: slot.activity, pic: slot.pic, notes: slot.notes, category: slot.category });
        setIsDialogOpen(true);
    };

    const handleSave = () => {
        if (!form.time || !form.activity) return;
        if (editingSlot) {
            setSlots(slots.map(s => s.id === editingSlot.id ? { ...s, ...form } : s));
            toast({ title: t("common.updated"), description: t("timetable.slotUpdated"), variant: "success" });
        } else {
            const newId = Math.max(0, ...slots.map(s => s.id)) + 1;
            setSlots([...slots, { id: newId, ...form }]);
            toast({ title: t("common.success"), description: t("timetable.slotAdded"), variant: "success" });
        }
        setIsDialogOpen(false);
    };

    const handleDelete = (id: number) => {
        setSlots(slots.filter(s => s.id !== id));
        setIsDialogOpen(false);
        toast({ title: t("timetable.slotDeleted"), description: t("timetable.slotDeletedBody"), variant: "success" });
    };

    const formatTime12 = (time: string) => {
        const [h, m] = time.split(":").map(Number);
        const ampm = h >= 12 ? t("timetable.pm") : t("timetable.am");
        const h12 = h % 12 || 12;
        return { hm: `${h12}:${String(m).padStart(2, "0")}`, ampm };
    };

    if (weddingLoading) return <Skeleton />;

    const first = sorted[0]?.time;
    const last = sorted[sorted.length - 1]?.time;

    return (
        <Page>
            <PageHeader
                title={t("timetable.title")}
                meta={sorted.length ? `${sorted.length} ${t("timetable.totalSlots").toLowerCase()} · ${first} – ${last}` : t("timetable.subtitle")}
                action={<AddButton label="Slot" onClick={openAdd} />}
            />

            <Panel>
                {sorted.length === 0 ? (
                    <Empty title={t("timetable.empty")} body={t("timetable.emptyBody")}>
                        <button className="jk-btn jk-btn-primary jk-btn-sm" onClick={openAdd}><Ico.plus size={15} /> {t("timetable.addSlot")}</button>
                    </Empty>
                ) : (
                    <ol>
                        {sorted.map((slot, i) => {
                            const tone = CATEGORY_TONE[slot.category];
                            const { hm, ampm } = formatTime12(slot.time);
                            const isLast = i === sorted.length - 1;
                            return (
                                <li key={slot.id}>
                                    <button type="button" className="jk-row" onClick={() => openEdit(slot)} style={{ alignItems: "stretch", gap: 0, padding: 0, minHeight: 56, borderTop: 0 }}>
                                        {/* time */}
                                        <span className="flex flex-col items-end justify-start text-right" style={{ width: 58, padding: "11px 8px 0 0", flexShrink: 0 }}>
                                            <span className="jk-num" style={{ fontSize: 13.5, lineHeight: 1.1 }}>{hm}</span>
                                            <span style={{ fontSize: 10, color: JK.ink500, fontWeight: 600, letterSpacing: 0.4 }}>{ampm}</span>
                                        </span>
                                        {/* rail */}
                                        <span className="relative flex justify-center" style={{ width: 16, flexShrink: 0 }} aria-hidden>
                                            <span className="absolute" style={{ top: i === 0 ? 16 : 0, bottom: isLast ? "calc(100% - 16px)" : 0, width: 1.5, background: "rgba(201,169,97,0.45)" }} />
                                            <span className="relative rounded-full" style={{ marginTop: 12, width: 9, height: 9, background: tone, boxShadow: "0 0 0 3px #FFFDF8" }} />
                                        </span>
                                        {/* body */}
                                        <span className="flex-1 min-w-0" style={{ padding: "9px 12px 9px 8px", borderBottom: isLast ? 0 : "1px solid rgba(15,76,58,0.07)" }}>
                                            <span className="flex items-center gap-2">
                                                <span className="jk-row-title flex-1 min-w-0" style={{ fontWeight: 600 }}>{slot.activity}</span>
                                                <span className="jk-tag" style={{ background: `${tone}14`, color: tone }}>{t(`timeCat.${slot.category}`)}</span>
                                            </span>
                                            {(slot.pic || slot.notes) && (
                                                <span className="jk-row-sub block">
                                                    {slot.pic}{slot.pic && slot.notes ? " · " : ""}{slot.notes}
                                                </span>
                                            )}
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ol>
                )}
            </Panel>

            <Dialog
                isOpen={isDialogOpen}
                onClose={() => setIsDialogOpen(false)}
                title={editingSlot ? t("timetable.editSlot") : t("timetable.addTitle")}
            >
                <form onSubmit={(e) => { e.preventDefault(); handleSave(); }} className="jk-form">
                    <div className="jk-form-row">
                        <Field label={t("timetable.time")}>
                            <input className="jk-input" type="time" value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} required />
                        </Field>
                        <Field label={t("timetable.category")}>
                            <select className="jk-input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value as Category })}>
                                {CATEGORIES.map(c => <option key={c} value={c}>{t(`timeCat.${c}`)}</option>)}
                            </select>
                        </Field>
                    </div>
                    <Field label={t("timetable.activity")}>
                        <input className="jk-input" value={form.activity} onChange={e => setForm({ ...form, activity: e.target.value })} placeholder={t("timetable.activityPlaceholder")} required />
                    </Field>
                    <Field label={t("timetable.pic")}>
                        <input className="jk-input" value={form.pic} onChange={e => setForm({ ...form, pic: e.target.value })} placeholder={t("timetable.picPlaceholder")} />
                    </Field>
                    <Field label={t("timetable.notes")}>
                        <input className="jk-input" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder={t("timetable.notesPlaceholder")} />
                    </Field>
                    <div className="flex gap-2">
                        {editingSlot && (
                            <button type="button" className="jk-btn jk-btn-danger" onClick={() => handleDelete(editingSlot.id)} aria-label={t("common.delete")}>
                                <Ico.trash size={15} />
                            </button>
                        )}
                        <button type="submit" className="jk-btn jk-btn-primary flex-1">
                            {editingSlot ? t("timetable.editSlot") : t("timetable.addSlot")}
                        </button>
                    </div>
                </form>
            </Dialog>
        </Page>
    );
}
