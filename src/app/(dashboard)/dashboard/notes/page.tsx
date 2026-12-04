"use client";

import { useRouter } from "next/navigation";
import { useNotes, useCreateNote, type Note } from "@/lib/supabase/queries/notes";
import { Page, PageHeader, AddButton, Panel, Empty, Ico, JK } from "@/components/ui/jk";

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

/** Compact list row: thumbnail (if any), title, one line of body, time. */
function NoteRow({ note, onClick }: { note: Note; onClick: () => void }) {
  const img = note.images?.[0]?.url;
  const title = note.title?.trim();
  const body = note.body?.trim();

  return (
    <button type="button" onClick={onClick} className="jk-row" style={{ alignItems: "flex-start", paddingTop: 10, paddingBottom: 10 }}>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="jk-row-title flex-1 min-w-0" style={{ fontWeight: 600, fontStyle: title ? "normal" : "italic", color: title ? JK.ink : JK.ink300 }}>
            {title || "Tanpa tajuk"}
          </span>
          <span style={{ fontSize: 11, color: JK.ink300, whiteSpace: "nowrap" }}>{relativeTime(note.updated_at)}</span>
        </div>
        {body && (
          <p className="line-clamp-2" style={{ fontSize: 12.5, color: JK.ink500, lineHeight: 1.4, marginTop: 2 }}>{body}</p>
        )}
      </div>
      {img && (
        <span className="relative flex-shrink-0 overflow-hidden rounded-lg" style={{ width: 44, height: 44, background: "#F8E9E4" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img} alt="" className="h-full w-full object-cover" loading="lazy" />
          {note.images.length > 1 && (
            <span className="absolute bottom-0.5 right-0.5 rounded px-1" style={{ fontSize: 9.5, fontWeight: 700, background: "rgba(46,31,36,0.7)", color: JK.cream }}>
              +{note.images.length - 1}
            </span>
          )}
        </span>
      )}
    </button>
  );
}

export default function NotesPage() {
  const router = useRouter();
  const { data: notes = [], isLoading } = useNotes();
  const createNote = useCreateNote();

  const handleCreate = async () => {
    const note = await createNote.mutateAsync({});
    router.push(`/dashboard/notes/${note.id}`);
  };

  return (
    <Page>
      <PageHeader
        back="/dashboard"
        title="Nota"
        meta={isLoading ? "Memuatkan…" : notes.length > 0 ? `${notes.length} nota` : "Catat idea bersama pasangan"}
        action={<AddButton label="Nota" onClick={handleCreate} />}
      />

      <Panel>
        {isLoading ? (
          <div className="p-3 space-y-2">
            {[0, 1, 2, 3].map((i) => <div key={i} className="jk-skel" style={{ height: 48 }} />)}
          </div>
        ) : notes.length === 0 ? (
          <Empty title="Belum ada nota" body="Catat idea, inspirasi atau perkara penting. Pasangan anda juga boleh lihat.">
            <button className="jk-btn jk-btn-primary jk-btn-sm" onClick={handleCreate} disabled={createNote.isPending}>
              <Ico.plus size={15} /> Nota pertama
            </button>
          </Empty>
        ) : (
          notes.map((note) => (
            <NoteRow key={note.id} note={note} onClick={() => router.push(`/dashboard/notes/${note.id}`)} />
          ))
        )}
      </Panel>
    </Page>
  );
}
