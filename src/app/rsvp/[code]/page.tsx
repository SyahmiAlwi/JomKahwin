import { cache } from "react";
import type { Metadata, Viewport } from "next";
import { createClient } from "@/lib/supabase/server";
import type { RsvpInvite } from "@/lib/supabase/queries/rsvp";
import { InvitationView } from "@/components/features/invitation-view";
import { invTheme } from "@/components/features/invitation-art";
import { formatDateMY } from "./format";

type Props = {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ g?: string }>;
};

// cache(): metadata, viewport and page share one RPC per request.
const loadInvite = cache(async (code: string, token?: string): Promise<RsvpInvite | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_rsvp_invite", {
    p_code: code,
    // Never send an empty token: before migration 015 the RPC crashes on it
    // ("record g is not assigned yet"). "-" matches no guest, so it acts as no token.
    p_token: token || "-",
  });
  if (error) {
    console.error("[ekad] get_rsvp_invite:", error.message);
    return null;
  }
  return (data as RsvpInvite | null) ?? null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const invite = await loadInvite(code);
  if (!invite) return { title: "E-Kad · the.syinfinity", robots: { index: false } };
  const title = [invite.title || "Walimatul Urus", invite.host].filter(Boolean).join(" · ");
  const description = [invite.date && formatDateMY(invite.date), invite.venue?.split("\n")[0], "Sahkan kehadiran anda."]
    .filter(Boolean)
    .join(" · ");
  const cover = invite.cover_url && /^https?:\/\//i.test(invite.cover_url) ? invite.cover_url : undefined;
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, type: "website", ...(cover ? { images: [{ url: cover }] } : {}) },
  };
}

export async function generateViewport({ params }: Props): Promise<Viewport> {
  const { code } = await params;
  const invite = await loadInvite(code);
  return { themeColor: (invTheme((invite?.style as { design?: string } | null)?.design ?? invite?.theme ?? "blush") as { pageColor: string }).pageColor };
}

export default async function RsvpPage({ params, searchParams }: Props) {
  const { code } = await params;
  const { g } = await searchParams;
  const invite = await loadInvite(code, g);

  if (!invite) {
    return (
      <main className="flex min-h-dvh items-center justify-center px-4" style={{ background: "#F8E9E4" }}>
        <div className="w-full max-w-md rounded-2xl px-6 py-12 text-center" style={{ background: "#FFFFFF" }}>
          <h1 className="font-heading italic text-3xl" style={{ color: "#9C4D63" }}>Kad tidak aktif</h1>
          <p className="mt-3 text-sm" style={{ color: "#7A6168" }}>
            Pautan ini tidak wujud atau telah ditutup oleh tuan rumah. Sila hubungi mereka terus.
          </p>
        </div>
      </main>
    );
  }

  return <InvitationView code={code} token={g ?? null} invite={invite} />;
}
