"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Dialog } from "@/components/ui/custom-dialog";
import { useToast } from "@/components/ui/use-toast";
import {
  useChecklistTasks,
  useAddChecklistTask,
  useUpdateChecklistStatus,
  useUpdateChecklistDetails,
  useDeleteChecklistTask,
  useSeedChecklist,
  type ChecklistStatus,
  type ChecklistTask,
} from "@/lib/supabase/queries/checklist";
import { useCoupleNames } from "@/lib/supabase/queries/rsvp";
import { useWedding } from "@/components/providers/wedding-provider";
import { useUser } from "@/components/providers/user-provider";
import { createClient } from "@/lib/supabase/client";
import { logActivity } from "@/lib/activity-log";
import { useLanguage } from "@/lib/i18n/language-context";
import { Page, Card, Btn, SheetField, inputSty, Skeleton, Ico } from "@/components/ui/jk";
import { NikahDocs } from "@/components/features/nikah-docs";

/* Senarai Semak — 1:1 with the artifact's ChecklistScreen / ChecklistRow / PicChip / PicFilter. */

const PHASE_ORDER = [
  "Dokumen & Pendaftaran Nikah",
  "Merisik & Bertunang",
  "12 - 6 bulan sebelum",
  "5 bulan sebelum",
  "4 bulan sebelum",
  "3 bulan sebelum",
  "2 bulan sebelum",
  "1 bulan sebelum",
  "2 minggu sebelum",
  "1 minggu sebelum",
  "2 - 3 hari sebelum",
  "1 hari sebelum",
  "Hari Majlis",
  "Selepas Majlis",
  "Lain-lain",
];
const DOK = "Dokumen & Pendaftaran Nikah";

const STATUS_META: Record<ChecklistStatus, { ms: string; en: string; dot: string; bg: string; text: string; cardBg: string; cardBorder: string }> = {
  not_yet: { ms: "Belum", en: "To do", dot: "#E6B96A", bg: "rgba(230,185,106,0.14)", text: "#8C6B0E", cardBg: "rgba(212,115,138,0.07)", cardBorder: "rgba(212,115,138,0.18)" },
  in_progress: { ms: "Sedang", en: "Doing", dot: "#8AA6B8", bg: "rgba(138,166,184,0.12)", text: "#0F5E7A", cardBg: "#FFFFFF", cardBorder: "rgba(156,77,99,0.10)" },
  settle: { ms: "Selesai", en: "Done", dot: "#7E9C7A", bg: "rgba(126,156,122,0.14)", text: "#1F6B3D", cardBg: "#FFFFFF", cardBorder: "rgba(156,77,99,0.08)" },
  kiv: { ms: "KIV", en: "KIV", dot: "#E39A7E", bg: "rgba(227,154,126,0.14)", text: "#8C4416", cardBg: "#FFFFFF", cardBorder: "rgba(156,77,99,0.10)" },
};
const ORDER: ChecklistStatus[] = ["not_yet", "in_progress", "settle", "kiv"];

const PIC_ORDER = ["", "P", "L", "B", "K"];
const PIC_COLOR: Record<string, [string, string]> = {
  P: ["#F8E9E4", "#9C4D63"], L: ["#E6EEE3", "#4F6A4C"], B: ["#F3DED8", "#86405A"], K: ["#EFE7DA", "#7A5A33"], "": ["transparent", "#B39CA2"],
};

type Names = { bride: string; groom: string } | null;
function picLabel(k: string, names: Names, en: boolean) {
  return ({ P: names?.bride || (en ? "Bride" : "Pengantin P"), L: names?.groom || (en ? "Groom" : "Pengantin L"), B: en ? "Both" : "Berdua", K: en ? "Family" : "Keluarga" } as Record<string, string>)[k] || (en ? "Who?" : "Siapa?");
}
const BULAN = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogos", "Sep", "Okt", "Nov", "Dis"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtTarikh = (iso: string, en: boolean) => { const d = new Date(iso + "T00:00:00"); return `${d.getDate()} ${(en ? MONTHS : BULAN)[d.getMonth()]} ${d.getFullYear()}`; };

export default function ChecklistPage() {
  const { weddingId } = useWedding();
  const { user } = useUser();
  const { toast } = useToast();
  const { lang } = useLanguage();
  const en = lang === "en";
  const L = (ms: string, e: string) => (en ? e : ms);
  const names = useCoupleNames();
  const { data: tasks = [], isLoading } = useChecklistTasks();
  const addTask = useAddChecklistTask();
  const updateStatus = useUpdateChecklistStatus();
  const updateDetails = useUpdateChecklistDetails();
  const deleteTask = useDeleteChecklistTask();
  const seed = useSeedChecklist();

  const [filter, setFilter] = useState<ChecklistStatus | "all">("all");
  const [picF, setPicF] = useState<string>("all");
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const [expanded, setExpanded] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ title: "", phase: PHASE_ORDER[2], note: "", pic: "", due: "", priority: "low" });

  const counts = useMemo(() => ({
    all: tasks.length,
    not_yet: tasks.filter((t) => t.status === "not_yet").length,
    in_progress: tasks.filter((t) => t.status === "in_progress").length,
    settle: tasks.filter((t) => t.status === "settle").length,
    kiv: tasks.filter((t) => t.status === "kiv").length,
  }), [tasks]);
  const pct = counts.all ? Math.round((counts.settle / counts.all) * 100) : 0;

  const phases = useMemo(() => {
    const extra = Array.from(new Set(tasks.map((t) => t.phase || "Lain-lain"))).filter((p) => !PHASE_ORDER.includes(p));
    return [...PHASE_ORDER, ...extra];
  }, [tasks]);

  const filtered = tasks.filter((t) => (filter === "all" || t.status === filter) && (picF === "all" || (t.pic || "") === picF));

  const setStatus = (id: string, status: ChecklistStatus) => updateStatus.mutate({ id, status }, { onError: () => toast({ title: L("Ralat", "Error"), variant: "error" }) });
  const setPic = (id: string, pic: string) => updateDetails.mutate({ id, pic }, {
    onError: () => toast({ title: L("Ralat", "Error"), description: L("Jalankan migrasi 013 untuk PIC.", "Run migration 013 to enable PIC."), variant: "error" }),
  });
  const remove = (t: ChecklistTask) => { if (confirm(L("Padam tugas ini?", "Delete this task?"))) deleteTask.mutate(t.id); };

  const save = async () => {
    if (!form.title.trim()) { toast({ title: L("Sila isi tajuk tugas", "Please enter a task title"), variant: "error" }); return; }
    try {
      await addTask.mutateAsync({ title: form.title.trim(), phase: form.phase, notes: form.note.trim(), pic: form.pic, due: form.due || null, important: form.priority === "high" });
      toast({ title: L("Tugas ditambah", "Task added"), variant: "success" });
      if (weddingId && user) await logActivity({ supabase: createClient(), weddingId, userId: user.id, action: "checklist.add", entityType: "checklist", entityName: form.title.trim() });
      setModal(false);
      setForm({ title: "", phase: PHASE_ORDER[2], note: "", pic: "", due: "", priority: "low" });
    } catch (err) {
      toast({ title: L("Ralat", "Error"), description: err instanceof Error ? err.message : "", variant: "error" });
    }
  };

  if (isLoading) return <Skeleton rows={6} />;

  const filterTabs: [ChecklistStatus | "all", string, number][] = [
    ["all", L("Semua", "All"), counts.all],
    ["not_yet", STATUS_META.not_yet[lang === "en" ? "en" : "ms"], counts.not_yet],
    ["in_progress", STATUS_META.in_progress[lang === "en" ? "en" : "ms"], counts.in_progress],
    ["settle", STATUS_META.settle[lang === "en" ? "en" : "ms"], counts.settle],
    ["kiv", "KIV", counts.kiv],
  ];
  const picOpts: [string, string][] = [["all", L("Semua orang", "Everyone")], ["P", picLabel("P", names, en)], ["L", picLabel("L", names, en)], ["B", picLabel("B", names, en)], ["K", picLabel("K", names, en)], ["", L("Belum ditetapkan", "Unassigned")]];

  return (
    <Page>
      <div data-screen-label="04 Senarai Semak">
        {/* Header */}
        <div style={{ padding: "8px 4px 14px", display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 className="font-heading" style={{ fontSize: 32, fontWeight: 700, color: "#2E1F24", letterSpacing: 0.5, lineHeight: 1, fontStyle: "italic" }}>{L("SENARAI SEMAK", "CHECKLIST")}</h1>
            <div style={{ fontSize: 12, color: "#7A6168", marginTop: 6, letterSpacing: 0.2 }}>{L("Jangan tertinggal sebarang persiapan penting.", "Don't miss any important preparation.")}</div>
          </div>
          <button onClick={() => setModal(true)} aria-label={L("Tambah tugas", "Add task")} title={L("Tambah tugas", "Add task")} className="tap"
            style={{ flexShrink: 0, width: 44, height: 44, borderRadius: 22, border: "none", background: "#D4738A", color: "#FDF5F2", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(212,115,138,0.3)", cursor: "pointer" }}>
            <Ico.plus size={20} color="#FDF5F2" sw={2.5} />
          </button>
        </div>

        {/* Progress */}
        <div style={{ padding: "4px 0 12px" }}>
          <Card ornate style={{ padding: "14px 16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <div style={{ fontSize: 13, color: "#2E1F24", fontWeight: 600 }}>{L("Kemajuan Keseluruhan", "Overall Progress")}</div>
              <div className="font-heading" style={{ fontSize: 22, color: "#D4738A", fontWeight: 600, fontStyle: "italic" }}>{pct}%</div>
            </div>
            <div style={{ height: 6, borderRadius: 3, background: "rgba(156,77,99,0.08)", margin: "10px 0 12px", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${pct}%`, background: "linear-gradient(90deg, #7E9C7A, #A9C2A5)", borderRadius: 3, transition: "width 0.4s ease" }} />
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", fontSize: 11.5, color: "#46343A" }}>
              {ORDER.map((k) => (
                <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <span style={{ width: 7, height: 7, borderRadius: "50%", background: STATUS_META[k].dot }} />
                  {STATUS_META[k][en ? "en" : "ms"]} <strong style={{ color: "#2E1F24", fontWeight: 700 }}>{counts[k]}</strong>
                </span>
              ))}
              <span style={{ marginLeft: "auto", color: "#7A6168" }}>{L("Jumlah", "Total")} <strong style={{ color: "#2E1F24", fontWeight: 700 }}>{counts.all}</strong></span>
            </div>
          </Card>
        </div>

        {/* Status filter */}
        <div className="ks-scroll" style={{ padding: "4px 0 12px", display: "flex", gap: 8, overflowX: "auto" }}>
          {filterTabs.map(([k, label, n]) => {
            const active = filter === k;
            return (
              <button key={k} onClick={() => setFilter(k)} className="tap" aria-pressed={active}
                style={{ flexShrink: 0, padding: "7px 14px", borderRadius: 20, border: active ? "1px solid transparent" : "1px solid rgba(156,77,99,0.2)", background: active ? "#D4738A" : "#FFFFFF", color: active ? "#FDF5F2" : "#2E1F24", fontSize: 12.5, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}>
                {label}
                <span style={{ fontSize: 11, fontWeight: 700, padding: "1px 7px", borderRadius: 10, background: active ? "rgba(255,255,255,0.22)" : "rgba(156,77,99,0.08)", color: active ? "#FDF5F2" : "#7A6168" }}>{n}</span>
              </button>
            );
          })}
        </div>

        {/* PIC filter */}
        <div className="ks-scroll" style={{ display: "flex", gap: 6, padding: "0 0 12px", overflowX: "auto", alignItems: "center" }}>
          <span style={{ fontSize: 11.5, color: "#7A6168", fontWeight: 600, flexShrink: 0 }}>PIC:</span>
          {picOpts.map(([k, l]) => (
            <button key={k || "none"} onClick={() => setPicF(k)} aria-pressed={picF === k} className="tap"
              style={{ flexShrink: 0, minHeight: 32, padding: "0 11px", borderRadius: 999, cursor: "pointer", fontSize: 12, fontWeight: 600, border: picF === k ? "1px solid transparent" : "1px solid rgba(156,77,99,0.18)", background: picF === k ? "#6F8A6C" : "#fff", color: picF === k ? "#fff" : "#4A3539" }}>
              {l}{k !== "all" && <span style={{ opacity: 0.7 }}> {tasks.filter((t) => (t.pic || "") === k).length}</span>}
            </button>
          ))}
        </div>

        {tasks.length === 0 && (
          <Card style={{ textAlign: "center", padding: "22px 16px" }}>
            <div className="font-heading" style={{ fontSize: 18, fontStyle: "italic", color: "#9C4D63", fontWeight: 600 }}>{L("Belum ada senarai semak", "No checklist yet")}</div>
            <div style={{ fontSize: 12.5, color: "#7A6168", marginTop: 4 }}>{L("Guna templat lalai yang tersusun ikut fasa, atau tambah sendiri.", "Use the default template sorted by phase, or add your own.")}</div>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 14 }}>
              <Btn kind="primary" onClick={() => seed.mutate(en ? "en" : "ms")} disabled={seed.isPending}>{L("Guna templat", "Use template")}</Btn>
              <Btn kind="ghost" icon={<Ico.plus size={15} />} onClick={() => setModal(true)}>{L("Tugas", "Task")}</Btn>
            </div>
          </Card>
        )}

        {/* Phases */}
        {phases.map((phase) => {
          const items = filtered.filter((t) => (t.phase || "Lain-lain") === phase);
          const isDok = phase === DOK;
          if (!items.length && !(isDok && tasks.length > 0 && filter === "all" && picF === "all")) return null;
          const isOpen = !closed[phase];
          const all = tasks.filter((t) => (t.phase || "Lain-lain") === phase);
          return (
            <div key={phase} style={{ marginBottom: 6 }}>
              <button onClick={() => setClosed((s) => ({ ...s, [phase]: !s[phase] }))} className="tap" aria-expanded={isOpen}
                style={{ width: "100%", background: "none", border: "none", padding: "14px 4px 6px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                  <span className="font-heading" style={{ fontSize: 16, fontWeight: 600, letterSpacing: 1.5, textTransform: "uppercase", color: "#2E1F24", textAlign: "left" }}>{phase}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 10, background: "rgba(156,77,99,0.08)", color: "#7A6168", flexShrink: 0 }}>
                    {all.filter((t) => t.status === "settle").length}/{all.length}
                  </span>
                </div>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2E1F24" strokeWidth="2" strokeLinecap="round" style={{ transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s", flexShrink: 0 }}>
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
              {isOpen && isDok && (
                <>
                  <div style={{ margin: "0 0 8px", padding: "8px 12px", borderRadius: 10, background: "rgba(157,181,154,0.18)", fontSize: 12, color: "#4A3539", lineHeight: 1.5 }}>
                    {L("Syarat dan prosedur berbeza ikut negeri. Semak dengan pejabat agama negeri anda.", "Requirements and procedures differ by state. Check with your state religious office.")}{" "}
                    <Link href="/dashboard/blog/prosedur-nikah" style={{ color: "#9C4D63", fontWeight: 700, fontSize: 12, textDecoration: "underline" }}>{L("Baca panduan prosedur nikah", "Read the nikah procedure guide")}</Link>
                  </div>
                  <NikahDocs />
                </>
              )}
              {isOpen && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {items.map((t) => (
                    <Row key={t.id} task={t} en={en} names={names} expanded={expanded === t.id}
                      onToggleExpand={() => setExpanded(expanded === t.id ? null : t.id)}
                      onSetStatus={(s) => setStatus(t.id, s)} onSetPic={(p) => setPic(t.id, p)} onDelete={() => remove(t)} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* New task (artifact NewItemModal 'task-new') */}
      <Dialog isOpen={modal} onClose={() => setModal(false)} title={L("Tugas Baharu", "New Task")}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <SheetField label={L("Tajuk tugas", "Task title")}>
            <input style={inputSty} placeholder={L("cth: Tempah jurugambar", "e.g. Book a photographer")} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </SheetField>
          <SheetField label={L("Bila", "When")}>
            <select style={inputSty} value={form.phase} onChange={(e) => setForm({ ...form, phase: e.target.value })}>
              {PHASE_ORDER.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </SheetField>
          <SheetField label={L("Nota (pilihan)", "Note (optional)")}>
            <input style={inputSty} placeholder={L("cth: Minta sebut harga dari 3 vendor", "e.g. Get quotes from 3 vendors")} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </SheetField>
          <SheetField label={L("Siapa bertanggungjawab", "Who's responsible")}>
            <select style={inputSty} value={form.pic} onChange={(e) => setForm({ ...form, pic: e.target.value })}>
              <option value="">{L("Belum ditetapkan", "Unassigned")}</option>
              <option value="P">{L("Pengantin perempuan", "Bride")}</option>
              <option value="L">{L("Pengantin lelaki", "Groom")}</option>
              <option value="B">{L("Berdua", "Both")}</option>
              <option value="K">{L("Keluarga", "Family")}</option>
            </select>
          </SheetField>
          <SheetField label={L("Tarikh", "Date")}>
            <input style={inputSty} type="date" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} />
          </SheetField>
          <SheetField label={L("Keutamaan", "Priority")}>
            <select style={inputSty} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="low">{L("Biasa", "Normal")}</option>
              <option value="med">{L("Sederhana", "Medium")}</option>
              <option value="high">{L("Penting", "Important")}</option>
            </select>
          </SheetField>
          <div style={{ marginTop: 8 }}>
            <Btn kind="primary" full onClick={save} disabled={addTask.isPending}>{L("Simpan", "Save")}</Btn>
          </div>
        </div>
      </Dialog>
    </Page>
  );
}

function Row({ task, en, names, expanded, onToggleExpand, onSetStatus, onSetPic, onDelete }: {
  task: ChecklistTask; en: boolean; names: Names; expanded: boolean;
  onToggleExpand: () => void; onSetStatus: (s: ChecklistStatus) => void; onSetPic: (p: string) => void; onDelete: () => void;
}) {
  const meta = STATUS_META[task.status] ?? STATUS_META.not_yet;
  const isDone = task.status === "settle";
  const k = task.pic || "";
  const [pbg, pfg] = PIC_COLOR[k] ?? PIC_COLOR[""];
  const next = PIC_ORDER[(PIC_ORDER.indexOf(k) + 1) % PIC_ORDER.length];
  const iconBtn: React.CSSProperties = { flexShrink: 0, width: 28, height: 28, borderRadius: 14, border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", marginTop: -2 };
  return (
    <div style={{ background: meta.cardBg, border: `1px solid ${meta.cardBorder}`, borderRadius: 14, padding: 12, display: "flex", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
      <button onClick={() => onSetStatus(ORDER[(ORDER.indexOf(task.status) + 1) % ORDER.length])} className="tap" aria-label={`Status: ${meta.ms}`}
        style={{ flexShrink: 0, marginTop: 1, padding: "4px 9px 4px 18px", borderRadius: 10, border: "none", cursor: "pointer", background: meta.bg, color: meta.text, fontSize: 11, fontWeight: 700, position: "relative", minWidth: 64, textAlign: "left" }}>
        <span style={{ position: "absolute", left: 7, top: "50%", transform: "translateY(-50%)", width: 7, height: 7, borderRadius: "50%", background: meta.dot }} />
        {en ? meta.en : meta.ms}
      </button>
      <div style={{ flex: 1, minWidth: 0, paddingTop: 2 }}>
        <div style={{ fontSize: 13.5, fontWeight: 500, lineHeight: 1.4, color: isDone ? "#B39CA2" : "#2E1F24", textDecoration: isDone ? "line-through" : "none", textWrap: "pretty" }}>
          {task.title}
          {task.is_important && !isDone && <span title={en ? "Important" : "Penting"} style={{ display: "inline-block", width: 6, height: 6, borderRadius: 3, background: "#A8566C", marginLeft: 6, verticalAlign: "middle" }} />}
        </div>
        {(task.notes || task.due) && (
          <div style={{ fontSize: 12, color: "#7A6168", marginTop: 3, lineHeight: 1.4 }}>
            {task.due && <span>{fmtTarikh(task.due, en)}</span>}
            {task.due && task.notes && " · "}
            {task.notes && <span>{task.notes}</span>}
          </div>
        )}
        <div>
          <button onClick={() => onSetPic(next)} className="tap" title={en ? "Change who's responsible" : "Tukar siapa bertanggungjawab"} aria-label={"PIC: " + picLabel(k, names, en)}
            style={{ marginTop: 6, marginRight: 6, minHeight: 26, padding: "0 9px", borderRadius: 999, cursor: "pointer", fontSize: 11, fontWeight: 600, border: k ? "1px solid transparent" : "1px dashed rgba(156,77,99,0.3)", background: pbg, color: pfg, display: "inline-flex", alignItems: "center", gap: 4, verticalAlign: "middle" }}>
            <Ico.users size={11} color={pfg} /> {picLabel(k, names, en)}
          </button>
        </div>
      </div>
      <button onClick={onToggleExpand} className="tap" style={iconBtn} aria-expanded={expanded} aria-label={en ? "Options" : "Pilihan"}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7A6168" strokeWidth="2" strokeLinecap="round" style={{ transform: expanded ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}><polyline points="6 9 12 15 18 9" /></svg>
      </button>
      <button onClick={onDelete} className="tap" style={iconBtn} aria-label={en ? "Delete" : "Padam"}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#7A6168" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" /><path d="M10 11v6M14 11v6" /></svg>
      </button>
      {expanded && (
        <div style={{ flexBasis: "100%", marginTop: 6, paddingTop: 10, borderTop: "0.5px solid rgba(156,77,99,0.1)", display: "flex", gap: 6, flexWrap: "wrap" }}>
          {ORDER.map((s) => {
            const m = STATUS_META[s];
            return (
              <button key={s} onClick={() => { onSetStatus(s); onToggleExpand(); }} className="tap"
                style={{ padding: "6px 11px", borderRadius: 10, border: task.status === s ? `1.5px solid ${m.dot}` : "1px solid rgba(156,77,99,0.15)", background: task.status === s ? m.bg : "#FFFFFF", color: m.text, fontSize: 11.5, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5 }}>
                <span style={{ width: 7, height: 7, borderRadius: "50%", background: m.dot }} />
                {en ? `Mark ${m.en}` : `Tandakan ${m.ms}`}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
