"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useUser } from "@/components/providers/user-provider";
import { useWedding } from "@/components/providers/wedding-provider";
import { useGuests } from "@/lib/supabase/queries/guests";
import { useBudgetExpenses, useBudgetFunds } from "@/lib/supabase/queries/budget";
import { useChecklistTasks, type ChecklistTask } from "@/lib/supabase/queries/checklist";
import { useEvents, calcDaysLeft, formatDate } from "@/lib/supabase/queries/events";
import { useCoupleNames } from "@/lib/supabase/queries/rsvp";
import { useLanguage } from "@/lib/i18n/language-context";
import { SongketStrip } from "@/components/ui/songket-strip";
import { Section, Panel, Meter, Ico, JK, fmtMyr } from "@/components/ui/jk";
import { BlogStrip } from "@/components/features/blog";

type T = (key: string, vars?: Record<string, string | number>) => string;
type Lang = "ms" | "en";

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

const HARI = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
const HARI_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayName = (iso: string, lang: Lang) => (lang === "en" ? HARI_EN : HARI)[new Date(iso + "T00:00:00").getDay()];

function useCouple(t: T) {
    const { user } = useUser();
    const couple = useCoupleNames();
    const first = (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] ?? user?.email?.split("@")[0] ?? t("home.v2.defaultName");
    return { couple, first, initials: couple ? `${couple.bride[0]}${couple.groom[0]}`.toUpperCase() : first.charAt(0).toUpperCase() };
}

// ── Greeting strip ──────────────────────────────────────────────

function Greeting({ t }: { t: T }) {
    const { user } = useUser();
    const { couple, first } = useCouple(t);
    const hour = new Date().getHours();
    const greet = t(hour < 12 ? "home.v2.greet.morning" : hour < 18 ? "home.v2.greet.afternoon" : "home.v2.greet.evening");
    const avatarUrl = user?.user_metadata?.avatar_url as string | undefined;

    return (
        <div className="flex items-center justify-between" style={{ padding: "14px 4px 6px" }}>
            <div className="min-w-0">
                <div style={{ fontSize: 13, color: "#7A6168", letterSpacing: 0.2 }}>{greet},</div>
                <div className="font-heading truncate" style={{ fontSize: 22, fontWeight: 600, color: "#9C4D63", fontStyle: "italic", lineHeight: 1.1, marginTop: 2 }}>
                    {couple ? `${couple.bride} & ${couple.groom}` : first}
                </div>
            </div>
            <Link
                href="/dashboard/settings"
                aria-label={t("nav.settings")}
                className="tap flex items-center justify-center overflow-hidden"
                style={{ width: 42, height: 42, borderRadius: 12, border: "1px solid rgba(156,77,99,0.15)", background: "#fff", flexShrink: 0 }}
            >
                {avatarUrl
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                    : <Ico.gear size={20} color="#9C4D63" />}
            </Link>
        </div>
    );
}

// ── Countdown hero ──────────────────────────────────────────────

function CountdownHero({ t, lang }: { t: T; lang: Lang }) {
    const { next, isLoading: el } = useNextEvent();
    const { members, inviteCode, isLoading: wl } = useWedding();
    const { couple, first } = useCouple(t);
    const now = useNow(1000);
    const isLoading = el || wl;
    const solo = members.length <= 1;

    const target = next?.date ? new Date(next.date + "T00:00:00").getTime() : 0;
    const diff = Math.max(0, target - now);
    const cd = { d: Math.floor(diff / 86_400_000), h: Math.floor((diff % 86_400_000) / 3_600_000), m: Math.floor((diff % 3_600_000) / 60_000), s: Math.floor((diff % 60_000) / 1000) };
    const isToday = !!next?.date && calcDaysLeft(next.date) === 0;
    const units: [string, number][] = lang === "en"
        ? [["Days", cd.d], ["Hrs", cd.h], ["Min", cd.m], ["Sec", cd.s]]
        : [["Hari", cd.d], ["Jam", cd.h], ["Min", cd.m], ["Saat", cd.s]];

    const prompt = (title: string, body: string, href: string, cta: string) => (
        <div className="flex items-end gap-3" style={{ marginTop: 10 }}>
            <div className="flex-1 min-w-0">
                <div className="font-heading" style={{ fontSize: 20, fontWeight: 600, fontStyle: "italic", lineHeight: 1.15 }}>{title}</div>
                <div style={{ fontSize: 12.5, color: "rgba(250,228,233,0.85)", marginTop: 4, lineHeight: 1.4 }}>{body}</div>
            </div>
            <Link href={href} className="jk-btn jk-btn-gold jk-btn-sm" style={{ flexShrink: 0 }}>{cta}</Link>
        </div>
    );

    return (
        <div className="jk-hero" style={{ minHeight: 168, marginTop: 8 }}>
            <SongketStrip height={14} color="#C3D3BE" accent="#6F8A6C" />
            <div style={{ padding: "12px 16px 14px" }}>
                <div className="flex items-center justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                        <div className="font-heading truncate" style={{ fontSize: 22, fontWeight: 600, fontStyle: "italic", letterSpacing: 0.3, lineHeight: 1.1, color: "#FDF5F2" }}>
                            {couple ? <>{couple.bride} <span style={{ color: "#9DB59A", fontWeight: 400 }}>&amp;</span> {couple.groom}</> : first}
                        </div>
                        <div style={{ fontSize: 10, letterSpacing: 1.5, textTransform: "uppercase", color: "rgba(250,228,233,0.85)", marginTop: 4, fontWeight: 500 }}>
                            {next?.date ? `${formatDate(next.date, lang)} · ${next.name}` : "the.syinfinity"}
                        </div>
                    </div>
                    <Link
                        href="/dashboard/countdown"
                        aria-label={t("nav.events")}
                        className="tap flex items-center justify-center rounded-full"
                        style={{ width: 32, height: 32, background: "rgba(157,181,154,0.95)", boxShadow: "0 2px 6px rgba(0,0,0,0.3)", flexShrink: 0 }}
                    >
                        <Ico.calendar size={15} color="#9C4D63" />
                    </Link>
                </div>

                {isLoading ? (
                    <div style={{ height: 60 }} />
                ) : !next && solo ? (
                    prompt(t("home.v2.invite.title"), t("home.v2.invite.body", { code: inviteCode ?? "------" }), "/dashboard/settings", t("home.v2.invite.cta"))
                ) : !next ? (
                    prompt(t("home.v2.noEventTitle"), t("home.v2.noEventBody"), "/dashboard/countdown", t("home.v2.noEventCta"))
                ) : isToday ? (
                    <div style={{ marginTop: 14 }}>
                        <div className="font-heading" style={{ fontSize: 30, fontWeight: 600, fontStyle: "italic", lineHeight: 1 }}>{t("home.v2.today")}</div>
                        <div style={{ fontSize: 12.5, color: "rgba(250,228,233,0.85)", marginTop: 6 }}>{t("home.v2.todayBody")}</div>
                    </div>
                ) : (
                    <div className="grid grid-cols-4" style={{ gap: 6, marginTop: 14 }}>
                        {units.map(([label, val]) => (
                            <div
                                key={label}
                                style={{ background: "rgba(157,181,154,0.08)", border: "0.5px solid rgba(157,181,154,0.4)", borderRadius: 10, padding: "7px 4px 6px", textAlign: "center" }}
                            >
                                <div className="font-heading" style={{ fontSize: 22, fontWeight: 600, lineHeight: 1, color: "#FDF5F2", fontVariantNumeric: "tabular-nums" }}>
                                    {String(val).padStart(2, "0")}
                                </div>
                                <div style={{ fontSize: 9, letterSpacing: 1.2, textTransform: "uppercase", color: "rgba(250,228,233,0.7)", marginTop: 3, fontWeight: 500 }}>{label}</div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

// ── Quick-stat tiles ────────────────────────────────────────────

function QuickStats({ t }: { t: T }) {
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
        { label: t("home.v2.tile.budget"), sub: `${fmtMyr(spent)} / ${fmtMyr(totalFunds)}`, pct: pct(spent, totalFunds), tone: over ? "#B42318" : "#6F8A6C", href: "/dashboard/budget", icon: Ico.wallet },
        { label: t("home.v2.tile.tasks"), sub: `${done} / ${tasks.length}`, pct: pct(done, tasks.length), tone: "#9C4D63", href: "/dashboard/checklist", icon: Ico.check },
        { label: t("home.v2.tile.guests"), sub: `${confirmed} / ${totalPax} pax`, pct: pct(confirmed, totalPax), tone: "#A8566C", href: "/dashboard/guests", icon: Ico.users },
    ];

    return (
        <div className="grid grid-cols-3" style={{ gap: 10, paddingTop: 16 }}>
            {tiles.map((tile) => {
                const I = tile.icon;
                return (
                    <Link key={tile.href} href={tile.href} className="jk-tile tap">
                        <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
                            <I size={18} color={tile.tone} />
                            <span className="font-heading" style={{ fontWeight: 600, fontSize: 18, color: tile.tone, fontVariantNumeric: "tabular-nums" }}>{tile.pct}%</span>
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: "#9C4D63", letterSpacing: 0.1 }}>{tile.label}</div>
                        <div className="truncate" style={{ fontSize: 10.5, color: "#7A6168", marginTop: 1, lineHeight: 1.3, fontVariantNumeric: "tabular-nums" }}>{tile.sub}</div>
                        <Meter pct={tile.pct} color={tile.tone} className="mt-2" />
                    </Link>
                );
            })}
        </div>
    );
}

// ── Upcoming event cards ────────────────────────────────────────

const EVENT_BG: Record<string, string> = {
    Tunang: "linear-gradient(165deg, #A8566C 0%, #8A4258 100%)",
    Nikah: "linear-gradient(165deg, #9C4D63 0%, #6E3349 100%)",
    Resepsi: "linear-gradient(165deg, #88A385 0%, #5F7A5C 100%)",
    Bertandang: "linear-gradient(165deg, #B4687D 0%, #86405A 100%)",
};

function EventCard({ e, t, lang, wide }: { e: EventLike; t: T; lang: Lang; wide?: boolean }) {
    const left = e.date ? calcDaysLeft(e.date) : null;
    return (
        <Link
            href="/dashboard/countdown"
            className="tap no-underline"
            style={{
                flex: wide ? undefined : "0 0 230px", scrollSnapAlign: "start", borderRadius: 18, overflow: "hidden", position: "relative",
                background: EVENT_BG[e.type ?? ""] ?? "linear-gradient(165deg, #4A3539 0%, #2E1F24 100%)",
                color: "#FDF5F2", minHeight: 150, boxShadow: "0 8px 22px rgba(0,0,0,0.18)", display: "block",
            }}
        >
            <SongketStrip height={14} color="#C3D3BE" accent="#6F8A6C" />
            <div style={{ padding: "12px 14px 14px" }}>
                <div style={{ fontSize: 10.5, letterSpacing: 1.5, textTransform: "uppercase", color: "rgba(250,228,233,0.7)" }}>
                    {e.date ? `${dayName(e.date, lang)} · ${formatDate(e.date, lang)}` : t("home.dateNotSet")}
                </div>
                <div className="font-heading truncate" style={{ fontSize: 24, fontWeight: 600, fontStyle: "italic", marginTop: 4, lineHeight: 1.1 }}>{e.name}</div>
                {e.type && <div style={{ fontSize: 12, color: "rgba(250,228,233,0.85)", marginTop: 6 }}>{e.type}</div>}
                <div style={{ marginTop: 12, paddingTop: 10, borderTop: "0.5px solid rgba(195,211,190,0.3)", display: "flex", alignItems: "baseline", gap: 6 }}>
                    {left === null ? (
                        <span style={{ fontSize: 12, color: "rgba(250,228,233,0.65)" }}>–</span>
                    ) : left < 0 ? (
                        <span style={{ fontSize: 12, color: "#9DB59A", fontWeight: 500, letterSpacing: 0.5, textTransform: "uppercase" }}>{t("home.v2.done")} ✓</span>
                    ) : (
                        <>
                            <span className="font-heading" style={{ fontSize: 22, fontWeight: 600, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{left}</span>
                            <span style={{ fontSize: 11, color: "rgba(250,228,233,0.65)", letterSpacing: 0.5 }}>{lang === "en" ? "days to go" : "hari lagi"}</span>
                        </>
                    )}
                </div>
            </div>
        </Link>
    );
}

function UpcomingEvents({ t, lang }: { t: T; lang: Lang }) {
    const { events } = useNextEvent();
    const sorted = useMemo(() => [...events].sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999")), [events]);
    if (sorted.length === 0) return null;

    return (
        <Section title={t("home.v2.upcoming")} href="/dashboard/countdown" action={t("home.v2.seeAll")}>
            <div className="ks-scroll flex lg:hidden" style={{ gap: 12, overflowX: "auto", margin: "0 -16px", padding: "0 16px 4px", scrollSnapType: "x mandatory" }}>
                {sorted.map((e) => <EventCard key={e.id} e={e} t={t} lang={lang} />)}
            </div>
            <div className="hidden lg:grid grid-cols-2" style={{ gap: 12 }}>
                {sorted.map((e) => <EventCard key={e.id} e={e} t={t} lang={lang} wide />)}
            </div>
        </Section>
    );
}

// ── Strip cards (E-Kad, partner) ────────────────────────────────

function StripCard({ href, badge, kicker, kickerColor, body, cta }: {
    href: string; badge: React.ReactNode; kicker: string; kickerColor: string; body: string; cta: string;
}) {
    return (
        <div style={{ paddingTop: 20 }}>
            <Link
                href={href}
                className="tap no-underline flex items-center"
                style={{
                    position: "relative", borderRadius: 18, overflow: "hidden", gap: 14, padding: "14px 16px",
                    background: "linear-gradient(135deg, #FDF5F2 0%, #F8E9E4 100%)", border: "1px solid rgba(157,181,154,0.4)",
                }}
            >
                <span style={{ position: "absolute", right: -10, top: -10, opacity: 0.12 }}><Ico.heart size={70} color="#6F8A6C" sw={1} /></span>
                <span
                    className="flex items-center justify-center font-heading"
                    style={{ width: 42, height: 42, borderRadius: 12, background: "linear-gradient(135deg, #B4687D, #9C4D63)", color: "#FDF5F2", fontWeight: 600, fontSize: 17, flexShrink: 0 }}
                >
                    {badge}
                </span>
                <span className="flex-1 min-w-0">
                    <span className="block" style={{ fontSize: 12, fontWeight: 600, color: kickerColor, letterSpacing: 0.5, textTransform: "uppercase" }}>{kicker}</span>
                    <span className="block" style={{ fontSize: 13, color: "#7A6168", marginTop: 2, lineHeight: 1.35 }}>{body}</span>
                </span>
                <span style={{ position: "relative", flexShrink: 0, padding: "8px 14px", borderRadius: 10, border: "1px solid rgba(156,77,99,0.2)", background: "#fff", color: "#9C4D63", fontSize: 12, fontWeight: 600 }}>
                    {cta}
                </span>
            </Link>
        </div>
    );
}

function InviteStrip({ t, lang }: { t: T; lang: Lang }) {
    return (
        <StripCard
            href="/dashboard/ekad"
            badge={<Ico.heart size={20} />}
            kicker={t("nav.ekad")}
            kickerColor="#9C4D63"
            body={lang === "en" ? "Design your invitation & share the RSVP link" : "Reka kad jemputan & kongsi pautan RSVP"}
            cta={lang === "en" ? "Open" : "Buka"}
        />
    );
}

function PartnerStrip({ t, lang }: { t: T; lang: Lang }) {
    const { members, inviteCode, isLoading } = useWedding();
    const { couple, initials } = useCouple(t);
    if (isLoading) return null;
    const together = members.length > 1;
    return (
        <StripCard
            href="/dashboard/settings"
            badge={initials}
            kicker={together ? t("home.v2.partner.together") : t("home.v2.partner.inviteTitle")}
            kickerColor={together ? "#9C4D63" : "#6F8A6C"}
            body={together
                ? `${couple ? `${couple.bride} & ${couple.groom} · ` : ""}${t("home.v2.partner.togetherBody")}`
                : t("home.v2.partner.inviteBody", { code: inviteCode ?? "------" })}
            cta={together ? (lang === "en" ? "View" : "Lihat") : t("home.v2.partner.invite")}
        />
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

    return steps.slice(0, 2);
}

function NextSteps({ t }: { t: T }) {
    const steps = useNextSteps(t);
    if (steps.length === 0) return null;
    return (
        <Section title={t("home.v2.nextStep")}>
            <Panel ornate>
                {steps.map((s) => {
                    const I = Ico[s.icon];
                    return (
                        <Link key={s.key} href={s.href} className="jk-row">
                            <span className="jk-glyph" style={{ background: `${s.tone}14`, color: s.tone }}><I size={17} /></span>
                            <div className="flex-1 min-w-0">
                                <div className="jk-row-title">{s.title}</div>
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

// ── Up next tasks ───────────────────────────────────────────────

function UpNextTasks({ t }: { t: T }) {
    const { data: tasks = [] } = useChecklistTasks();
    const upcoming = rankTasks(tasks).slice(0, 3);

    return (
        <Section title={t("nav.checklist")} href="/dashboard/checklist" action={t("home.v2.openAll")}>
            <Panel ornate style={{ padding: "8px 4px" }}>
                {upcoming.length === 0 ? (
                    <div style={{ padding: 14, textAlign: "center", color: "#7A6168", fontSize: 13 }}>
                        {tasks.length ? t("home.v2.tasksDone") : t("home.v2.tasksEmpty")}
                    </div>
                ) : (
                    upcoming.map((task, i) => (
                        <Link
                            key={task.id}
                            href="/dashboard/checklist"
                            className="tap no-underline flex items-center"
                            style={{ gap: 12, padding: "10px 12px", borderBottom: i < upcoming.length - 1 ? "0.5px solid rgba(156,77,99,0.08)" : "none" }}
                        >
                            <span style={{ width: 22, height: 22, borderRadius: 7, border: "1.5px solid #9DB59A", background: "#FDF5F2", flexShrink: 0 }} />
                            <div className="flex-1 min-w-0">
                                <div className="truncate" style={{ fontSize: 14, fontWeight: 500, color: "#2E1F24" }}>{task.title}</div>
                                <div className="truncate" style={{ fontSize: 11, color: "#7A6168", marginTop: 1 }}>{task.phase}</div>
                            </div>
                            <span
                                className="jk-tag"
                                style={task.is_important
                                    ? { background: "rgba(168,86,108,0.1)", color: "#A8566C", borderColor: "rgba(168,86,108,0.25)" }
                                    : { background: "rgba(157,181,154,0.18)", color: "#6F8A6C", borderColor: "rgba(157,181,154,0.5)" }}
                            >
                                {task.is_important ? t("home.v2.important") : t(`home.v2.status.${task.status}`)}
                            </span>
                        </Link>
                    ))
                )}
            </Panel>
        </Section>
    );
}

// ── Page ───────────────────────────────────────────────────────

export default function DashboardPage() {
    const { t, lang } = useLanguage();
    const tt = t as T;
    return (
        <div className="mx-auto px-4 pb-6 lg:px-6 lg:pt-4" style={{ maxWidth: 1120 }}>
            <div className="lg:grid lg:items-start" style={{ gridTemplateColumns: "minmax(0,1.15fr) minmax(0,.85fr)", columnGap: 24 }}>
                <div>
                    <Greeting t={tt} />
                    <CountdownHero t={tt} lang={lang} />
                    <QuickStats t={tt} />
                    <UpcomingEvents t={tt} lang={lang} />
                </div>
                <div className="lg:pt-[50px]">
                    <InviteStrip t={tt} lang={lang} />
                    <NextSteps t={tt} />
                    <UpNextTasks t={tt} />
                    <PartnerStrip t={tt} lang={lang} />
                    <ServisPromo en={lang === "en"} />
                    <BlogStrip en={lang === "en"} />
                </div>
            </div>
        </div>
    );
}

/* Artifact ServisPromo — dashboard card for the.syinfinity's emcee service. */
function ServisPromo({ en }: { en: boolean }) {
    return (
        <div style={{ paddingTop: 20 }}>
            <Link href="/dashboard/servis" className="tap no-underline" style={{ cursor: "pointer", borderRadius: 18, overflow: "hidden", position: "relative", background: "linear-gradient(120deg, #A8566C 0%, #BE6A80 55%, #CF8396 100%)", color: "#FDF5F2", padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, boxShadow: "0 10px 24px rgba(181,96,122,0.25)" }}>
                <div style={{ width: 42, height: 42, borderRadius: 12, background: "rgba(255,255,255,0.14)", border: "0.5px solid rgba(195,211,190,0.5)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#FDF5F2" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" /></svg>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 11, letterSpacing: 1.2, textTransform: "uppercase", color: "rgba(253,245,242,0.85)", fontWeight: 600 }}>Emcee the.syinfinity</div>
                    <div className="font-heading" style={{ fontSize: 17, fontWeight: 600, fontStyle: "italic", marginTop: 2 }}>{en ? "Wedding emcee from RM800" : "Emcee majlis dari RM800"}</div>
                </div>
                <Ico.chevron size={18} color="#FDF5F2" />
            </Link>
        </div>
    );
}