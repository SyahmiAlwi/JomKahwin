"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { invTheme } from "@/components/features/invitation-art";
import { saveTrial } from "@/lib/trial";
import { DeviceStage, SAMPLE } from "./devices";

/* "Cuba sekarang": type your names and date, and the dashboard and invitation become yours. */

const DESIGNS = ["blush", "sage", "songket", "mihrab"] as const;

export function TryIt() {
  const router = useRouter();
  const [me, setMe] = useState("");
  const [partner, setPartner] = useState("");
  const [date, setDate] = useState("");
  const [design, setDesign] = useState<string>("blush");

  const couple = {
    me: me.trim() || SAMPLE.me,
    partner: partner.trim() || SAMPLE.partner,
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : SAMPLE.date,
  };

  const start = (e: React.FormEvent) => {
    e.preventDefault();
    saveTrial({ me: me.trim(), partner: partner.trim(), date, design });
    router.push("/login");
  };

  return (
    <div className="lx-try">
      <form className="lx-try__form" onSubmit={start}>
        <div className="lx-field-row">
          <label className="lx-field">
            <span>Nama anda</span>
            <input value={me} onChange={(e) => setMe(e.target.value)} maxLength={40} autoComplete="given-name" placeholder={SAMPLE.me} />
          </label>
          <label className="lx-field">
            <span>Nama pasangan</span>
            <input value={partner} onChange={(e) => setPartner(e.target.value)} maxLength={40} autoComplete="off" placeholder={SAMPLE.partner} />
          </label>
        </div>
        <label className="lx-field">
          <span>Tarikh majlis</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} min="2026-01-01" max="2030-12-31" />
        </label>
        <fieldset className="lx-field">
          <legend>Rekaan kad</legend>
          <div className="lx-swatches lx-swatches--left">
            {DESIGNS.map((d) => {
              const th = invTheme(d);
              return (
                <label key={d} className={design === d ? "is-on" : ""}>
                  <input type="radio" name="design" value={d} checked={design === d} onChange={() => setDesign(d)} className="lx-sr" />
                  <span className="lx-swatch" style={{ background: th.coverColor, borderColor: th.accent }} aria-hidden="true" />
                  {th.name}
                </label>
              );
            })}
          </div>
        </fieldset>
        <button type="submit" className="lx-btn">Simpan dan mula rancang<ArrowRight size={18} aria-hidden="true" /></button>
        <p className="lx-try__note">Maklumat ini disimpan dalam pelayar anda dahulu, dan dimasukkan ke akaun selepas anda daftar.</p>
      </form>
      <div className="lx-try__stage">
        <DeviceStage couple={couple} design={design} animate={false} label={`Dashboard dan kad jemputan ${couple.me} dan ${couple.partner}`} />
      </div>
    </div>
  );
}
