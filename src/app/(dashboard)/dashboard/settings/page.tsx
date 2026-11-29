"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Switch } from "@/components/ui/switch";
import { Dialog } from "@/components/ui/custom-dialog";
import { Page, PageHeader, Section, Panel, Field, Ico, JK } from "@/components/ui/jk";
import { Bell, Lock, Globe, LogOut, ChevronRight, Copy, Check, RefreshCw, UserPlus, Clock, XCircle, CheckCircle } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useUser } from "@/components/providers/user-provider";
import { useWedding } from "@/components/providers/wedding-provider";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/lib/i18n/language-context";
import type { LangCode } from "@/lib/i18n/translations";
import { MERGE_KEYS, MergePlanDialog, type MergeCounts, type MergePlan } from "@/components/collab/merge-plan-dialog";

const LANGUAGES = [
    { value: "ms", labelKey: "language.ms" },
    { value: "en", labelKey: "language.en" },
] as const;

const LS_NOTIFICATIONS = "jomkahwin_notifications";

export default function SettingsPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { user } = useUser();
    const { weddingId, inviteCode, isOwner, members, isLoading: weddingLoading, refreshWedding } = useWedding();
    const supabase = createClient();
    const queryClient = useQueryClient();
    const { lang, setLang, t } = useLanguage();

    // ── Local prefs ──────────────────────────────────────────
    const [notifications, setNotifications] = useState(true);

    useEffect(() => {
        const savedNotif = localStorage.getItem(LS_NOTIFICATIONS);
        if (savedNotif !== null) setNotifications(savedNotif === "true");
    }, []);

    const handleNotificationToggle = (checked: boolean) => {
        setNotifications(checked);
        localStorage.setItem(LS_NOTIFICATIONS, String(checked));
    };

    const handleLanguageChange = (val: LangCode) => {
        setLang(val);
        toast({ title: t("settings.languageUpdated"), variant: "default" });
    };

    // ── Edit profile dialog ──────────────────────────────────
    const [editOpen, setEditOpen] = useState(false);
    const [editName, setEditName] = useState("");
    const [editLoading, setEditLoading] = useState(false);

    const openEditDialog = () => {
        setEditName(user?.user_metadata?.full_name ?? "");
        setEditOpen(true);
    };

    const handleSaveProfile = async () => {
        if (!editName.trim()) {
            toast({ title: t("settings.editName.empty"), variant: "error" });
            return;
        }
        setEditLoading(true);
        try {
            const { error } = await supabase.auth.updateUser({
                data: { full_name: editName.trim() },
            });
            if (error) throw error;
            toast({ title: t("settings.profileUpdated"), variant: "default" });
            setEditOpen(false);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : t("common.tryAgain");
            toast({ title: t("settings.profileUpdateFail"), description: msg, variant: "error" });
        } finally {
            setEditLoading(false);
        }
    };

    // ── Collaboration ─────────────────────────────────────────
    const [copied, setCopied] = useState(false);
    const [joinCode, setJoinCode] = useState("");
    const [joining, setJoining] = useState(false);
    const [regenerating, setRegenerating] = useState(false);

    type JoinRequest = {
        id: string; requester_id: string; requester_name: string; status: string; created_at: string;
        merge_plan: Partial<MergePlan> | null; source_counts: MergeCounts | null;
    };
    type MyJoinRequest = { id: string; status: string; owner_name: string; created_at: string };
    const [incomingRequests, setIncomingRequests] = useState<JoinRequest[]>([]);
    const [myRequests, setMyRequests] = useState<MyJoinRequest[]>([]);
    const myStatusRef = useRef<Record<string, string>>({});
    const [respondingId, setRespondingId] = useState<string | null>(null);
    const [cancelling, setCancelling] = useState(false);

    // Merge dialog: requester choosing (mode "join") or approver reviewing (mode "review")
    type MergeDialogState =
        | { mode: "join"; code: string; ownerName: string; counts: MergeCounts; canMerge: boolean }
        | { mode: "review"; request: JoinRequest };
    const [mergeDialog, setMergeDialog] = useState<MergeDialogState | null>(null);

    const fetchJoinRequests = useCallback(async () => {
        try {
            const { data } = await supabase.rpc("get_join_requests");
            if (data) setIncomingRequests(data as JoinRequest[]);
        } catch { /* non-fatal */ }
        try {
            const { data } = await supabase.rpc("get_my_join_requests");
            const mine = (data ?? []) as MyJoinRequest[];
            for (const r of mine) {
                const before = myStatusRef.current[r.id];
                if (before === "pending" && r.status === "accepted") {
                    toast({ title: t("settings.merge.myAccepted"), description: t("settings.merge.myAcceptedBody", { name: r.owner_name }), variant: "success" });
                } else if (before === "pending" && r.status === "rejected") {
                    toast({ title: t("settings.merge.myRejected", { name: r.owner_name }), variant: "error" });
                }
                myStatusRef.current[r.id] = r.status;
            }
            setMyRequests(mine);
        } catch { /* non-fatal */ }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [supabase, weddingId]);

    const myPending = myRequests.find((r) => r.status === "pending") ?? null;

    useEffect(() => { fetchJoinRequests(); }, [fetchJoinRequests]);

    useEffect(() => {
        if (!weddingId) return;
        const channel = supabase
            .channel("join-requests")
            .on("postgres_changes", {
                event: "*",
                schema: "public",
                table: "wedding_join_requests",
            }, () => {
                fetchJoinRequests();
                refreshWedding();
                queryClient.invalidateQueries();
            })
            .subscribe();
        return () => { supabase.removeChannel(channel); };
    }, [supabase, weddingId, fetchJoinRequests, refreshWedding, queryClient]);

    const errMessage = (err: unknown, fallback: string) =>
        typeof err === "object" && err !== null && "message" in err && typeof (err as { message: unknown }).message === "string"
            ? (err as { message: string }).message
            : fallback;

    /** Approver's consent. `plan` may only narrow what the requester chose (enforced in SQL). */
    const handleRespondRequest = async (requestId: string, action: "accept" | "reject", plan?: MergePlan, name?: string) => {
        setRespondingId(requestId);
        try {
            const { error } = await supabase.rpc("respond_to_join_request", {
                p_request_id: requestId,
                p_action: action,
                ...(plan ? { p_merge_plan: plan } : {}),
            });
            if (error) throw error;
            setMergeDialog(null);
            toast({
                title: action === "accept" ? t("settings.accepted") : t("settings.requestRejectedShort"),
                description: action === "accept"
                    ? (name ? t("settings.merge.acceptedBody", { name }) : t("settings.memberAdded"))
                    : t("settings.requestRejectedDesc"),
                variant: action === "accept" ? "success" : "default",
            });
            await fetchJoinRequests();
            if (action === "accept") {
                await refreshWedding();
                // Merged rows now live in this wedding; refetch every list
                await queryClient.invalidateQueries();
            }
        } catch (err: unknown) {
            toast({ title: t("settings.respondFail"), description: errMessage(err, t("common.tryAgain")), variant: "error" });
        } finally {
            setRespondingId(null);
        }
    };

    const bringSummary = (r: JoinRequest) => {
        const parts = MERGE_KEYS
            .filter((k) => r.merge_plan?.[k] && (r.source_counts?.[k] ?? 0) > 0)
            .map((k) => `${t(`settings.merge.cat.${k}`)} (${r.source_counts?.[k]})`);
        return parts.length ? `${t("settings.merge.wantsToBring")} ${parts.join(", ")}` : t("settings.merge.bringsNothing");
    };

    const handleCancelMyRequest = async (id: string) => {
        setCancelling(true);
        try {
            const { error } = await supabase.rpc("cancel_join_request", { p_request_id: id });
            if (error) throw error;
            toast({ title: t("settings.merge.cancelled"), variant: "default" });
            await fetchJoinRequests();
        } catch (err: unknown) {
            toast({ title: t("settings.respondFail"), description: errMessage(err, t("common.tryAgain")), variant: "error" });
        } finally {
            setCancelling(false);
        }
    };

    const handleCopyCode = async () => {
        if (!inviteCode) return;
        try {
            await navigator.clipboard.writeText(inviteCode);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
            toast({ title: t("settings.codeCopied"), variant: "default" });
        } catch {
            toast({ title: t("settings.codeCopyFail"), variant: "error" });
        }
    };

    /** Step 1: check the code, show whose wedding it is and what the requester could bring. */
    const handleJoinWedding = async () => {
        const code = joinCode.trim().toLowerCase();
        if (!code) return;
        setJoining(true);
        try {
            const preview = await supabase.rpc("preview_wedding_by_code", { code });
            if (preview.error) throw preview.error;
            const summary = await supabase.rpc("get_my_merge_summary");
            if (summary.error) throw summary.error;
            const s = summary.data as { can_merge: boolean; counts: MergeCounts };
            setMergeDialog({
                mode: "join",
                code,
                ownerName: (preview.data as { owner_name: string }).owner_name,
                counts: s.counts ?? {},
                canMerge: !!s.can_merge,
            });
        } catch (err: unknown) {
            toast({ title: t("settings.joinFail"), description: errMessage(err, t("settings.joinFailInvalid")), variant: "error" });
        } finally {
            setJoining(false);
        }
    };

    /** Step 2: requester's consent — send the request with the chosen plan. */
    const sendJoinRequest = async (code: string, plan: MergePlan) => {
        setJoining(true);
        try {
            const { error } = await supabase.rpc("join_wedding_by_code", { code, p_merge_plan: plan });
            if (error) throw error;
            toast({ title: t("settings.joinRequestSent"), description: t("settings.joinRequestSentBody"), variant: "default" });
            setJoinCode("");
            setMergeDialog(null);
            await fetchJoinRequests();
        } catch (err: unknown) {
            toast({ title: t("settings.joinFail"), description: errMessage(err, t("settings.joinFailInvalid")), variant: "error" });
        } finally {
            setJoining(false);
        }
    };

    const handleRegenerateCode = async () => {
        setRegenerating(true);
        try {
            const { error } = await supabase.rpc("regenerate_invite_code");
            if (error) throw error;
            await refreshWedding();
            toast({ title: t("settings.newCodeGenerated"), variant: "default" });
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : t("common.tryAgain");
            toast({ title: t("settings.regenerateFail"), description: msg, variant: "error" });
        } finally {
            setRegenerating(false);
        }
    };

    // ── Sign out ──────────────────────────────────────────────
    const [signingOut, setSigningOut] = useState(false);

    const handleSignOut = async () => {
        setSigningOut(true);
        try {
            await supabase.auth.signOut();
            router.push("/login");
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : t("common.tryAgain");
            toast({ title: t("settings.signOutFail"), description: msg, variant: "error" });
            setSigningOut(false);
        }
    };

    // ── Password reset ────────────────────────────────────────
    const [resetLoading, setResetLoading] = useState(false);

    const handlePasswordReset = async () => {
        const email = user?.email;
        if (!email) {
            toast({ title: t("settings.emailNotFound"), variant: "error" });
            return;
        }
        setResetLoading(true);
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: `${window.location.origin}/reset-password`,
            });
            if (error) throw error;
            toast({
                title: t("settings.emailSent"),
                description: t("settings.emailSentBody", { email }),
                variant: "default",
            });
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : t("common.tryAgain");
            toast({ title: t("settings.sendEmailFail"), description: msg, variant: "error" });
        } finally {
            setResetLoading(false);
        }
    };

    // ── Display values ────────────────────────────────────────
    const displayName =
        user?.user_metadata?.full_name ??
        user?.email?.split("@")[0] ??
        t("common.user");
    const displayEmail = user?.email ?? "–";
    const initials = displayName.charAt(0).toUpperCase();
    const dateLocale = lang === "en" ? "en-GB" : "ms-MY";

    const pendingIncoming = incomingRequests.filter((r) => r.status === "pending");

    return (
        <Page>
            <PageHeader back="/dashboard" title={t("settings.title")} />

            {/* Profile */}
            <Panel>
                <div className="jk-row" style={{ minHeight: 64 }}>
                    <span
                        className="flex items-center justify-center overflow-hidden rounded-full font-heading font-semibold flex-shrink-0"
                        style={{ width: 44, height: 44, background: JK.emerald, color: JK.cream, fontSize: 18, border: "2px solid rgba(201,169,97,0.6)" }}
                    >
                        {user?.user_metadata?.avatar_url
                            // eslint-disable-next-line @next/next/no-img-element
                            ? <img src={user.user_metadata.avatar_url} alt="" className="h-full w-full object-cover" />
                            : initials}
                    </span>
                    <div className="flex-1 min-w-0">
                        <div className="jk-row-title" style={{ fontWeight: 600, fontSize: 15 }}>{displayName}</div>
                        <div className="jk-row-sub">{displayEmail}</div>
                    </div>
                    <button className="jk-btn jk-btn-ghost jk-btn-sm" onClick={openEditDialog}>
                        <Ico.edit size={14} /> {t("common.edit")}
                    </button>
                </div>
            </Panel>

            {/* Collaboration */}
            <Section title={t("settings.section.collab")}>
                <Panel>
                    {weddingLoading ? (
                        <div className="p-3"><div className="jk-skel" style={{ height: 56 }} /></div>
                    ) : (
                        <>
                            {/* Invite code */}
                            <div className="jk-row" style={{ minHeight: 60 }}>
                                <div className="flex-1 min-w-0">
                                    <div className="jk-stat-label">{t("settings.inviteCode")}</div>
                                    <div className="font-mono font-bold" style={{ fontSize: 22, letterSpacing: "0.18em", color: JK.emerald, lineHeight: 1.2 }}>
                                        {inviteCode ?? "------"}
                                    </div>
                                </div>
                                <button className="jk-icon-btn" onClick={handleCopyCode} disabled={!inviteCode} aria-label={t("settings.copyCode")} title={t("settings.copyCode")}>
                                    {copied ? <Check className="h-4 w-4" style={{ color: JK.emerald }} /> : <Copy className="h-4 w-4" />}
                                </button>
                                {isOwner && (
                                    <button className="jk-icon-btn" onClick={handleRegenerateCode} disabled={regenerating} aria-label={t("settings.regenerate")} title={t("settings.regenerate")}>
                                        <RefreshCw className={`h-4 w-4 ${regenerating ? "animate-spin" : ""}`} />
                                    </button>
                                )}
                            </div>
                            {members.length <= 1 && (
                                <div style={{ padding: "0 12px 10px", marginTop: -4, fontSize: 12, color: JK.ink500 }}>{t("settings.sharePrompt")}</div>
                            )}

                            {/* Members */}
                            {members.map((member) => {
                                const name = member.full_name ?? member.user_id.slice(0, 8);
                                const isMe = member.user_id === user?.id;
                                const joinedDate = new Date(member.joined_at).toLocaleDateString(dateLocale, { day: "numeric", month: "short", year: "numeric" });
                                return (
                                    <div key={member.user_id} className="jk-row">
                                        <span
                                            className="flex items-center justify-center overflow-hidden rounded-full font-semibold flex-shrink-0"
                                            style={{ width: 30, height: 30, background: JK.emeraldSoft, color: JK.emerald, fontSize: 12 }}
                                        >
                                            {member.avatar_url
                                                // eslint-disable-next-line @next/next/no-img-element
                                                ? <img src={member.avatar_url} alt="" className="h-full w-full object-cover" />
                                                : name.charAt(0).toUpperCase()}
                                        </span>
                                        <div className="flex-1 min-w-0">
                                            <div className="jk-row-title">
                                                {name}{isMe && <span style={{ color: JK.goldDeep, fontSize: 12, marginLeft: 6 }}>({t("common.you")})</span>}
                                            </div>
                                            <div className="jk-row-sub">{t("settings.joined", { date: joinedDate })}</div>
                                        </div>
                                    </div>
                                );
                            })}

                            {/* Incoming requests */}
                            {pendingIncoming.map((req) => (
                                <div key={req.id} className="jk-row" style={{ alignItems: "flex-start", background: "rgba(201,169,97,0.10)" }}>
                                    <span className="jk-glyph" style={{ background: "rgba(201,169,97,0.25)", color: "#7A5C0B", width: 30, height: 30 }}>
                                        <Clock className="h-3.5 w-3.5" />
                                    </span>
                                    <div className="flex-1 min-w-0">
                                        <div className="jk-row-title" style={{ fontWeight: 600 }}>{req.requester_name ?? t("common.user")}</div>
                                        <div style={{ fontSize: 11.5, color: "#7A5C0B", lineHeight: 1.35, marginTop: 1 }}>{bringSummary(req)}</div>
                                        <div className="flex gap-1.5 mt-2">
                                            <button
                                                className="jk-btn jk-btn-primary jk-btn-sm"
                                                onClick={() => setMergeDialog({ mode: "review", request: req })}
                                                disabled={respondingId === req.id}
                                            >
                                                <CheckCircle className="h-3.5 w-3.5" /> {t("settings.merge.review")}
                                            </button>
                                            <button
                                                className="jk-btn jk-btn-danger jk-btn-sm"
                                                onClick={() => handleRespondRequest(req.id, "reject")}
                                                disabled={respondingId === req.id}
                                            >
                                                {t("settings.reject")}
                                            </button>
                                        </div>
                                    </div>
                                    <span style={{ fontSize: 11, color: JK.ink300, whiteSpace: "nowrap" }}>
                                        {new Date(req.created_at).toLocaleDateString(dateLocale, { day: "numeric", month: "short" })}
                                    </span>
                                </div>
                            ))}

                            {/* Join another wedding */}
                            <div style={{ padding: "10px 12px 12px", borderTop: "1px solid rgba(15,76,58,0.07)" }}>
                                <div className="jk-label flex items-center gap-1.5 mb-1.5" style={{ color: JK.ink500 }}>
                                    <UserPlus className="h-3.5 w-3.5" /> {t("settings.joinOther")}
                                </div>
                                {myPending ? (
                                    <div className="flex items-center gap-2 rounded-lg" style={{ background: "rgba(201,169,97,0.12)", padding: "8px 10px" }}>
                                        <Clock className="h-4 w-4 flex-shrink-0" style={{ color: "#7A5C0B" }} />
                                        <div className="flex-1 min-w-0">
                                            <div style={{ fontSize: 13, fontWeight: 600, color: "#5A440A" }}>{t("settings.merge.waiting", { name: myPending.owner_name })}</div>
                                            <div style={{ fontSize: 11.5, color: "#7A5C0B" }}>{t("settings.merge.waitingBody")}</div>
                                        </div>
                                        <button className="jk-btn jk-btn-danger jk-btn-sm" onClick={() => handleCancelMyRequest(myPending.id)} disabled={cancelling}>
                                            <XCircle className="h-3.5 w-3.5" /> {t("settings.merge.cancel")}
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex gap-2">
                                        <input
                                            className="jk-input font-mono"
                                            style={{ letterSpacing: "0.15em" }}
                                            placeholder={t("settings.joinCodePlaceholder")}
                                            value={joinCode}
                                            onChange={(e) => setJoinCode(e.target.value)}
                                            onKeyDown={(e) => e.key === "Enter" && handleJoinWedding()}
                                            maxLength={8}
                                            autoCapitalize="none"
                                            autoCorrect="off"
                                            spellCheck={false}
                                            aria-label={t("settings.joinOther")}
                                        />
                                        <button className="jk-btn jk-btn-primary" onClick={handleJoinWedding} disabled={joining || !joinCode.trim()}>
                                            {joining ? t("settings.sending") : t("settings.merge.next")}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </Panel>

                {mergeDialog?.mode === "join" && (
                    <MergePlanDialog
                        open
                        title={t("settings.merge.title", { name: mergeDialog.ownerName })}
                        intro={t("settings.merge.intro", { name: mergeDialog.ownerName })}
                        counts={mergeDialog.counts}
                        allowed={Object.fromEntries(MERGE_KEYS.map((k) => [k, mergeDialog.canMerge && (mergeDialog.counts[k] ?? 0) > 0]))}
                        notice={
                            !mergeDialog.canMerge
                                ? t("settings.merge.cannot")
                                : MERGE_KEYS.every((k) => !(mergeDialog.counts[k] ?? 0))
                                    ? t("settings.merge.empty")
                                    : null
                        }
                        confirmText={t("settings.merge.sendRequest")}
                        busy={joining}
                        onConfirm={(plan) => sendJoinRequest(mergeDialog.code, plan)}
                        onClose={() => setMergeDialog(null)}
                    />
                )}
                {mergeDialog?.mode === "review" && (() => {
                    const r = mergeDialog.request;
                    const name = r.requester_name ?? t("common.user");
                    const allowed = Object.fromEntries(
                        MERGE_KEYS.map((k) => [k, !!r.merge_plan?.[k] && (r.source_counts?.[k] ?? 0) > 0]),
                    );
                    return (
                        <MergePlanDialog
                            open
                            title={t("settings.merge.reviewTitle", { name })}
                            intro={Object.values(allowed).some(Boolean) ? t("settings.merge.reviewIntro", { name }) : t("settings.merge.bringsNothing")}
                            counts={r.source_counts ?? {}}
                            allowed={allowed}
                            confirmText={t("settings.merge.acceptMerge")}
                            busy={respondingId === r.id}
                            onConfirm={(plan) => handleRespondRequest(r.id, "accept", plan, name)}
                            onClose={() => setMergeDialog(null)}
                        />
                    );
                })()}
            </Section>

            {/* App */}
            <Section title={t("settings.section.app")}>
                <Panel>
                    <div className="jk-row">
                        <span className="jk-glyph" style={{ background: JK.emeraldSoft, color: JK.emerald, width: 30, height: 30 }}><Globe className="h-4 w-4" /></span>
                        <span className="jk-row-title flex-1">{t("settings.language")}</span>
                        <div role="radiogroup" aria-label={t("settings.language")} className="flex rounded-lg p-0.5" style={{ background: JK.emeraldSoft }}>
                            {LANGUAGES.map((l) => (
                                <button
                                    key={l.value}
                                    type="button"
                                    role="radio"
                                    aria-checked={lang === l.value}
                                    onClick={() => lang !== l.value && handleLanguageChange(l.value)}
                                    className="rounded-md transition-colors"
                                    style={{
                                        height: 28, padding: "0 10px", fontSize: 12, fontWeight: 700, border: 0, cursor: "pointer",
                                        background: lang === l.value ? "#FFFDF8" : "transparent",
                                        color: lang === l.value ? JK.emerald : JK.ink500,
                                        boxShadow: lang === l.value ? "0 1px 2px rgba(15,76,58,0.15)" : "none",
                                    }}
                                >
                                    {l.value === "ms" ? "BM" : "EN"}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="jk-row">
                        <span className="jk-glyph" style={{ background: JK.emeraldSoft, color: JK.emerald, width: 30, height: 30 }}><Bell className="h-4 w-4" /></span>
                        <span className="jk-row-title flex-1">{t("settings.notifications")}</span>
                        <Switch checked={notifications} onCheckedChange={handleNotificationToggle} aria-label={t("settings.notifications")} />
                    </div>
                </Panel>
            </Section>

            {/* Account */}
            <Section title={t("settings.section.account")}>
                <Panel>
                    <button type="button" className="jk-row" onClick={handlePasswordReset} disabled={resetLoading}>
                        <span className="jk-glyph" style={{ background: JK.emeraldSoft, color: JK.emerald, width: 30, height: 30 }}><Lock className="h-4 w-4" /></span>
                        <span className="jk-row-title flex-1">{resetLoading ? t("settings.sendingEmail") : t("settings.changePassword")}</span>
                        <ChevronRight className="h-4 w-4" style={{ color: JK.ink300 }} />
                    </button>
                    <button type="button" className="jk-row" onClick={handleSignOut} disabled={signingOut}>
                        <span className="jk-glyph" style={{ background: JK.roseSoft, color: JK.rose, width: 30, height: 30 }}><LogOut className="h-4 w-4" /></span>
                        <span className="jk-row-title flex-1" style={{ color: JK.rose }}>{signingOut ? t("settings.signingOut") : t("settings.signOut")}</span>
                    </button>
                </Panel>
            </Section>

            {/* Edit profile */}
            <Dialog isOpen={editOpen} onClose={() => !editLoading && setEditOpen(false)} title={t("settings.editDialog.title")}>
                <div className="jk-form">
                    <Field label={t("common.fullName")}>
                        <input
                            className="jk-input"
                            placeholder={t("settings.namePlaceholder")}
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleSaveProfile()}
                            autoFocus
                        />
                    </Field>
                    <Field label={t("common.email")}>
                        <input className="jk-input" value={displayEmail} disabled style={{ opacity: 0.6, cursor: "not-allowed" }} />
                    </Field>
                    <p style={{ fontSize: 11.5, color: JK.ink500, marginTop: -6 }}>{t("settings.emailLocked")}</p>
                    <button className="jk-btn jk-btn-primary jk-btn-block" onClick={handleSaveProfile} disabled={editLoading}>
                        {editLoading ? t("common.saving") : t("common.save")}
                    </button>
                </div>
            </Dialog>
        </Page>
    );
}
