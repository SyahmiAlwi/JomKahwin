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
import { Page, PageHeader, AddButton, Section, Panel, Meter, Stats, Field, Empty, Skeleton, Ico, JK, fmtMyr } from "@/components/ui/jk";

const CAT_COLORS = ["#0F4C3A", "#1F8FB5", "#E27A3F", "#C43456", "#9A7B2A", "#7A1F1F", "#3FA86A", "#6B6045"];

export default function BudgetPage() {
  const { weddingId, isLoading: weddingLoading } = useWedding();
  const { user } = useUser();
  const { toast } = useToast();
  const { data: categories = [] } = useBudgetCategories();
  const { data: expenses = [] } = useBudgetExpenses();
  const { data: funds = [] } = useBudgetFunds();
  const { data: vendors = [] } = useVendors();

  const addExpenseMutation = useAddExpenseCategory();
  const addFundMutation = useAddFund();
  const deleteExpenseMutation = useDeleteExpenseCategory();
  const deleteFundMutation = useDeleteFund();

  const [modal, setModal] = useState<"expense" | "fund" | null>(null);
  const [newExpense, setNewExpense] = useState({ category: "", amount: "", total: "" });
  const [newFund, setNewFund] = useState({ source: "", amount: "" });

  // Aggregate vendor spending by category
  const vendorByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const v of vendors) {
      if (v.budget_category_id && v.amount_paid > 0) {
        map[v.budget_category_id] = (map[v.budget_category_id] ?? 0) + v.amount_paid;
      }
    }
    return map;
  }, [vendors]);

  const displayCats = useMemo(() =>
    categories.map((cat, i) => {
      const manual = expenses.filter((e) => e.category_id === cat.id).reduce((s, e) => s + e.amount, 0);
      const vendor = vendorByCategory[cat.id] ?? 0;
      return {
        id: cat.id, cat: cat.name,
        amount: manual + vendor,
        allocated: cat.allocated,
        color: CAT_COLORS[i % CAT_COLORS.length],
      };
    }).sort((a, b) => b.amount - a.amount),
    [categories, expenses, vendorByCategory]
  );

  const totalFunds = funds.reduce((s, f) => s + f.amount, 0);
  const totalExpense = displayCats.reduce((s, c) => s + c.amount, 0);
  const balance = totalFunds - totalExpense;
  const usedPct = totalFunds ? Math.round((totalExpense / totalFunds) * 100) : 0;
  const over = balance < 0;

  const handleAddExpense = async () => {
    if (!newExpense.category.trim()) {
      toast({ title: "Sila masukkan nama kategori", variant: "error" });
      return;
    }
    try {
      const cat = await addExpenseMutation.mutateAsync({
        name: newExpense.category,
        amount: parseInt(newExpense.amount) || 0,
        total: parseInt(newExpense.total) || 0,
      });
      toast({ title: "Kategori ditambah", variant: "default" });
      setModal(null);
      setNewExpense({ category: "", amount: "", total: "" });
      if (weddingId && user) {
        const supabase = createClient();
        await logActivity({ supabase, weddingId, userId: user.id, action: "budget.addCat", entityType: "budget", entityName: cat.name });
      }
    } catch (err) {
      toast({ title: "Ralat", description: err instanceof Error ? err.message : "Cuba lagi", variant: "error" });
    }
  };

  const handleAddFund = async () => {
    if (!newFund.source.trim()) {
      toast({ title: "Sila masukkan sumber", variant: "error" });
      return;
    }
    try {
      await addFundMutation.mutateAsync({ source: newFund.source, amount: parseInt(newFund.amount) || 0 });
      toast({ title: "Sumber ditambah", variant: "default" });
      setModal(null);
      setNewFund({ source: "", amount: "" });
      if (weddingId && user) {
        const supabase = createClient();
        await logActivity({ supabase, weddingId, userId: user.id, action: "budget.addFund", entityType: "budget", entityName: newFund.source });
      }
    } catch (err) {
      toast({ title: "Ralat", description: err instanceof Error ? err.message : "Cuba lagi", variant: "error" });
    }
  };

  if (weddingLoading) return <Skeleton />;

  return (
    <Page>
      <PageHeader
        title="Bajet"
        meta={`${displayCats.length} kategori · ${funds.length} sumber tabung`}
        action={<AddButton label="Kategori" onClick={() => setModal("expense")} />}
      />

      {/* ── Summary ── */}
      <Panel>
        <Stats
          items={[
            { label: "Tabung", value: fmtMyr(totalFunds), color: JK.emerald },
            { label: "Belanja", value: fmtMyr(totalExpense) },
            { label: over ? "Lebihan" : "Baki", value: fmtMyr(Math.abs(balance)), color: over ? "#B42318" : JK.goldDeep },
          ]}
        />
        <div style={{ padding: "0 12px 11px" }}>
          <div className="flex justify-between mb-1" style={{ fontSize: 11, color: JK.ink500 }}>
            <span>Digunakan</span>
            <span className="jk-num" style={{ color: over ? "#B42318" : JK.ink }}>{usedPct}%</span>
          </div>
          <Meter pct={usedPct} color={over ? "#B42318" : JK.emerald} />
        </div>
      </Panel>

      {/* ── Breakdown: one stacked bar instead of a donut ── */}
      {totalExpense > 0 && (
        <Panel pad className="mt-2">
          <div className="flex h-2 w-full overflow-hidden rounded-full" style={{ background: JK.emeraldSoft }}>
            {displayCats.filter((c) => c.amount > 0).map((c) => (
              <span key={c.id} style={{ width: `${(c.amount / totalExpense) * 100}%`, background: c.color }} title={c.cat} />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2">
            {displayCats.filter((c) => c.amount > 0).slice(0, 8).map((c) => (
              <span key={c.id} className="inline-flex items-center gap-1.5" style={{ fontSize: 11.5, color: "#3E3625" }}>
                <span className="jk-dot" style={{ background: c.color }} />
                {c.cat} <span className="jk-num" style={{ fontSize: 11 }}>{Math.round((c.amount / totalExpense) * 100)}%</span>
              </span>
            ))}
          </div>
        </Panel>
      )}

      {/* ── Categories ── */}
      <Section title="Kategori perbelanjaan">
        <Panel>
          {displayCats.length === 0 ? (
            <Empty title="Belum ada kategori" body="Mula dengan kategori besar: katering, pelamin, pakaian.">
              <button className="jk-btn jk-btn-primary jk-btn-sm" onClick={() => setModal("expense")}>
                <Ico.plus size={15} /> Tambah kategori
              </button>
            </Empty>
          ) : (
            displayCats.map((c) => {
              const pct = c.allocated ? Math.round((c.amount / c.allocated) * 100) : 0;
              const catOver = c.allocated > 0 && c.amount > c.allocated;
              return (
                <div key={c.id} className="jk-row">
                  <span className="jk-dot" style={{ background: c.color, width: 9, height: 9 }} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="jk-row-title">{c.cat}</span>
                      <span className="jk-num flex-shrink-0" style={{ fontSize: 13.5, color: catOver ? "#B42318" : JK.ink }}>
                        {fmtMyr(c.amount)}
                        {c.allocated > 0 && <span style={{ fontWeight: 500, color: JK.ink500, fontSize: 11 }}> / {fmtMyr(c.allocated)}</span>}
                      </span>
                    </div>
                    {c.allocated > 0 && <Meter pct={pct} color={catOver ? "#B42318" : c.color} className="mt-1.5" />}
                  </div>
                  <button
                    className="jk-icon-btn is-danger"
                    aria-label={`Padam ${c.cat}`}
                    style={{ width: 32, height: 32, marginRight: -4 }}
                    onClick={() => { if (confirm("Padam kategori ini?")) deleteExpenseMutation.mutate(c.id); }}
                  >
                    <Ico.trash size={15} />
                  </button>
                </div>
              );
            })
          )}
        </Panel>
      </Section>

      {/* ── Funds ── */}
      <Section title="Sumber tabung" action="+ Tabung" onAction={() => setModal("fund")}>
        <Panel>
          {funds.length === 0 ? (
            <Empty title="Belum ada tabung" body="Rekod simpanan dan sumbangan supaya baki sentiasa tepat." />
          ) : (
            funds.map((f) => (
              <div key={f.id} className="jk-row">
                <span className="jk-glyph" style={{ background: JK.emeraldSoft, color: JK.emerald, width: 28, height: 28 }}><Ico.coin size={14} /></span>
                <div className="flex-1 min-w-0">
                  <div className="jk-row-title">{f.description}</div>
                  {f.date && <div className="jk-row-sub">{f.date}</div>}
                </div>
                <span className="jk-num" style={{ fontSize: 13.5, color: JK.emerald }}>+{fmtMyr(f.amount)}</span>
                <button
                  className="jk-icon-btn is-danger"
                  aria-label={`Padam ${f.description}`}
                  style={{ width: 32, height: 32, marginRight: -4 }}
                  onClick={() => { if (confirm("Padam sumber ini?")) deleteFundMutation.mutate(f.id); }}
                >
                  <Ico.trash size={15} />
                </button>
              </div>
            ))
          )}
        </Panel>
      </Section>

      {/* ── Add Expense ── */}
      <Dialog isOpen={modal === "expense"} onClose={() => setModal(null)} title="Kategori baharu">
        <div className="jk-form">
          <Field label="Nama kategori">
            <input className="jk-input" autoFocus placeholder="cth: Katering, Pelamin" value={newExpense.category}
              onChange={(e) => setNewExpense((d) => ({ ...d, category: e.target.value }))} />
          </Field>
          <div className="jk-form-row">
            <Field label="Dibelanjakan (RM)">
              <input type="number" inputMode="numeric" className="jk-input" placeholder="0" value={newExpense.amount}
                onChange={(e) => setNewExpense((d) => ({ ...d, amount: e.target.value }))} />
            </Field>
            <Field label="Peruntukan (RM)">
              <input type="number" inputMode="numeric" className="jk-input" placeholder="0" value={newExpense.total}
                onChange={(e) => setNewExpense((d) => ({ ...d, total: e.target.value }))} />
            </Field>
          </div>
          <button className="jk-btn jk-btn-primary jk-btn-block" onClick={handleAddExpense} disabled={addExpenseMutation.isPending}>
            {addExpenseMutation.isPending ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </Dialog>

      {/* ── Add Fund ── */}
      <Dialog isOpen={modal === "fund"} onClose={() => setModal(null)} title="Tambah tabung">
        <div className="jk-form">
          <Field label="Sumber">
            <input className="jk-input" autoFocus placeholder="cth: Simpanan sendiri, Sumbangan keluarga" value={newFund.source}
              onChange={(e) => setNewFund((d) => ({ ...d, source: e.target.value }))} />
          </Field>
          <Field label="Jumlah (RM)">
            <input type="number" inputMode="numeric" className="jk-input" placeholder="0" value={newFund.amount}
              onChange={(e) => setNewFund((d) => ({ ...d, amount: e.target.value }))} />
          </Field>
          <button className="jk-btn jk-btn-primary jk-btn-block" onClick={handleAddFund} disabled={addFundMutation.isPending}>
            {addFundMutation.isPending ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </Dialog>
    </Page>
  );
}
