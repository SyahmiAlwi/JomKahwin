import { cache } from "react";
import type { Metadata, Viewport } from "next";
import { createClient } from "@/lib/supabase/server";
import type { RsvpInvite } from "@/lib/supabase/queries/rsvp";
import { getTheme } from "@/lib/ekad/themes";
import { EkadView } from "./ekad-view";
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
    p_token: token ?? null,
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
  if (!invite) return { title: "E-Kad · JomKahwin!", robots: { index: false } };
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
  return { themeColor: getTheme(invite?.theme).hero };
}

export default async function RsvpPage({ params, searchParams }: Props) {
  const { code } = await params;
  const { g } = await searchParams;
  const invite = await loadInvite(code, g);

  if (!invite) {
    return (
      <main className="flex min-h-dvh items-center justify-center px-4" style={{ background: "#EFE5CC" }}>
        <div className="w-full max-w-md rounded-2xl px-6 py-12 text-center" style={{ background: "#FFFDF8" }}>
          <h1 className="font-heading italic text-3xl" style={{ color: "#0F4C3A" }}>Kad tidak aktif</h1>
          <p className="mt-3 text-sm" style={{ color: "#6B6045" }}>
            Pautan ini tidak wujud atau telah ditutup oleh tuan rumah. Sila hubungi mereka terus.
          </p>
        </div>
      </main>
    );
  }

  return <EkadView code={code} token={g ?? null} invite={invite} />;
}
