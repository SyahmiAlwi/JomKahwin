"use client";

import { useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/ui/use-toast";
import { useAddVendor } from "@/lib/supabase/queries/vendors";
import { useLanguage } from "@/lib/i18n/language-context";
import { usePlanner } from "@/lib/planner-store";
import { Page, ScreenHeader, Card, inputSty, Ico, fmtMyr } from "@/components/ui/jk";
import { chipBtn } from "@/lib/tentatif";

/* Banding Pakej — 1:1 with the artifact's PakejScreen + PkgEditor. Kept on this device per wedding. */

const PKG_ITEMS: [string, string, string][] = [
  ["dewan", "Dewan / khemah", "Hall / tent"], ["pelamin", "Pelamin", "Dais"], ["katering", "Katering", "Catering"], ["pramusaji", "Pramusaji", "Waiters"],
  ["beradab", "Meja makan beradab", "Bridal dining table"], ["perenjis", "Set perenjis", "Merenjis set"], ["kek", "Kek pengantin", "Wedding cake"], ["busana", "Busana pengantin", "Bridal attire"],
  ["andam", "Mak andam / solekan", "Make-up artist"], ["bunga", "Bunga tangan", "Bouquet"], ["doorgift", "Door gift", "Door gift"], ["kad", "Kad jemputan", "Invitation cards"],
  ["welcome", "Welcome board", "Welcome board"], ["bilik", "Bilik persalinan", "Changing room"], ["foto", "Jurugambar", "Photographer"], ["video", "Videografer", "Videographer"],
  ["pa", "Sistem bunyi (PA)", "Sound system (PA)"], ["emcee", "Emcee", "Emcee"], ["photobooth", "Photobooth", "Photobooth"],
];

type Pkg = {
  id: string; name: string; phone: string; pax: number | ""; price: number | ""; deposit: number | ""; balanceDue: string; notes: string;
  visited: boolean; picked?: boolean; inc: Record<string, number>;
};
const num = (v: string): number | "" => (v === "" ? "" : Number(v) || 0);

export default function PakejPage() {
  const { toast } = useToast();
  const { lang } = useLanguage();
  const en = lang === "en";
  const L = (ms: string, e: string) => (en ? e : ms);
  const [pkgs, setPkgs] = usePlanner<Pkg[]>("pkgs", []);
  const addVendor = useAddVendor();
  const [editing, setEditing] = useState<Pkg | null>(null);
  const [added, setAdded] = useState<string | null>(null);

  const save = (d: Pkg) => { setPkgs((ps) => (ps.some((p) => p.id === d.id) ? ps.map((p) => (p.id === d.id ? d : p)) : [...ps, d])); setEditing(null); };
  const del = (id: string) => setPkgs((ps) => ps.filter((p) => p.id !== id));
  const toggle = (id: string, k: string) => setPkgs((ps) => ps.map((p) => (p.id === id ? { ...p, inc: { ...p.inc, [k]: p.inc[k] ? 0 : 1 } } : p)));
  const pick = async (p: Pkg) => {
    try {
      await addVendor.mutateAsync({ name: p.name, category: L("Dewan & Katering", "Hall & Catering"), phone: p.phone || "", estimated_price: Number(p.price) || 0, amount_paid: 0, status: "Shortlisted", notes: p.notes || "", budget_category_id: null, due: null });
      setPkgs((ps) => ps.map((x) => ({ ...x, picked: x.id === p.id })));
      setAdded(p.id);
    } catch (err) {
      toast({ title: L("Ralat", "Error"), description: err instanceof Error ? err.message : "", variant: "error" });
    }
  };
  const perPax = (p: Pkg) => (p.price && p.pax ? Number(p.price) / Number(p.pax) : null);
  const best = pkgs.length > 1 ? pkgs.reduce((a, b) => ((perPax(b) ?? 1e9) < (perPax(a) ?? 1e9) ? b : a)) : null;
  const missingService = pkgs.length > 0 && pkgs.every((p) => !p.inc.emcee);
  const colW = 190;
  const cell: React.CSSProperties = { padding: "9px 10px", borderBottom: "0.5px solid rgba(156,77,99,0.1)", fontSize: 13, color: "#4A3539", textAlign: "center", verticalAlign: "middle" };
  const head: React.CSSProperties = { ...cell, textAlign: "left", position: "sticky", left: 0, background: "#FDF5F2", color: "#7A6168", fontWeight: 600, fontSize: 12.5, zIndex: 1, minWidth: 140, maxWidth: 160 };

  const rows: [string, (p: Pkg) => React.ReactNode][] = [
    [L("Harga pakej", "Package price"), (p) => <b style={{ color: "#2E1F24" }}>{p.price ? fmtMyr(Number(p.price)) : "-"}</b>],
    [L("Bilangan pax", "Pax"), (p) => p.pax || "-"],
    [L("Harga / pax", "Price / pax"), (p) => (perPax(p) ? "RM" + perPax(p)!.toFixed(2) : "-")],
    ["Deposit", (p) => (p.deposit ? fmtMyr(Number(p.deposit)) : "-")],
    [L("Baki dibayar bila", "Balance due"), (p) => p.balanceDue || "-"],
    [L("Lawat tapak", "Site visit"), (p) => (p.visited ? <span style={{ color: "#4F6A4C", fontWeight: 700 }}>✓</span> : <span style={{ color: "#B39CA2" }}>{L("Belum", "Not yet")}</span>)],
    [L("Termasuk", "Included"), (p) => <b style={{ color: "#6F8A6C" }}>{PKG_ITEMS.filter(([k]) => p.inc[k]).length}/{PKG_ITEMS.length}</b>],
  ];

  return (
    <Page>
      <div data-screen-label="Banding Pakej">
        <ScreenHeader title={L("Banding Pakej", "Compare Packages")} subtitle={L("Letak pakej dewan & katering sebelah-menyebelah sebelum bayar deposit", "Put hall & catering packages side by side before paying a deposit")} />
        <div style={{ padding: "0 0 12px", display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button onClick={() => setEditing({ id: "pk" + Date.now(), name: "", phone: "", pax: "", price: "", deposit: "", balanceDue: "", notes: "", visited: false, inc: {} })} className="tap" style={{ ...chipBtn(true), minHeight: 40 }}>
            <Ico.plus size={14} color="#FDF5F2" /> {L("Tambah pakej", "Add package")}
          </button>
        </div>

        {editing && <div style={{ padding: "0 0 12px" }}><PkgEditor key={editing.id} pkg={editing} en={en} onSave={save} onCancel={() => setEditing(null)} /></div>}

        {pkgs.length === 0 && !editing && (
          <div style={{ textAlign: "center", color: "#7A6168", fontSize: 14, padding: 30 }}>{L("Belum ada pakej. Tambah sekurang-kurangnya dua untuk dibandingkan.", "No packages yet. Add at least two to compare.")}</div>
        )}

        {pkgs.length > 0 && (
          <div>
            <div style={{ overflowX: "auto", borderRadius: 16, border: "1px solid rgba(156,77,99,0.12)", background: "#fff" }}>
              <table style={{ borderCollapse: "separate", borderSpacing: 0, minWidth: 140 + colW * pkgs.length, width: "100%" }}>
                <thead>
                  <tr>
                    <th style={{ ...head, verticalAlign: "bottom" }}>{L("Pakej", "Package")}</th>
                    {pkgs.map((p) => (
                      <th key={p.id} style={{ ...cell, minWidth: colW, background: p.picked ? "#E6EEE3" : "#fff", verticalAlign: "top" }}>
                        <div className="font-heading" style={{ fontSize: 16, fontWeight: 600, color: "#2E1F24", lineHeight: 1.2 }}>{p.name}</div>
                        <div style={{ display: "flex", gap: 4, justifyContent: "center", flexWrap: "wrap", marginTop: 6 }}>
                          {p.picked && <span style={{ fontSize: 10.5, fontWeight: 700, color: "#4F6A4C", background: "#fff", borderRadius: 999, padding: "2px 8px" }}>{L("Dipilih", "Chosen")}</span>}
                          {best && best.id === p.id && <span style={{ fontSize: 10.5, fontWeight: 700, color: "#9C4D63", background: "#F8E9E4", borderRadius: 999, padding: "2px 8px" }}>{L("Paling jimat / pax", "Cheapest / pax")}</span>}
                        </div>
                        <div style={{ display: "flex", gap: 2, justifyContent: "center", marginTop: 4 }}>
                          <button onClick={() => setEditing(p)} className="tap" style={{ border: 0, background: "transparent", color: "#9C4D63", fontSize: 12, fontWeight: 600, cursor: "pointer", minHeight: 32, padding: "0 8px" }}>Edit</button>
                          <button onClick={() => del(p.id)} className="tap" style={{ border: 0, background: "transparent", color: "#7A6168", fontSize: 12, fontWeight: 600, cursor: "pointer", minHeight: 32, padding: "0 8px" }}>{L("Padam", "Delete")}</button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([l, f]) => (
                    <tr key={l}>
                      <td style={head}>{l}</td>
                      {pkgs.map((p) => <td key={p.id} style={{ ...cell, background: p.picked ? "#F3F7F1" : "#fff" }}>{f(p)}</td>)}
                    </tr>
                  ))}
                  {PKG_ITEMS.map(([k, ms, e]) => (
                    <tr key={k}>
                      <td style={head}>{en ? e : ms}</td>
                      {pkgs.map((p) => (
                        <td key={p.id} style={{ ...cell, padding: 4, background: p.picked ? "#F3F7F1" : "#fff" }}>
                          <button onClick={() => toggle(p.id, k)} aria-pressed={!!p.inc[k]} aria-label={(p.inc[k] ? L("Termasuk: ", "Included: ") : L("Tidak termasuk: ", "Not included: ")) + (en ? e : ms)} className="tap"
                            style={{ width: 36, height: 32, borderRadius: 10, border: 0, cursor: "pointer", fontSize: 15, fontWeight: 700, background: p.inc[k] ? "rgba(136,163,133,0.2)" : "transparent", color: p.inc[k] ? "#4F6A4C" : "#D9C6CB" }}>
                            {p.inc[k] ? "✓" : "–"}
                          </button>
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <td style={head}>{L("Catatan", "Notes")}</td>
                    {pkgs.map((p) => <td key={p.id} style={{ ...cell, fontSize: 12, color: "#7A6168", textAlign: "left" }}>{p.notes || "-"}</td>)}
                  </tr>
                  <tr>
                    <td style={{ ...head, borderBottom: 0 }} />
                    {pkgs.map((p) => (
                      <td key={p.id} style={{ ...cell, borderBottom: 0 }}>
                        {added === p.id ? (
                          <Link href="/dashboard/suppliers" className="tap" style={{ ...chipBtn(false), minHeight: 36 }}>{L("Ditambah ke Vendor ✓", "Added to Vendors ✓")}</Link>
                        ) : (
                          <button onClick={() => pick(p)} className="tap" style={{ ...chipBtn(true), minHeight: 36 }} disabled={addVendor.isPending}>{L("Pilih pakej ini", "Choose this package")}</button>
                        )}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
            <div style={{ fontSize: 11.5, color: "#7A6168", marginTop: 8 }}>{L("Tekan ✓ atau – untuk tandakan apa yang termasuk dalam setiap pakej.", "Tap ✓ or – to mark what each package includes.")}</div>
            {missingService && (
              <div style={{ marginTop: 16, borderRadius: 16, padding: "14px 16px", background: "#E6EEE3", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                <MicIco />
                <div style={{ flex: "1 1 220px", fontSize: 13.5, color: "#33403A", lineHeight: 1.5 }}>
                  <b>{L("Tiada emcee dalam pakej?", "No emcee in the package?")}</b> <span>{L("Emcee the.syinfinity bermula RM800 untuk 3 jam.", "the.syinfinity emcee starts at RM800 for 3 hours.")}</span>
                </div>
                <Link href="/dashboard/servis" className="tap" style={{ ...chipBtn(true), minHeight: 38 }}>{L("Lihat pakej", "See packages")}</Link>
              </div>
            )}
          </div>
        )}
      </div>
    </Page>
  );
}

function PkgEditor({ pkg, en, onSave, onCancel }: { pkg: Pkg; en: boolean; onSave: (p: Pkg) => void; onCancel: () => void }) {
  const L = (ms: string, e: string) => (en ? e : ms);
  const [d, setD] = useState<Pkg>(pkg);
  const field = (k: keyof Pkg, label: string, type = "text", ph = "") => (
    <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <span style={{ fontSize: 11, color: "#7A6168", fontWeight: 600 }}>{label}</span>
      <input type={type} inputMode={type === "number" ? "numeric" : undefined} value={(d[k] as string | number) ?? ""} placeholder={ph}
        onChange={(e) => setD((x) => ({ ...x, [k]: type === "number" ? num(e.target.value) : e.target.value }))}
        style={{ ...inputSty, minHeight: 40, padding: "8px 10px", fontSize: 16 }} />
    </label>
  );
  return (
    <Card style={{ padding: 14, marginTop: 0 }}>
      <div className="font-heading" style={{ fontSize: 17, fontWeight: 600, color: "#9C4D63", marginBottom: 10 }}>{pkg.name ? L("Kemas kini pakej", "Update package") : L("Pakej baharu", "New package")}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
        {field("name", L("Nama vendor / pakej", "Vendor / package name"), "text", L("cth: Dewan Seri Kenanga", "e.g. Seri Kenanga Hall"))}
        {field("phone", L("No. WhatsApp", "WhatsApp no."), "tel", "60123456789")}
        {field("price", L("Harga pakej (RM)", "Package price (RM)"), "number")}
        {field("pax", L("Bilangan pax", "Pax"), "number")}
        {field("deposit", "Deposit (RM)", "number")}
        {field("balanceDue", L("Baki dibayar bila", "Balance due when"), "text", L("cth: 1 bulan sebelum majlis", "e.g. 1 month before the event"))}
      </div>
      <div style={{ marginTop: 10 }}>{field("notes", L("Catatan", "Notes"), "text", L("cth: Parking luas, dewan berhawa dingin", "e.g. Big car park, air-conditioned"))}</div>
      <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10, fontSize: 13.5, color: "#2E1F24", minHeight: 36 }}>
        <input type="checkbox" checked={!!d.visited} onChange={(e) => setD((x) => ({ ...x, visited: e.target.checked }))} style={{ width: 18, height: 18, accentColor: "#6F8A6C" }} />
        <span>{L("Sudah lawat tapak", "Site visited")}</span>
      </label>
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button onClick={() => d.name && onSave(d)} className="tap" style={{ ...chipBtn(true), minHeight: 40 }}>{L("Simpan", "Save")}</button>
        <button onClick={onCancel} className="tap" style={{ ...chipBtn(false), minHeight: 40 }}>{L("Batal", "Cancel")}</button>
      </div>
    </Card>
  );
}

function MicIco() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4F6A4C" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8" />
    </svg>
  );
}
