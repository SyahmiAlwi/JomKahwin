"use client";

import { useState } from "react";
import Link from "next/link";
import { Dialog } from "@/components/ui/custom-dialog";
import { useToast } from "@/components/ui/use-toast";
import { useVendors, useAddVendor, useUpdateVendor, useDeleteVendor, type Vendor } from "@/lib/supabase/queries/vendors";
import { useBudgetCategories } from "@/lib/supabase/queries/budget";
import { useWedding } from "@/components/providers/wedding-provider";
import { useUser } from "@/components/providers/user-provider";
import { createClient } from "@/lib/supabase/client";
import { logActivity } from "@/lib/activity-log";
import { useLanguage } from "@/lib/i18n/language-context";
import { usePlanner } from "@/lib/planner-store";
import { Page, ScreenHeader, Pill, Btn, SheetField, inputSty, Skeleton, Ico, fmtMyr } from "@/components/ui/jk";
import { chipBtn } from "@/lib/tentatif";
import { waNumber } from "@/lib/supabase/queries/rsvp";

/* Vendor & Bayaran — 1:1 with the artifact's VendorScreen + VendorPkgLink. */

const BULAN = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogos", "Sep", "Okt", "Nov", "Dis"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function SuppliersPage() {
  const { toast } = useToast();
  const { weddingId, isLoading: weddingLoading } = useWedding();
  const { user } = useUser();
  const { lang } = useLanguage();
  const en = lang === "en";
  const L = (ms: string, e: string) => (en ? e : ms);
  const { data: vendors = [], isLoading } = useVendors();
  const { data: categories = [] } = useBudgetCategories();
  const addVendor = useAddVendor();
  const updateVendor = useUpdateVendor();
  const deleteVendor = useDeleteVendor();
  const [pkgs] = usePlanner<unknown[]>("pkgs", []);

  const [modal, setModal] = useState<null | "new" | { pay: Vendor }>(null);
  const [form, setForm] = useState({ name: "", cat: "", total: "", paid: "", due: "", phone: "", budget: "" });
  const [payAmt, setPayAmt] = useState("");

  const total = vendors.reduce((s, v) => s + (v.estimated_price || 0), 0);
  const paid = vendors.reduce((s, v) => s + Math.min(v.amount_paid || 0, v.estimated_price || 0), 0);
  const bal = total - paid;
  const pct = total ? Math.round((paid / total) * 100) : 0;
  const sorted = [...vendors].sort((a, b) => {
    const ab = a.estimated_price - a.amount_paid > 0, bb = b.estimated_price - b.amount_paid > 0;
    if (ab !== bb) return ab ? -1 : 1;
    return (a.due || "9999").localeCompare(b.due || "9999");
  });
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const fmtTarikh = (iso: string) => { const d = new Date(iso + "T00:00:00"); return `${d.getDate()} ${(en ? MONTHS : BULAN)[d.getMonth()]} ${d.getFullYear()}`; };

  const save = async () => {
    if (!form.name.trim()) { toast({ title: L("Sila isi nama vendor", "Please enter the vendor's name"), variant: "error" }); return; }
    const t = Number(form.total) || 0, p = Number(form.paid) || 0;
    try {
      await addVendor.mutateAsync({
        name: form.name.trim(), category: form.cat.trim(), phone: form.phone.replace(/[^\d+]/g, ""),
        estimated_price: t, amount_paid: p, status: p > 0 ? "Booked" : "Shortlisted", notes: "",
        budget_category_id: form.budget || null, due: form.due || null,
      });
      toast({ title: L("Vendor ditambah", "Vendor added"), variant: "success" });
      if (weddingId && user) await logActivity({ supabase: createClient(), weddingId, userId: user.id, action: "vendor.add", entityType: "vendor", entityName: form.name.trim() });
      setModal(null);
      setForm({ name: "", cat: "", total: "", paid: "", due: "", phone: "", budget: "" });
    } catch (err) {
      toast({ title: L("Ralat", "Error"), description: err instanceof Error ? err.message : "", variant: "error" });
    }
  };

  const pay = async (v: Vendor) => {
    const amt = Number(payAmt) || 0;
    if (amt <= 0) return;
    try {
      await updateVendor.mutateAsync({ id: v.id, amount_paid: Math.min(v.estimated_price || Infinity, (v.amount_paid || 0) + amt), status: "Booked" });
      toast({ title: L("Bayaran direkod", "Payment recorded"), variant: "success" });
      setModal(null);
      setPayAmt("");
    } catch (err) {
      toast({ title: L("Ralat", "Error"), description: err instanceof Error ? err.message : "", variant: "error" });
    }
  };

  if (weddingLoading || isLoading) return <Skeleton rows={4} />;

  return (
    <Page>
      <div data-screen-label="Vendor">
        <ScreenHeader title={L("Vendor & Bayaran", "Vendors & Payments")} subtitle={L("Deposit, baki dan tarikh bayar setiap vendor", "Deposits, balances and due dates for every vendor")} />

        <div style={{ borderRadius: 22, padding: "18px 18px 16px", color: "#FDF5F2", backgroundColor: "#9C4D63", backgroundImage: "linear-gradient(135deg, #9C4D63 0%, #86405A 100%)", boxShadow: "0 12px 28px rgba(110,51,73,0.25)" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 10 }}>
            {([[L("Jumlah kontrak", "Contract total"), total], [L("Dah bayar", "Paid"), paid], [L("Baki", "Balance"), bal]] as const).map(([l, v]) => (
              <div key={l}>
                <div style={{ fontSize: 10.5, letterSpacing: 1, textTransform: "uppercase", color: "#F3DED8" }}>{l}</div>
                <div className="font-heading" style={{ fontSize: 20, marginTop: 4, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{fmtMyr(v)}</div>
              </div>
            ))}
          </div>
          <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.2)", marginTop: 14, overflow: "hidden" }}>
            <div style={{ height: "100%", width: pct + "%", background: "#C3D3BE", borderRadius: 3 }} />
          </div>
          <div style={{ fontSize: 11.5, color: "#F3DED8", marginTop: 6 }}>{pct}% {L("dibayar", "paid")} · {vendors.length} vendor</div>
        </div>

        <div className="jk-sec">
          <span className="jk-sec-line" />
          <h2 className="jk-sec-label">{L("Senarai Vendor", "Vendor List")}</h2>
          <button className="jk-sec-action" onClick={() => setModal("new")}>{L("Tambah", "Add")} <Ico.chevron size={12} /></button>
        </div>

        <div style={{ padding: "0 0 12px" }}>
          <Link href="/dashboard/pakej" className="tap no-underline" style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 14, border: "1px dashed rgba(156,77,99,0.3)", background: "#fff", cursor: "pointer", textAlign: "left" }}>
            <CompareIco />
            <span style={{ flex: 1, fontSize: 13.5, color: "#2E1F24" }}><b>{L("Banding Pakej", "Compare Packages")}</b> <span style={{ color: "#7A6168" }}>· {pkgs.length} {L("pakej", "packages")}</span></span>
            <Ico.chevron size={16} color="#7A6168" />
          </Link>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 10 }}>
          {sorted.map((v) => {
            const b = Math.max(0, (v.estimated_price || 0) - (v.amount_paid || 0));
            const p = v.estimated_price ? Math.min(100, Math.round((v.amount_paid / v.estimated_price) * 100)) : 0;
            const overdue = b > 0 && v.due && new Date(v.due + "T00:00:00") < today;
            const wa = waNumber(v.phone);
            return (
              <div key={v.id} style={{ background: "#fff", borderRadius: 16, padding: "14px 14px 12px", border: "1px solid rgba(156,77,99,0.08)", boxShadow: "0 4px 14px rgba(156,77,99,0.05)" }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: b ? "#F8E9E4" : "#E6EEE3", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Ico.store size={20} color={b ? "#9C4D63" : "#6F8A6C"} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14.5, fontWeight: 600, color: "#2E1F24" }}>{v.name}</div>
                    <div style={{ fontSize: 12, color: "#7A6168", marginTop: 1 }}>{v.category}</div>
                  </div>
                  {b === 0 && v.estimated_price > 0 ? <Pill tone="emerald">{L("Lunas", "Paid off")}</Pill> : overdue ? <Pill tone="rose">{L("Lewat", "Overdue")}</Pill> : null}
                </div>
                <div style={{ height: 4, borderRadius: 2, background: "rgba(156,77,99,0.08)", margin: "12px 0 8px", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: p + "%", background: b ? "#D4738A" : "#7E9C7A" }} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#7A6168", gap: 8 }}>
                  <span><strong style={{ color: "#2E1F24" }}>{fmtMyr(v.amount_paid)}</strong> / {fmtMyr(v.estimated_price)}</span>
                  {b > 0 && <span>{L("Baki", "Balance")} <strong style={{ color: "#A8566C" }}>{fmtMyr(b)}</strong>{v.due ? ` · ${fmtTarikh(v.due)}` : ""}</span>}
                </div>
                <div style={{ display: "flex", gap: 6, marginTop: 12, flexWrap: "wrap" }}>
                  {b > 0 && (
                    <button onClick={() => { setPayAmt(""); setModal({ pay: v }); }} className="tap" style={chipBtn(true)}>
                      <Ico.plus size={13} sw={2.2} color="#FDF5F2" /> {L("Rekod bayaran", "Record payment")}
                    </button>
                  )}
                  {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" style={chipBtn(false)}>WhatsApp</a>}
                  <button onClick={() => { if (confirm(L("Padam vendor ini?", "Delete this vendor?"))) deleteVendor.mutate(v.id); }} className="tap" style={{ ...chipBtn(false), marginLeft: "auto", color: "#B39CA2" }} aria-label={L("Padam", "Delete")}>
                    <Ico.trash size={13} />
                  </button>
                </div>
              </div>
            );
          })}
          {vendors.length === 0 && <div style={{ textAlign: "center", color: "#7A6168", fontSize: 13, padding: 24 }}>{L("Belum ada vendor.", "No vendors yet.")}</div>}
        </div>
      </div>

      {/* New vendor (artifact NewItemModal 'vendor-new') */}
      <Dialog isOpen={modal === "new"} onClose={() => setModal(null)} title={L("Vendor Baharu", "New Vendor")}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <SheetField label={L("Nama vendor", "Vendor name")}><input style={inputSty} placeholder={L("cth: Katering Seri Rasa", "e.g. Seri Rasa Catering")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></SheetField>
          <SheetField label={L("Kategori", "Category")}><input style={inputSty} placeholder={L("cth: Katering", "e.g. Catering")} value={form.cat} onChange={(e) => setForm({ ...form, cat: e.target.value })} /></SheetField>
          <SheetField label={L("Jumlah kontrak (RM)", "Contract total (RM)")}><input style={inputSty} type="number" inputMode="decimal" value={form.total} onChange={(e) => setForm({ ...form, total: e.target.value })} /></SheetField>
          <SheetField label={L("Deposit dibayar (RM)", "Deposit paid (RM)")}><input style={inputSty} type="number" inputMode="decimal" value={form.paid} onChange={(e) => setForm({ ...form, paid: e.target.value })} /></SheetField>
          <SheetField label={L("Tarikh bayar baki", "Balance due date")}><input style={inputSty} type="date" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} /></SheetField>
          <SheetField label={L("No. WhatsApp (pilihan)", "WhatsApp no. (optional)")}><input style={inputSty} type="tel" inputMode="tel" placeholder="60123456789" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></SheetField>
          {categories.length > 0 && (
            <SheetField label={L("Kategori bajet (pilihan)", "Budget category (optional)")}>
              <select style={inputSty} value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })}>
                <option value="">{L("Tiada", "None")}</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </SheetField>
          )}
          <div style={{ marginTop: 8 }}><Btn kind="primary" full onClick={save} disabled={addVendor.isPending}>{L("Simpan", "Save")}</Btn></div>
        </div>
      </Dialog>

      {/* Record payment (artifact NewItemModal 'pay') */}
      <Dialog isOpen={!!modal && typeof modal === "object"} onClose={() => setModal(null)} title={L("Rekod Bayaran", "Record Payment")}>
        {modal && typeof modal === "object" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <SheetField label={L("Jumlah dibayar (RM)", "Amount paid (RM)")}><input style={inputSty} type="number" inputMode="decimal" value={payAmt} onChange={(e) => setPayAmt(e.target.value)} autoFocus /></SheetField>
            <div style={{ marginTop: 8 }}><Btn kind="primary" full onClick={() => pay(modal.pay)} disabled={updateVendor.isPending}>{L("Simpan", "Save")}</Btn></div>
          </div>
        )}
      </Dialog>
    </Page>
  );
}

function CompareIco({ size = 20, color = "#9C4D63" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="4" width="7" height="16" rx="1.5" /><rect x="14" y="4" width="7" height="16" rx="1.5" /><path d="M5.5 9h2M5.5 13h2M16.5 9h2M16.5 13h2" />
    </svg>
  );
}
