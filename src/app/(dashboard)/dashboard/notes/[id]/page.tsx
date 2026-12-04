"use client";

import { use, useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Image as ImageIcon, X, Loader2, CheckCircle2 } from "lucide-react";
import {
  useNote, useUpdateNote, useDeleteNote,
  uploadNoteImage, type NoteImage,
} from "@/lib/supabase/queries/notes";
import { useToast } from "@/components/ui/use-toast";
import { Dialog } from "@/components/ui/custom-dialog";
import { Page, Panel, Empty, Ico, JK } from "@/components/ui/jk";

type SaveStatus = "idle" | "saving" | "saved";

function relativeTime(dateString: string): string {
  const now = Date.now();
  const then = new Date(dateString).getTime();
  const diff = now - then;
  const mins = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days = Math.floor(diff / 86_400_000);
  if (mins < 1) return "Baru sahaja";
  if (mins < 60) return `${mins} min lalu`;
  if (hours < 24) return `${hours}j lalu`;
  if (days === 1) return "Semalam";
  if (days < 30) return `${days}h lalu`;
  return new Date(dateString).toLocaleDateString("ms-MY", { day: "numeric", month: "short", year: "numeric" });
}

function useAutoResize(ref: React.RefObject<HTMLTextAreaElement | null>, value: string) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value, ref]);
}

export default function NoteEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { toast } = useToast();

  const { data: note, isLoading } = useNote(id);
  const updateNote = useUpdateNote();
  const deleteNote = useDeleteNote();

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [images, setImages] = useState<NoteImage[]>([]);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [isUploading, setIsUploading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [initialized, setInitialized] = useState(false);

  const titleRef = useRef<HTMLTextAreaElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useAutoResize(titleRef, title);
  useAutoResize(bodyRef, body);

  useEffect(() => {
    if (note && !initialized) {
      setTitle(note.title ?? "");
      setBody(note.body ?? "");
      setImages(note.images ?? []);
      setInitialized(true);
    }
  }, [note, initialized]);

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  const triggerSave = useCallback(
    (t: string, b: string, imgs: NoteImage[]) => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      setSaveStatus("saving");
      saveTimeoutRef.current = setTimeout(async () => {
        try {
          await updateNote.mutateAsync({ id, title: t.trim() || null, body: b.trim() || null, images: imgs });
          setSaveStatus("saved");
          savedTimerRef.current = setTimeout(() => setSaveStatus("idle"), 2000);
        } catch {
          setSaveStatus("idle");
          toast({ title: "Ralat menyimpan nota", variant: "error" });
        }
      }, 800);
    },
    [id, updateNote, toast]
  );

  const handleTitleChange = (v: string) => {
    setTitle(v);
    if (initialized) triggerSave(v, body, images);
  };

  const handleBodyChange = (v: string) => {
    setBody(v);
    if (initialized) triggerSave(title, v, images);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setIsUploading(true);
    try {
      const uploaded = await Promise.all(files.map(uploadNoteImage));
      const next = [...images, ...uploaded];
      setImages(next);
      triggerSave(title, body, next);
    } catch {
      toast({ title: "Gagal muat naik gambar", variant: "error" });
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleImageRemove = (idx: number) => {
    const next = images.filter((_, i) => i !== idx);
    setImages(next);
    triggerSave(title, body, next);
  };

  const handleDelete = async () => {
    await deleteNote.mutateAsync(id);
    router.push("/dashboard/notes");
  };

  if (isLoading) {
    return (
      <Page>
        <div className="jk-skel" style={{ height: 36, width: 120, marginBottom: 10 }} />
        <div className="jk-skel" style={{ height: 260 }} />
      </Page>
    );
  }

  if (!note) {
    return (
      <Page>
        <Panel className="mt-2">
          <Empty title="Nota tidak dijumpai">
            <button className="jk-btn jk-btn-ghost jk-btn-sm" onClick={() => router.push("/dashboard/notes")}>Kembali ke nota</button>
          </Empty>
        </Panel>
      </Page>
    );
  }

  return (
    <Page>
      {/* Toolbar: back · status · actions */}
      <div className="flex items-center gap-1 mb-2" style={{ minHeight: 40 }}>
        <button onClick={() => router.push("/dashboard/notes")} className="jk-btn jk-btn-sm" style={{ background: "transparent", color: JK.emerald, paddingLeft: 4, marginLeft: -4 }}>
          <Ico.back size={18} /> Nota
        </button>
        <span className="flex-1" />
        <span aria-live="polite" className="flex items-center gap-1 mr-1" style={{ fontSize: 11.5, color: saveStatus === "saved" ? JK.emerald : JK.ink500 }}>
          {saveStatus === "saving" && <><Loader2 className="w-3 h-3 animate-spin" /> Menyimpan…</>}
          {saveStatus === "saved" && <><CheckCircle2 className="w-3.5 h-3.5" /> Disimpan</>}
          {saveStatus === "idle" && <span style={{ color: JK.ink300 }}>{relativeTime(note.updated_at)}</span>}
        </span>
        <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleImageUpload} />
        <button onClick={() => fileInputRef.current?.click()} disabled={isUploading} className="jk-icon-btn" aria-label="Tambah gambar">
          {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-[17px] h-[17px]" />}
        </button>
        <button onClick={() => setShowDeleteConfirm(true)} className="jk-icon-btn is-danger" aria-label="Padam nota">
          <Ico.trash size={17} />
        </button>
      </div>

      <Panel>
        <div style={{ padding: "12px 14px 0" }}>
          <textarea
            ref={titleRef}
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Tajuk"
            rows={1}
            aria-label="Tajuk nota"
            className="w-full resize-none overflow-hidden bg-transparent focus:outline-none font-heading italic font-semibold placeholder:text-[#D8C2C7]"
            style={{ fontSize: 22, lineHeight: 1.2, color: JK.emerald }}
          />
        </div>
        <div style={{ padding: "4px 14px 12px" }}>
          <textarea
            ref={bodyRef}
            value={body}
            onChange={(e) => handleBodyChange(e.target.value)}
            placeholder="Mula menulis…"
            rows={8}
            aria-label="Isi nota"
            className="w-full resize-none overflow-hidden bg-transparent focus:outline-none placeholder:text-[#D8C2C7]"
            style={{ fontSize: 15, lineHeight: 1.6, color: JK.ink, minHeight: 180 }}
          />
        </div>

        {images.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5" style={{ padding: "0 14px 14px" }}>
            {images.map((img, i) => (
              <div key={img.storage_path} className="relative aspect-square overflow-hidden rounded-lg" style={{ background: "#F8E9E4" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={img.name} className="h-full w-full object-cover" />
                <button
                  onClick={() => handleImageRemove(i)}
                  className="absolute top-1 right-1 flex items-center justify-center rounded-full"
                  style={{ width: 24, height: 24, background: "rgba(46,31,36,0.65)", color: JK.cream }}
                  aria-label="Buang gambar"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Dialog isOpen={showDeleteConfirm} onClose={() => setShowDeleteConfirm(false)} title="Padam nota ini?">
        <p style={{ fontSize: 13.5, color: JK.ink500, marginBottom: 14, lineHeight: 1.45 }}>
          Semua teks dan gambar dalam nota ini akan dipadam. Tindakan ini tidak boleh dibatalkan.
        </p>
        <div className="flex gap-2">
          <button className="jk-btn jk-btn-ghost flex-1" onClick={() => setShowDeleteConfirm(false)}>Batal</button>
          <button className="jk-btn flex-1" style={{ background: "#C26F84", color: JK.cream }} onClick={handleDelete} disabled={deleteNote.isPending}>
            {deleteNote.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Padam"}
          </button>
        </div>
      </Dialog>
    </Page>
  );
}
