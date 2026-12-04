"use client";

import { useEffect, useState } from "react";
import { Dialog } from "@/components/ui/custom-dialog";
import { useToast } from "@/components/ui/use-toast";
import {
  useEvents,
  useAddEvent,
  useUpdateEvent,
  useDeleteEvent,
  type DbEvent,
} from "@/lib/supabase/queries/events";
import { useWedding } from "@/components/providers/wedding-provider";
import { useUser } from "@/components/providers/user-provider";
import { createClient } from "@/lib/supabase/client";
import { logActivity } from "@/lib/activity-log";
import { useLanguage } from "@/lib/i18n/language-context";
import { SongketStrip } from "@/components/ui/songket-strip";
import { Page, ScreenHeader, DashedAdd, Pill, Btn, SheetField, inputSty, Skeleton, Ico, fmtMyr, type PillTone } from "@/components/ui/jk";

/* Majlis — 1:1 with the artifact's MajlisScreen / MajlisCard / EventModal. */

const EVENT_TYPES = ["Tunang", "Nikah", "Resepsi", "Bertandang", "Lain"] as const;
const KIND_STYLE: Record<string, { strip: string; tag: PillTone }> = {
  Tunang: { strip: "#C26F84", tag: "rose" },
  Nikah: { strip: "#9C4D63", tag: "emerald" },
  Resepsi: { strip: "#88A385", tag: "gold" },
  Bertandang: { strip: "#B4687D", tag: "rose" },
};
const KIND_LABEL: Record<string, [string, string]> = {
  Tunang: ["Tunang", "Engagement"],
  Nikah: ["Akad Nikah", "Solemnisation"],
  Resepsi: ["Bersanding", "Reception"],
  Bertandang: ["Bertandang", "Groom's reception"],
  Lain: ["Lain-lain", "Other"],
};
const HARI = [["Ahad", "Sun"], ["Isnin", "Mon"], ["Selasa", "Tue"], ["Rabu", "Wed"], ["Khamis", "Thu"], ["Jumaat", "Fri"], ["Sabtu", "Sat"]];
const BULAN = [["Jan", "Jan"], ["Feb", "Feb"], ["Mac", "Mar"], ["Apr", "Apr"], ["Mei", "May"], ["Jun", "Jun"], ["Jul", "Jul"], ["Ogos", "Aug"], ["Sep", "Sep"], ["Okt", "Oct"], ["Nov", "Nov"], ["Dis", "Dec"]];

type Form = { name: string; date: string; type: string; time: string; venue: string; guests: string; budget: string };
const EMPTY: Form = { name: "", date: "", type: "Nikah", time: "", venue: "", guests: "", budget: "" };

function countdown(iso: string) {
  const diff = Math.max(0, new Date(iso + "T00:00:00").getTime() - Date.now());
  return { d: Math.floor(diff / 86400000), h: Math.floor((diff % 86400000) / 3600000), m: Math.floor((diff % 3600000) / 60000), total: diff };
}
function useCountdown(iso: string | null) {
  const [t, setT] = useState(() => (iso ? countdown(iso) : { d: 0, h: 0, m: 0, total: 0 }));
  useEffect(() => {
    if (!iso) return;
    setT(countdown(iso));
    const id = setInterval(() => setT(countdown(iso)), 1000);
    return () => clearInterval(id);
  }, [iso]);
  return t;
}

export default function MajlisPage() {
  const { toast } = useToast();
  const { weddingId, isLoading: weddingLoading } = useWedding();
  const { user } = useUser();
  const { lang, t } = useLanguage();
  const en = lang === "en";
  const L = (ms: string, e: string) => (en ? e : ms);
  const { data: events = [], isLoading } = useEvents();
  const addEvent = useAddEvent();
  const updateEvent = useUpdateEvent();
  const deleteEvent = useDeleteEvent();

  const [detail, setDetail] = useState<DbEvent | null>(null);
  const [dialog, setDialog] = useState<null | "add" | DbEvent>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [confirmDel, setConfirmDel] = useState<DbEvent | null>(null);

  const log = async (action: string, name?: string) => {
    if (weddingId && user) await logActivity({ supabase: createClient(), weddingId, userId: user.id, action, entityType: "event", entityName: name });
  };

  const openAdd = () => { setForm(EMPTY); setDialog("add"); };
  const openEdit = (e: DbEvent) => {
    setDetail(null);
    setForm({
      name: e.name, date: e.date ?? "", type: e.type ?? "Nikah", time: e.time ?? "", venue: e.venue ?? "",
      guests: e.guests != null ? String(e.guests) : "", budget: e.budget != null ? String(e.budget) : "",
    });
    setDialog(e);
  };

  const save = async () => {
    if (!form.name.trim() || !form.date) { toast({ title: t("majlis.fillNameDate"), variant: "error" }); return; }
    const payload = {
      name: form.name.trim(), date: form.date, type: form.type,
      time: form.time.trim() || null, venue: form.venue.trim() || null,
      guests: form.guests ? Number(form.guests) : null, budget: form.budget ? Number(form.budget) : null,
    };
    try {
      if (dialog === "add") {
        const ev = await addEvent.mutateAsync(payload);
        toast({ title: t("majlis.addedToast"), variant: "success" });
        await log("event.add", ev.name);
      } else if (dialog) {
        await updateEvent.mutateAsync({ id: dialog.id, ...payload });
        toast({ title: t("majlis.updatedToast"), variant: "success" });
        await log("event.update", payload.name);
      }
      setDialog(null);
    } catch (err) {
      toast({ title: t("common.error"), description: err instanceof Error ? err.message : t("common.tryAgain"), variant: "error" });
    }
  };

  const remove = async (e: DbEvent) => {
    try {
      await deleteEvent.mutateAsync(e.id);
      toast({ title: t("majlis.deletedToast") });
      setConfirmDel(null);
      await log("event.delete", e.name);
    } catch (err) {
      toast({ title: t("common.error"), description: err instanceof Error ? err.message : t("common.tryAgain"), variant: "error" });
    }
  };

  const share = async (e: DbEvent) => {
    const text = [e.name, e.date ? fmtLong(e.date, en) : "", e.time ?? "", e.venue ?? ""].filter(Boolean).join("\n");
    try {
      if (navigator.share) await navigator.share({ title: e.name, text });
      else { await navigator.clipboard.writeText(text); toast({ title: L("Disalin", "Copied"), variant: "success" }); }
    } catch { /* cancelled */ }
  };

  if (weddingLoading || isLoading) return <Skeleton rows={3} />;

  const sorted = [...events].sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));
  const busy = addEvent.isPending || updateEvent.isPending;

  return (
    <Page>
      <div data-screen-label="02 Majlis">
        <ScreenHeader title={L("Majlis", "Events")} subtitle={L("Atur acara perkahwinan anda", "Arrange your wedding events")} />
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {sorted.map((e) => <MajlisCard key={e.id} event={e} en={en} onTap={() => setDetail(e)} />)}
          <DashedAdd onClick={openAdd}>{L("Tambah majlis baharu", "Add a new event")}</DashedAdd>
        </div>
      </div>

      {/* Event detail (artifact EventModal) */}
      <Dialog isOpen={!!detail} onClose={() => setDetail(null)} title={detail ? kindLabel(detail.type, en) : ""}>
        {detail && <EventDetail event={detail} en={en} onEdit={() => openEdit(detail)} onShare={() => share(detail)} />}
      </Dialog>

      {/* New / edit (artifact NewItemModal 'event-new') */}
      <Dialog isOpen={dialog !== null} onClose={() => setDialog(null)} title={dialog === "add" ? L("Majlis Baharu", "New Event") : L("Sunting Majlis", "Edit Event")}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <SheetField label={L("Nama majlis", "Event name")}>
            <input style={inputSty} placeholder={L("cth: Khatam", "e.g. Khatam")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </SheetField>
          <SheetField label={L("Jenis", "Type")}>
            <select style={inputSty} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {EVENT_TYPES.map((k) => <option key={k} value={k}>{kindLabel(k, en)}</option>)}
            </select>
          </SheetField>
          <SheetField label={L("Tarikh", "Date")}>
            <input style={inputSty} type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </SheetField>
          <SheetField label={L("Masa", "Time")}>
            <input style={inputSty} placeholder={L("10:00 pagi - 4:00 petang", "10:00 am - 4:00 pm")} value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
          </SheetField>
          <SheetField label={L("Lokasi", "Venue")}>
            <input style={inputSty} value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} />
          </SheetField>
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ flex: 1 }}>
              <SheetField label={L("Tetamu dijemput", "Guests invited")}>
                <input style={inputSty} type="number" inputMode="numeric" value={form.guests} onChange={(e) => setForm({ ...form, guests: e.target.value })} />
              </SheetField>
            </div>
            <div style={{ flex: 1 }}>
              <SheetField label={L("Bajet (RM)", "Budget (RM)")}>
                <input style={inputSty} type="number" inputMode="decimal" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
              </SheetField>
            </div>
          </div>
          <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
            {dialog && dialog !== "add" && (
              <Btn kind="danger" icon={<Ico.trash size={16} />} onClick={() => { const d = dialog; setDialog(null); setConfirmDel(d); }} />
            )}
            <Btn kind="primary" full onClick={save} disabled={busy}>{busy ? t("common.saving") : L("Simpan", "Save")}</Btn>
          </div>
        </div>
      </Dialog>

      <Dialog isOpen={!!confirmDel} onClose={() => setConfirmDel(null)} title={t("majlis.dialogDeleteTitle")}>
        <p style={{ fontSize: 13.5, color: "#7A6168", marginBottom: 14 }}>{t("majlis.dialogDeleteBody")}</p>
        <div style={{ display: "flex", gap: 8 }}>
          <Btn kind="ghost" style={{ flex: 1 }} onClick={() => setConfirmDel(null)}>{t("common.cancel")}</Btn>
          <Btn kind="primary" style={{ flex: 1 }} onClick={() => confirmDel && remove(confirmDel)} disabled={deleteEvent.isPending}>
            {deleteEvent.isPending ? t("common.deleting") : t("majlis.yesDelete")}
          </Btn>
        </div>
      </Dialog>
    </Page>
  );
}

function kindLabel(type: string | null, en: boolean) {
  const l = KIND_LABEL[type ?? ""];
  return l ? l[en ? 1 : 0] : type ?? "";
}
function fmtLong(iso: string, en: boolean) {
  const d = new Date(iso + "T00:00:00");
  return `${HARI[d.getDay()][en ? 1 : 0]} · ${d.getDate()} ${BULAN[d.getMonth()][en ? 1 : 0]} ${d.getFullYear()}`;
}

function MajlisCard({ event, onTap, en }: { event: DbEvent; onTap: () => void; en: boolean }) {
  const t = useCountdown(event.date);
  const d = event.date ? new Date(event.date + "T00:00:00") : null;
  const past = !!d && t.total === 0 && d < new Date();
  const colors = KIND_STYLE[event.type ?? ""] ?? { strip: "#4A3539", tag: "cream" as PillTone };
  const meta = { fontSize: 12, color: "#7A6168", display: "flex", alignItems: "center", gap: 6 } as const;
  return (
    <div
      onClick={onTap}
      className="tap"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onTap()}
      style={{ cursor: "pointer", background: "#fff", borderRadius: 18, overflow: "hidden", border: "1px solid rgba(156,77,99,0.08)", boxShadow: "0 8px 24px rgba(156,77,99,0.06)" }}
    >
      <div style={{ display: "flex" }}>
        <div style={{ width: 76, padding: "14px 8px", background: "linear-gradient(180deg, #9C4D63, #6E3349)", color: "#FDF5F2", textAlign: "center", position: "relative", flexShrink: 0 }}>
          {d ? (
            <>
              <div style={{ fontSize: 10, letterSpacing: 1.5, opacity: 0.7 }}>{HARI[d.getDay()][en ? 1 : 0].toUpperCase()}</div>
              <div className="font-heading" style={{ fontSize: 32, fontWeight: 600, lineHeight: 1, marginTop: 2 }}>{d.getDate()}</div>
              <div style={{ fontSize: 10, letterSpacing: 1.2, marginTop: 2, opacity: 0.85 }}>{BULAN[d.getMonth()][en ? 1 : 0].toUpperCase()} {d.getFullYear()}</div>
            </>
          ) : (
            <div style={{ paddingTop: 12, display: "flex", justifyContent: "center" }}><Ico.calendar size={22} /></div>
          )}
          <div style={{ position: "absolute", right: 0, top: 14, bottom: 14, width: 2, background: "#9DB59A" }} />
        </div>
        <div style={{ flex: 1, minWidth: 0, padding: "12px 14px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4, gap: 8 }}>
            <Pill tone={colors.tag}>{kindLabel(event.type, en)}</Pill>
            {past ? <Pill tone="emerald">{en ? "Done" : "Selesai"}</Pill> : d && <span style={{ fontSize: 11, color: "#6F8A6C", fontWeight: 600 }}>{t.d} {en ? "days to go" : "hari lagi"}</span>}
          </div>
          <div className="font-heading" style={{ fontSize: 22, fontWeight: 600, color: "#9C4D63", fontStyle: "italic", lineHeight: 1.1 }}>{event.name}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 8 }}>
            <div style={meta}><Ico.clock size={12} /> {event.time || "—"}</div>
            <div style={meta}><Ico.pin size={12} /> {event.venue || "—"}</div>
          </div>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 14px", background: "#FDF5F2", borderTop: "0.5px solid rgba(157,181,154,0.3)" }}>
        <div style={{ fontSize: 11, color: "#7A6168" }}><span style={{ fontWeight: 600 }}>{event.guests ?? 0}</span> {en ? "guests invited" : "tetamu dijemput"}</div>
        <div style={{ fontSize: 11, color: "#7A6168" }}>{en ? "Budget" : "Bajet"}: <span style={{ fontWeight: 600 }}>{fmtMyr(Number(event.budget ?? 0))}</span></div>
      </div>
    </div>
  );
}

function EventDetail({ event, en, onEdit, onShare }: { event: DbEvent; en: boolean; onEdit: () => void; onShare: () => void }) {
  const t = useCountdown(event.date);
  const rows: [React.ReactNode, string, string][] = [
    [<Ico.clock key="c" size={16} color="#6F8A6C" />, en ? "Time" : "Masa", event.time || "—"],
    [<Ico.pin key="p" size={16} color="#6F8A6C" />, en ? "Venue" : "Lokasi", event.venue || "—"],
    [<Ico.users key="u" size={16} color="#6F8A6C" />, en ? "Guests" : "Tetamu", `${event.guests ?? 0} ${en ? "invited" : "dijemput"}`],
    [<Ico.wallet key="w" size={16} color="#6F8A6C" />, en ? "Budget" : "Bajet", fmtMyr(Number(event.budget ?? 0))],
  ];
  return (
    <>
      <div style={{ padding: "18px 16px", borderRadius: 18, background: "linear-gradient(165deg, #9C4D63, #6E3349)", color: "#FDF5F2", textAlign: "center", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0 }}><SongketStrip height={12} color="#C3D3BE" /></div>
        <div style={{ paddingTop: 8 }}>
          <div className="font-heading" style={{ fontSize: 26, fontWeight: 600, fontStyle: "italic", lineHeight: 1.1 }}>{event.name}</div>
          {event.date && <div style={{ fontSize: 11, letterSpacing: 1.5, color: "rgba(250,228,233,0.8)", marginTop: 6, textTransform: "uppercase" }}>{fmtLong(event.date, en)}</div>}
          <div style={{ display: "flex", justifyContent: "center", gap: 14, marginTop: 14 }}>
            {([[en ? "Days" : "Hari", t.d], [en ? "Hrs" : "Jam", t.h], ["Min", t.m]] as const).map(([l, v]) => (
              <div key={l}>
                <div className="font-heading" style={{ fontSize: 22, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{String(v).padStart(2, "0")}</div>
                <div style={{ fontSize: 9, letterSpacing: 1.2, opacity: 0.7 }}>{l.toUpperCase()}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div style={{ marginTop: 16, background: "#fff", borderRadius: 14, padding: "4px 14px", border: "1px solid rgba(156,77,99,0.08)" }}>
        {rows.map(([icon, label, val], i) => (
          <div key={label} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: i < rows.length - 1 ? "0.5px solid rgba(156,77,99,0.08)" : "none" }}>
            {icon}
            <div style={{ flex: 1, fontSize: 12, color: "#7A6168" }}>{label}</div>
            <div style={{ fontSize: 14, fontWeight: 500, color: "#2E1F24", textAlign: "right" }}>{val}</div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 14, display: "flex", gap: 8 }}>
        <Btn kind="ghost" icon={<Ico.edit size={16} />} style={{ flex: 1 }} onClick={onEdit}>{en ? "Edit" : "Sunting"}</Btn>
        <Btn kind="primary" icon={<ShareIco />} style={{ flex: 1 }} onClick={onShare}>{en ? "Share" : "Kongsi"}</Btn>
      </div>
    </>
  );
}

function ShareIco() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FDF5F2" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
    </svg>
  );
}
