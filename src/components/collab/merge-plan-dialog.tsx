"use client";

import { useEffect, useState } from "react";
import { CalendarDays, CheckSquare, FileText, Store, Users, Wallet, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLanguage } from "@/lib/i18n/language-context";

/** Merge categories in display order. Keys match the SQL merge plan (migration 009). */
export const MERGE_KEYS = ["events", "guests", "budget", "checklist", "vendors", "notes"] as const;
export type MergeKey = (typeof MERGE_KEYS)[number];
export type MergePlan = Record<MergeKey, boolean>;
export type MergeCounts = Partial<Record<string, number>>;

const ICONS: Record<MergeKey, LucideIcon> = {
    events: CalendarDays,
    guests: Users,
    budget: Wallet,
    checklist: CheckSquare,
    vendors: Store,
    notes: FileText,
};

interface MergePlanDialogProps {
    open: boolean;
    title: string;
    intro: string;
    counts: MergeCounts;
    /** Categories that may be switched on (they also start on). */
    allowed: Partial<Record<MergeKey, boolean>>;
    notice?: string | null;
    confirmText: string;
    busy?: boolean;
    onConfirm: (plan: MergePlan) => void;
    onClose: () => void;
}

/**
 * One toggle per merge category. The requester uses it to choose what to
 * bring; the approver uses it to untick anything they don't want.
 */
export function MergePlanDialog({ open, title, intro, counts, allowed, notice, confirmText, busy, onConfirm, onClose }: MergePlanDialogProps) {
    const { t } = useLanguage();
    const initial = () => Object.fromEntries(MERGE_KEYS.map((k) => [k, !!allowed[k]])) as MergePlan;
    const [plan, setPlan] = useState<MergePlan>(initial);

    // Reset whenever the dialog is reopened for a different request
    useEffect(() => {
        if (open) setPlan(initial());
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, JSON.stringify(allowed)]);

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="font-heading text-xl text-primary">{title}</DialogTitle>
                </DialogHeader>
                <p className="text-sm text-muted-foreground">{intro}</p>
                {notice && (
                    <p className="text-xs rounded-xl border border-amber-200 bg-amber-50 text-amber-800 px-3 py-2">{notice}</p>
                )}
                <div className="space-y-2">
                    {MERGE_KEYS.map((k) => {
                        const Icon = ICONS[k];
                        const enabled = !!allowed[k];
                        return (
                            <label
                                key={k}
                                className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                                    plan[k] ? "border-primary/25 bg-primary/5" : "border-border/50 bg-muted/20"
                                } ${enabled ? "cursor-pointer" : "opacity-45"}`}
                            >
                                <Icon className="h-4 w-4 text-primary shrink-0" />
                                <span className="flex-1 min-w-0">
                                    <span className="block text-sm font-semibold">{t(`settings.merge.cat.${k}`)}</span>
                                    <span className="block text-xs text-muted-foreground">
                                        {t("settings.merge.count", { count: counts[k] ?? 0 })}
                                    </span>
                                </span>
                                <Switch
                                    checked={plan[k]}
                                    disabled={!enabled}
                                    onCheckedChange={(v) => setPlan((p) => ({ ...p, [k]: v }))}
                                />
                            </label>
                        );
                    })}
                </div>
                <ul className="text-[11.5px] text-muted-foreground space-y-1 list-disc pl-4">
                    <li>{t("settings.merge.dedupe")}</li>
                    <li>{t("settings.merge.leftBehind")}</li>
                </ul>
                <DialogFooter>
                    <Button
                        onClick={() => onConfirm(plan)}
                        disabled={busy}
                        className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                    >
                        {busy ? t("settings.sending") : confirmText}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
