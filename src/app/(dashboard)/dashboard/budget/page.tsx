"use client";

import { useMemo, useState } from "react";
import { useToast } from "@/components/ui/use-toast";
import { Dialog } from "@/components/ui/custom-dialog";
import {
  useBudgetCategories,
  useBudgetExpenses,
  useBudgetFunds,
  useAddExpenseCategory,
  useAddFund,
  useDeleteExpenseCategory,
  useDeleteFund,
} from "@/lib/supabase/queries/budget";
import { useVendors } from "@/lib/supabase/queries/vendors";
import { useWedding } from "@/components/providers/wedding-provider";
import { useUser } from "@/components/providers/user-provider";
import { createClient } from "@/lib/supabase/client";
import { logActivity } from "@/lib/activity-log";
import { useLanguage } from "@/lib/i18n/language-context";
import { SongketStrip } from "@/components/ui/songket-strip";
import { Page, Btn, SheetField, inputSty, Skeleton, Ico, fmtMyr } from "@/components/ui/jk";
import { CatIcon, catMeta } from "@/components/ui/cat-icon";

/* Bajet — 1:1 with the artifact's BajetScreen. */

export default function BudgetPage() {
  const { weddingId, isLoading: weddingLoading } = useWedding();
  const { user } = useUser();
  const { toast } = useToast();
  const { lang } = useLanguage();
  const en = lang === "en";
  const L = (ms: string, e: string) => (en ? e : ms);
  const { data: categories = [] } = useBudgetCategories();
  const { data: expenses = [] } = useBudgetExpenses();
  const { data: funds = [] } = useBudgetFunds();
  const { data: vendors = [] } = useVendors();

  const addCat = useAddExpenseCategory();
  const addFund = useAddFund();
  const delCat = useDeleteExpenseCategory();
  const delFund = useDeleteFund();

  const [modal, setModal] = useState<"new" | null>(null);
  const [kind, setKind] = useState<"expense" | "income">("expense");
  const [form, setForm] = useState({ title: "", amount: "", total: "" });
  const [confirm, setConfirm] = useState<{ type: "cat" | "fund"; id: string; name: string } | null>(null);

  const vendorByCat = useMemo(() => {
    const m: Record<string, number> = {};
    for (const v of vendors) if (v.budget_category_id && v.amount_paid > 0) m[v.budget_category_id] = (m[v.budget_category_id] ?? 0) + v.amount_paid;
    return m;
  }, [vendors]);

  const income = funds.reduce((s, f) => s + f.amount, 0);
  const allocated = categories.reduce((s, c) => s + (c.allocated || 0), 0);
  const rows = useMemo(() => categories.map((c, i) => {
    const items = expenses.filter((e) => e.category_id === c.id);
    return {
      id: c.id, cat: c.name,
      amount: items.reduce((s, e) => s + e.amount, 0) + (vendorByCat[c.id] ?? 0),
      count: items.length + vendors.filter((v) => v.budget_category_id === c.id && v.amount_paid > 0).length,
      meta: catMeta(c.name, i),
    };
  }), [categories, expenses, vendors, vendorByCat]);
  const expense = rows.reduce((s, r) => s + r.amount, 0);
  const cats = rows.map((r) => ({ ...r, pct: expense ? r.amount / expense : 0 })).sort((a, b) => b.amount - a.amount);

  const goal = Math.max(income, expense, allocated);
  const goalPct = goal ? Math.min(100, Math.round((income / goal) * 100)) : 0;

  const R = 62, C = 2 * Math.PI * R;
  let cum = 0;
  const segs = cats.filter((c) => c.amount > 0).map((c) => {
    const len = c.pct * C;
    const s = { ...c, dasharray: `${len} ${C - len}`, dashoffset: -cum };
    cum += len;
    return s;
  });

  const log = async (action: string, name: string) => {
    if (weddingId && user) await logActivity({ supabase: createClient(), weddingId, userId: user.id, action, entityType: "budget", entityName: name });
  };

  const save = async () => {
    if (!form.title.trim()) { toast({ title: L("Sila isi perihal", "Please fill in a description"), variant: "error" }); return; }
    try {
      if (kind === "income") {
        await addFund.mutateAsync({ source: form.title.trim(), amount: Number(form.amount) || 0 });
        await log("budget.addFund", form.title.trim());
      } else {
        const c = await addCat.mutateAsync({ name: form.title.trim(), amount: Number(form.amount) || 0, total: Number(form.total) || 0 });
        await log("budget.addCat", c.name);
      }
      toast({ title: L("Disimpan", "Saved"), variant: "success" });
      setModal(null);
      setForm({ title: "", amount: "", total: "" });
    } catch (err) {
      toast({ title: L("Ralat", "Error"), description: err instanceof Error ? err.message : L("Cuba lagi", "Try again"), variant: "error" });
    }
  };

  const open = (k: "expense" | "income") => { setKind(k); setModal("new"); };

  if (weddingLoading) return <Skeleton />;

  const chip: React.CSSProperties = { flex: 1, padding: "8px 12px", borderRadius: 12, background: "rgba(110,51,73,0.32)", border: "0.5px solid rgba(195,211,190,0.3)" };
  const chipL: React.CSSProperties = { fontSize: 10, letterSpacing: 1.2, color: "rgba(253,245,242,0.75)", textTransform: "uppercase" };

  return (
    <Page>
      <div data-screen-label="03 Bajet">
        {/* Header */}
        <div style={{ padding: "8px 4px 14px", display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 className="font-heading" style={{ fontSize: 32, fontWeight: 700, color: "#2E1F24", letterSpacing: 0.5, lineHeight: 1, fontStyle: "italic" }}>{L("BAJET", "BUDGET")}</h1>
            <div style={{ fontSize: 12, color: "#7A6168", marginTop: 6, letterSpacing: 0.2 }}>{L("Jejak setiap perbelanjaan dengan teliti.", "Track every expense carefully.")}</div>
          </div>
          <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
            <button onClick={() => open("income")} className="tap" aria-label={L("Tambah pendapatan", "Add income")} title={L("Tambah pendapatan", "Add income")}
              style={{ width: 44, height: 44, borderRadius: 22, border: "none", background: "#FFFFFF", boxShadow: "0 2px 8px rgba(156,77,99,0.12)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2E1F24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2l8 8-12 12H2v-8z" /></svg>
            </button>
            <button onClick={() => open("expense")} className="tap" aria-label={L("Item bajet", "Budget item")} title={L("Item bajet", "Budget item")}
              style={{ width: 44, height: 44, borderRadius: 22, border: "none", background: "#D4738A", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(212,115,138,0.3)" }}>
              <Ico.plus size={20} color="#FDF5F2" sw={2.5} />
            </button>
          </div>
        </div>

        {/* Savings hero */}
        <div style={{ paddingBottom: 14 }}>
          <div style={{ borderRadius: 22, overflow: "hidden", position: "relative", background: "linear-gradient(120deg, #A8566C 0%, #BE6A80 55%, #CF8396 100%)", color: "#FDF5F2", padding: 18, boxShadow: "0 12px 28px rgba(181,96,122,0.28)" }}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 0 }}><SongketStrip height={12} color="#C3D3BE" accent="#6F8A6C" /></div>
            <div style={{ position: "absolute", right: -40, bottom: -40, width: 180, height: 180, borderRadius: "50%", background: "radial-gradient(circle, rgba(195,211,190,0.28) 0%, transparent 70%)", pointerEvents: "none" }} />
            <div style={{ display: "flex", alignItems: "center", gap: 14, paddingTop: 8, position: "relative" }}>
              <div style={{ width: 44, height: 44, borderRadius: 14, background: "rgba(255,255,255,0.14)", border: "0.5px solid rgba(195,211,190,0.5)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <CatIcon kind="wallet" color="#FDF5F2" size={22} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 11, letterSpacing: 1.5, textTransform: "uppercase", color: "rgba(253,245,242,0.85)", fontWeight: 500 }}>{L("Tabung Kahwin Terkumpul", "Wedding Fund Saved")}</div>
                <div className="font-heading" style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.1, marginTop: 4, fontVariantNumeric: "tabular-nums", fontStyle: "italic" }}>{fmtMyr(income)}</div>
                <div style={{ fontSize: 11, color: "rgba(253,245,242,0.78)", marginTop: 4 }}>{L("Sasaran", "Target")}: <strong style={{ color: "#FDF5F2", fontWeight: 600 }}>{fmtMyr(goal)}</strong></div>
              </div>
              <div style={{ position: "relative", width: 64, height: 64, flexShrink: 0 }}>
                <svg width="64" height="64" viewBox="0 0 64 64">
                  <circle cx="32" cy="32" r="27" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="5" />
                  <circle cx="32" cy="32" r="27" fill="none" stroke="#C3D3BE" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(goalPct / 100) * 2 * Math.PI * 27} ${2 * Math.PI * 27}`} transform="rotate(-90 32 32)" />
                </svg>
                <div className="font-heading" style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{goalPct}%</div>
              </div>
            </div>
            <div style={{ marginTop: 14, display: "flex", gap: 8, position: "relative" }}>
              <div style={chip}><div style={chipL}>{L("Pendapatan", "Income")}</div><div className="font-heading" style={{ fontSize: 15, fontWeight: 700, marginTop: 2, fontVariantNumeric: "tabular-nums" }}>{fmtMyr(income)}</div></div>
              <div style={chip}><div style={chipL}>{L("Perbelanjaan", "Expenses")}</div><div className="font-heading" style={{ fontSize: 15, fontWeight: 700, marginTop: 2, color: "#FCE3E8", fontVariantNumeric: "tabular-nums" }}>{fmtMyr(expense)}</div></div>
            </div>
          </div>
        </div>

        {/* Donut breakdown */}
        <div style={{ paddingBottom: 14 }}>
          <div style={{ background: "#FFFFFF", borderRadius: 18, padding: "16px 16px 14px", border: "1px solid rgba(156,77,99,0.08)", boxShadow: "0 4px 14px rgba(156,77,99,0.05)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div className="font-heading" style={{ fontSize: 16, fontWeight: 700, color: "#2E1F24", fontStyle: "italic" }}>{L("Pecahan Perbelanjaan", "Spending Breakdown")}</div>
              <span style={{ padding: "4px 10px", borderRadius: 999, border: "1px solid rgba(156,77,99,0.18)", background: "#FDF5F2", color: "#9C4D63", fontSize: 11, fontWeight: 600 }}>{L("Semua Majlis", "All Events")}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ position: "relative", width: 144, height: 144, flexShrink: 0 }}>
                <svg width="144" height="144" viewBox="0 0 144 144">
                  <circle cx="72" cy="72" r={R} fill="none" stroke="rgba(156,77,99,0.08)" strokeWidth="18" />
                  {segs.map((s) => (
                    <circle key={s.id} cx="72" cy="72" r={R} fill="none" stroke={s.meta.color} strokeWidth="18" strokeDasharray={s.dasharray} strokeDashoffset={s.dashoffset} transform="rotate(-90 72 72)" style={{ transition: "stroke-dasharray 0.4s" }} />
                  ))}
                </svg>
                <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "0 12px" }}>
                  <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#7A6168", textTransform: "uppercase", fontWeight: 600 }}>{L("Jumlah", "Total")}</div>
                  <div className="font-heading" style={{ fontSize: 18, fontWeight: 700, color: "#2E1F24", fontVariantNumeric: "tabular-nums", marginTop: 2, lineHeight: 1 }}>{fmtMyr(expense)}</div>
                  <div style={{ marginTop: 5, padding: "2px 7px", borderRadius: 999, background: "#7E9C7A", color: "#FDF5F2", fontSize: 10, fontWeight: 700 }}>{goal ? Math.round((expense / goal) * 100) : 0}% {L("guna", "used")}</div>
                </div>
              </div>
              <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 7 }}>
                {cats.length === 0 && <div style={{ fontSize: 12, color: "#7A6168" }}>{L("Belum ada perbelanjaan.", "No expenses yet.")}</div>}
                {cats.map((c) => (
                  <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 9, height: 9, borderRadius: "50%", background: c.meta.color, flexShrink: 0 }} />
                    <span style={{ fontSize: 12, color: "#2E1F24", fontWeight: 500, flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.cat}</span>
                    <span className="font-heading" style={{ fontSize: 12, fontWeight: 700, color: "#2E1F24", fontVariantNumeric: "tabular-nums" }}>{Math.round(c.pct * 100)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Categories */}
        <div style={{ padding: "4px 4px 8px", display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
          <div className="font-heading" style={{ fontSize: 16, fontWeight: 700, color: "#2E1F24", letterSpacing: 1.5, textTransform: "uppercase" }}>{L("Kategori Perbelanjaan", "Expense Categories")}</div>
          <div style={{ fontSize: 11, color: "#7A6168", fontWeight: 600 }}>{cats.length} {L("kategori", "categories")}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {cats.map((c) => (
            <CatRow key={c.id} color={c.meta.color} icon={c.meta.icon} title={c.cat} pct={c.pct} amount={fmtMyr(c.amount)}
              sub={`${Math.round(c.pct * 100)}% · ${c.count} item`} onTap={() => setConfirm({ type: "cat", id: c.id, name: c.cat })} />
          ))}
          {cats.length === 0 && (
            <button onClick={() => open("expense")} className="tap" style={{ padding: 14, borderRadius: 16, border: "1.5px dashed rgba(156,77,99,0.25)", background: "rgba(255,255,255,0.4)", color: "#9C4D63", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
              + {L("Tambah item bajet", "Add a budget item")}
            </button>
          )}
        </div>

        {/* Income sources */}
        {funds.length > 0 && (
          <>
            <div style={{ padding: "18px 4px 8px", display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
              <div className="font-heading" style={{ fontSize: 16, fontWeight: 700, color: "#2E1F24", letterSpacing: 1.5, textTransform: "uppercase" }}>{L("Sumber Pendapatan", "Income Sources")}</div>
              <div style={{ fontSize: 11, color: "#7A6168", fontWeight: 600 }}>{funds.length} {L("sumber", "sources")}</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {funds.map((f) => (
                <CatRow key={f.id} color="#7E9C7A" icon="wallet" title={f.description} pct={income ? f.amount / income : 0} amount={`+${fmtMyr(f.amount)}`}
                  sub={`${income ? Math.round((f.amount / income) * 100) : 0}%${f.date ? ` · ${f.date}` : ""}`} onTap={() => setConfirm({ type: "fund", id: f.id, name: f.description })} />
              ))}
            </div>
          </>
        )}
      </div>

      {/* New item (artifact NewItemModal 'budget-new') */}
      <Dialog isOpen={modal === "new"} onClose={() => setModal(null)} title={L("Item Bajet", "Budget Item")}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <SheetField label={L("Perihal", "Description")}>
            <input style={inputSty} placeholder={kind === "income" ? L("cth: Simpanan sendiri", "e.g. Own savings") : L("cth: Hiasan, Katering", "e.g. Decor, Catering")} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </SheetField>
          <SheetField label={L("Jenis", "Type")}>
            <select style={inputSty} value={kind} onChange={(e) => setKind(e.target.value as "expense" | "income")}>
              <option value="expense">{L("Perbelanjaan", "Expense")}</option>
              <option value="income">{L("Pendapatan", "Income")}</option>
            </select>
          </SheetField>
          <SheetField label={L("Jumlah (RM)", "Amount (RM)")}>
            <input style={inputSty} type="number" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </SheetField>
          {kind === "expense" && (
            <SheetField label={L("Peruntukan (RM, pilihan)", "Allocation (RM, optional)")}>
              <input style={inputSty} type="number" inputMode="decimal" value={form.total} onChange={(e) => setForm({ ...form, total: e.target.value })} />
            </SheetField>
          )}
          <div style={{ marginTop: 8 }}>
            <Btn kind="primary" full onClick={save} disabled={addCat.isPending || addFund.isPending}>{L("Simpan", "Save")}</Btn>
          </div>
        </div>
      </Dialog>

      <Dialog isOpen={!!confirm} onClose={() => setConfirm(null)} title={confirm?.name ?? ""}>
        <p style={{ fontSize: 13.5, color: "#7A6168", marginBottom: 14 }}>{L("Padam item ini daripada bajet?", "Delete this item from the budget?")}</p>
        <div style={{ display: "flex", gap: 8 }}>
          <Btn kind="ghost" style={{ flex: 1 }} onClick={() => setConfirm(null)}>{L("Batal", "Cancel")}</Btn>
          <Btn kind="danger" style={{ flex: 1 }} icon={<Ico.trash size={15} />} onClick={() => {
            if (!confirm) return;
            if (confirm.type === "cat") delCat.mutate(confirm.id); else delFund.mutate(confirm.id);
            setConfirm(null);
          }}>{L("Padam", "Delete")}</Btn>
        </div>
      </Dialog>
    </Page>
  );
}

function CatRow({ color, icon, title, pct, amount, sub, onTap }: { color: string; icon: string; title: string; pct: number; amount: string; sub: string; onTap: () => void }) {
  return (
    <div onClick={onTap} className="tap" role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onTap()}
      style={{ cursor: "pointer", background: "#FFFFFF", borderRadius: 16, padding: "12px 14px", border: "1px solid rgba(156,77,99,0.06)", boxShadow: "0 2px 8px rgba(156,77,99,0.04)", display: "flex", alignItems: "center", gap: 12 }}>
      <div style={{ width: 42, height: 42, borderRadius: 12, background: `linear-gradient(135deg, ${color} 0%, ${color}cc 100%)`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: `0 4px 10px ${color}40` }}>
        <CatIcon kind={icon} color="#FDF5F2" size={20} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: "#2E1F24", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</div>
        <div style={{ marginTop: 5, height: 4, borderRadius: 2, background: "rgba(156,77,99,0.06)", overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${Math.min(100, pct * 100)}%`, background: color, borderRadius: 2 }} />
        </div>
      </div>
      <div style={{ textAlign: "right", flexShrink: 0 }}>
        <div className="font-heading" style={{ fontSize: 15, fontWeight: 700, color: "#2E1F24", fontVariantNumeric: "tabular-nums" }}>{amount}</div>
        <div style={{ fontSize: 10, color: "#7A6168", marginTop: 1, fontWeight: 600 }}>{sub}</div>
      </div>
    </div>
  );
}
