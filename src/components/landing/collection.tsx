"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useInView } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { INV_ORDER, InvCover, invTheme } from "@/components/features/invitation-art";

/*
 * The design collection. Three featured cards each play an opening of their own (an envelope,
 * mihrab doors, a garden gate); tap to play it again. Below, every design with a sample and a way in.
 */

type Opening = "sampul" | "pintu" | "taman";
const FEATURED: { id: string; opening: Opening; scene: string }[] = [
  { id: "blush", opening: "sampul", scene: "Sampul berlilin" },
  { id: "mihrab", opening: "pintu", scene: "Pintu mihrab" },
  { id: "sage", opening: "taman", scene: "Laluan taman" },
];

function Leaves({ side }: { side: "l" | "r" }) {
  // A wall of leaves for the garden gate; the right one is the left mirrored.
  return (
    <svg className="lx-open__leaves" viewBox="0 0 100 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g transform={side === "r" ? "translate(100 0) scale(-1 1)" : undefined}>
        <rect width="100" height="200" fill="#6f8a6c" />
        {Array.from({ length: 22 }, (_, i) => {
          const x = (i * 37) % 100, y = (i * 53) % 200, r = (i * 47) % 360;
          return <path key={i} d="M0 0Q12 -9 24 0Q12 9 0 0z" fill={i % 3 ? "#9db59a" : "#88a385"} transform={`translate(${x} ${y}) rotate(${r})`} />;
        })}
        {Array.from({ length: 6 }, (_, i) => (
          <circle key={`f${i}`} cx={(i * 29 + 12) % 90} cy={(i * 61 + 20) % 190} r="4" fill={i % 2 ? "#f3c9d2" : "#fffbf9"} />
        ))}
      </g>
    </svg>
  );
}

function Featured({ id, opening, scene, open, onToggle }: { id: string; opening: Opening; scene: string; open: boolean; onToggle: () => void }) {
  const th = invTheme(id);
  return (
    <figure className="lx-feat">
      <button type="button" className={`lx-open lx-open--${opening}${open ? " is-open" : ""}`} onClick={onToggle} aria-pressed={open} aria-label={`${th.name}: ${open ? "tutup semula" : "buka kad"}`}>
        <span className="lx-phone lx-phone--flat">
          <span className="lx-phone__screen lx-open__screen" style={{ background: th.coverColor }}>
            <span className="lx-open__card inv-root">
              <InvCover th={th} bride="Syahmi" groom="Syahira" dateText="Sabtu, 6 Mac 2027" venue="Dewan Seri Melati" compact={false} />
            </span>
            {opening === "sampul" && (
              <span className="lx-open__scene" aria-hidden="true">
                <span className="lx-open__pocket" />
                <span className="lx-open__flap" />
                <span className="lx-open__seal">S</span>
              </span>
            )}
            {opening === "pintu" && (
              <span className="lx-open__scene" aria-hidden="true">
                <span className="lx-open__door lx-open__door--l" />
                <span className="lx-open__door lx-open__door--r" />
              </span>
            )}
            {opening === "taman" && (
              <span className="lx-open__scene" aria-hidden="true">
                <span className="lx-open__gate lx-open__gate--l"><Leaves side="l" /></span>
                <span className="lx-open__gate lx-open__gate--r"><Leaves side="r" /></span>
              </span>
            )}
          </span>
        </span>
        <span className="lx-open__replay" aria-hidden="true"><RotateCcw size={14} /> {open ? "Main semula" : "Tekan untuk buka"}</span>
      </button>
      <figcaption>
        <b>{th.name}</b>
        <span>{scene}</span>
      </figcaption>
    </figure>
  );
}

export function Collection() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "-200px" });
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [touched, setTouched] = useState(false);

  // The three open one after another the first time they scroll into view.
  useEffect(() => {
    if (!seen || touched) return;
    const timers = FEATURED.map((f, i) => setTimeout(() => setOpen((o) => ({ ...o, [f.id]: true })), 500 + i * 700));
    return () => timers.forEach(clearTimeout);
  }, [seen, touched]);

  const toggle = (id: string) => {
    setTouched(true);
    // Playing again: close it, then open it once the closing has drawn.
    if (open[id]) {
      setOpen((o) => ({ ...o, [id]: false }));
      setTimeout(() => setOpen((o) => ({ ...o, [id]: true })), 900);
    } else setOpen((o) => ({ ...o, [id]: true }));
  };

  return (
    <>
      <div className="lx-featured" ref={ref}>
        {FEATURED.map((f) => <Featured key={f.id} {...f} open={!!open[f.id]} onToggle={() => toggle(f.id)} />)}
      </div>
      <ul className="lx-points">
        <li><b>Lapan rekaan, satu pautan</b><span>Pilih rekaan, kongsi di WhatsApp, dan tukar bila-bila masa.</span></li>
        <li><b>Siap dengan RSVP</b><span>Tetamu jawab di kad, jawapan terus masuk ke senarai tetamu.</span></li>
        <li><b>Jadi milik anda</b><span>Tukar rekaan, fon dan ayat dalam editor, bila-bila masa.</span></li>
      </ul>
      <div className="lx-coll__head">
        <h3>Koleksi rekaan · {INV_ORDER.length}</h3>
        <span>Semua rekaan <b>percuma</b></span>
      </div>
      <ul className="lx-coll">
        {(INV_ORDER as string[]).map((id) => {
          const th = invTheme(id);
          return (
            <li key={id}>
              <Link className="lx-coll__thumb inv-root" href={`/rekaan/${id}`} aria-label={`Contoh kad ${th.name}`} style={{ background: th.coverColor }}>
                <InvCover th={th} bride="Syahmi" groom="Syahira" dateText="6 Mac 2027" venue="" compact />
              </Link>
              <div className="lx-coll__meta"><b>{th.name}</b><span>Percuma</span></div>
              <div className="lx-coll__actions">
                <Link href={`/rekaan/${id}`}>Contoh</Link>
                <Link href="/login" className="is-main">Guna rekaan ini</Link>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
