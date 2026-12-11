import { InvCover, invTheme, invFontStyle } from "@/components/features/invitation-art";
import { DEMO } from "./demo";

/** The real cover of one invitation design, filled with sample names. */
export function Cover({ id, compact }: { id: string; compact?: boolean }) {
  const th = invTheme(id);
  return (
    <div className="inv-root lp-cover" style={{ ...invFontStyle("asal", "asal"), background: th.coverColor }}>
      <InvCover th={th} bride={DEMO.bride} groom={DEMO.groom} dateText={DEMO.date} venue={DEMO.venue} compact={compact} />
    </div>
  );
}

export function DesignCard({ id, className }: { id: string; className: string }) {
  const name = invTheme(id).name as string;
  return (
    <a className={`card card--open lp-design ${className}`} href={`/rekaan/${id}`}>
      <div className="panel panel--flush lp-design__panel" aria-hidden="true">
        <Cover id={id} compact />
      </div>
      <p className="t-card">{name}</p>
    </a>
  );
}
