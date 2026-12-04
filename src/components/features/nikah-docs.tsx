"use client";

import { useState } from "react";
import { usePlanner } from "@/lib/planner-store";
import { useLanguage } from "@/lib/i18n/language-context";

/* Nikah document checklist by side — 1:1 with the artifact's NikahDocs. */

export const NIKAH_DOCS: Record<"L" | "P", [string, string, string][]> = {
  L: [
    ["l1", "Borang permohonan kebenaran berkahwin", "Application form for permission to marry"],
    ["l2", "MyKad asal dan salinan", "Original MyKad and copies"],
    ["l3", "Salinan MyKad / pasport pasangan", "Copy of partner's MyKad / passport"],
    ["l4", "Sijil kelahiran, jika tiada MyKad", "Birth certificate, if no MyKad"],
    ["l5", "Keputusan ujian saringan HIV", "HIV screening result"],
    ["l6", "Sijil kursus pra-perkahwinan", "Pre-marriage course certificate"],
    ["l7", "Gambar berukuran pasport", "Passport-size photos"],
    ["l8", "Surat kebenaran majikan, jika anggota polis atau tentera", "Employer's permission letter, if police or armed forces"],
    ["l9", "Surat pengesahan bermastautin, jika tinggal di luar kawasan", "Proof of residence, if living outside the area"],
    ["l10", "Dokumen cerai / kematian pasangan terdahulu, jika berkenaan", "Divorce / death record of a previous spouse, if any"],
  ],
  P: [
    ["p1", "Borang permohonan kebenaran berkahwin", "Application form for permission to marry"],
    ["p2", "MyKad asal dan salinan", "Original MyKad and copies"],
    ["p3", "Salinan MyKad / pasport pasangan", "Copy of partner's MyKad / passport"],
    ["p4", "MyKad wali, asal dan salinan", "Wali's MyKad, original and copies"],
    ["p5", "Keputusan ujian saringan HIV", "HIV screening result"],
    ["p6", "Sijil kursus pra-perkahwinan", "Pre-marriage course certificate"],
    ["p7", "Gambar berukuran pasport", "Passport-size photos"],
    ["p8", "Surat wakalah wali, jika wali mewakilkan", "Wali's letter of delegation, if delegated"],
    ["p9", "Surat nikah ibu bapa, jika diminta", "Parents' marriage certificate, if asked"],
    ["p10", "Surat kebenaran majikan, jika anggota polis atau tentera", "Employer's permission letter, if police or armed forces"],
    ["p11", "Dokumen cerai / kematian pasangan terdahulu, jika berkenaan", "Divorce / death record of a previous spouse, if any"],
  ],
};

export function NikahDocs() {
  const { lang } = useLanguage();
  const en = lang === "en";
  const [docs, setDocs] = usePlanner<Record<string, boolean>>("docs", {});
  const [side, setSide] = useState<"L" | "P">("L");
  const doneOf = (s: "L" | "P") => NIKAH_DOCS[s].filter(([k]) => docs[k]).length;
  return (
    <div style={{ margin: "0 0 10px", borderRadius: 14, background: "#fff", border: "1px solid rgba(156,77,99,0.12)", padding: "12px 12px 6px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <div className="font-heading" style={{ fontSize: 16, fontWeight: 600, color: "#2E1F24" }}>{en ? "Nikah documents" : "Senarai dokumen nikah"}</div>
        <div role="tablist" style={{ display: "flex", background: "rgba(156,77,99,0.08)", borderRadius: 999, padding: 3 }}>
          {([["L", en ? "Groom's side" : "Pihak lelaki"], ["P", en ? "Bride's side" : "Pihak perempuan"]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={side === k} onClick={() => setSide(k)} className="tap"
              style={{ minHeight: 34, padding: "0 12px", borderRadius: 999, border: 0, cursor: "pointer", fontSize: 12, fontWeight: 600, background: side === k ? "#fff" : "transparent", color: side === k ? "#9C4D63" : "#7A6168", boxShadow: side === k ? "0 2px 6px rgba(156,77,99,0.12)" : "none" }}>
              <span>{l}</span> <span style={{ color: "#6F8A6C" }}>{doneOf(k)}/{NIKAH_DOCS[k].length}</span>
            </button>
          ))}
        </div>
      </div>
      <div style={{ marginTop: 8 }}>
        {NIKAH_DOCS[side].map(([k, ms, e]) => (
          <label key={k} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 40, cursor: "pointer", borderTop: "0.5px solid rgba(156,77,99,0.08)" }}>
            <input type="checkbox" checked={!!docs[k]} onChange={(ev) => setDocs((d) => ({ ...d, [k]: ev.target.checked }))} style={{ width: 18, height: 18, accentColor: "#6F8A6C", flexShrink: 0 }} />
            <span style={{ fontSize: 13.5, color: docs[k] ? "#B39CA2" : "#2E1F24", textDecoration: docs[k] ? "line-through" : "none" }}>{en ? e : ms}</span>
          </label>
        ))}
      </div>
      <div style={{ fontSize: 11.5, color: "#7A6168", lineHeight: 1.5, padding: "8px 0 6px" }}>
        {en
          ? "Bring the originals and several copies. The number of copies and extra documents differ by state, so check with your state religious office."
          : "Bawa dokumen asal dan beberapa salinan. Bilangan salinan dan dokumen tambahan berbeza ikut negeri, jadi semak dengan pejabat agama negeri anda."}
      </div>
    </div>
  );
}
