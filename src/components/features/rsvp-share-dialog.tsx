"use client";

import Link from "next/link";
import { Dialog } from "@/components/ui/custom-dialog";
import { JK } from "@/components/ui/jk";
import { useToast } from "@/components/ui/use-toast";
import { formatDateMY } from "@/lib/supabase/queries/events";
import {
  useRsvpSettings,
  useUpdateRsvpSettings,
  rsvpUrl,
  waLink,
  inviteMessage,
  type RsvpSettings,
} from "@/lib/supabase/queries/rsvp";

/** On/off switch + public link + WhatsApp/copy. Used in the guests dialog and the E-Kad editor. */
export function RsvpSharePanel({ settings }: { settings: RsvpSettings }) {
  const { toast } = useToast();
  const update = useUpdateRsvpSettings();

  const url = rsvpUrl(settings.rsvp_code);
  const message = inviteMessage({
    settings,
    url,
    dateLabel: settings.rsvp_date ? formatDateMY(settings.rsvp_date) : null,
  });

  const toggle = async () => {
    try {
      await update.mutateAsync({ rsvp_enabled: !settings.rsvp_enabled });
    } catch (err) {
      toast({ title: "Ralat", description: err instanceof Error ? err.message : "Cuba lagi", variant: "error" });
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: "Pautan disalin", variant: "default" });
    } catch {
      toast({ title: "Tak dapat salin", description: url, variant: "error" });
    }
  };

  return (
    <div className="jk-form">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold" style={{ color: JK.ink }}>
            {settings.rsvp_enabled ? "E-Kad & RSVP dibuka" : "E-Kad & RSVP ditutup"}
          </div>
          <div className="text-[12px]" style={{ color: JK.ink500 }}>
            {settings.rsvp_enabled ? "Sesiapa yang ada pautan boleh buka kad dan menjawab." : "Pautan tidak boleh dibuka buat masa ini."}
          </div>
        </div>
        <Switch on={settings.rsvp_enabled} onClick={toggle} disabled={update.isPending} label="Buka E-Kad dan RSVP" />
      </div>

      <div className="rounded-xl px-3 py-2.5" style={{ background: JK.emeraldSoft }}>
        <div className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: JK.ink500 }}>Pautan umum</div>
        <div className="mt-0.5 truncate text-[13px] font-medium" style={{ color: JK.emerald }}>{url}</div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <a
          href={waLink(message)}
          target="_blank"
          rel="noopener noreferrer"
          className="jk-btn jk-btn-primary jk-btn-sm"
          aria-disabled={!settings.rsvp_enabled}
          style={!settings.rsvp_enabled ? { opacity: 0.5, pointerEvents: "none" } : undefined}
        >
          <WaIcon size={14} /> WhatsApp
        </a>
        <button type="button" className="jk-btn jk-btn-ghost jk-btn-sm" onClick={copy}>Salin</button>
        <a href={url} target="_blank" rel="noopener noreferrer" className="jk-btn jk-btn-ghost jk-btn-sm">Pratonton</a>
      </div>
    </div>
  );
}

export function RsvpShareDialog({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { data: settings, isLoading, error } = useRsvpSettings();
  const configured = !!settings && !!(settings.rsvp_host || settings.rsvp_venue);

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title="E-Kad & RSVP">
      {isLoading ? (
        <p className="py-6 text-center text-sm" style={{ color: JK.ink500 }}>Memuatkan...</p>
      ) : error || !settings ? (
        <p className="py-6 text-center text-sm" style={{ color: JK.rose }}>
          Tak dapat muatkan tetapan. Pastikan migration 010 dan 011 sudah dijalankan.
        </p>
      ) : !configured ? (
        <div className="jk-form text-center">
          <p className="text-sm" style={{ color: JK.ink500 }}>
            Sediakan E-Kad dulu: nama pengantin, tarikh dan lokasi. Tetamu akan buka kad ini dan sahkan kehadiran terus di situ.
          </p>
          <Link href="/dashboard/ekad" className="jk-btn jk-btn-primary jk-btn-block" onClick={onClose}>Sediakan E-Kad</Link>
        </div>
      ) : (
        <div className="jk-form">
          <RsvpSharePanel settings={settings} />
          <p className="text-[12px] leading-relaxed" style={{ color: JK.ink500 }}>
            Hantar ke group keluarga atau kawan. Tetamu baharu masuk ke kumpulan <b>RSVP Online</b>; yang nombornya sudah ada dalam senarai akan dikemas kini terus.
            Untuk jemputan peribadi, tekan ikon WhatsApp pada setiap tetamu.
          </p>
          <Link href="/dashboard/ekad" className="jk-btn jk-btn-ghost jk-btn-sm" onClick={onClose}>Ubah E-Kad</Link>
        </div>
      )}
    </Dialog>
  );
}

export function Switch({ on, onClick, disabled, label }: { on: boolean; onClick: () => void; disabled?: boolean; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="relative flex-shrink-0 rounded-full transition-colors cursor-pointer"
      style={{ width: 44, height: 26, background: on ? JK.emerald : "rgba(156,77,99,0.18)", border: 0 }}
    >
      <span
        className="absolute top-[3px] rounded-full transition-all"
        style={{ width: 20, height: 20, left: on ? 21 : 3, background: "#fff", boxShadow: "0 1px 2px rgba(0,0,0,0.2)" }}
      />
    </button>
  );
}

export function WaIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z" />
    </svg>
  );
}
