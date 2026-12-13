"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Play } from "lucide-react";
import { DeviceStage } from "./devices";

/*
 * The hero's laptop and phone, live: a tap loads the real dashboard into both, running in
 * demo mode (src/lib/demo), so visitors use the actual product before signing up. Both frames
 * share one sample plan, so a change on the phone shows on the laptop. Until the tap, the
 * drawn preview stands in, so the page stays light.
 */

const DEMO_URL = "/dashboard?demo=1";

/** An iframe drawn at a real device width and scaled down to fit its screen. */
function ScaledFrame({ width, height, title }: { width: number; height: number; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={box} className="lx-frame" style={{ aspectRatio: `${width} / ${height}` }}>
      {scale > 0 && (
        <iframe
          src={DEMO_URL}
          title={title}
          style={{ width, height, transform: `scale(${scale})` }}
          loading="eager"
        />
      )}
    </div>
  );
}

export function LiveStage() {
  const [live, setLive] = useState(false);

  if (!live) {
    return (
      <div className="lx-live">
        <DeviceStage />
        <button
          type="button"
          className="lx-live__open"
          onClick={() => {
            // On a phone the devices are too small to use: open the app full screen instead.
            if (window.matchMedia("(max-width: 640px)").matches) window.location.href = DEMO_URL;
            else setLive(true);
          }}
        >
          <span className="lx-live__play" aria-hidden="true"><Play size={18} fill="currentColor" /></span>
          Buka app sebenar di sini
        </button>
      </div>
    );
  }

  return (
    <div className="lx-live is-live">
      <div className="lx-stage">
        <div className="lx-laptop">
          <div className="lx-laptop__lid">
            <div className="lx-laptop__screen lx-laptop__screen--live">
              <ScaledFrame width={1280} height={800} title="the.syinfinity di laptop, mod demo" />
            </div>
          </div>
          <div className="lx-laptop__base" />
        </div>
        <div className="lx-phone-wrap">
          <div className="lx-phone lx-phone--flat">
            <div className="lx-phone__screen lx-phone__screen--live">
              <ScaledFrame width={390} height={822} title="the.syinfinity di telefon, mod demo" />
            </div>
          </div>
        </div>
      </div>
      <div className="lx-live__bar">
        <span>Ini app sebenar dengan data contoh. Ubah di telefon, laptop pun berubah.</span>
        <a href={DEMO_URL} target="_blank" rel="noopener">Buka skrin penuh<ExternalLink size={14} aria-hidden="true" /></a>
      </div>
    </div>
  );
}
