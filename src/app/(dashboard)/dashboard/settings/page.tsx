"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Switch } from "@/components/ui/switch";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Page, ScreenHeader, Section, Panel, Ico, JK, Card, Pill, Btn } from "@/components/ui/jk";
import { SongketStrip } from "@/components/ui/songket-strip";
import { useCoupleNames } from "@/lib/supabase/queries/rsvp";
import { type ActivityLogRow, timeAgo } from "@/lib/activity-log";
import { TRANSLATIONS } from "@/lib/i18n/translations";
import { Bell, Lock, Globe, LogOut, ChevronRight, Copy, Check, RefreshCw, UserPlus, Clock, XCircle, CheckCircle, User } from "lucide-react";
import { ProfilePanel } from "@/components/features/profile-panel";
import { useToast } from "@/components/ui/use-toast";
import { useUser } from "@/components/providers/user-provider";
import { clearPageCache } from "@/components/providers/sw-register";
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
    const L = (ms: string, en: string) => (lang === "en" ? en : ms);
    const couple = useCoupleNames();
    const partnerA = members[0]?.full_name ?? user?.user_metadata?.full_name ?? "?";
    const partnerB = members[1]?.full_name ?? (lang === "en" ? "Partner" : "Pasangan");
    const { data: recent = [] } = useQuery({
        queryKey: ["activity_log_recent", weddingId],
        enabled: !!weddingId,
        queryFn: async () => {
            const { data, error } = await createClient().from("activity_log").select("*").eq("wedding_id", weddingId!).order("created_at", { ascending: false }).limit(5);
            if (error) throw error;
            return (data ?? []) as ActivityLogRow[];
        },
    });
    const actionText = (raw: string) => {
        const key = raw.startsWith("act.") ? raw : `act.${raw}`;
        return TRANSLATIONS.en[key] || TRANSLATIONS.ms[key] ? t(key) : raw;
    };
    const shareInvite = async () => {
        if (!inviteCode) return;
        const text = L(`Jom rancang majlis kita sama-sama di the.syinfinity. Masukkan kod ini di Pasangan: ${inviteCode}\n${window.location.origin}`, `Let's plan our wedding together on the.syinfinity. Enter this code under Partner: ${inviteCode}\n${window.location.origin}`);
        try {
            if (navigator.share) await navigator.share({ text });
            else { await navigator.clipboard.writeText(text); toast({ title: L("Jemputan disalin", "Invitation copied"), variant: "success" }); }
        } catch { /* cancelled */ }
    };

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

    // ── Tabs (?tab=profil opens the profile tab) ─────────────
    const [tab, setTab] = useState<"pasangan" | "profil">("pasangan");
    useEffect(() => {
        if (new URLSearchParams(window.location.search).get("tab") === "profil") setTab("profil");
    }, []);
    const switchTab = (k: "pasangan" | "profil") => {
        setTab(k);
        const url = new URL(window.location.href);
        if (k === "profil") url.searchParams.set("tab", "profil"); else url.searchParams.delete("tab");
        window.history.replaceState(null, "", url);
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
            // A wrong code comes back as data, so the database can count the attempt.
            if ((preview.data as { error?: string }).error) throw new Error(t("settings.joinFailInvalid"));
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
            const { data, error } = await supabase.rpc("join_wedding_by_code", { code, p_merge_plan: plan });
            if (error) throw error;
            if (data === "invalid_code") throw new Error(t("settings.joinFailInvalid"));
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
            await clearPageCache().catch(() => {});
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

    const appAndAccount = (
        <>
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
                                            background: lang === l.value ? "#FFFFFF" : "transparent",
                                            color: lang === l.value ? JK.emerald : JK.ink500,
                                            boxShadow: lang === l.value ? "0 1px 2px rgba(156,77,99,0.15)" : "none",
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
        </>
    );

    return (
        <Page>
            <ScreenHeader
                title={tab === "profil" ? L("Profil", "Profile") : L("Pasangan", "Partner")}
                subtitle={tab === "profil" ? L("Urus maklumat & akaun anda", "Manage your details & account") : L("Rancang bersama secara langsung", "Plan together, live")}
            />

            <div role="tablist" aria-label={L("Tetapan", "Settings")} style={{ display: "flex", background: "rgba(156,77,99,0.08)", borderRadius: 999, padding: 4, marginBottom: 4 }}>
                {([["pasangan", L("Pasangan", "Partner"), Ico.users], ["profil", L("Profil Saya", "My Profile"), User]] as const).map(([k, label, Icon]) => {
                    const on = tab === k;
                    return (
                        <button key={k} role="tab" aria-selected={on} onClick={() => switchTab(k)} className="tap"
                            style={{ flex: 1, minHeight: 40, borderRadius: 999, border: 0, cursor: "pointer", fontSize: 13.5, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, background: on ? "#fff" : "transparent", color: on ? "#9C4D63" : "#7A6168", boxShadow: on ? "0 2px 8px rgba(156,77,99,0.12)" : "none" }}>
                            <Icon size={16} color={on ? "#9C4D63" : "#7A6168"} />
                            {label}
                        </button>
                    );
                })}
            </div>

            {tab === "profil" ? (
            <>
            <ProfilePanel en={lang === "en"} />

            <Section title={L("Lain-lain", "More")}>
                <Panel>
                    <Link href="/dashboard/notes" className="jk-row no-underline">
                        <span className="jk-glyph" style={{ background: JK.emeraldSoft, color: JK.emerald, width: 30, height: 30 }}><Ico.note size={15} /></span>
                        <span className="jk-row-title flex-1">{L("Nota", "Notes")}</span>
                        <ChevronRight className="h-4 w-4" style={{ color: JK.ink300 }} />
                    </Link>
                </Panel>
            </Section>
            {appAndAccount}
            </>
            ) : (
            <>
            {/* Couple hero */}
            <div style={{ background: "linear-gradient(165deg, #FDF5F2, #F8E9E4)", borderRadius: 22, padding: 24, textAlign: "center", border: "1px solid rgba(157,181,154,0.4)", position: "relative", overflow: "hidden" }}>
                <div style={{ position: "absolute", top: 0, left: 0, right: 0 }}><SongketStrip height={14} color="#6F8A6C" accent="#566F53" /></div>
                <div style={{ paddingTop: 10, display: "flex", justifyContent: "center", gap: 12, alignItems: "center" }}>
                    <PartnerAvatar name={couple?.bride ?? partnerA} role={L("Pengantin Perempuan", "Bride")} />
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="#6F8A6C" stroke="#6F8A6C" strokeWidth="1.6" aria-hidden><path d="M12 20s-7-4.5-9-9c-1.4-3 1-7 5-6 1.7.4 3 1.6 4 3 1-1.4 2.3-2.6 4-3 4-1 6.4 3 5 6-2 4.5-9 9-9 9z" /></svg>
                    <PartnerAvatar name={couple?.groom ?? partnerB} role={L("Pengantin Lelaki", "Groom")} />
                </div>
                <div className="font-heading" style={{ fontSize: 18, fontStyle: "italic", color: "#9C4D63", marginTop: 14, fontWeight: 500 }}>
                    {L("\"Rancang dengan hati, sambut dengan gembira\"", "\"Plan with heart, celebrate with joy\"")}
                </div>
                <div style={{ height: 14 }} />
                <div style={{ position: "absolute", bottom: 0, left: 0, right: 0 }}><SongketStrip height={14} color="#6F8A6C" accent="#566F53" /></div>
            </div>

            {/* Connection status */}
            <Section title={L("Status Sambungan", "Connection Status")}>
                {members.length > 1 ? (
                    <Card ornate style={{ padding: 18 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                            <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(156,77,99,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}><LinkIco size={22} /></div>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontSize: 14, fontWeight: 600, color: "#9C4D63" }}>{L("Pasangan Disambungkan", "Partner Connected")}</div>
                                <div style={{ fontSize: 12, color: "#7A6168", marginTop: 2 }}>
                                    {L("Selari secara langsung sejak ", "Synced live since ")}
                                    {new Date(members[members.length - 1].joined_at).toLocaleDateString(dateLocale, { day: "numeric", month: "short", year: "numeric" })}
                                </div>
                            </div>
                            <Pill tone="emerald">{L("AKTIF", "ACTIVE")}</Pill>
                        </div>
                    </Card>
                ) : (
                    <Card ornate>
                        <div style={{ textAlign: "center", padding: "12px 0 4px" }}>
                            <div style={{ width: 56, height: 56, borderRadius: 16, margin: "0 auto 12px", background: "linear-gradient(135deg, #DCE6D8, #9DB59A)", display: "flex", alignItems: "center", justifyContent: "center" }}><LinkIco size={28} /></div>
                            <div className="font-heading" style={{ fontSize: 20, fontWeight: 600, color: "#9C4D63", fontStyle: "italic" }}>{L("Jemput pasangan anda", "Invite your partner")}</div>
                            <div style={{ fontSize: 13, color: "#7A6168", marginTop: 6, lineHeight: 1.5 }}>
                                {L("Kongsi semua data perkahwinan, iaitu bajet, tetamu dan senarai semak, dan rancang bersama.", "Share all your wedding data, including budget, guests and checklist, and plan together.")}
                            </div>
                            <div style={{ marginTop: 16 }}>
                                <Btn kind="primary" full onClick={shareInvite} disabled={!inviteCode}>{L("Hantar Jemputan", "Send Invitation")}</Btn>
                            </div>
                        </div>
                    </Card>
                )}
            </Section>

            {/* Recent activity */}
            <Section title={L("Aktiviti Terkini", "Recent Activity")} href="/dashboard/activity">
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {recent.length === 0 && <div style={{ fontSize: 12.5, color: "#7A6168", padding: "4px 2px" }}>{L("Belum ada aktiviti.", "No activity yet.")}</div>}
                    {recent.map((a) => {
                        const who = members.find((m) => m.user_id === a.user_id)?.full_name ?? t("common.user");
                        const mine = a.user_id === user?.id;
                        return (
                            <div key={a.id} style={{ display: "flex", gap: 12, padding: "10px 14px", background: "#fff", borderRadius: 12, border: "1px solid rgba(156,77,99,0.06)" }}>
                                <div className="font-heading" style={{ width: 30, height: 30, borderRadius: "50%", background: mine ? "linear-gradient(135deg, #E8B4B8, #E5A3AE)" : "linear-gradient(135deg, #B4687D, #9C4D63)", color: "#FDF5F2", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 600, flexShrink: 0 }}>{who.charAt(0).toUpperCase()}</div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontSize: 13, color: "#2E1F24" }}><span style={{ fontWeight: 600 }}>{who}</span> {actionText(a.action)}{a.entity_name ? ` · ${a.entity_name}` : ""}</div>
                                    <div style={{ fontSize: 11, color: "#7A6168", marginTop: 1 }}>{timeAgo(a.created_at, t)}</div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </Section>

            {/* Profile */}
            <Section title={L("Akaun Saya", "My Account")}>
            <Panel>
                <div className="jk-row" style={{ minHeight: 64 }}>
                    <span
                        className="flex items-center justify-center overflow-hidden rounded-full font-heading font-semibold flex-shrink-0"
                        style={{ width: 44, height: 44, background: JK.emerald, color: JK.cream, fontSize: 18, border: "2px solid rgba(157,181,154,0.6)" }}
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
                    <button className="jk-btn jk-btn-ghost jk-btn-sm" onClick={() => switchTab("profil")}>
                        <Ico.edit size={14} /> {t("common.edit")}
                    </button>
                </div>
            </Panel>
            </Section>
            {/* Collaboration */}
            <Section title={L("Kod Jemputan & Ahli", "Invite Code & Members")}>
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
                                <div key={req.id} className="jk-row" style={{ alignItems: "flex-start", background: "rgba(157,181,154,0.10)" }}>
                                    <span className="jk-glyph" style={{ background: "rgba(157,181,154,0.25)", color: "#5F7A5C", width: 30, height: 30 }}>
                                        <Clock className="h-3.5 w-3.5" />
                                    </span>
                                    <div className="flex-1 min-w-0">
                                        <div className="jk-row-title" style={{ fontWeight: 600 }}>{req.requester_name ?? t("common.user")}</div>
                                        <div style={{ fontSize: 11.5, color: "#5F7A5C", lineHeight: 1.35, marginTop: 1 }}>{bringSummary(req)}</div>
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
                            <div style={{ padding: "10px 12px 12px", borderTop: "1px solid rgba(156,77,99,0.07)" }}>
                                <div className="jk-label flex items-center gap-1.5 mb-1.5" style={{ color: JK.ink500 }}>
                                    <UserPlus className="h-3.5 w-3.5" /> {t("settings.joinOther")}
                                </div>
                                {myPending ? (
                                    <div className="flex items-center gap-2 rounded-lg" style={{ background: "rgba(157,181,154,0.12)", padding: "8px 10px" }}>
                                        <Clock className="h-4 w-4 flex-shrink-0" style={{ color: "#5F7A5C" }} />
                                        <div className="flex-1 min-w-0">
                                            <div style={{ fontSize: 13, fontWeight: 600, color: "#5A440A" }}>{t("settings.merge.waiting", { name: myPending.owner_name })}</div>
                                            <div style={{ fontSize: 11.5, color: "#5F7A5C" }}>{t("settings.merge.waitingBody")}</div>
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

            </>
            )}
        </Page>
    );
}

function PartnerAvatar({ name, role }: { name: string; role: string }) {
    return (
        <div style={{ textAlign: "center", minWidth: 0 }}>
            <div className="font-heading" style={{ width: 64, height: 64, borderRadius: "50%", background: "linear-gradient(135deg, #B4687D, #9C4D63)", color: "#FDF5F2", fontSize: 26, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto", border: "3px solid #9DB59A", boxShadow: "0 4px 12px rgba(156,77,99,0.2)" }}>
                {name.charAt(0).toUpperCase()}
            </div>
            <div className="font-heading" style={{ fontSize: 14, fontWeight: 600, fontStyle: "italic", color: "#9C4D63", marginTop: 6, maxWidth: 120, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</div>
            <div style={{ fontSize: 9.5, letterSpacing: 0.6, textTransform: "uppercase", color: "#6F8A6C", marginTop: 1 }}>{role}</div>
        </div>
    );
}

function LinkIco({ size }: { size: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#9C4D63" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
        </svg>
    );
}