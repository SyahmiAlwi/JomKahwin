"use client";

import { useEffect, useRef, useState } from "react";
import { AYAT, WISHES, STORY_DESIGNS, drawStory, loadStoryFonts, type StoryDesign } from "@/lib/ekad/story-art";
import { INV_FONTS_HREF } from "./invitation-view";

/* "Kongsi ke Story": the couple or a guest picks a design, a verse and a wish,
   and gets a 1080×1920 PNG. On phones the share sheet hands it to Instagram → Story;
   elsewhere it downloads. The invite link is copied so it can go on a Link sticker. */

export type StoryMakerProps = {
  bride: string;
  groom: string;
  /** Kept for callers; the story itself no longer prints the event title. */
  title?: string | null;
  date: string | null;
  theme: Record<string, string>;
  link: string;
  /** Guests can sign the story; the couple usually doesn't. */
  askFrom?: boolean;
  en?: boolean;
  onClose: () => void;
};

const ink = "#2E1F24";
const rose = "#9C4D63";

export function StoryMaker({ bride, groom, date, theme, link, askFrom = true, en = false, onClose }: StoryMakerProps) {
  const L = (ms: string, e: string) => (en ? e : ms);
  const canvas = useRef<HTMLCanvasElement>(null);
  const blob = useRef<Blob | null>(null);
  const [design, setDesign] = useState<StoryDesign>("noir");
  const [ayat, setAyat] = useState<string>("rum21");
  const [wish, setWish] = useState<string>(WISHES[0]);
  const [custom, setCustom] = useState("");
  const [from, setFrom] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});

  const wishText = wish === "__custom" ? custom.trim() : wish;
  const data = { bride, groom, date, ayat: AYAT[ayat] ?? null, wish: wishText, from: from.trim(), theme };

  useEffect(() => {
    let alive = true;
    loadStoryFonts().then(() => alive && setReady(true));
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { alive = false; document.body.style.overflow = prev; };
  }, []);

  // Redraw the preview and keep a PNG ready, so the share button can open the sheet instantly
  // (iOS drops the share call if it comes after an await).
  const key = JSON.stringify([design, data.ayat?.ref, data.wish, data.from, ready]);
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    drawStory(cv, design, data);
    blob.current = null;
    cv.toBlob((b) => { blob.current = b; }, "image/png");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Small previews for the design picker, drawn once fonts are in.
  useEffect(() => {
    if (!ready) return;
    const off = document.createElement("canvas");
    const out: Record<string, string> = {};
    for (const d of STORY_DESIGNS) {
      drawStory(off, d.key, data);
      const s = document.createElement("canvas");
      s.width = 180; s.height = 320;
      s.getContext("2d")?.drawImage(off, 0, 0, 180, 320);
      out[d.key] = s.toDataURL("image/jpeg", 0.8);
    }
    setThumbs(out);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const fileName = `story-${[bride, groom].join("-").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;

  const download = (b: Blob) => {
    const url = URL.createObjectURL(b);
    const a = document.createElement("a");
    a.href = url; a.download = fileName; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const share = async () => {
    setNote(null);
    navigator.clipboard?.writeText(link).catch(() => {});
    let b = blob.current;
    if (!b) {
      setBusy(true);
      b = await new Promise<Blob | null>((r) => canvas.current?.toBlob(r, "image/png") ?? r(null));
      setBusy(false);
    }
    if (!b) return setNote(L("Tak dapat jana gambar. Cuba lagi.", "Couldn't create the image. Try again."));
    const file = new File([b], fileName, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        // Files only: some Instagram builds hide themselves from the sheet when text comes along.
        await navigator.share({ files: [file] });
        setNote(L("Pilih Instagram → Story. Pautan kad sudah disalin, tampal guna sticker “Link”.", "Pick Instagram → Story. The card link is copied, paste it with the “Link” sticker."));
        return;
      } catch (e) {
        if ((e as Error)?.name === "AbortError") return;
      }
    }
    download(b);
    setNote(L("Gambar dimuat turun. Buka Instagram → Story dan pilih gambar ini. Pautan kad sudah disalin.", "Image downloaded. Open Instagram → Story and pick it. The card link is copied."));
  };

  const label: React.CSSProperties = { fontSize: 11, letterSpacing: 0.8, textTransform: "uppercase", fontWeight: 700, color: "#6F8A6C", margin: "14px 0 6px" };
  const chip = (on: boolean): React.CSSProperties => ({
    minHeight: 34, padding: "0 12px", borderRadius: 999, cursor: "pointer", fontSize: 12.5, fontWeight: 600, whiteSpace: "nowrap",
    border: on ? `1.5px solid ${rose}` : "1px solid rgba(156,77,99,0.2)", background: on ? rose : "#fff", color: on ? "#FDF5F2" : ink,
  });
  const input: React.CSSProperties = { width: "100%", minHeight: 42, padding: "8px 12px", borderRadius: 12, fontSize: 16, border: "1px solid rgba(156,77,99,0.2)", background: "#fff", color: ink, outline: "none" };

  return (
    <div role="dialog" aria-modal="true" aria-label={L("Buat Story Instagram", "Make an Instagram Story")}
      style={{ position: "fixed", inset: 0, zIndex: 600, background: "rgba(20,12,15,0.72)", display: "flex", alignItems: "flex-end", justifyContent: "center", fontFamily: "var(--sans, system-ui)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <link rel="stylesheet" href={INV_FONTS_HREF} />
      <div style={{ width: "100%", maxWidth: 880, maxHeight: "94dvh", overflowY: "auto", background: "#FDF5F2", borderRadius: "22px 22px 0 0", padding: "16px 16px calc(16px + env(safe-area-inset-bottom, 0px))", boxShadow: "0 -10px 40px rgba(0,0,0,0.3)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <div>
            <div style={{ fontSize: 17, fontWeight: 700, color: ink }}>{L("Story Instagram", "Instagram Story")}</div>
            <div style={{ fontSize: 12.5, color: "#7A6168" }}>{L("Ruang tengah sengaja kosong — tambah gambar atau sticker anda di Instagram.", "The middle is left clear, add your photo or sticker in Instagram.")}</div>
          </div>
          <button onClick={onClose} aria-label={L("Tutup", "Close")} style={{ width: 38, height: 38, borderRadius: 999, border: 0, background: "rgba(156,77,99,0.1)", color: rose, fontSize: 20, cursor: "pointer", flexShrink: 0 }}>×</button>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 18, marginTop: 12 }}>
          <div style={{ flex: "0 0 auto", margin: "0 auto" }}>
            <canvas ref={canvas} style={{ width: "min(58vw, 270px)", aspectRatio: "9 / 16", borderRadius: 14, boxShadow: "0 12px 30px rgba(46,26,36,0.28)", display: "block", background: "#111", opacity: ready ? 1 : 0.4, transition: "opacity .2s" }} />
          </div>

          <div style={{ flex: "1 1 300px", minWidth: 0 }}>
            <div style={{ ...label, marginTop: 0 }}>{L("Rekaan", "Design")}</div>
            <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
              {STORY_DESIGNS.map((d) => (
                <button key={d.key} onClick={() => setDesign(d.key)} aria-pressed={design === d.key} title={d.name}
                  style={{ flexShrink: 0, width: 66, padding: 0, border: 0, background: "transparent", cursor: "pointer", textAlign: "center" }}>
                  <div style={{ width: 66, height: 117, borderRadius: 9, overflow: "hidden", outline: design === d.key ? `2.5px solid ${rose}` : "1px solid rgba(156,77,99,0.2)", outlineOffset: 2, background: "#eee" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {thumbs[d.key] && <img src={thumbs[d.key]} alt="" style={{ width: "100%", height: "100%", display: "block" }} />}
                  </div>
                  <div style={{ fontSize: 10.5, marginTop: 5, color: design === d.key ? rose : "#7A6168", fontWeight: 600, lineHeight: 1.2 }}>{d.name}</div>
                </button>
              ))}
            </div>

            <div style={label}>{L("Ayat Al-Quran / doa", "Quran verse / prayer")}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {Object.entries(AYAT).map(([k, a]) => <button key={k} onClick={() => setAyat(k)} style={chip(ayat === k)}>{a.label}</button>)}
              <button onClick={() => setAyat("")} style={chip(ayat === "")}>{L("Tiada", "None")}</button>
            </div>
            {AYAT[ayat] && <div style={{ fontSize: 12, color: "#7A6168", fontStyle: "italic", marginTop: 6, lineHeight: 1.45 }}>{AYAT[ayat].ms}</div>}

            <div style={label}>{L("Ucapan", "Wish")}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {WISHES.map((w) => <button key={w} onClick={() => setWish(w)} style={chip(wish === w)}>{w}</button>)}
              <button onClick={() => setWish("__custom")} style={chip(wish === "__custom")}>{L("Tulis sendiri", "Write my own")}</button>
              <button onClick={() => setWish("")} style={chip(wish === "")}>{L("Tiada", "None")}</button>
            </div>
            {wish === "__custom" && (
              <input value={custom} onChange={(e) => setCustom(e.target.value.slice(0, 40))} placeholder={L("cth. Tahniah sahabatku!", "e.g. Congrats, my friend!")} style={{ ...input, marginTop: 8 }} />
            )}

            {askFrom && (
              <>
                <div style={label}>{L("Daripada (pilihan)", "From (optional)")}</div>
                <input value={from} onChange={(e) => setFrom(e.target.value.slice(0, 30))} placeholder={L("Nama anda", "Your name")} style={input} />
              </>
            )}

            <button onClick={share} disabled={busy || !ready}
              style={{ marginTop: 16, width: "100%", minHeight: 50, borderRadius: 14, border: 0, cursor: "pointer", fontSize: 15, fontWeight: 700, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: "linear-gradient(90deg,#F58529,#DD2A7B 45%,#8134AF 75%,#515BD4)", opacity: busy || !ready ? 0.7 : 1 }}>
              <IgIcon /> {busy ? L("Menjana...", "Creating...") : L("Kongsi ke Story", "Share to Story")}
            </button>
            <button onClick={() => { const b = blob.current; if (b) download(b); }}
              style={{ marginTop: 8, width: "100%", minHeight: 42, borderRadius: 12, border: "1px solid rgba(156,77,99,0.25)", background: "transparent", color: rose, fontWeight: 600, fontSize: 13.5, cursor: "pointer" }}>
              {L("Muat turun gambar", "Download image")}
            </button>
            {note && <div role="status" style={{ marginTop: 10, fontSize: 12.5, color: "#4A3539", background: "#F3E4E0", borderRadius: 10, padding: "9px 12px", lineHeight: 1.45 }}>{note}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

export function IgIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
    </svg>
  );
}
