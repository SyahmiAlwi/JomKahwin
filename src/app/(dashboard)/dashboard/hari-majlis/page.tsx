"use client";

import { useState } from "react";
import { useEvents, type DbEvent } from "@/lib/supabase/queries/events";
import { useCoupleNames } from "@/lib/supabase/queries/rsvp";
import { useLanguage } from "@/lib/i18n/language-context";
import { usePlanner } from "@/lib/planner-store";
import { Page, ScreenHeader, Card, inputSty, Ico, Skeleton } from "@/components/ui/jk";
import { chipBtn } from "@/lib/tentatif";
import { SY_WA } from "@/lib/syinfinity";

/* Tugas & Lagu — 1:1 with the artifact's HariMajlisScreen (DutyPanel + SongPanel). Kept on this device per wedding. */

const SONG_SEGMENTS: [string, string, string][] = [
  ["tiba", "Ketibaan tetamu", "Guests arriving"], ["akad", "Selepas akad & batal air sembahyang", "After the akad"], ["arak", "Ketibaan pengantin / berarak", "Couple's entrance / procession"],
  ["restu", "Salam restu & merenjis", "Blessings & merenjis"], ["kek", "Potong kek", "Cake cutting"], ["beradab", "Makan beradab", "Bridal dining"],
  ["jamuan", "Latar jamuan tetamu", "Background for the meal"], ["gambar", "Sesi bergambar", "Photo session"], ["surai", "Majlis bersurai", "Farewell"],
];
const DUTY_ROLES = ["Ketua majlis & orang hubungan vendor", "Penyambut tetamu", "Meja salam kaut", "Penjaga meja hadiah", "Pemberi door gift", "Pembawa dulang hantaran", "Pengapit pengantin perempuan", "Pengapit pengantin lelaki", "Runner: barang & keperluan pengantin", "Penyelaras makanan dengan katering", "Kawal laluan berarak & kanak-kanak"];
type Duty = { id: string; ev: string; role: string; main: string; backup: string };
type Song = { id: string; ev: string; seg: string; title: string; artist: string };
const dayInput: React.CSSProperties = { ...inputSty, minHeight: 40, padding: "8px 10px", fontSize: 16 };
const GENERAL = "__all";

const HARI = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
const BULAN = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"];
const fmtLong = (iso: string) => { const d = new Date(iso + "T00:00:00"); return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`; };

export default function HariMajlisPage() {
  const { lang } = useLanguage();
  const en = lang === "en";
  const L = (ms: string, e: string) => (en ? e : ms);
  const { data: rawEvents = [], isLoading } = useEvents();
  const names = useCoupleNames();
  const couple = names ? `${names.bride} & ${names.groom}` : "";
  const sorted = [...rawEvents].sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));
  const noTunang = sorted.filter((e) => e.type !== "Tunang");
  const all: DbEvent[] = (noTunang.length ? noTunang : sorted).length ? (noTunang.length ? noTunang : sorted) : ([{ id: GENERAL, name: L("Hari Majlis", "Wedding Day"), date: null, type: "Resepsi" }] as unknown as DbEvent[]);
  const [sel, setSel] = useState<string | null>(null);
  const [view, setView] = useState<"tugas" | "lagu">("tugas");
  const ev = all.find((e) => e.id === sel) ?? all.find((e) => e.type === "Resepsi") ?? all[0];

  if (isLoading) return <Skeleton />;

  return (
    <Page>
      <div data-screen-label="Tugas & Lagu">
        <ScreenHeader title={L("Tugas & Lagu", "Duties & Songs")} subtitle={L("Siapa buat apa, dan lagu untuk setiap segmen majlis", "Who does what, and songs for every part of the day")} />
        <div style={{ padding: "0 0 10px", display: "flex", gap: 8, flexWrap: "wrap" }}>
          {all.map((e) => (
            <button key={e.id} onClick={() => setSel(e.id)} aria-pressed={ev?.id === e.id} className="tap"
              style={{ minHeight: 36, padding: "0 14px", borderRadius: 999, cursor: "pointer", fontSize: 12.5, fontWeight: 600, border: ev?.id === e.id ? "1px solid transparent" : "1px solid rgba(156,77,99,0.2)", background: ev?.id === e.id ? "#9C4D63" : "#fff", color: ev?.id === e.id ? "#FDF5F2" : "#2E1F24" }}>
              {e.name}
            </button>
          ))}
        </div>
        <div style={{ padding: "0 0 12px" }}>
          <div role="tablist" style={{ display: "flex", background: "rgba(156,77,99,0.08)", borderRadius: 999, padding: 4 }}>
            {([["tugas", L("Agihan Tugas", "Duty Roster")], ["lagu", L("Senarai Lagu", "Song List")]] as const).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={view === k} onClick={() => setView(k)} className="tap"
                style={{ flex: 1, minHeight: 40, borderRadius: 999, border: 0, cursor: "pointer", fontSize: 13.5, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, background: view === k ? "#fff" : "transparent", color: view === k ? "#9C4D63" : "#7A6168", boxShadow: view === k ? "0 2px 8px rgba(156,77,99,0.12)" : "none" }}>
                {k === "tugas" ? <Ico.users size={16} color={view === k ? "#9C4D63" : "#7A6168"} /> : <MusicIco color={view === k ? "#9C4D63" : "#7A6168"} />}
                {l}
              </button>
            ))}
          </div>
        </div>
        {ev && (view === "tugas" ? <DutyPanel ev={ev} couple={couple} en={en} /> : <SongPanel ev={ev} couple={couple} en={en} />)}
      </div>
    </Page>
  );
}

function ShareBar({ text, emcee, en }: { text: string; emcee?: boolean; en: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* blocked */ } };
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <a href={"https://wa.me/?text=" + encodeURIComponent(text)} target="_blank" rel="noopener noreferrer" style={chipBtn(true)}>{en ? "Share on WhatsApp" : "Kongsi di WhatsApp"}</a>
      <button onClick={copy} className="tap" style={chipBtn(false)}>{copied ? (en ? "Copied ✓" : "Disalin ✓") : en ? "Copy text" : "Salin teks"}</button>
      {emcee && (
        <a href={`https://wa.me/${SY_WA}?text=` + encodeURIComponent(text)} target="_blank" rel="noopener noreferrer" style={{ ...chipBtn(false), borderColor: "#88A385", color: "#4F6A4C" }}>
          {en ? "Send to the.syinfinity emcee" : "Hantar kepada emcee the.syinfinity"}
        </a>
      )}
    </div>
  );
}

function IconBtn({ onClick, label, children }: { onClick: () => void; label: string; children: React.ReactNode }) {
  return <button onClick={onClick} aria-label={label} title={label} className="tap" style={{ flexShrink: 0, width: 34, height: 34, borderRadius: 17, border: 0, background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>{children}</button>;
}

function DutyPanel({ ev, couple, en }: { ev: DbEvent; couple: string; en: boolean }) {
  const L = (ms: string, e: string) => (en ? e : ms);
  const [duties, setDuties] = usePlanner<Duty[]>("duties", []);
  const list = duties.filter((d) => d.ev === ev.id);
  const [newRole, setNewRole] = useState("");
  const upd = (id: string, k: keyof Duty, v: string) => setDuties((ds) => ds.map((d) => (d.id === id ? { ...d, [k]: v } : d)));
  const del = (id: string) => setDuties((ds) => ds.filter((d) => d.id !== id));
  const add = () => { if (!newRole.trim()) return; setDuties((ds) => [...ds, { id: "du" + Date.now(), ev: ev.id, role: newRole.trim(), main: "", backup: "" }]); setNewRole(""); };
  const seed = () => setDuties((ds) => [...ds, ...DUTY_ROLES.map((r, i) => ({ id: "du" + Date.now() + i, ev: ev.id, role: r, main: "", backup: "" }))]);
  const filled = list.filter((d) => d.main.trim()).length;
  const message = [`*${L("Agihan Tugas", "Duty Roster")}: ${ev.name}*`, couple, ev.date ? `${fmtLong(ev.date)}${ev.venue ? ` · ${ev.venue}` : ""}` : "", "",
    ...list.map((d, i) => `${i + 1}. ${d.role}: ${d.main || "-"}${d.backup ? ` (${L("simpanan", "backup")}: ${d.backup})` : ""}`), "", L("Terima kasih kerana membantu!", "Thank you for helping!")].join("\n");
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <Card style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ fontSize: 13, color: "#4A3539", lineHeight: 1.5 }}>
          {L("Tetapkan siapa buat apa pada hari majlis, dan seorang simpanan untuk waktu solat atau makan.", "Set who does what on the day, plus a backup for prayer or meal breaks.")}{" "}
          <b style={{ color: "#6F8A6C" }}>{filled}/{list.length}</b> {L("peranan sudah ada orang.", "roles filled.")}
        </div>
        {list.length > 0 && <ShareBar text={message} en={en} />}
      </Card>
      {list.length === 0 && (
        <div style={{ textAlign: "center", padding: "18px 10px", color: "#7A6168", fontSize: 14 }}>
          <div>{L("Belum ada peranan untuk majlis ini.", "No roles for this event yet.")}</div>
          <button onClick={seed} className="tap" style={{ ...chipBtn(true), marginTop: 10 }}>{L("Guna senarai peranan asas", "Use the basic role list")}</button>
        </div>
      )}
      {list.map((d, i) => (
        <div key={d.id} style={{ background: "#fff", border: "1px solid rgba(156,77,99,0.1)", borderRadius: 14, padding: "10px 10px 12px 14px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="font-heading" style={{ fontSize: 16, color: "#C3D3BE", width: 20 }}>{i + 1}</span>
            <input value={d.role} onChange={(e) => upd(d.id, "role", e.target.value)} aria-label={L("Peranan", "Role")} style={{ flex: 1, minWidth: 0, border: 0, background: "transparent", fontSize: 14, fontWeight: 600, color: "#2E1F24", padding: "6px 0", outline: "none" }} />
            <IconBtn onClick={() => del(d.id)} label={L("Padam peranan", "Delete role")}><Ico.trash size={14} color="#7A6168" /></IconBtn>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 8, marginTop: 6, paddingLeft: 28 }}>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11, color: "#7A6168", fontWeight: 600 }}>{L("Orang utama", "Main person")}</span>
              <input value={d.main} onChange={(e) => upd(d.id, "main", e.target.value)} placeholder={L("Nama", "Name")} style={dayInput} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11, color: "#7A6168", fontWeight: 600 }}>{L("Simpanan", "Backup")}</span>
              <input value={d.backup} onChange={(e) => upd(d.id, "backup", e.target.value)} placeholder={L("Nama", "Name")} style={dayInput} />
            </label>
          </div>
        </div>
      ))}
      <div style={{ display: "flex", gap: 8 }}>
        <input value={newRole} onChange={(e) => setNewRole(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder={L("Peranan baru, cth: Penjaga photobooth", "New role, e.g. Photobooth attendant")} aria-label={L("Peranan baru", "New role")} style={{ ...dayInput, flex: 1 }} />
        <button onClick={add} className="tap" style={{ ...chipBtn(true), minHeight: 40 }}><Ico.plus size={14} color="#FDF5F2" /> {L("Tambah", "Add")}</button>
      </div>
    </div>
  );
}

function SongSegment({ ev, seg, label, songs, en, setSongs }: { ev: DbEvent; seg: string; label: string; songs: Song[]; en: boolean; setSongs: (fn: (s: Song[]) => Song[]) => void }) {
  const L = (ms: string, e: string) => (en ? e : ms);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const add = () => { if (!title.trim()) return; setSongs((ss) => [...ss, { id: "so" + Date.now(), ev: ev.id, seg, title: title.trim(), artist: artist.trim() }]); setTitle(""); setArtist(""); };
  return (
    <div style={{ background: "#fff", border: "1px solid rgba(156,77,99,0.1)", borderRadius: 14, padding: "10px 12px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="font-heading" style={{ fontSize: 16, fontWeight: 600, color: "#2E1F24" }}>{label}</div>
          {!songs.length && <div style={{ fontSize: 12, color: "#B39CA2", marginTop: 2 }}>{L("Belum ada lagu", "No songs yet")}</div>}
        </div>
        <button onClick={() => setOpen((o) => !o)} className="tap" style={{ ...chipBtn(false), minHeight: 34 }}><Ico.plus size={13} /> {L("Lagu", "Song")}</button>
      </div>
      {songs.length > 0 && (
        <ol style={{ margin: "8px 0 0", paddingLeft: 22, display: "flex", flexDirection: "column", gap: 2, listStyle: "decimal" }}>
          {songs.map((s) => (
            <li key={s.id} style={{ fontSize: 14, color: "#4A3539" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ flex: 1, minWidth: 0 }}><b style={{ fontWeight: 600, color: "#2E1F24" }}>{s.title}</b>{s.artist ? <span style={{ color: "#7A6168" }}>{" — " + s.artist}</span> : null}</span>
                <IconBtn onClick={() => setSongs((ss) => ss.filter((x) => x.id !== s.id))} label={L("Padam lagu", "Delete song")}><Ico.trash size={14} color="#7A6168" /></IconBtn>
              </div>
            </li>
          ))}
        </ol>
      )}
      {open && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8, marginTop: 10 }}>
          <input value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder={L("Tajuk lagu", "Song title")} aria-label={L("Tajuk lagu", "Song title")} style={dayInput} />
          <input value={artist} onChange={(e) => setArtist(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder={L("Penyanyi (pilihan)", "Artist (optional)")} aria-label={L("Penyanyi", "Artist")} style={dayInput} />
          <button onClick={add} className="tap" style={{ ...chipBtn(true), minHeight: 40, justifyContent: "center" }}>{L("Tambah", "Add")}</button>
        </div>
      )}
    </div>
  );
}

function SongPanel({ ev, couple, en }: { ev: DbEvent; couple: string; en: boolean }) {
  const L = (ms: string, e: string) => (en ? e : ms);
  const [songs, setSongs] = usePlanner<Song[]>("songs", []);
  const list = songs.filter((s) => s.ev === ev.id);
  const lines = [`*${L("Senarai Lagu", "Song List")}: ${ev.name}*`, couple, ""];
  SONG_SEGMENTS.forEach(([k, ms, e]) => {
    const s = list.filter((x) => x.seg === k);
    if (!s.length) return;
    lines.push(`_${en ? e : ms}_`);
    s.forEach((x) => lines.push(`• ${x.title}${x.artist ? " — " + x.artist : ""}`));
    lines.push("");
  });
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <Card style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ fontSize: 13, color: "#4A3539", lineHeight: 1.5 }}>
          {L("Pilih lagu untuk setiap segmen, kemudian kongsi senarai ini dengan emcee atau DJ sekurang-kurangnya dua minggu sebelum majlis.", "Pick songs for each segment, then share this list with your emcee or DJ at least two weeks before the event.")}{" "}
          <b style={{ color: "#6F8A6C" }}>{list.length}</b> {L("lagu dipilih.", "songs picked.")}
        </div>
        {list.length > 0 && <ShareBar text={lines.join("\n").trim()} emcee en={en} />}
      </Card>
      {SONG_SEGMENTS.map(([k, ms, e]) => <SongSegment key={k} ev={ev} seg={k} label={en ? e : ms} songs={list.filter((s) => s.seg === k)} en={en} setSongs={setSongs} />)}
    </div>
  );
}

function MusicIco({ color }: { color: string }) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></svg>;
}
