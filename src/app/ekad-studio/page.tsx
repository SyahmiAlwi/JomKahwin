"use client";

import { fetchDefaultNames, withDefaultNames } from "@/lib/ekad/default-names";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient as createJsClient, type SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import { EkadView, type EkadEditor, type FieldKey } from "@/app/rsvp/[code]/ekad-view";
import { EKAD_THEMES, getTheme, type EkadThemeId } from "@/lib/ekad/themes";
import { ekadFontVars } from "@/lib/ekad/fonts";
import { FONTS, DEFAULT_LABELS, sectionOrder, type EkadStyle, type Look } from "@/lib/ekad/style";
import { RSVP_COLUMNS, type RsvpSettings, type RsvpInvite } from "@/lib/supabase/queries/rsvp";

/**
 * E-Kad studio: the real card, editable in place. Used by the PWA and, inside a
 * WebView, by the Android app (which passes a short-lived session in the URL hash).
 */

const FIELD_COL: Record<FieldKey, keyof RsvpSettings> = {
  title: "rsvp_title",
  host: "rsvp_host",
  groom: "ekad_groom",
  bride: "ekad_bride",
  parents: "ekad_parents",
  greeting: "ekad_greeting",
  date: "rsvp_date",
  time: "rsvp_time",
  venue: "rsvp_venue",
  map_url: "rsvp_map_url",
  note: "rsvp_note",
};

const LOOK_NAMES: Record<string, string> = {
  title: "Tajuk majlis",
  host: "Nama pendek pengantin",
  names: "Nama penuh pengantin",
  and: "Penyambung nama",
  parents: "Nama ibu bapa",
  greeting: "Ayat jemputan",
  bismillah: "Bismillah",
  salam: "Salam",
  time: "Masa",
  venue: "Lokasi",
  locationLabel: "Label lokasi",
  note: "Nota",
  schTime: "Masa aturcara",
  schLabel: "Acara aturcara",
  ctName: "Nama wakil",
  ctRole: "Hubungan wakil",
  ctPhone: "Telefon wakil",
};
const lookName = (k: string) => LOOK_NAMES[k] ?? (k.endsWith("Title") ? "Tajuk seksyen" : "Teks");

type AppBridge = { postMessage: (m: string) => void };
const appBridge = (): AppBridge | undefined =>
  typeof window === "undefined" ? undefined : (window as unknown as { JomKahwin?: AppBridge }).JomKahwin;

export default function EkadStudioPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [sb, setSb] = useState<SupabaseClient | null>(null);
  const [inApp, setInApp] = useState(false);
  const [weddingId, setWeddingId] = useState<string | null>(null);
  const [saved, setSaved] = useState<RsvpSettings | null>(null);
  const [draft, setDraft] = useState<RsvpSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [previewKey, setPreviewKey] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // ── Session + data ──────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const hash = new URLSearchParams(window.location.hash.slice(1));
        const at = hash.get("at");
        const rt = hash.get("rt");
        let client: SupabaseClient;
        if (at && rt) {
          // From the Android app. Never refresh here: rotating the refresh token would sign the app out.
          client = createJsClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
            auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
          });
          const { error: sErr } = await client.auth.setSession({ access_token: at, refresh_token: rt });
          if (sErr) throw sErr;
          window.history.replaceState(null, "", window.location.pathname);
          if (!cancelled) setInApp(true);
        } else {
          client = createClient() as unknown as SupabaseClient;
          const { data: { user } } = await client.auth.getUser();
          if (!user) {
            window.location.href = "/login";
            return;
          }
        }
        const { data: rows, error: wErr } = await client.rpc("get_or_create_wedding");
        if (wErr) throw wErr;
        const wedding = Array.isArray(rows) ? rows[0] : rows;
        if (!wedding) throw new Error("Tiada perkahwinan dijumpai");
        const { data, error: sErr2 } = await client.from("weddings").select(RSVP_COLUMNS).eq("id", wedding.id).single();
        if (sErr2) throw sErr2;
        const s = { ...(data as unknown as RsvpSettings), ekad_style: (data as unknown as RsvpSettings).ekad_style ?? {} };
        const names = await fetchDefaultNames(client, wedding.id as string).catch(() => ({ bride: "", groom: "" }));
        if (cancelled) return;
        setSb(client);
        setWeddingId(wedding.id as string);
        setSaved(s);
        setDraft(withDefaultNames(s, names));
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e));
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const dirty = useMemo(() => !!draft && !!saved && JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);

  // Lets the Android app ask before discarding edits on back.
  useEffect(() => {
    appBridge()?.postMessage(dirty ? "dirty" : "clean");
  }, [dirty]);

  useEffect(() => {
    if (!dirty || inApp) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, inApp]);

  const patch = useCallback((p: Partial<RsvpSettings>) => setDraft((d) => (d ? { ...d, ...p } : d)), []);
  const patchStyle = useCallback(
    (fn: (s: EkadStyle) => EkadStyle) => setDraft((d) => (d ? { ...d, ekad_style: fn(d.ekad_style ?? {}) } : d)),
    [],
  );

  const editor: EkadEditor = useMemo(
    () => ({
      selected,
      select: setSelected,
      setField: (k, v) => patch({ [FIELD_COL[k]]: v.trim() === "" ? null : v.trim() } as Partial<RsvpSettings>),
      setLabel: (k, v) =>
        patchStyle((s) => {
          const text = { ...(s.text ?? {}) };
          if (!v.trim() || v.trim() === DEFAULT_LABELS[k]) delete text[k];
          else text[k] = v.trim();
          return { ...s, text };
        }),
      setSchedule: (items) => patch({ ekad_schedule: items }),
      setContacts: (items) => patch({ ekad_contacts: items }),
      moveSection: (k, dir) =>
        patchStyle((s) => {
          const order = sectionOrder(s);
          const i = order.indexOf(k);
          const j = i + dir;
          if (i < 0 || j < 0 || j >= order.length) return s;
          [order[i], order[j]] = [order[j], order[i]];
          return { ...s, order };
        }),
      toggleSection: (k) =>
        patchStyle((s) => {
          const hidden = new Set(s.hidden ?? []);
          if (hidden.has(k)) hidden.delete(k);
          else hidden.add(k);
          return { ...s, hidden: [...hidden] };
        }),
    }),
    [selected, patch, patchStyle],
  );

  const setLook = (k: string, p: Partial<Look> | null) =>
    patchStyle((s) => {
      const look = { ...(s.look ?? {}) };
      if (p === null) delete look[k];
      else look[k] = { ...(look[k] ?? {}), ...p };
      return { ...s, look };
    });

  // ── Actions ─────────────────────────────────────────────────
  const close = () => {
    const bridge = appBridge();
    if (bridge) bridge.postMessage(dirty ? "close-dirty" : "close");
    else router.push("/dashboard/ekad");
  };

  const save = async () => {
    if (!sb || !weddingId || !draft || !saved) return;
    if (draft.rsvp_map_url && !/^https?:\/\//i.test(draft.rsvp_map_url)) {
      toast({ title: "Pautan peta mesti bermula dengan https://", variant: "error" });
      return;
    }
    setSaving(true);
    const firstSetup = !saved.rsvp_host && !saved.rsvp_venue;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { rsvp_code, ...rest } = draft;
    const updates = {
      ...rest,
      ekad_schedule: draft.ekad_schedule.map((s) => ({ time: s.time.trim(), label: s.label.trim() })).filter((s) => s.label),
      ekad_contacts: draft.ekad_contacts
        .map((c) => ({ name: c.name.trim(), role: c.role.trim(), phone: c.phone.trim() }))
        .filter((c) => c.name && c.phone),
      ...(firstSetup ? { rsvp_enabled: true } : {}),
    };
    const { data, error: uErr } = await sb.from("weddings").update(updates).eq("id", weddingId).select(RSVP_COLUMNS).single();
    setSaving(false);
    if (uErr) {
      toast({ title: "Ralat", description: uErr.message, variant: "error" });
      return;
    }
    const s = data as unknown as RsvpSettings;
    setSaved(s);
    setDraft(s);
    toast({ title: firstSetup ? "E-Kad disimpan & dibuka" : "E-Kad disimpan", variant: "default" });
    appBridge()?.postMessage("saved");
  };

  const uploadCover = async (file: File) => {
    if (!sb || !weddingId) return;
    if (!file.type.startsWith("image/")) return toast({ title: "Sila pilih fail gambar.", variant: "error" });
    if (file.size > 5 * 1024 * 1024) return toast({ title: "Gambar terlalu besar (maksimum 5MB).", variant: "error" });
    setUploading(true);
    try {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `${weddingId}/cover-${Date.now()}.${ext}`;
      const { error: upErr } = await sb.storage.from("ekad").upload(path, file, { cacheControl: "31536000", contentType: file.type });
      if (upErr) throw upErr;
      const url = sb.storage.from("ekad").getPublicUrl(path).data.publicUrl;
      const { error: uErr } = await sb.from("weddings").update({ ekad_cover_url: url }).eq("id", weddingId);
      if (uErr) throw uErr;
      setSaved((s) => (s ? { ...s, ekad_cover_url: url } : s));
      patch({ ekad_cover_url: url });
    } catch (e) {
      toast({ title: "Tak dapat muat naik", description: e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e), variant: "error" });
    } finally {
      setUploading(false);
    }
  };

  const removeCover = async () => {
    if (!sb || !weddingId) return;
    const { error: uErr } = await sb.from("weddings").update({ ekad_cover_url: null }).eq("id", weddingId);
    if (uErr) return toast({ title: "Ralat", description: uErr.message, variant: "error" });
    setSaved((s) => (s ? { ...s, ekad_cover_url: null } : s));
    patch({ ekad_cover_url: null });
  };

  // ── Render ──────────────────────────────────────────────────
  if (error) {
    return (
      <Shell>
        <div className="mx-auto mt-24 max-w-sm rounded-2xl bg-white p-6 text-center">
          <h1 className="font-heading italic text-2xl" style={{ color: "#9C4D63" }}>Tak dapat buka studio</h1>
          <p className="mt-2 text-sm" style={{ color: "#7A6168" }}>{error}</p>
          <p className="mt-2 text-[12px]" style={{ color: "#7A6168" }}>Pastikan migration 012 sudah dijalankan. Dari app, tutup dan buka semula studio.</p>
          <button type="button" className="jk-btn jk-btn-primary mt-4" onClick={close}>Kembali</button>
        </div>
      </Shell>
    );
  }
  if (!draft) {
    return (
      <Shell>
        <div className="flex min-h-dvh items-center justify-center text-sm" style={{ color: "#7A6168" }}>Membuka studio...</div>
      </Shell>
    );
  }

  const T = getTheme(draft.ekad_theme);
  const style = draft.ekad_style ?? {};
  const invite: RsvpInvite = {
    title: draft.rsvp_title,
    host: draft.rsvp_host,
    groom: draft.ekad_groom,
    bride: draft.ekad_bride,
    date: draft.rsvp_date,
    time: draft.rsvp_time,
    venue: draft.rsvp_venue,
    map_url: draft.rsvp_map_url,
    note: draft.rsvp_note,
    deadline: draft.rsvp_deadline,
    closed: false,
    theme: draft.ekad_theme,
    parents: draft.ekad_parents,
    greeting: draft.ekad_greeting,
    schedule: draft.ekad_schedule,
    contacts: draft.ekad_contacts,
    cover_url: draft.ekad_cover_url,
    style,
    wishes: [],
    guest: null,
  };
  const look = selected ? style.look?.[selected] ?? {} : {};
  const swatches = [...new Set([T.ink, T.primary, T.accent, T.muted, T.decline, "#FFFFFF", "#2E1F24"])];

  return (
    <Shell>
      {/* Top bar */}
      <div
        className="sticky top-0 z-[60] flex items-center gap-2 px-3"
        style={{ paddingTop: "max(env(safe-area-inset-top, 0px), 8px)", paddingBottom: 8, background: "rgba(253,245,242,0.96)", borderBottom: "1px solid rgba(157,181,154,0.35)", backdropFilter: "blur(10px)" }}
      >
        <button type="button" className="jk-btn jk-btn-ghost jk-btn-sm" onClick={close}>
          ‹ Kembali
        </button>
        <div className="mx-auto flex rounded-full p-0.5" style={{ background: "rgba(156,77,99,0.08)" }} role="tablist" aria-label="Mod">
          {(["edit", "preview"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => { setSelected(null); setMode(m); if (m === "preview") setPreviewKey((k) => k + 1); }}
              className="rounded-full px-3 py-1.5 text-[12.5px] font-semibold cursor-pointer"
              style={{ background: mode === m ? "#9C4D63" : "transparent", color: mode === m ? "#FDF5F2" : "#9C4D63" }}
            >
              {m === "edit" ? "Edit" : "Pratonton"}
            </button>
          ))}
        </div>
        <button type="button" className="jk-btn jk-btn-primary jk-btn-sm" onClick={save} disabled={!dirty || saving}>
          {saving ? "Menyimpan..." : dirty ? "Simpan" : "Disimpan"}
        </button>
      </div>

      {mode === "edit" ? (
        <EkadView key="edit" code={draft.rsvp_code} token={null} invite={invite} editor={editor} />
      ) : (
        <EkadView key={`preview-${previewKey}`} code={draft.rsvp_code} token={null} invite={invite} preview />
      )}

      {/* Bottom toolbar (edit mode) */}
      {mode === "edit" && (
        <div
          className={`fixed inset-x-0 bottom-0 z-[60] ${ekadFontVars}`}
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)", background: "rgba(255,255,255,0.98)", borderTop: "1px solid rgba(157,181,154,0.35)", boxShadow: "0 -8px 24px -12px rgba(156,77,99,0.3)" }}
        >
          <div className="mx-auto max-w-md px-3 py-2.5">
            {selected ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center">
                  <span className="text-[12px] font-semibold" style={{ color: "#7A6168" }}>{lookName(selected)}</span>
                  <button type="button" className="ml-auto text-[12px] font-semibold cursor-pointer" style={{ color: "#6F8A6C" }} onClick={() => setLook(selected, null)}>
                    Set semula
                  </button>
                  <button type="button" className="jk-btn jk-btn-primary jk-btn-sm ml-3" onClick={() => setSelected(null)}>Siap</button>
                </div>
                <div className="flex items-center gap-2">
                  <ToolBtn label="Kecilkan teks" onClick={() => setLook(selected, { size: Math.max(0.6, Math.round(((look.size ?? 1) - 0.1) * 10) / 10) })}>A−</ToolBtn>
                  <span className="w-10 text-center text-[12px] tabular-nums" style={{ color: "#7A6168" }}>{Math.round((look.size ?? 1) * 100)}%</span>
                  <ToolBtn label="Besarkan teks" onClick={() => setLook(selected, { size: Math.min(2, Math.round(((look.size ?? 1) + 0.1) * 10) / 10) })}>A+</ToolBtn>
                  <span className="mx-1 h-6 w-px" style={{ background: "rgba(156,77,99,0.15)" }} />
                  {(["left", "center", "right"] as const).map((a) => (
                    <ToolBtn key={a} label={`Jajar ${a === "left" ? "kiri" : a === "center" ? "tengah" : "kanan"}`} active={look.align === a} onClick={() => setLook(selected, { align: a })}>
                      <AlignIcon a={a} />
                    </ToolBtn>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Warna teks">
                  {swatches.map((col) => (
                    <button
                      key={col}
                      type="button"
                      role="radio"
                      aria-checked={look.color === col}
                      aria-label={`Warna ${col}`}
                      onClick={() => setLook(selected, { color: col })}
                      className="h-7 w-7 rounded-full cursor-pointer"
                      style={{ background: col, boxShadow: look.color === col ? "0 0 0 2px #FFFFFF, 0 0 0 4px #9C4D63" : "inset 0 0 0 1px rgba(0,0,0,0.15)" }}
                    />
                  ))}
                  <label className="relative h-7 w-7 cursor-pointer overflow-hidden rounded-full" style={{ background: "conic-gradient(red, yellow, lime, cyan, blue, magenta, red)" }} aria-label="Warna lain">
                    <input type="color" className="absolute inset-0 opacity-0" value={look.color ?? T.ink} onChange={(e) => setLook(selected, { color: e.target.value.toUpperCase() })} />
                  </label>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center gap-2 overflow-x-auto">
                  <span className="w-12 flex-shrink-0 text-[11px] font-semibold uppercase tracking-wide" style={{ color: "#7A6168" }}>Tema</span>
                  {Object.values(EKAD_THEMES).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => patch({ ekad_theme: t.id as EkadThemeId })}
                      className="flex flex-shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 cursor-pointer"
                      style={{ border: `1.5px solid ${draft.ekad_theme === t.id ? "#9C4D63" : "rgba(156,77,99,0.15)"}` }}
                      aria-pressed={draft.ekad_theme === t.id}
                    >
                      <span className="h-5 w-5 rounded-full" style={{ background: `linear-gradient(135deg, ${t.hero} 50%, ${t.accent} 50%)`, boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.12)" }} />
                      <span className="text-[12px] font-semibold" style={{ color: "#2E1F24" }}>{t.name}</span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 overflow-x-auto">
                  <span className="w-12 flex-shrink-0 text-[11px] font-semibold uppercase tracking-wide" style={{ color: "#7A6168" }}>Font</span>
                  {FONTS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => patchStyle((s) => ({ ...s, font: f.id }))}
                      className="flex-shrink-0 rounded-full px-3 py-1 text-[15px] cursor-pointer"
                      style={{ fontFamily: f.css, border: `1.5px solid ${(style.font ?? "klasik") === f.id ? "#9C4D63" : "rgba(156,77,99,0.15)"}`, color: "#2E1F24" }}
                      aria-pressed={(style.font ?? "klasik") === f.id}
                    >
                      {f.name}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-12 flex-shrink-0 text-[11px] font-semibold uppercase tracking-wide" style={{ color: "#7A6168" }}>Gambar</span>
                  <button type="button" className="jk-btn jk-btn-ghost jk-btn-sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
                    {uploading ? "Memuat naik..." : draft.ekad_cover_url ? "Tukar gambar" : "Tambah gambar"}
                  </button>
                  {draft.ekad_cover_url && <button type="button" className="jk-btn jk-btn-ghost jk-btn-sm" onClick={removeCover}>Buang</button>}
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) uploadCover(f);
                    }}
                  />
                </div>
                <p className="text-[11.5px]" style={{ color: "#7A6168" }}>Tekan mana-mana teks pada kad untuk ubah. Guna ↑ ↓ dan 👁 untuk susun atau sorok seksyen.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh" style={{ background: "#F8E9E4" }}>{children}</div>;
}

function ToolBtn({ label, active, onClick, children }: { label: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className="flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-[13px] font-bold cursor-pointer"
      style={{ border: `1px solid ${active ? "#9C4D63" : "rgba(156,77,99,0.18)"}`, background: active ? "rgba(156,77,99,0.08)" : "#FFFFFF", color: "#9C4D63" }}
    >
      {children}
    </button>
  );
}

function AlignIcon({ a }: { a: "left" | "center" | "right" }) {
  const lines = a === "left" ? ["M3 6h18", "M3 12h12", "M3 18h15"] : a === "center" ? ["M3 6h18", "M6 12h12", "M4.5 18h15"] : ["M3 6h18", "M9 12h12", "M6 18h15"];
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      {lines.map((d) => <path key={d} d={d} />)}
    </svg>
  );
}
