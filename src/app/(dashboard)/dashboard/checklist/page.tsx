"use client";

import { useMemo, useState } from "react";
import { Dialog } from "@/components/ui/custom-dialog";
import { useToast } from "@/components/ui/use-toast";
import {
  useChecklistTasks,
  useAddChecklistTask,
  useUpdateChecklistStatus,
  useDeleteChecklistTask,
  useSeedChecklist,
  STATUS_CYCLE,
  type ChecklistStatus,
  type ChecklistTask,
} from "@/lib/supabase/queries/checklist";
import { useWedding } from "@/components/providers/wedding-provider";
import { useUser } from "@/components/providers/user-provider";
import { createClient } from "@/lib/supabase/client";
import { logActivity } from "@/lib/activity-log";
import { Page, PageHeader, AddButton, Panel, Meter, Field, Empty, Skeleton, Ico, JK } from "@/components/ui/jk";

// ── Constants ─────────────────────────────────────────────────

const PHASES = [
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
  "Lain-lain",
];

type StatusFilter = ChecklistStatus | "all";

const STATUS_DESIGN: Record<ChecklistStatus, { label: string; bg: string; color: string; dot: string }> = {
  not_yet:     { label: "Belum",   bg: "rgba(232,185,49,0.16)", color: "#7A5C0B", dot: "#E8B931" },
  in_progress: { label: "Sedang",  bg: "rgba(31,143,181,0.13)", color: "#0F5E7A", dot: "#1F8FB5" },
  settle:      { label: "Selesai", bg: "rgba(63,168,106,0.15)", color: "#1F6B3D", dot: "#3FA86A" },
  kiv:         { label: "KIV",     bg: "rgba(226,122,63,0.15)", color: "#8C4416", dot: "#E27A3F" },
};

function nextStatus(s: ChecklistStatus): ChecklistStatus {
  const idx = STATUS_CYCLE.indexOf(s);
  return STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length] as ChecklistStatus;
}

// ── Row ───────────────────────────────────────────────────────

function ChecklistRow({ task, onStatusChange, onDelete }: {
  task: ChecklistTask;
  onStatusChange: (id: string, status: ChecklistStatus) => void;
  onDelete: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const meta = STATUS_DESIGN[task.status as ChecklistStatus] ?? STATUS_DESIGN.not_yet;
  const isDone = task.status === "settle";

  return (
    <div>
      <div className="jk-row" style={{ minHeight: 46, paddingRight: 4 }}>
        <button
          type="button"
          onClick={() => onStatusChange(task.id, nextStatus(task.status as ChecklistStatus))}
          className="jk-tag cursor-pointer border-0"
          style={{ background: meta.bg, color: meta.color, height: 24, minWidth: 66, justifyContent: "flex-start", gap: 5, padding: "0 8px" }}
          aria-label={`Status: ${meta.label}. Ketik untuk tukar`}
        >
          <span className="jk-dot" style={{ background: meta.dot }} />
          {meta.label}
        </button>
        <div
          className="flex-1 min-w-0"
          style={{
            fontSize: 13.5, lineHeight: 1.35, fontWeight: 500,
            color: isDone ? JK.ink300 : JK.ink,
            textDecoration: isDone ? "line-through" : "none",
          }}
        >
          {task.title}
        </div>
        {task.is_important && <span className="jk-dot" style={{ background: JK.rose }} title="Penting" />}
        <button
          type="button"
          className="jk-icon-btn"
          style={{ width: 32, height: 32 }}
          aria-expanded={expanded}
          aria-label="Pilihan"
          onClick={() => setExpanded((e) => !e)}
        >
          <Ico.more size={16} />
        </button>
      </div>

      {expanded && (
        <div className="flex flex-wrap items-center gap-1.5" style={{ padding: "0 12px 10px 12px" }}>
          {(Object.entries(STATUS_DESIGN) as [ChecklistStatus, (typeof STATUS_DESIGN)[ChecklistStatus]][]).map(([k, m]) => (
            <button
              key={k}
              type="button"
              aria-pressed={task.status === k}
              onClick={() => { onStatusChange(task.id, k); setExpanded(false); }}
              className="jk-chip"
              style={{ height: 28, fontSize: 12, ...(task.status === k ? { background: m.bg, color: m.color, borderColor: m.dot } : {}) }}
            >
              <span className="jk-dot" style={{ background: m.dot }} />
              {m.label}
            </button>
          ))}
          <button
            type="button"
            className="jk-btn jk-btn-danger jk-btn-sm ml-auto"
            style={{ height: 28 }}
            onClick={() => onDelete(task.id)}
          >
            <Ico.trash size={14} /> Padam
          </button>
        </div>
      )}
    </div>
  );
}

// ── Phase group ───────────────────────────────────────────────

function PhaseGroup({ phase, tasks, onStatusChange, onDelete }: {
  phase: string;
  tasks: ChecklistTask[];
  onStatusChange: (id: string, status: ChecklistStatus) => void;
  onDelete: (id: string) => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const done = tasks.filter((t) => t.status === "settle").length;

  return (
    <section>
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-expanded={!collapsed}
        className="jk-sec w-full cursor-pointer border-0 bg-transparent"
        style={{ padding: 0, alignItems: "center" }}
      >
        <span className="jk-sec-label">{phase}</span>
        <span className="flex items-center gap-1.5" style={{ fontSize: 11, color: JK.ink500, fontVariantNumeric: "tabular-nums" }}>
          {done}/{tasks.length}
          <span style={{ transform: collapsed ? "rotate(-90deg)" : "none", transition: "transform 150ms ease", display: "inline-flex" }}>
            <Ico.down size={14} />
          </span>
        </span>
      </button>
      {!collapsed && (
        <Panel className="jk-divide">
          {tasks.map((t) => (
            <ChecklistRow key={t.id} task={t} onStatusChange={onStatusChange} onDelete={onDelete} />
          ))}
        </Panel>
      )}
    </section>
  );
}

// ── Page ──────────────────────────────────────────────────────

export default function ChecklistPage() {
  const { weddingId } = useWedding();
  const { user } = useUser();
  const { toast } = useToast();
  const { data: tasks = [], isLoading } = useChecklistTasks();
  const addTask = useAddChecklistTask();
  const updateStatus = useUpdateChecklistStatus();
  const deleteTask = useDeleteChecklistTask();
  const seedChecklist = useSeedChecklist();

  const [filter, setFilter] = useState<StatusFilter>("all");
  const [modal, setModal] = useState(false);
  const [newTask, setNewTask] = useState({ task: "", phase: PHASES[0], notes: "" });

  const counts = useMemo(() => ({
    total: tasks.length,
    settle: tasks.filter((t) => t.status === "settle").length,
    in_progress: tasks.filter((t) => t.status === "in_progress").length,
    not_yet: tasks.filter((t) => t.status === "not_yet").length,
    kiv: tasks.filter((t) => t.status === "kiv").length,
  }), [tasks]);

  const pct = counts.total ? Math.round((counts.settle / counts.total) * 100) : 0;

  const filteredByPhase = useMemo(() => {
    const filtered = filter === "all" ? tasks : tasks.filter((t) => t.status === filter);
    const groups: Record<string, ChecklistTask[]> = {};
    for (const task of filtered) {
      const phase = task.phase || "Lain-lain";
      groups[phase] = [...(groups[phase] || []), task];
    }
    return PHASES.filter((p) => groups[p]?.length).map((p) => ({ phase: p, tasks: groups[p] }));
  }, [tasks, filter]);

  const handleStatusChange = async (id: string, status: ChecklistStatus) => {
    try {
      await updateStatus.mutateAsync({ id, status });
    } catch {
      toast({ title: "Ralat", variant: "error" });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Padam tugas ini?")) return;
    try {
      await deleteTask.mutateAsync(id);
    } catch {
      toast({ title: "Ralat", variant: "error" });
    }
  };

  const handleAdd = async () => {
    if (!newTask.task.trim()) {
      toast({ title: "Sila masukkan nama tugas", variant: "error" });
      return;
    }
    try {
      await addTask.mutateAsync({
        title: newTask.task,
        phase: newTask.phase,
      });
      toast({ title: "Tugas ditambah", variant: "default" });
      setModal(false);
      setNewTask({ task: "", phase: PHASES[0], notes: "" });
      if (weddingId && user) {
        const supabase = createClient();
        await logActivity({ supabase, weddingId, userId: user.id, action: "checklist.add", entityType: "checklist", entityName: newTask.task ?? "" });
      }
    } catch (err) {
      toast({ title: "Ralat", description: err instanceof Error ? err.message : "Cuba lagi", variant: "error" });
    }
  };

  const handleSeed = async () => {
    if (!confirm("Ini akan menambah senarai semak lalai. Teruskan?")) return;
    try {
      await seedChecklist.mutateAsync("ms");
      toast({ title: "Senarai semak lalai ditambah!", variant: "default" });
    } catch {
      toast({ title: "Ralat", variant: "error" });
    }
  };

  const FILTER_PILLS: { value: StatusFilter; label: string }[] = [
    { value: "all", label: "Semua" },
    { value: "not_yet", label: "Belum" },
    { value: "in_progress", label: "Sedang" },
    { value: "settle", label: "Selesai" },
    { value: "kiv", label: "KIV" },
  ];

  if (isLoading) return <Skeleton rows={6} />;

  return (
    <Page>
      <PageHeader
        title="Senarai Semak"
        meta={counts.total ? `${counts.settle} daripada ${counts.total} selesai` : "Langkah persiapan majlis"}
        action={<AddButton label="Tugas" onClick={() => setModal(true)} />}
      />

      {counts.total > 0 && (
        <>
          <div className="flex items-center gap-3 mb-3">
            <Meter pct={pct} color="#3FA86A" className="flex-1" />
            <span className="jk-num" style={{ fontSize: 13, color: JK.emerald }}>{pct}%</span>
          </div>

          <div className="jk-chips" role="group" aria-label="Tapis status">
            {FILTER_PILLS.map((p) => {
              const n = p.value === "all" ? counts.total : counts[p.value as ChecklistStatus] ?? 0;
              return (
                <button key={p.value} type="button" className="jk-chip" aria-pressed={filter === p.value} onClick={() => setFilter(p.value)}>
                  {p.value !== "all" && <span className="jk-dot" style={{ background: STATUS_DESIGN[p.value as ChecklistStatus].dot }} />}
                  {p.label}
                  <span className="jk-chip-count">{n}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {tasks.length === 0 && (
        <Panel>
          <Empty title="Belum ada senarai semak" body="Guna templat lalai yang tersusun ikut fasa, atau tambah sendiri.">
            <button className="jk-btn jk-btn-primary jk-btn-sm" onClick={handleSeed} disabled={seedChecklist.isPending}>Guna templat</button>
            <button className="jk-btn jk-btn-ghost jk-btn-sm" onClick={() => setModal(true)}><Ico.plus size={15} /> Tugas</button>
          </Empty>
        </Panel>
      )}

      {tasks.length > 0 && filteredByPhase.length === 0 && (
        <Panel className="mt-3"><Empty title="Tiada tugas dengan status ini" /></Panel>
      )}

      {filteredByPhase.map(({ phase, tasks: phaseTasks }) => (
        <PhaseGroup
          key={phase}
          phase={phase}
          tasks={phaseTasks}
          onStatusChange={handleStatusChange}
          onDelete={handleDelete}
        />
      ))}

      <Dialog isOpen={modal} onClose={() => setModal(false)} title="Tugas baharu">
        <div className="jk-form">
          <Field label="Nama tugas">
            <input className="jk-input" autoFocus placeholder="cth: Tempah katering" value={newTask.task}
              onChange={(e) => setNewTask((d) => ({ ...d, task: e.target.value }))} />
          </Field>
          <Field label="Fasa">
            <select className="jk-input" value={newTask.phase} onChange={(e) => setNewTask((d) => ({ ...d, phase: e.target.value }))}>
              {PHASES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </Field>
          <button className="jk-btn jk-btn-primary jk-btn-block" onClick={handleAdd} disabled={addTask.isPending}>
            {addTask.isPending ? "Menyimpan..." : "Simpan tugas"}
          </button>
        </div>
      </Dialog>
    </Page>
  );
}
