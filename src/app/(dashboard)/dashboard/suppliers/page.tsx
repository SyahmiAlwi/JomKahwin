"use client";

import { useState, useMemo } from "react";
import { Dialog } from "@/components/ui/custom-dialog";
import { useToast } from "@/components/ui/use-toast";
import { useWedding } from "@/components/providers/wedding-provider";
import {
    useVendors, useAddVendor, useUpdateVendor, useDeleteVendor,
    type Vendor, type VendorInput,
} from "@/lib/supabase/queries/vendors";
import { useBudgetCategories } from "@/lib/supabase/queries/budget";
import { useLanguage, useT } from "@/lib/i18n/language-context";
import { Page, PageHeader, AddButton, Panel, Meter, Stats, Field, Empty, Skeleton, Ico, JK, fmtMyr } from "@/components/ui/jk";

type Category = "Katering" | "Fotografi" | "Videografi" | "Dekorasi" | "Busana" | "Pelamin" | "Hiburan" | "Lain-lain";
type Status = "Booked" | "Contacted" | "Shortlisted";

const CATEGORIES: Category[] = ["Katering", "Fotografi", "Videografi", "Dekorasi", "Busana", "Pelamin", "Hiburan", "Lain-lain"];

/** One tone per category, drawn from the royal palette family. */
const CATEGORY_TONE: Record<Category, string> = {
    Katering:    "#9A7B2A",
    Fotografi:   "#1F5E7A",
    Videografi:  "#3E4C7A",
    Dekorasi:    "#9B2D5A",
    Busana:      "#6B3A7A",
    Pelamin:     "#7A1F1F",
    Hiburan:     "#1A6650",
    "Lain-lain": "#6B6045",
};

const STATUS_TONE: Record<Status, { bg: string; color: string }> = {
    Booked:      { bg: "rgba(63,168,106,0.15)", color: "#1F6B3D" },
    Contacted:   { bg: "rgba(31,143,181,0.13)", color: "#0F5E7A" },
    Shortlisted: { bg: "rgba(232,185,49,0.16)", color: "#7A5C0B" },
};

const EMPTY_FORM: {
    name: string;
    category: Category;
    phone: string;
    estimated_price: string;
    amount_paid: string;
    status: Status;
    notes: string;
    budget_category_id: string;
} = {
    name: "",
    category: "Katering",
    phone: "",
    estimated_price: "",
    amount_paid: "",
    status: "Shortlisted",
    notes: "",
    budget_category_id: "",
};

export default function SuppliersPage() {
    const { isLoading: weddingLoading } = useWedding();
    const { data: vendors = [], isLoading: vendorsLoading } = useVendors();
    const { data: budgetCategories = [] } = useBudgetCategories();
    const t = useT();
    const { lang } = useLanguage();

    const addVendorMutation    = useAddVendor();
    const updateVendorMutation = useUpdateVendor();
    const deleteVendorMutation = useDeleteVendor();

    const [search, setSearch] = useState("");
    const [activeCategory, setActiveCategory] = useState<Category | "Semua">("Semua");
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingVendorId, setEditingVendorId] = useState<string | null>(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const { toast } = useToast();

    const filtered = useMemo(() => vendors.filter(v => {
        const matchCat    = activeCategory === "Semua" || v.category === activeCategory;
        const matchSearch = v.name.toLowerCase().includes(search.toLowerCase());
        return matchCat && matchSearch;
    }), [vendors, activeCategory, search]);

    const countByCat = useMemo(() => {
        const m: Record<string, number> = {};
        for (const v of vendors) m[v.category] = (m[v.category] ?? 0) + 1;
        return m;
    }, [vendors]);

    const totalEstimated = vendors.reduce((s, v) => s + v.estimated_price, 0);
    const totalPaid      = vendors.reduce((s, v) => s + v.amount_paid, 0);
    const paidPct        = totalEstimated > 0 ? Math.round((totalPaid / totalEstimated) * 100) : 0;
    const bookedCount    = vendors.filter(v => v.status === "Booked").length;

    const openAdd = () => {
        setEditingVendorId(null);
        setForm(EMPTY_FORM);
        setIsDialogOpen(true);
    };

    const openEdit = (v: Vendor) => {
        setEditingVendorId(v.id);
        setForm({
            name:               v.name,
            category:           v.category as Category,
            phone:              v.phone,
            estimated_price:    String(v.estimated_price),
            amount_paid:        String(v.amount_paid),
            status:             v.status as Status,
            notes:              v.notes,
            budget_category_id: v.budget_category_id ?? "",
        });
        setIsDialogOpen(true);
    };

    const handleSave = async () => {
        if (!form.name.trim()) return;
        const entry: VendorInput = {
            name:               form.name,
            category:           form.category,
            phone:              form.phone,
            estimated_price:    parseFloat(form.estimated_price) || 0,
            amount_paid:        parseFloat(form.amount_paid) || 0,
            status:             form.status,
            notes:              form.notes,
            budget_category_id: form.budget_category_id || null,
        };
        try {
            if (editingVendorId) {
                await updateVendorMutation.mutateAsync({ id: editingVendorId, ...entry });
                toast({ title: t("common.success"), description: t("vendors.updatedToast"), variant: "success" });
            } else {
                await addVendorMutation.mutateAsync(entry);
                toast({ title: t("common.success"), description: t("vendors.addedToast"), variant: "success" });
            }
            setIsDialogOpen(false);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : t("common.error");
            toast({ title: t("common.error"), description: msg, variant: "error" });
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm(t("vendors.confirmDelete"))) return;
        try {
            await deleteVendorMutation.mutateAsync(id);
            toast({ title: t("common.success"), description: t("vendors.deletedToast"), variant: "success" });
            setIsDialogOpen(false);
        } catch {
            toast({ title: t("common.error"), description: t("vendors.deleteFail"), variant: "error" });
        }
    };

    const isSaving = addVendorMutation.isPending || updateVendorMutation.isPending;

    if (weddingLoading || vendorsLoading) return <Skeleton />;

    return (
        <Page>
            <PageHeader
                back="/dashboard"
                title={t("vendors.title")}
                meta={`${vendors.length} ${t("vendors.totalVendors").toLowerCase()} · ${bookedCount} ${t("vendors.booked").toLowerCase()}`}
                action={<AddButton label="Vendor" onClick={openAdd} />}
            />

            <Panel>
                <Stats
                    items={[
                        { label: t("vendors.paid"), value: fmtMyr(totalPaid), color: JK.emerald },
                        { label: t("vendors.field.estimatedPrice"), value: fmtMyr(totalEstimated) },
                        { label: lang === "en" ? "Balance" : "Baki", value: fmtMyr(Math.max(0, totalEstimated - totalPaid)), color: JK.goldDeep },
                    ]}
                />
                <div className="flex items-center gap-2" style={{ padding: "0 12px 11px" }}>
                    <Meter pct={paidPct} className="flex-1" />
                    <span className="jk-num" style={{ fontSize: 11.5 }}>{paidPct}%</span>
                </div>
            </Panel>

            {vendors.length > 0 && (
                <>
                    <div className="relative mt-3 mb-2">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: JK.ink300 }}><Ico.search /></span>
                        <input
                            className="jk-input"
                            style={{ paddingLeft: 36, height: 40 }}
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder={t("vendors.searchPlaceholder")}
                            aria-label={t("vendors.searchPlaceholder")}
                        />
                    </div>
                    <div className="jk-chips mb-3" role="group" aria-label="Tapis kategori">
                        <button type="button" className="jk-chip" aria-pressed={activeCategory === "Semua"} onClick={() => setActiveCategory("Semua")}>
                            {t("common.all")} <span className="jk-chip-count">{vendors.length}</span>
                        </button>
                        {CATEGORIES.filter(c => countByCat[c]).map(cat => (
                            <button key={cat} type="button" className="jk-chip" aria-pressed={activeCategory === cat} onClick={() => setActiveCategory(cat)}>
                                <span className="jk-dot" style={{ background: CATEGORY_TONE[cat] }} />
                                {t(`vendorCat.${cat}`)}
                                <span className="jk-chip-count">{countByCat[cat]}</span>
                            </button>
                        ))}
                    </div>
                </>
            )}

            <Panel className={vendors.length ? undefined : "mt-3"}>
                {filtered.length === 0 ? (
                    <Empty
                        title={t("vendors.noResults")}
                        body={search ? t("vendors.noResultsFor", { term: search }) : t("vendors.pressToStart")}
                    >
                        {!search && (
                            <button className="jk-btn jk-btn-primary jk-btn-sm" onClick={openAdd}><Ico.plus size={15} /> {t("vendors.addButton")}</button>
                        )}
                    </Empty>
                ) : (
                    filtered.map((vendor) => {
                        const tone = CATEGORY_TONE[vendor.category as Category] ?? JK.ink500;
                        const st = STATUS_TONE[vendor.status as Status] ?? STATUS_TONE.Shortlisted;
                        const pct = vendor.estimated_price > 0 ? Math.round((vendor.amount_paid / vendor.estimated_price) * 100) : 0;
                        const linked = budgetCategories.find(c => c.id === vendor.budget_category_id);
                        return (
                            <button key={vendor.id} type="button" className="jk-row" onClick={() => openEdit(vendor)} style={{ alignItems: "flex-start", paddingTop: 10, paddingBottom: 10 }}>
                                <span
                                    className="jk-glyph"
                                    style={{ background: `${tone}16`, color: tone, fontSize: 13, fontWeight: 700, marginTop: 1 }}
                                    aria-hidden
                                >
                                    {vendor.name.charAt(0).toUpperCase()}
                                </span>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="jk-row-title flex-1 min-w-0">{vendor.name}</span>
                                        <span className="jk-tag" style={{ background: st.bg, color: st.color }}>{t(`vendorStatus.${vendor.status as Status}`)}</span>
                                    </div>
                                    <div className="jk-row-sub">
                                        {t(`vendorCat.${vendor.category as Category}`)}
                                        {linked ? ` · ${linked.name}` : ""}
                                        {vendor.phone ? ` · ${vendor.phone}` : ""}
                                    </div>
                                    {vendor.estimated_price > 0 && (
                                        <div className="flex items-center gap-2 mt-1.5">
                                            <Meter pct={pct} color="#3FA86A" className="flex-1" />
                                            <span style={{ fontSize: 11, color: JK.ink500, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                                                <span className="jk-num" style={{ fontSize: 11.5 }}>{fmtMyr(vendor.amount_paid)}</span> / {fmtMyr(vendor.estimated_price)}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </button>
                        );
                    })
                )}
            </Panel>

            <Dialog
                isOpen={isDialogOpen}
                onClose={() => setIsDialogOpen(false)}
                title={editingVendorId ? t("vendors.dialog.editTitle") : t("vendors.dialog.addTitle")}
            >
                <form onSubmit={(e) => { e.preventDefault(); handleSave(); }} className="jk-form">
                    <Field label={t("vendors.form.name")}>
                        <input className="jk-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder={t("vendors.form.namePlaceholder")} required />
                    </Field>
                    <div className="jk-form-row">
                        <Field label={t("vendors.form.category")}>
                            <select className="jk-input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value as Category })}>
                                {CATEGORIES.map(c => <option key={c} value={c}>{t(`vendorCat.${c}`)}</option>)}
                            </select>
                        </Field>
                        <Field label={t("vendors.form.status")}>
                            <select className="jk-input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as Status })}>
                                <option value="Shortlisted">{t("vendorStatus.Shortlisted")}</option>
                                <option value="Contacted">{t("vendorStatus.Contacted")}</option>
                                <option value="Booked">{t("vendorStatus.Booked")}</option>
                            </select>
                        </Field>
                    </div>
                    <div className="jk-form-row">
                        <Field label={t("vendors.form.estimated")}>
                            <input className="jk-input" type="number" inputMode="numeric" min="0" placeholder="0" value={form.estimated_price} onChange={e => setForm({ ...form, estimated_price: e.target.value })} />
                        </Field>
                        <Field label={t("vendors.form.paid")}>
                            <input className="jk-input" type="number" inputMode="numeric" min="0" placeholder="0" value={form.amount_paid} onChange={e => setForm({ ...form, amount_paid: e.target.value })} />
                        </Field>
                    </div>
                    <div className="jk-form-row">
                        <Field label={t("vendors.form.phone")}>
                            <input className="jk-input" type="tel" inputMode="tel" placeholder="012-3456789" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                        </Field>
                        <Field label={t("vendors.form.budgetLink")}>
                            <select className="jk-input" value={form.budget_category_id} onChange={e => setForm({ ...form, budget_category_id: e.target.value })}>
                                <option value="">{t("vendors.form.budgetLinkNone")}</option>
                                {budgetCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </Field>
                    </div>
                    {form.budget_category_id && (
                        <p style={{ fontSize: 11.5, color: JK.emerald, marginTop: -4 }}>{t("vendors.form.budgetLinkHint")}</p>
                    )}
                    <Field label={t("vendors.form.notes")}>
                        <input className="jk-input" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder={t("vendors.form.notesPlaceholder")} />
                    </Field>
                    <div className="flex gap-2">
                        {editingVendorId && (
                            <button
                                type="button"
                                className="jk-btn jk-btn-danger"
                                onClick={() => handleDelete(editingVendorId)}
                                disabled={deleteVendorMutation.isPending}
                                aria-label={t("common.delete")}
                            >
                                <Ico.trash size={15} />
                            </button>
                        )}
                        <button type="submit" className="jk-btn jk-btn-primary flex-1" disabled={isSaving}>
                            {isSaving ? t("common.saving") : editingVendorId ? t("vendors.form.submitEdit") : t("vendors.form.submitAdd")}
                        </button>
                    </div>
                </form>
            </Dialog>
        </Page>
    );
}
