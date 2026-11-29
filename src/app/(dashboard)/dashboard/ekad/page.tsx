"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Page, PageHeader, Panel, Field, Skeleton, Empty, Ico, JK } from "@/components/ui/jk";
import { useToast } from "@/components/ui/use-toast";
import { RsvpSharePanel, Switch } from "@/components/features/rsvp-share-dialog";
import { EKAD_THEMES, DEFAULT_GREETING, type EkadThemeId } from "@/lib/ekad/themes";
import {
  useRsvpSettings,
  useUpdateRsvpSettings,
  useUploadEkadCover,
  type RsvpSettings,
  type EkadScheduleItem,
  type EkadContact,
} from "@/lib/supabase/queries/rsvp";

type Draft = {
  rsvp_title: string;
  rsvp_host: string;
  ekad_groom: string;
  ekad_bride: string;
  rsvp_date: string;
  rsvp_time: string;
  rsvp_venue: string;
  rsvp_map_url: string;
  rsvp_note: string;
  rsvp_deadline: string;
  ekad_theme: EkadThemeId;
  ekad_parents: string;
  ekad_greeting: string;
  ekad_schedule: EkadScheduleItem[];
  ekad_contacts: EkadContact[];
  ekad_show_wishes: boolean;
};

const toDraft = (s: RsvpSettings): Draft => ({
  rsvp_title: s.rsvp_title ?? "Walimatul Urus",
  rsvp_host: s.rsvp_host ?? "",
  ekad_groom: s.ekad_groom ?? "",
  ekad_bride: s.ekad_bride ?? "",
  rsvp_date: s.rsvp_date ?? "",
  rsvp_time: s.rsvp_time ?? "",
  rsvp_venue: s.rsvp_venue ?? "",
  rsvp_map_url: s.rsvp_map_url ?? "",
  rsvp_note: s.rsvp_note ?? "",
  rsvp_deadline: s.rsvp_deadline ?? "",
  ekad_theme: (s.ekad_theme as EkadThemeId) ?? "zamrud",
  ekad_parents: s.ekad_parents ?? "",
  ekad_greeting: s.ekad_greeting ?? "",
  ekad_schedule: s.ekad_schedule?.length ? s.ekad_schedule : [],
  ekad_contacts: s.ekad_contacts?.length ? s.ekad_contacts : [],
  ekad_show_wishes: s.ekad_show_wishes ?? true,
});

const txt = (v: string) => (v.trim() === "" ? null : v.trim());

const SCHEDULE_PRESET: EkadScheduleItem[] = [
  { time: "11:00 pagi", label: "Ketibaan tetamu & jamuan" },
  { time: "12:30 tgh", label: "Ketibaan pengantin" },
  { time: "4:00 ptg", label: "Majlis bersurai" },
];

export default function EkadPage() {
  const { toast } = useToast();
  const { data: settings, isLoading, error } = useRsvpSettings();
  const update = useUpdateRsvpSettings();
  const upload = useUploadEkadCover();
  const fileRef = useRef<HTMLInputElement>(null);

  // null = no unsaved edits; show what's stored.
  const [edits, setEdits] = useState<Draft | null>(null);

  if (isLoading) return <Skeleton rows={6} />;
  if (error || !settings) {
    return (
      <Page>
        <PageHeader title="E-Kad" back="/dashboard" />
        <Panel><Empty title="Tak dapat muatkan E-Kad" body="Pastikan migration 010 dan 011 sudah dijalankan dalam Supabase." /></Panel>
      </Page>
    );
  }

  const draft = edits ?? toDraft(settings);
  const dirty = edits !== null;
  const patch = (p: Partial<Draft>) => setEdits({ ...draft, ...p });
  const bind = (k: keyof Draft) => ({
    value: draft[k] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => patch({ [k]: e.target.value } as Partial<Draft>),
  });

  const setRow = <K extends "ekad_schedule" | "ekad_contacts">(k: K, i: number, p: Partial<Draft[K][number]>) =>
    patch({ [k]: (draft[k] as Draft[K][number][]).map((r, j) => (j === i ? { ...r, ...p } : r)) } as Partial<Draft>);
  const removeRow = (k: "ekad_schedule" | "ekad_contacts", i: number) =>
    patch({ [k]: (draft[k] as unknown[]).filter((_, j) => j !== i) } as Partial<Draft>);

  const save = async () => {
    if (draft.rsvp_map_url.trim() && !/^https?:\/\//i.test(draft.rsvp_map_url.trim())) {
      toast({ title: "Pautan peta mesti bermula dengan https://", variant: "error" });
      return;
    }
    const firstSetup = !settings.rsvp_host && !settings.rsvp_venue;
    try {
      await update.mutateAsync({
        rsvp_title: txt(draft.rsvp_title),
        rsvp_host: txt(draft.rsvp_host),
        ekad_groom: txt(draft.ekad_groom),
        ekad_bride: txt(draft.ekad_bride),
        rsvp_date: txt(draft.rsvp_date),
        rsvp_time: txt(draft.rsvp_time),
        rsvp_venue: txt(draft.rsvp_venue),
        rsvp_map_url: txt(draft.rsvp_map_url),
        rsvp_note: txt(draft.rsvp_note),
        rsvp_deadline: txt(draft.rsvp_deadline),
        ekad_theme: draft.ekad_theme,
        ekad_parents: txt(draft.ekad_parents),
        ekad_greeting: txt(draft.ekad_greeting),
        ekad_schedule: draft.ekad_schedule
          .map((s) => ({ time: s.time.trim(), label: s.label.trim() }))
          .filter((s) => s.label),
        ekad_contacts: draft.ekad_contacts
          .map((c) => ({ name: c.name.trim(), role: c.role.trim(), phone: c.phone.trim() }))
          .filter((c) => c.name && c.phone),
        ekad_show_wishes: draft.ekad_show_wishes,
        ...(firstSetup ? { rsvp_enabled: true } : {}),
      });
      setEdits(null);
      toast({ title: firstSetup ? "E-Kad disimpan & dibuka" : "E-Kad disimpan", variant: "default" });
    } catch (err) {
      toast({ title: "Ralat", description: err instanceof Error ? err.message : "Cuba lagi", variant: "error" });
    }
  };

  const onPickCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      await upload.mutateAsync(file);
      toast({ title: "Gambar dikemas kini", variant: "default" });
    } catch (err) {
      toast({ title: "Tak dapat muat naik", description: err instanceof Error ? err.message : "Cuba lagi", variant: "error" });
    }
  };

  const removeCover = async () => {
    try {
      await update.mutateAsync({ ekad_cover_url: null });
    } catch (err) {
      toast({ title: "Ralat", description: err instanceof Error ? err.message : "Cuba lagi", variant: "error" });
    }
  };

  return (
    <Page>
      <PageHeader title="E-Kad" meta={settings.rsvp_enabled ? "Dibuka kepada tetamu" : "Ditutup"} back="/dashboard" />

      <Panel pad>
        <RsvpSharePanel settings={settings} />
      </Panel>

      <Link
        href="/ekad-studio"
        className="mt-3 flex items-center gap-3 rounded-2xl p-3.5 no-underline"
        style={{ background: "linear-gradient(135deg, #13573F, #0F4C3A 55%, #0A3328)", color: "#FBF5E7" }}
        onClick={(e) => {
          if (dirty && !confirm("Ada perubahan belum disimpan. Teruskan ke studio tanpa simpan?")) e.preventDefault();
        }}
      >
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl" style={{ background: "rgba(201,169,97,0.25)" }}>
          <Ico.edit size={18} color="#E2C989" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-semibold">Edit terus atas kad</span>
          <span className="block text-[12px] opacity-80">Taip pada kad, tukar font, saiz, warna dan susunan seksyen.</span>
        </span>
        <Ico.chevron size={16} color="#E2C989" />
      </Link>

      {/* Theme */}
      <SectionLabel>Tema</SectionLabel>
      <Panel pad>
        <div role="radiogroup" aria-label="Tema E-Kad" className="grid grid-cols-4 gap-2">
          {Object.values(EKAD_THEMES).map((t) => {
            const on = draft.ekad_theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => patch({ ekad_theme: t.id })}
                className="flex flex-col items-center gap-1.5 rounded-xl p-2 cursor-pointer"
                style={{ border: `1.5px solid ${on ? JK.emerald : "rgba(15,76,58,0.12)"}`, background: on ? JK.emeraldSoft : "transparent" }}
              >
                <span className="relative block h-12 w-full overflow-hidden rounded-lg" style={{ background: t.bg }}>
                  <span className="absolute inset-x-1.5 top-1.5 h-5 rounded" style={{ background: t.hero, border: t.id === "putih" ? `1px solid ${t.line}` : 0 }} />
                  <span className="absolute left-1/2 top-[30px] h-1.5 w-6 -translate-x-1/2 rounded-full" style={{ background: t.accent }} />
                </span>
                <span className="text-[11.5px] font-semibold" style={{ color: JK.ink }}>{t.name}</span>
              </button>
            );
          })}
        </div>
      </Panel>

      {/* Cover */}
      <SectionLabel>Gambar muka depan</SectionLabel>
      <Panel pad>
        <div className="flex items-center gap-3">
          <div
            className="flex h-20 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg"
            style={{ background: EKAD_THEMES[draft.ekad_theme].hero }}
          >
            {settings.ekad_cover_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={settings.ekad_cover_url} alt="Gambar muka depan" className="h-full w-full object-cover" />
            ) : (
              <Ico.heart size={20} color={EKAD_THEMES[draft.ekad_theme].accent} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px]" style={{ color: JK.ink500 }}>
              Pilihan. Gambar potret pre-wedding paling cantik. Maksimum 5MB.
            </p>
            <div className="mt-2 flex gap-2">
              <button type="button" className="jk-btn jk-btn-ghost jk-btn-sm" onClick={() => fileRef.current?.click()} disabled={upload.isPending}>
                {upload.isPending ? "Memuat naik..." : settings.ekad_cover_url ? "Tukar" : "Muat naik"}
              </button>
              {settings.ekad_cover_url && (
                <button type="button" className="jk-btn jk-btn-ghost jk-btn-sm" onClick={removeCover} disabled={update.isPending}>Buang</button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickCover} />
          </div>
        </div>
      </Panel>

      {/* Details */}
      <SectionLabel>Butiran majlis</SectionLabel>
      <Panel pad>
        <div className="jk-form">
          <div className="jk-form-row">
            <Field label="Majlis"><input className="jk-input" placeholder="Walimatul Urus" {...bind("rsvp_title")} /></Field>
            <Field label="Nama pendek"><input className="jk-input" placeholder="Aisyah & Ali" {...bind("rsvp_host")} /></Field>
          </div>
          <Field label="Nama penuh pengantin lelaki"><input className="jk-input" placeholder="Muhammad Ali bin Ahmad" {...bind("ekad_groom")} /></Field>
          <Field label="Nama penuh pengantin perempuan"><input className="jk-input" placeholder="Nur Aisyah binti Hassan" {...bind("ekad_bride")} /></Field>
          <div className="jk-form-row">
            <Field label="Tarikh"><input type="date" className="jk-input" {...bind("rsvp_date")} /></Field>
            <Field label="Masa"><input className="jk-input" placeholder="11 pagi – 4 petang" {...bind("rsvp_time")} /></Field>
          </div>
          <Field label="Lokasi"><textarea className="jk-input" rows={2} placeholder={"Dewan Seri Melati\nSeksyen 7, Shah Alam"} {...bind("rsvp_venue")} /></Field>
          <Field label="Pautan Google Maps (pilihan)"><input type="url" inputMode="url" className="jk-input" placeholder="https://maps.app.goo.gl/..." {...bind("rsvp_map_url")} /></Field>
        </div>
      </Panel>

      {/* Invitation text */}
      <SectionLabel>Ayat jemputan</SectionLabel>
      <Panel pad>
        <div className="jk-form">
          <Field label="Nama ibu bapa (satu baris setiap keluarga)">
            <textarea className="jk-input" rows={3} placeholder={"Encik Ahmad bin Ali & Puan Siti binti Abu\nEncik Hassan bin Omar & Puan Aminah binti Yusof"} {...bind("ekad_parents")} />
          </Field>
          <Field label="Ayat jemputan">
            <textarea className="jk-input" rows={4} placeholder={DEFAULT_GREETING} {...bind("ekad_greeting")} />
          </Field>
          <p className="text-[12px]" style={{ color: JK.ink500 }}>Biarkan kosong untuk guna ayat lalai.</p>
        </div>
      </Panel>

      {/* Schedule */}
      <SectionLabel>Aturcara</SectionLabel>
      <Panel pad>
        <div className="jk-form">
          {draft.ekad_schedule.length === 0 && (
            <button type="button" className="jk-btn jk-btn-ghost jk-btn-sm" onClick={() => patch({ ekad_schedule: SCHEDULE_PRESET })}>
              Guna contoh aturcara
            </button>
          )}
          {draft.ekad_schedule.map((s, i) => (
            <div key={i} className="flex items-center gap-2">
              <input className="jk-input" style={{ width: 110, flexShrink: 0 }} aria-label="Masa" placeholder="11:00 pagi" value={s.time} onChange={(e) => setRow("ekad_schedule", i, { time: e.target.value })} />
              <input className="jk-input" aria-label="Acara" placeholder="Ketibaan tetamu" value={s.label} onChange={(e) => setRow("ekad_schedule", i, { label: e.target.value })} />
              <button type="button" className="jk-icon-btn is-danger" style={{ width: 34, height: 34, flexShrink: 0 }} aria-label="Buang baris" onClick={() => removeRow("ekad_schedule", i)}>
                <Ico.trash size={14} />
              </button>
            </div>
          ))}
          <button type="button" className="jk-btn jk-btn-ghost jk-btn-sm" onClick={() => patch({ ekad_schedule: [...draft.ekad_schedule, { time: "", label: "" }] })}>
            <Ico.plus size={14} /> Tambah acara
          </button>
        </div>
      </Panel>

      {/* Contacts */}
      <SectionLabel>Hubungi (wakil keluarga)</SectionLabel>
      <Panel pad>
        <div className="jk-form">
          {draft.ekad_contacts.map((c, i) => (
            <div key={i} className="flex flex-col gap-2 rounded-xl p-2.5" style={{ border: "1px solid rgba(15,76,58,0.12)" }}>
              <div className="flex items-center gap-2">
                <input className="jk-input" aria-label="Nama" placeholder="Pak Long Hassan" value={c.name} onChange={(e) => setRow("ekad_contacts", i, { name: e.target.value })} />
                <button type="button" className="jk-icon-btn is-danger" style={{ width: 34, height: 34, flexShrink: 0 }} aria-label="Buang wakil" onClick={() => removeRow("ekad_contacts", i)}>
                  <Ico.trash size={14} />
                </button>
              </div>
              <div className="jk-form-row">
                <input className="jk-input" aria-label="Hubungan" placeholder="Bapa pengantin" value={c.role} onChange={(e) => setRow("ekad_contacts", i, { role: e.target.value })} />
                <input className="jk-input" type="tel" inputMode="tel" aria-label="Telefon" placeholder="012-345 6789" value={c.phone} onChange={(e) => setRow("ekad_contacts", i, { phone: e.target.value })} />
              </div>
            </div>
          ))}
          <button type="button" className="jk-btn jk-btn-ghost jk-btn-sm" onClick={() => patch({ ekad_contacts: [...draft.ekad_contacts, { name: "", role: "", phone: "" }] })}>
            <Ico.plus size={14} /> Tambah wakil
          </button>
        </div>
      </Panel>

      {/* RSVP options */}
      <SectionLabel>RSVP</SectionLabel>
      <Panel pad>
        <div className="jk-form">
          <div className="jk-form-row">
            <Field label="Tarikh akhir RSVP"><input type="date" className="jk-input" {...bind("rsvp_deadline")} /></Field>
            <div />
          </div>
          <Field label="Nota untuk tetamu (pilihan)">
            <textarea className="jk-input" rows={2} placeholder="Kod pakaian: tema hijau zamrud" {...bind("rsvp_note")} />
          </Field>
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold" style={{ color: JK.ink }}>Papar ucapan tetamu</div>
              <div className="text-[12px]" style={{ color: JK.ink500 }}>Ucapan dari RSVP dipaparkan pada kad.</div>
            </div>
            <Switch on={draft.ekad_show_wishes} onClick={() => patch({ ekad_show_wishes: !draft.ekad_show_wishes })} label="Papar ucapan tetamu" />
          </div>
        </div>
      </Panel>

      {/* Save bar: sits above the bottom nav */}
      <div className="sticky z-30 mt-4" style={{ bottom: "calc(72px + env(safe-area-inset-bottom, 0px))" }}>
        <div className="flex gap-2 rounded-2xl p-2" style={{ background: "rgba(251,245,231,0.96)", boxShadow: "0 6px 20px -8px rgba(15,76,58,0.35)", border: "1px solid rgba(201,169,97,0.35)" }}>
          {dirty && (
            <button type="button" className="jk-btn jk-btn-ghost" onClick={() => setEdits(null)} disabled={update.isPending}>Batal</button>
          )}
          <button type="button" className="jk-btn jk-btn-primary flex-1" onClick={save} disabled={!dirty || update.isPending}>
            {update.isPending ? "Menyimpan..." : dirty ? "Simpan E-Kad" : "Semua disimpan"}
          </button>
        </div>
      </div>
    </Page>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="jk-sec">
      <h2 className="jk-sec-label">{children}</h2>
    </div>
  );
}
