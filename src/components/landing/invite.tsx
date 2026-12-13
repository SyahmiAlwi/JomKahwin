"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { InvCover, invTheme } from "@/components/features/invitation-art";

/* An envelope that opens on tap and slides out the invitation, in the design the visitor picks. */

const DESIGNS = ["blush", "sage", "songket"] as const;

export function Envelope() {
  const [open, setOpen] = useState(false);
  const [design, setDesign] = useState<(typeof DESIGNS)[number]>("blush");
  // Opens by itself once, shortly after it scrolls into view; after that the visitor is in charge.
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "-160px" });
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (!seen || touched) return;
    const t = setTimeout(() => setOpen(true), 600);
    return () => clearTimeout(t);
  }, [seen, touched]);

  return (
    <div className="lx-invite" ref={ref}>
      <button type="button" className={`lx-env${open ? " is-open" : ""}`} onClick={() => { setTouched(true); setOpen((o) => !o); }} aria-expanded={open}>
        <span className="lx-sr">{open ? "Tutup sampul" : "Buka sampul kad jemputan"}</span>
        <span className="lx-env__back" aria-hidden="true" />
        <span className="lx-env__card inv-root" aria-hidden="true">
          <InvCover th={invTheme(design)} bride="Syahmi" groom="Syahira" dateText="Sabtu, 6 Mac 2027" venue="Dewan Seri Melati, Shah Alam" compact={false} />
        </span>
        <span className="lx-env__front" aria-hidden="true" />
        <span className="lx-env__flap" aria-hidden="true" />
        <span className="lx-env__seal" aria-hidden="true">S</span>
      </button>
      <div className="lx-swatches" role="radiogroup" aria-label="Rekaan kad">
        {DESIGNS.map((d) => {
          const th = invTheme(d);
          return (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={design === d}
              className={design === d ? "is-on" : ""}
              onClick={() => { setTouched(true); setDesign(d); setOpen(true); }}
            >
              <span className="lx-swatch" style={{ background: th.coverColor, borderColor: th.accent }} aria-hidden="true" />
              {th.name}
            </button>
          );
        })}
      </div>
      <p className="lx-invite__hint" aria-live="polite">{open ? "Tekan sampul untuk tutup semula." : "Tekan sampul untuk buka kad."}</p>
    </div>
  );
}
