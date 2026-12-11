import type { Metadata } from "next";
import { Site } from "@/components/public/site";
import { DesignCard } from "@/components/public/design-card";
import { INV_ORDER } from "@/components/features/invitation-art";
import "../landing.css";

export const metadata: Metadata = {
  title: "Rekaan kad kahwin digital · the.syinfinity",
  description: `${INV_ORDER.length} rekaan kad jemputan kahwin digital. Buka dan lihat setiap satu tanpa daftar.`,
  alternates: { canonical: "/rekaan" },
};

export default function DesignsPage() {
  return (
    <Site>
      <section className="section lp-catalog" aria-labelledby="catalog-h" style={{ "--h": 2, "--hm": 3 } as React.CSSProperties}>
        <div className="wrap">
          <div className="section-head">
            <h1 id="catalog-h">{INV_ORDER.length} rekaan kad kahwin</h1>
            <p>Tekan mana-mana rekaan untuk lihat kad penuh dengan contoh butiran majlis.</p>
          </div>
          <div className="grid">
            {INV_ORDER.map((id: string) => <DesignCard key={id} id={id} className="span-3" />)}
          </div>
        </div>
      </section>
    </Site>
  );
}
