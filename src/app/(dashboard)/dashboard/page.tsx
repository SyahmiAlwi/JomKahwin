"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useUser } from "@/components/providers/user-provider";
import { useWedding } from "@/components/providers/wedding-provider";
import { useGuests } from "@/lib/supabase/queries/guests";
import { useBudgetExpenses, useBudgetFunds } from "@/lib/supabase/queries/budget";
import { useChecklistTasks, type ChecklistTask } from "@/lib/supabase/queries/checklist";
import { useEvents, calcDaysLeft, formatDate } from "@/lib/supabase/queries/events";
import { useLanguage } from "@/lib/i18n/language-context";
import { SongketStrip } from "@/components/ui/songket-strip";
import { Page, Section, Panel, Meter, Ico, JK, fmtMyr } from "@/components/ui/jk";

type T = (key: string, vars?: Record<string, string | number>) => string;

// ── Helpers ─────────────────────────────────────────────────────

/** Re-render every `ms` (used for the live countdown). */
function useNow(ms: number) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), ms);
        return () => clearInterval(id);
    }, [ms]);
    return now;
}

type EventLike = { id: string; name: string; date?: string | null; type?: string | null };

function useNextEvent() {
    const { data: events = [], isLoading } = useEvents();
    const next = useMemo<EventLike | null>(
        () =>
            events
                .filter((e) => e.date && calcDaysLeft(e.date) >= 0)
                .sort((a, b) => calcDaysLeft(a.date!) - calcDaysLeft(b.date!))[0] ?? null,
        [events],
    );
    return { events, next, isLoading };
}

/** Tasks most worth doing now: important first, then in-progress, then template order. */
function rankTasks(tasks: ChecklistTask[]) {
    const statusRank: Record<string, number> = { in_progress: 0, not_yet: 1, kiv: 2 };
    return tasks
        .filter((t) => t.status !== "settle")
        .sort(
            (a, b) =>
                Number(b.is_important) - Number(a.is_important) ||
                (statusRank[a.status] ?? 3) - (statusRank[b.status] ?? 3) ||
                (a.sort_order ?? 0) - (b.sort_order ?? 0),
        );
}

// ── Hero: greeting + countdown to the next event ────────────────

function Hero({ t, lang }: { t: T; lang: "ms" | "en" }) {
    const { user } = useUser();
    const { next, isLoading: el } = useNextEvent();
    const { members, inviteCode, isLoading: wl } = useWedding();
    const isLoading = el || wl;
    const solo = members.length <= 1;
    const now = useNow(30_000);

    const name = (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] ?? user?.email?.split("@")[0] ?? t("home.v2.defaultName");
    const hour = new Date(now).getHours();
    const greet = t(hour < 12 ? "home.v2.greet.morning" : hour < 18 ? "home.v2.greet.afternoon" : "home.v2.greet.evening");

    const target = next?.date ? new Date(next.date + "T00:00:00").getTime() : 0;
    const diff = Math.max(0, target - now);
    const days = Math.floor(diff / 86_400_000);
    const hours = Math.floor((diff % 86_400_000) / 3_600_000);
    const mins = Math.floor((diff % 3_600_000) / 60_000);
    const isToday = !!next?.date && calcDaysLeft(next.date) === 0;

    const prompt = (title: string, body: string, href: string, cta: string) => (
        <div className="flex items-end gap-3 mt-1.5">
            <div className="flex-1 min-w-0">
                <div className="font-heading italic font-semibold" style={{ fontSize: 22, lineHeight: 1.1 }}>{title}</div>
                <div style={{ fontSize: 12.5, color: "rgba(235,221,180,0.85)", marginTop: 3, lineHeight: 1.35 }}>{body}</div>
            </div>
            <Link href={href} className="jk-btn jk-btn-gold jk-btn-sm" style={{ flexShrink: 0 }}>{cta}</Link>
        </div>
    );

    return (
        <div className="jk-hero">
            <SongketStrip height={8} color="#D8BF85" accent="#9A7B2A" />
            <div style={{ padding: "10px 14px 12px" }}>
                <div style={{ fontSize: 12.5, color: "rgba(235,221,180,0.85)" }}>
                    {greet}, <span style={{ fontWeight: 600, color: JK.cream }}>{name}</span>
                </div>

                {isLoading ? (
                    <div style={{ height: 66 }} />
                ) : !next && solo ? (
                    prompt(t("home.v2.invite.title"), t("home.v2.invite.body", { code: inviteCode ?? "------" }), "/dashboard/settings", t("home.v2.invite.cta"))
                ) : !next ? (
                    prompt(t("home.v2.noEventTitle"), t("home.v2.noEventBody"), "/dashboard/countdown", t("home.v2.noEventCta"))
                ) : isToday ? (
                    <div className="mt-1">
                        <div className="font-heading italic font-semibold" style={{ fontSize: 34, lineHeight: 1 }}>{t("home.v2.today")}</div>
                        <div style={{ fontSize: 12.5, color: "rgba(235,221,180,0.85)", marginTop: 4 }}>{next.name} · {t("home.v2.todayBody")}</div>
                    </div>
                ) : (
                    <Link href="/dashboard/countdown" className="flex items-end gap-3 no-underline" style={{ color: "inherit", marginTop: 2 }}>
                        <span className="font-heading font-semibold" style={{ fontSize: 56, lineHeight: 0.92, fontVariantNumeric: "tabular-nums" }}>{days}</span>
                        <div className="flex-1 min-w-0" style={{ paddingBottom: 3 }}>
                            <div style={{ fontSize: 12, color: "rgba(235,221,180,0.85)" }}>{t("home.v2.daysTo", { event: "" }).trim()}</div>
                            <div className="font-heading italic font-semibold truncate" style={{ fontSize: 19, lineHeight: 1.15 }}>{next.name}</div>
                        </div>
                        <div className="text-right" style={{ paddingBottom: 4, fontSize: 11, color: "rgba(235,221,180,0.8)", fontVariantNumeric: "tabular-nums", lineHeight: 1.4 }}>
                            <div>{formatDate(next.date!, lang)}</div>
                            <div>{hours}{t("home.time.hours").charAt(0).toLowerCase()} {mins}{t("home.time.minutes").charAt(0).toLowerCase()}</div>
                        </div>
                    </Link>
                )}
            </div>
        </div>
    );
}

// ── Progress: one panel, three columns, each a link ────────────

function Progress({ t }: { t: T }) {
    const { data: guests = [] } = useGuests();
    const { data: funds = [] } = useBudgetFunds();
    const { data: expenses = [] } = useBudgetExpenses();
    const { data: tasks = [] } = useChecklistTasks();

    const totalFunds = funds.reduce((s, f) => s + f.amount, 0);
    const spent = expenses.reduce((s, e) => s + e.amount, 0);
    const done = tasks.filter((x) => x.status === "settle").length;
    const confirmed = guests.filter((g) => g.rsvp_status === "hadir").reduce((s, g) => s + (g.pax ?? 1), 0);
    const totalPax = guests.reduce((s, g) => s + (g.pax ?? 1), 0);
    const pct = (a: number, b: number) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0);
    const over = spent > totalFunds && totalFunds > 0;

    const tiles = [
        { label: t("home.v2.tile.budget"), value: fmtMyr(spent), sub: `/ ${fmtMyr(totalFunds)}`, pct: pct(spent, totalFunds), tone: over ? "#B42318" : JK.goldDeep, href: "/dashboard/budget" },
        { label: t("home.v2.tile.tasks"), value: `${done}`, sub: `/ ${tasks.length}`, pct: pct(done, tasks.length), tone: JK.emerald, href: "/dashboard/checklist" },
        { label: t("home.v2.tile.guests"), value: `${confirmed}`, sub: `/ ${totalPax}`, pct: pct(confirmed, totalPax), tone: JK.rose, href: "/dashboard/guests" },
    ];

    return (
        <Panel className="mt-3">
            <div className="jk-stats">
                {tiles.map((tile) => (
                    <Link key={tile.href} href={tile.href} className="no-underline block hover:bg-[rgba(15,76,58,0.035)] transition-colors">
                        <div className="flex items-baseline justify-between gap-1">
                            <span className="jk-stat-label">{tile.label}</span>
                            <span style={{ fontSize: 10.5, fontWeight: 700, color: tile.tone, fontVariantNumeric: "tabular-nums" }}>{tile.pct}%</span>
                        </div>
                        <div className="jk-stat-value" style={{ fontSize: 15 }}>
                            {tile.value} <span style={{ fontSize: 11, fontWeight: 500, color: JK.ink500 }}>{tile.sub}</span>
                        </div>
                        <Meter pct={tile.pct} color={tile.tone} className="mt-1.5" />
                    </Link>
                ))}
            </div>
        </Panel>
    );
}

// ── Shortcuts to screens without a bottom-nav tab ──────────────

function Shortcuts({ t }: { t: T }) {
    const items = [
        { href: "/dashboard/ekad", label: t("nav.ekad"), icon: <Ico.heart size={18} /> },
        { href: "/dashboard/countdown", label: t("nav.events"), icon: <Ico.clock size={18} /> },
        { href: "/dashboard/suppliers", label: t("nav.vendors"), icon: <Ico.store size={18} /> },
        { href: "/dashboard/notes", label: t("nav.notes"), icon: <Ico.note size={18} /> },
        { href: "/dashboard/activity", label: t("nav.activity"), icon: <Ico.pulse size={18} /> },
    ];
    return (
        <nav aria-label="Pintasan" className="grid grid-cols-5 gap-2 mt-3">
            {items.map((i) => (
                <Link
                    key={i.href}
                    href={i.href}
                    className="jk-panel flex flex-col items-center justify-center gap-1 no-underline transition-colors hover:bg-[#F5EBD9]"
                    style={{ height: 58, color: JK.emerald }}
                >
                    {i.icon}
                    <span className="truncate max-w-full px-1" style={{ fontSize: 11, fontWeight: 600, color: "#3E3625" }}>{i.label}</span>
                </Link>
            ))}
        </nav>
    );
}

// ── Next step: smart suggestions based on what's missing ───────

type Step = { key: string; title: string; body: string; href: string; icon: keyof typeof Ico; tone: string };

function useNextSteps(t: T): Step[] {
    const { events, next } = useNextEvent();
    const { data: tasks = [], isLoading: tl } = useChecklistTasks();
    const { data: funds = [], isLoading: fl } = useBudgetFunds();
    const { data: guests = [], isLoading: gl } = useGuests();
    const { members, isLoading: wl } = useWedding();

    if (tl || fl || gl || wl) return [];

    const steps: Step[] = [];
    const solo = members.length <= 1;
    const hasDate = events.some((e) => e.date);
    if (solo && next) steps.push({ key: "partner", title: t("home.v2.step.partner.title"), body: t("home.v2.step.partner.body"), href: "/dashboard/settings", icon: "heart", tone: JK.rose });
    if (!solo && !hasDate) steps.push({ key: "event", title: t("home.v2.step.event.title"), body: t("home.v2.step.event.body"), href: "/dashboard/countdown", icon: "calendar", tone: JK.emerald });
    if (tasks.length === 0) steps.push({ key: "checklist", title: t("home.v2.step.checklist.title"), body: t("home.v2.step.checklist.body"), href: "/dashboard/checklist", icon: "check", tone: JK.emerald });
    if (funds.length === 0) steps.push({ key: "fund", title: t("home.v2.step.fund.title"), body: t("home.v2.step.fund.body"), href: "/dashboard/budget", icon: "wallet", tone: JK.goldDeep });
    if (guests.length === 0) steps.push({ key: "guests", title: t("home.v2.step.guests.title"), body: t("home.v2.step.guests.body"), href: "/dashboard/guests", icon: "users", tone: JK.rose });

    const pending = guests.filter((g) => g.rsvp_status === "pending").length;
    if (pending > 0) steps.push({ key: "rsvp", title: t("home.v2.step.rsvp.title", { count: pending }), body: t("home.v2.step.rsvp.body"), href: "/dashboard/guests", icon: "users", tone: JK.rose });

    const nextTask = rankTasks(tasks)[0];
    if (nextTask) steps.push({ key: "task", title: t("home.v2.step.task.title", { title: nextTask.title }), body: t("home.v2.step.task.body"), href: "/dashboard/checklist", icon: "check", tone: JK.emerald });

    if (steps.length === 0) steps.push({ key: "done", title: t("home.v2.step.done.title"), body: t("home.v2.step.done.body"), href: "/dashboard/checklist", icon: "heart", tone: JK.goldDeep });
    return steps.slice(0, 2);
}

function NextSteps({ t }: { t: T }) {
    const steps = useNextSteps(t);
    if (steps.length === 0) return null;
    return (
        <Section title={t("home.v2.nextStep")}>
            <Panel>
                {steps.map((s) => {
                    const I = Ico[s.icon];
                    return (
                        <Link key={s.key} href={s.href} className="jk-row">
                            <span className="jk-glyph" style={{ background: `${s.tone}14`, color: s.tone }}><I size={17} /></span>
                            <div className="flex-1 min-w-0">
                                <div className="jk-row-title" style={{ fontWeight: 600 }}>{s.title}</div>
                                <div className="jk-row-sub">{s.body}</div>
                            </div>
                            <Ico.chevron color={JK.ink300} />
                        </Link>
                    );
                })}
            </Panel>
        </Section>
    );
}

// ── Next tasks ─────────────────────────────────────────────────

const STATUS_DOT: Record<string, string> = { not_yet: "#E8B931", in_progress: "#1F8FB5", settle: "#3FA86A", kiv: "#E27A3F" };

function NextTasks({ t }: { t: T }) {
    const { data: tasks = [] } = useChecklistTasks();
    const upcoming = rankTasks(tasks).slice(0, 3);

    return (
        <Section title={t("home.v2.tasks")} href="/dashboard/checklist" action={t("home.v2.openAll")}>
            <Panel>
                {upcoming.length === 0 ? (
                    <div className="px-3 py-3 text-center" style={{ fontSize: 12.5, color: JK.ink500 }}>
                        {tasks.length ? t("home.v2.tasksDone") : t("home.v2.tasksEmpty")}
                    </div>
                ) : (
                    upcoming.map((task) => (
                        <Link key={task.id} href="/dashboard/checklist" className="jk-row" style={{ minHeight: 44 }}>
                            <span className="jk-dot" style={{ background: STATUS_DOT[task.status] ?? "#E8B931" }} />
                            <div className="flex-1 min-w-0">
                                <div className="jk-row-title">{task.title}</div>
                                <div className="jk-row-sub">{t(`home.v2.status.${task.status}`)} · {task.phase}</div>
                            </div>
                            {task.is_important && (
                                <span className="jk-tag" style={{ color: JK.rose, background: JK.roseSoft }}>{t("home.v2.important")}</span>
                            )}
                        </Link>
                    ))
                )}
            </Panel>
        </Section>
    );
}

// ── Upcoming events strip ──────────────────────────────────────

const EVENT_TONE: Record<string, string> = { Nikah: "#0F4C3A", Tunang: "#7A1F1F", Resepsi: "#9A7B2A" };

function UpcomingEvents({ t, lang }: { t: T; lang: "ms" | "en" }) {
    const { events } = useNextEvent();
    const sorted = useMemo(
        () => [...events].sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999")),
        [events],
    );
    if (sorted.length === 0) return null;

    return (
        <Section title={t("home.v2.upcoming")} href="/dashboard/countdown" action={t("home.v2.seeAll")}>
            <div className="jk-chips" style={{ gap: 8, scrollSnapType: "x mandatory" }}>
                {sorted.map((e) => {
                    const left = e.date ? calcDaysLeft(e.date) : null;
                    const tone = EVENT_TONE[e.type ?? ""] ?? "#3E3625";
                    return (
                        <Link
                            key={e.id}
                            href="/dashboard/countdown"
                            className="jk-panel flex items-center gap-2.5 no-underline"
                            style={{ flex: "0 0 auto", minWidth: 168, padding: "8px 12px 8px 8px", scrollSnapAlign: "start" }}
                        >
                            <span
                                className="flex flex-col items-center justify-center rounded-lg"
                                style={{ width: 42, height: 42, background: tone, color: JK.cream, flexShrink: 0 }}
                            >
                                {left === null ? (
                                    <span style={{ fontSize: 16, fontWeight: 700 }}>–</span>
                                ) : left < 0 ? (
                                    <Ico.tick size={16} color={JK.cream} />
                                ) : (
                                    <>
                                        <span style={{ fontSize: 15, fontWeight: 700, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{left}</span>
                                        <span style={{ fontSize: 8.5, letterSpacing: 0.4, textTransform: "uppercase", opacity: 0.8, marginTop: 1 }}>{t("home.daysLeft").split(" ")[0]}</span>
                                    </>
                                )}
                            </span>
                            <span className="min-w-0">
                                <span className="block truncate font-heading italic font-semibold" style={{ fontSize: 16, color: JK.ink, lineHeight: 1.15 }}>{e.name}</span>
                                <span className="block truncate" style={{ fontSize: 11, color: JK.ink500 }}>
                                    {left !== null && left < 0 ? t("home.v2.done") : e.date ? formatDate(e.date, lang) : t("home.dateNotSet")}
                                </span>
                            </span>
                        </Link>
                    );
                })}
            </div>
        </Section>
    );
}

// ── Partner row ────────────────────────────────────────────────

function PartnerRow({ t }: { t: T }) {
    const { user } = useUser();
    const { members, inviteCode, isLoading } = useWedding();
    const { next, isLoading: el } = useNextEvent();
    if (isLoading || el) return null;
    const together = members.length > 1;
    if (!together && !next) return null; // the hero is already the invite
    const others = members.filter((m) => m.user_id !== user?.id);

    return (
        <Panel className="mt-3">
            <Link href="/dashboard/settings" className="jk-row">
                <span className="flex flex-shrink-0">
                    {(together ? members.slice(0, 3) : members.slice(0, 1)).map((m, i) => (
                        <span
                            key={m.user_id}
                            className="flex items-center justify-center overflow-hidden rounded-full font-heading font-semibold"
                            style={{ width: 30, height: 30, marginLeft: i ? -9 : 0, border: `2px solid #FFFDF8`, background: JK.emerald, color: JK.cream, fontSize: 13 }}
                        >
                            {m.avatar_url
                                // eslint-disable-next-line @next/next/no-img-element
                                ? <img src={m.avatar_url} alt="" className="h-full w-full object-cover" />
                                : (m.full_name ?? "?")[0]?.toUpperCase()}
                        </span>
                    ))}
                </span>
                <div className="flex-1 min-w-0">
                    <div className="jk-row-title" style={{ fontWeight: 600 }}>
                        {together ? t("home.v2.partner.together") : t("home.v2.partner.inviteTitle")}
                    </div>
                    <div className="jk-row-sub">
                        {together
                            ? `${others.map((m) => m.full_name ?? "?").join(", ")} · ${t("home.v2.partner.togetherBody")}`
                            : t("home.v2.partner.inviteBody", { code: inviteCode ?? "------" })}
                    </div>
                </div>
                {together ? <Ico.chevron color={JK.ink300} /> : <span className="jk-btn jk-btn-ghost jk-btn-sm">{t("home.v2.partner.invite")}</span>}
            </Link>
        </Panel>
    );
}

// ── Page ───────────────────────────────────────────────────────

export default function DashboardPage() {
    const { t, lang } = useLanguage();
    const tt = t as T;
    return (
        <Page>
            <Hero t={tt} lang={lang} />
            <Progress t={tt} />
            <Shortcuts t={tt} />
            <NextSteps t={tt} />
            <NextTasks t={tt} />
            <UpcomingEvents t={tt} lang={lang} />
            <PartnerRow t={tt} />
        </Page>
    );
}
