"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { SongketStrip } from "@/components/ui/songket-strip";
import { LogoMark, Wordmark } from "@/components/ui/logo-mark";

/* Five navigation groups; each group's pages show as pill tabs at the top
   of the page (GroupTabs). Mirrors the rose & sage design kit 1:1. */

type Sub = { href: string; ms: string; en: string };
type Group = { key: string; ms: string; en: string; icon: ReactNode; subs: Sub[] };

const I = {
  home: <path d="M3 11l9-7 9 7v9a2 2 0 0 1-2 2h-4v-7h-6v7H5a2 2 0 0 1-2-2v-9z" />,
  check: <><rect x="3" y="4" width="18" height="18" rx="3" /><path d="M8 12l3 3 5-6" /></>,
  wallet: <><path d="M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2" /><path d="M3 7v10a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-3" /><path d="M21 9h-5a3 3 0 0 0 0 6h5V9z" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><circle cx="17" cy="9" r="2.8" /><path d="M15 14.5c2.5.4 5 2 5 4.5" /></>,
  dots: <><circle cx="5" cy="12" r="1.3" /><circle cx="12" cy="12" r="1.3" /><circle cx="19" cy="12" r="1.3" /></>,
};

export const NAV_GROUPS: Group[] = [
  { key: "home", ms: "Utama", en: "Home", icon: I.home, subs: [{ href: "/dashboard", ms: "Utama", en: "Home" }] },
  {
    key: "rancang", ms: "Rancang", en: "Plan", icon: I.check, subs: [
      { href: "/dashboard/checklist", ms: "Senarai Semak", en: "Checklist" },
      { href: "/dashboard/countdown", ms: "Majlis", en: "Events" },
      { href: "/dashboard/timetable", ms: "Atur Cara", en: "Schedule" },
    ],
  },
  {
    key: "duit", ms: "Duit", en: "Money", icon: I.wallet, subs: [
      { href: "/dashboard/budget", ms: "Bajet", en: "Budget" },
      { href: "/dashboard/suppliers", ms: "Vendor & Bayaran", en: "Vendors & Payments" },
      { href: "/dashboard/pakej", ms: "Banding Pakej", en: "Compare Packages" },
    ],
  },
  {
    key: "tetamu", ms: "Tetamu", en: "Guests", icon: I.users, subs: [
      { href: "/dashboard/guests", ms: "Senarai Tetamu", en: "Guest List" },
      { href: "/dashboard/ekad", ms: "Kad Jemputan", en: "Invitation" },
      { href: "/dashboard/hari-majlis", ms: "Tugas & Lagu", en: "Duties & Songs" },
    ],
  },
  {
    key: "lagi", ms: "Lagi", en: "More", icon: I.dots, subs: [
      { href: "/dashboard/servis", ms: "Emcee", en: "Emcee" },
      { href: "/dashboard/blog", ms: "Blog", en: "Blog" },
      { href: "/dashboard/settings", ms: "Pasangan", en: "Partner" },
    ],
  },];

/** Group order, used by PageTransition to pick a slide direction. */
export const NAV_HREFS: readonly string[] = NAV_GROUPS.map((g) => g.subs[0].href);

const subActive = (pathname: string, href: string) =>
  href === "/dashboard" ? pathname === "/dashboard" : pathname === href || pathname.startsWith(href + "/");

export function groupOf(pathname: string) {
  return NAV_GROUPS.find((g) => g.subs.some((s) => subActive(pathname, s.href))) ?? NAV_GROUPS[0];
}

/** Index of the group a path belongs to (for page transitions). */
export function groupIndex(pathname: string) {
  return NAV_GROUPS.indexOf(groupOf(pathname));
}

function NavIcon({ children, size = 20, color, sw }: { children: ReactNode; size?: number; color: string; sw: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const { lang } = useLanguage();
  const cur = groupOf(pathname).key;

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-50 lg:hidden"
      style={{
        paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 10px)",
        paddingTop: 6,
        background: "linear-gradient(180deg, rgba(253,245,242,0) 0%, rgba(253,245,242,0.88) 30%, rgba(253,245,242,0.96) 100%)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
      }}
    >
      <div style={{ height: 0.5, background: "linear-gradient(90deg, transparent, rgba(157,181,154,0.5), transparent)", marginBottom: 6 }} />
      <div className="mx-auto grid grid-cols-5" style={{ maxWidth: "32rem", padding: "0 8px" }}>
        {NAV_GROUPS.map((g) => {
          const active = cur === g.key;
          return (
            <Link
              key={g.key}
              href={g.subs[0].href}
              aria-current={active ? "page" : undefined}
              className="tap relative flex flex-col items-center no-underline"
              style={{ padding: "6px 2px", gap: 2, color: active ? "#9C4D63" : "#B39CA2" }}
            >
              {active && (
                <span style={{ position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", width: 22, height: 2, background: "#9DB59A", borderRadius: 2 }} />
              )}
              <NavIcon color={active ? "#9C4D63" : "#B39CA2"} sw={active ? 1.9 : 1.5}>{g.icon}</NavIcon>
              <span style={{ fontSize: 10, fontWeight: active ? 700 : 500, letterSpacing: 0.1 }}>{lang === "en" ? g.en : g.ms}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function SideNav({ coupleName, initials }: { coupleName: string; initials: string }) {
  const pathname = usePathname();
  const { lang } = useLanguage();
  const cur = groupOf(pathname).key;

  return (
    <aside
      className="hidden lg:flex"
      style={{
        position: "fixed", top: 0, bottom: 0, left: 0, width: 248, flexDirection: "column", zIndex: 40,
        background: "linear-gradient(180deg, #9C4D63 0%, #86405A 60%, #6E3349 100%)",
        color: "#FDF5F2", boxShadow: "4px 0 24px rgba(110,51,73,0.18)",
      }}
    >
      <SongketStrip height={14} color="#C3D3BE" accent="#6F8A6C" />
      <Link href="/dashboard" className="no-underline" style={{ padding: "18px 20px 16px", display: "flex", alignItems: "center", gap: 10, color: "#FDF5F2" }}>
        <LogoMark size={58} color="#FDF5F2" dot="#C3D3BE" />
        <Wordmark />
      </Link>

      <nav className="ks-scroll" style={{ display: "flex", flexDirection: "column", gap: 2, padding: "0 12px", overflowY: "auto", minHeight: 0, flex: "1 1 auto" }}>
        {NAV_GROUPS.map((g) => {
          const active = cur === g.key;
          return (
            <div key={g.key}>
              <Link
                href={g.subs[0].href}
                aria-current={active ? "page" : undefined}
                className="tap no-underline"
                style={{
                  display: "flex", alignItems: "center", gap: 12, minHeight: 46, padding: "0 12px", borderRadius: 12,
                  fontSize: 14.5, fontWeight: active ? 700 : 500,
                  background: active ? "rgba(195,211,190,0.18)" : "transparent",
                  color: active ? "#FDF5F2" : "rgba(250,228,233,0.82)",
                  boxShadow: active ? "inset 3px 0 0 #C3D3BE" : "none",
                }}
              >
                <NavIcon size={19} color={active ? "#C3D3BE" : "rgba(250,228,233,0.7)"} sw={active ? 1.9 : 1.5}>{g.icon}</NavIcon>
                {lang === "en" ? g.en : g.ms}
              </Link>
              {active && g.subs.length > 1 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 1, padding: "4px 0 8px 43px" }}>
                  {g.subs.map((s) => {
                    const on = subActive(pathname, s.href);
                    return (
                      <Link
                        key={s.href}
                        href={s.href}
                        className="tap no-underline"
                        style={{
                          display: "flex", alignItems: "center", minHeight: 36, padding: "0 10px", borderRadius: 10, fontSize: 13,
                          fontWeight: on ? 700 : 500,
                          background: on ? "rgba(253,245,242,0.12)" : "transparent",
                          color: on ? "#FDF5F2" : "rgba(250,228,233,0.72)",
                        }}
                      >
                        {lang === "en" ? s.en : s.ms}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div style={{ marginTop: "auto", padding: 16 }}>
        <Link
          href="/dashboard/settings"
          className="no-underline"
          style={{
            borderRadius: 14, padding: "12px 14px", background: "rgba(255,255,255,0.06)", border: "0.5px solid rgba(195,211,190,0.35)",
            display: "flex", alignItems: "center", gap: 10, color: "#FDF5F2",
          }}
        >
          <span
            className="font-heading"
            style={{
              width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg, #C3D3BE, #6F8A6C)", color: "#86405A",
              display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 15, flexShrink: 0,
            }}
          >
            {initials}
          </span>
          <span className="font-heading" style={{ minWidth: 0, fontSize: 15, fontStyle: "italic", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {coupleName}
          </span>
        </Link>
      </div>
    </aside>
  );
}

/** Pill tabs for the pages of the current group. */
export function GroupTabs() {
  const pathname = usePathname();
  const { lang } = useLanguage();
  const g = groupOf(pathname);
  if (g.subs.length < 2) return null;
  // Only on a group's own pages, not deeper sub-pages like /notes/[id]
  if (!g.subs.some((s) => pathname === s.href)) return null;
  return (
    <div role="tablist" aria-label={lang === "en" ? g.en : g.ms} className="ks-scroll mx-auto" style={{ display: "flex", gap: 6, padding: "14px 16px 0", overflowX: "auto", maxWidth: "51.25rem" }}>
      {g.subs.map((s) => {
        const on = pathname === s.href;
        return (
          <Link
            key={s.href}
            href={s.href}
            role="tab"
            aria-selected={on}
            className="tap no-underline"
            style={{
              flexShrink: 0, minHeight: 38, padding: "0 14px", borderRadius: 999, whiteSpace: "nowrap",
              display: "inline-flex", alignItems: "center", fontSize: 13, fontWeight: 600,
              border: on ? "1px solid transparent" : "1px solid rgba(156,77,99,0.18)",
              background: on ? "#9C4D63" : "rgba(255,255,255,0.7)",
              color: on ? "#FDF5F2" : "#4A3539",
            }}
          >
            {lang === "en" ? s.en : s.ms}
          </Link>
        );
      })}
    </div>
  );
}
