"use client";

import { useState } from "react";
import { Dialog } from "@/components/ui/custom-dialog";
import { useToast } from "@/components/ui/use-toast";
import {
  useEvents,
  useAddEvent,
  useUpdateEvent,
  useDeleteEvent,
  calcDaysLeft,
  formatDate,
  type DbEvent,
} from "@/lib/supabase/queries/events";
import { useWedding } from "@/components/providers/wedding-provider";
import { useUser } from "@/components/providers/user-provider";
import { createClient } from "@/lib/supabase/client";
import { logActivity } from "@/lib/activity-log";
import { useLanguage } from "@/lib/i18n/language-context";
import { SongketStrip } from "@/components/ui/songket-strip";
import { Page, PageHeader, AddButton, Panel, Field, Empty, Skeleton, Ico, JK } from "@/components/ui/jk";

const EVENT_TYPES = ["Nikah", "Tunang", "Resepsi"] as const;
const TYPE_TONE: Record<string, string> = { Nikah: "#0F4C3A", Tunang: "#7A1F1F", Resepsi: "#9A7B2A" };

type EventForm = { name: string; date: string; type: string };
const EMPTY_FORM: EventForm = { name: "", date: "", type: EVENT_TYPES[0] };

type T = (k: string, v?: Record<string, string | number>) => string;

function DaysTag({ days, t }: { days: number; t: T }) {
  if (days < 0) return <span className="jk-tag" style={{ background: "rgba(107,96,69,0.1)", color: JK.ink500 }}>{t("majlis.passed")}</span>;
  if (days === 0) return <span className="jk-tag" style={{ background: JK.emerald, color: JK.cream }}>{t("majlis.today")}</span>;
  const tone = days <= 30 ? { bg: JK.roseSoft, c: JK.rose } : days <= 90 ? { bg: "rgba(201,169,97,0.18)", c: "#7A5C0B" } : { bg: JK.emeraldSoft, c: JK.emerald };
  return <span className="jk-tag" style={{ background: tone.bg, color: tone.c }}>{t("majlis.daysLeft", { days })}</span>;
}

export default function MajlisPage() {
  const { toast } = useToast();
  const { weddingId, isLoading: weddingLoading } = useWedding();
  const { user } = useUser();
  const { lang, t } = useLanguage();
  const { data: events = [], isLoading } = useEvents();
  const addEvent = useAddEvent();
  const updateEvent = useUpdateEvent();
  const deleteEvent = useDeleteEvent();

  // Dialog state: null = closed, "add" = add mode, DbEvent = edit mode
  const [dialog, setDialog] = useState<null | "add" | DbEvent>(null);
  const [form, setForm] = useState<EventForm>(EMPTY_FORM);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setDialog("add");
  };

  const openEdit = (event: DbEvent) => {
    setForm({ name: event.name, date: event.date ?? "", type: event.type ?? EVENT_TYPES[0] });
    setDialog(event);
  };

  const closeDialog = () => {
    setDialog(null);
    setForm(EMPTY_FORM);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.date) {
      toast({ title: t("majlis.fillNameDate"), variant: "error" });
      return;
    }
    try {
      if (dialog === "add") {
        const newEv = await addEvent.mutateAsync({ name: form.name.trim(), date: form.date, type: form.type });
        toast({ title: t("majlis.addedToast"), variant: "success" });
        if (weddingId && user) {
          const supabase = createClient();
          await logActivity({ supabase, weddingId, userId: user.id, action: "event.add", entityType: "event", entityName: newEv.name });
        }
      } else if (dialog && typeof dialog === "object") {
        await updateEvent.mutateAsync({ id: dialog.id, name: form.name.trim(), date: form.date, type: form.type });
        toast({ title: t("majlis.updatedToast"), variant: "success" });
        if (weddingId && user) {
          const supabase = createClient();
          await logActivity({ supabase, weddingId, userId: user.id, action: "event.update", entityType: "event", entityName: form.name.trim() });
        }
      }
      closeDialog();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t("common.tryAgain");
      toast({ title: t("common.error"), description: msg, variant: "error" });
    }
  };

  const handleDelete = async (id: string) => {
    const eventToDelete = events.find(e => e.id === id);
    try {
      await deleteEvent.mutateAsync(id);
      toast({ title: t("majlis.deletedToast"), variant: "default" });
      setDeleteConfirm(null);
      if (weddingId && user) {
        const supabase = createClient();
        await logActivity({ supabase, weddingId, userId: user.id, action: "event.delete", entityType: "event", entityName: eventToDelete?.name });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t("common.tryAgain");
      toast({ title: t("common.error"), description: msg, variant: "error" });
    }
  };

  const isMutating = addEvent.isPending || updateEvent.isPending;
  const isEditMode = dialog !== null && dialog !== "add";
  const dialogTitle = isEditMode ? t("majlis.dialogEditTitle") : t("majlis.dialogAddTitle");

  const sorted = [...events].sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));
  const nextEvent = sorted.find((e) => e.date && calcDaysLeft(e.date) >= 0) ?? null;

  if (weddingLoading || isLoading) return <Skeleton rows={3} />;

  const locale = lang === "en" ? "en-GB" : "ms-MY";

  return (
    <Page>
      <PageHeader
        back="/dashboard"
        title={t("majlis.title")}
        meta={`${events.length} ${events.length === 1 ? t("majlis.oneEvent") : t("majlis.manyEvents")}`}
        action={<AddButton label="Majlis" onClick={openAdd} />}
      />

      {nextEvent && (
        <div className="jk-hero mb-3">
          <SongketStrip height={8} color="#D8BF85" accent="#9A7B2A" />
          <div className="flex items-end gap-3" style={{ padding: "8px 14px 12px" }}>
            <span className="font-heading font-semibold" style={{ fontSize: 48, lineHeight: 0.92, fontVariantNumeric: "tabular-nums" }}>
              {calcDaysLeft(nextEvent.date!)}
            </span>
            <div className="flex-1 min-w-0" style={{ paddingBottom: 2 }}>
              <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "rgba(235,221,180,0.85)" }}>{t("majlis.nearest")}</div>
              <div className="font-heading italic font-semibold truncate" style={{ fontSize: 19, lineHeight: 1.15 }}>{nextEvent.name}</div>
            </div>
            <div style={{ fontSize: 11.5, color: "rgba(235,221,180,0.85)", paddingBottom: 4, whiteSpace: "nowrap" }}>{formatDate(nextEvent.date!, lang)}</div>
          </div>
        </div>
      )}

      <Panel>
        {events.length === 0 ? (
          <Empty title={t("majlis.emptyTitle")} body={t("majlis.emptySubtitle")}>
            <button className="jk-btn jk-btn-primary jk-btn-sm" onClick={openAdd}><Ico.plus size={15} /> {t("majlis.addFirst")}</button>
          </Empty>
        ) : (
          sorted.map((event) => {
            const days = event.date ? calcDaysLeft(event.date) : null;
            const tone = TYPE_TONE[event.type ?? ""] ?? JK.ink500;
            const d = event.date ? new Date(event.date + "T00:00:00") : null;
            return (
              <button key={event.id} type="button" className="jk-row" onClick={() => openEdit(event)} style={{ opacity: days !== null && days < 0 ? 0.65 : 1 }}>
                <span
                  className="flex flex-col items-center justify-center rounded-lg flex-shrink-0"
                  style={{ width: 40, height: 40, background: `${tone}12`, color: tone }}
                >
                  {d ? (
                    <>
                      <span className="jk-num" style={{ fontSize: 15, lineHeight: 1, color: tone }}>{d.getDate()}</span>
                      <span style={{ fontSize: 9.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.4, marginTop: 1 }}>
                        {d.toLocaleDateString(locale, { month: "short" })}
                      </span>
                    </>
                  ) : (
                    <Ico.calendar size={16} />
                  )}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="jk-row-title" style={{ fontWeight: 600 }}>{event.name}</span>
                    {event.type && <span style={{ fontSize: 11, color: tone, fontWeight: 600, flexShrink: 0 }}>· {t(`eventType.${event.type}`)}</span>}
                  </div>
                  <div className="jk-row-sub">{event.date ? formatDate(event.date, lang) : t("majlis.dateNotSet")}</div>
                </div>
                {days !== null && <DaysTag days={days} t={t as T} />}
              </button>
            );
          })
        )}
      </Panel>

      {/* ── Add / Edit ── */}
      <Dialog isOpen={dialog !== null} onClose={closeDialog} title={dialogTitle}>
        <div className="jk-form">
          <Field label={t("majlis.nameLabel")}>
            <input className="jk-input" placeholder={t("majlis.namePlaceholder")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
          </Field>
          <Field label={t("majlis.dateLabel")}>
            <input className="jk-input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>
          <div className="jk-field">
            <span className="jk-label">{t("majlis.typeLabel")}</span>
            <div className="flex gap-1.5" role="radiogroup" aria-label={t("majlis.typeLabel")}>
              {EVENT_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  role="radio"
                  aria-checked={form.type === type}
                  onClick={() => setForm({ ...form, type })}
                  className="jk-chip flex-1 justify-center"
                  style={{ height: 38, borderRadius: 10 }}
                >
                  {t(`eventType.${type}`)}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            {isEditMode && (
              <button
                type="button"
                className="jk-btn jk-btn-danger"
                aria-label={t("common.delete")}
                onClick={() => { const id = (dialog as DbEvent).id; closeDialog(); setDeleteConfirm(id); }}
              >
                <Ico.trash size={15} />
              </button>
            )}
            <button className="jk-btn jk-btn-primary flex-1" onClick={handleSave} disabled={isMutating}>
              {isMutating ? t("common.saving") : isEditMode ? t("common.saveChanges") : t("majlis.saveAdd")}
            </button>
          </div>
        </div>
      </Dialog>

      {/* ── Delete confirmation ── */}
      <Dialog isOpen={deleteConfirm !== null} onClose={() => setDeleteConfirm(null)} title={t("majlis.dialogDeleteTitle")}>
        <p style={{ fontSize: 13.5, color: JK.ink500, marginBottom: 14 }}>{t("majlis.dialogDeleteBody")}</p>
        <div className="flex gap-2">
          <button className="jk-btn jk-btn-ghost flex-1" onClick={() => setDeleteConfirm(null)}>{t("common.cancel")}</button>
          <button
            className="jk-btn flex-1"
            style={{ background: "#9B2D2D", color: JK.cream }}
            onClick={() => deleteConfirm && handleDelete(deleteConfirm)}
            disabled={deleteEvent.isPending}
          >
            {deleteEvent.isPending ? t("common.deleting") : t("majlis.yesDelete")}
          </button>
        </div>
      </Dialog>
    </Page>
  );
}
