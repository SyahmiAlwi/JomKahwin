"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { RsvpInvite } from "@/lib/supabase/queries/rsvp";
import type { EkadTheme } from "@/lib/ekad/themes";
import { formatDateMY } from "./format";

type Status = "hadir" | "tidak";

export function RsvpForm({
  code,
  token,
  invite,
  theme: T,
  onSubmitted,
  demo,
}: {
  code: string;
  token: string | null;
  invite: RsvpInvite;
  theme: EkadTheme;
  onSubmitted?: (r: { name: string; message: string | null }) => void;
  /** Studio / preview: looks real, never submits. */
  demo?: boolean;
}) {
  const guest = invite.guest;
  const answered = guest && guest.status !== "pending" ? (guest.status as Status) : null;

  const [status, setStatus] = useState<Status | null>(answered);
  const [pax, setPax] = useState(guest?.pax ?? 1);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState(guest?.message ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Status | null>(null);

  const input: React.CSSProperties = { background: T.field, color: T.ink, borderColor: T.line };
  const label = "block text-[12px] font-semibold mb-1.5";

  if (invite.closed) {
    return (
      <p className="text-center text-sm" style={{ color: T.muted }}>
        RSVP telah ditutup{invite.deadline ? ` pada ${formatDateMY(invite.deadline)}` : ""}. Sila hubungi tuan rumah jika ada perubahan.
      </p>
    );
  }

  if (done) {
    const yes = done === "hadir";
    return (
      <div className="text-center" role="status">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full" style={{ background: T.line }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={yes ? T.primary : T.decline} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            {yes ? <path d="M5 12l5 5L20 7" /> : <path d="M12 20s-7-4.5-9-9c-1.4-3 1-7 5-6 1.7.4 3 1.6 4 3 1-1.4 2.3-2.6 4-3 4-1 6.4 3 5 6-2 4.5-9 9-9 9z" />}
          </svg>
        </div>
        <h3 className="font-heading italic mt-3 text-2xl" style={{ color: T.primary }}>
          {yes ? "Terima kasih!" : "Terima kasih atas makluman"}
        </h3>
        <p className="mt-2 text-sm" style={{ color: T.muted }}>
          {yes ? `Kehadiran ${pax} orang telah direkodkan. Jumpa di majlis nanti.` : "Doa dan ucapan anda amat dihargai."}
        </p>
        {guest ? (
          <button
            type="button"
            className="mt-4 rounded-lg px-4 py-2 text-[13px] font-semibold cursor-pointer"
            style={{ border: `1px solid ${T.line}`, color: T.primary, background: "transparent" }}
            onClick={() => setDone(null)}
          >
            Tukar jawapan
          </button>
        ) : (
          <p className="mt-3 text-[12px]" style={{ color: T.muted }}>Nak tukar jawapan? Sila hubungi tuan rumah.</p>
        )}
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (demo) return setError("Ini pratonton. RSVP tidak dihantar.");
    if (!status) return setError("Sila pilih sama ada anda hadir atau tidak.");
    if (!guest) {
      if (name.trim().length < 2) return setError("Sila masukkan nama penuh.");
      if (phone.replace(/\D/g, "").length < 9) return setError("Sila masukkan nombor telefon yang sah.");
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const who = guest ? guest.name : name.trim();
      const msg = message.trim() || null;
      const { error: rpcError } = await supabase.rpc("submit_rsvp", {
        p_code: code,
        p_token: token,
        p_name: who,
        p_phone: guest ? null : phone.trim(),
        p_pax: status === "hadir" ? pax : 1,
        p_status: status,
        p_message: msg,
      });
      if (rpcError) throw new Error(rpcError.message);
      setDone(status);
      onSubmitted?.({ name: who, message: msg });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tidak berjaya dihantar. Cuba lagi.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <p className="text-center text-[13px]" style={{ color: T.muted }}>
        {answered
          ? "Anda sudah menjawab. Kemas kini di bawah jika ada perubahan."
          : invite.deadline
            ? `Mohon jawab sebelum ${formatDateMY(invite.deadline)}.`
            : "Mohon maklumkan kehadiran anda."}
      </p>

      {!guest && (
        <>
          <label>
            <span className={label} style={{ color: T.muted }}>Nama</span>
            <input className="jk-input" style={input} autoComplete="name" placeholder="Nama penuh" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
          </label>
          <label>
            <span className={label} style={{ color: T.muted }}>No. telefon</span>
            <input className="jk-input" style={input} type="tel" inputMode="tel" autoComplete="tel" placeholder="012-345 6789" value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </label>
        </>
      )}

      <div role="radiogroup" aria-label="Kehadiran" className="grid grid-cols-2 gap-2">
        {([
          { key: "hadir", label: "Hadir", color: T.primary, on: T.onPrimary },
          { key: "tidak", label: "Tidak dapat hadir", color: T.decline, on: T.card },
        ] as const).map((o) => {
          const on = status === o.key;
          return (
            <button
              key={o.key}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setStatus(o.key)}
              className="rounded-xl px-3 py-3 text-sm font-semibold transition-colors cursor-pointer"
              style={{ border: `1.5px solid ${on ? o.color : T.line}`, background: on ? o.color : "transparent", color: on ? o.on : o.color }}
            >
              {o.label}
            </button>
          );
        })}
      </div>

      {status === "hadir" && (
        <div>
          <span className={label} style={{ color: T.muted }} id="pax-label">Bilangan orang (termasuk anda)</span>
          <div className="flex items-center gap-3" role="group" aria-labelledby="pax-label">
            <Stepper T={T} label="Kurang" disabled={pax <= 1} onClick={() => setPax((p) => Math.max(1, p - 1))}>−</Stepper>
            <span className="w-8 text-center text-xl font-semibold tabular-nums" style={{ color: T.primary }} aria-live="polite">{pax}</span>
            <Stepper T={T} label="Tambah" disabled={pax >= 20} onClick={() => setPax((p) => Math.min(20, p + 1))}>+</Stepper>
          </div>
        </div>
      )}

      <label>
        <span className={label} style={{ color: T.muted }}>Ucapan / doa (pilihan)</span>
        <textarea className="jk-input" style={input} rows={3} maxLength={500} placeholder="Selamat pengantin baru!" value={message} onChange={(e) => setMessage(e.target.value)} />
        <span className="mt-1 block text-[11px]" style={{ color: T.muted }}>Nama dan ucapan anda mungkin dipaparkan pada kad jemputan.</span>
      </label>

      {error && <p role="alert" className="text-[13px]" style={{ color: T.decline }}>{error}</p>}

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-xl py-3 text-sm font-semibold cursor-pointer disabled:opacity-60"
        style={{ background: T.primary, color: T.onPrimary, border: 0 }}
      >
        {busy ? "Menghantar..." : answered ? "Kemas kini jawapan" : "Hantar RSVP"}
      </button>
    </form>
  );
}

function Stepper({ T, label, disabled, onClick, children }: { T: EkadTheme; label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex items-center justify-center rounded-lg text-lg cursor-pointer disabled:opacity-40"
      style={{ width: 40, height: 40, border: `1px solid ${T.line}`, color: T.primary, background: "transparent" }}
    >
      <span aria-hidden>{children}</span>
    </button>
  );
}
