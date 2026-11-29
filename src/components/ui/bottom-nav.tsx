"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";

const NAV_ITEMS = [
  {
    href: "/dashboard/timetable",
    label: "Majlis",
    icon: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18" /></>,
  },
  {
    href: "/dashboard/budget",
    label: "Bajet",
    icon: <><path d="M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2" /><path d="M3 7v10a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-3" /><path d="M21 9h-5a3 3 0 0 0 0 6h5V9z" /></>,
  },
  {
    href: "/dashboard",
    label: "Utama",
    icon: <path d="M3 11l9-7 9 7v9a2 2 0 0 1-2 2h-4v-7h-6v7H5a2 2 0 0 1-2-2v-9z" />,
  },
  {
    href: "/dashboard/checklist",
    label: "Senarai",
    icon: <><rect x="3" y="4" width="18" height="18" rx="3" /><path d="M8 12l3 3 5-6" /></>,
  },
  {
    href: "/dashboard/guests",
    label: "Tetamu",
    icon: <><circle cx="9" cy="8" r="3.5" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><circle cx="17" cy="9" r="2.8" /><path d="M15 14.5c2.5.4 5 2 5 4.5" /></>,
  },
] as const;

/** Tab order, used by PageTransition to pick a slide direction. */
export const NAV_HREFS: readonly string[] = NAV_ITEMS.map((i) => i.href);

export function BottomNav() {
  const pathname = usePathname();
  const reduce = useReducedMotion();

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  };

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-50"
      style={{
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
        background: "rgba(251,245,231,0.96)",
        backdropFilter: "saturate(1.2) blur(12px)",
        WebkitBackdropFilter: "saturate(1.2) blur(12px)",
        borderTop: "1px solid rgba(201,169,97,0.3)",
      }}
    >
      <div className="mx-auto grid grid-cols-5" style={{ maxWidth: "32rem", height: 60, padding: "0 6px" }}>
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className="relative flex flex-col items-center justify-center gap-0.5 no-underline focus-visible:outline-none"
              style={{ color: active ? "#0F4C3A" : "#8A7D5E", transition: "color 150ms ease" }}
            >
              <span className="relative flex items-center justify-center" style={{ width: 48, height: 28 }}>
                {active && (
                  <motion.span
                    layoutId="bottom-nav-pill"
                    className="absolute inset-0 rounded-full"
                    style={{ background: "rgba(201,169,97,0.26)" }}
                    transition={reduce ? { duration: 0 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  />
                )}
                <svg
                  width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth={active ? 2 : 1.7} strokeLinecap="round" strokeLinejoin="round"
                  className="relative" aria-hidden
                >
                  {item.icon}
                </svg>
              </span>
              <span style={{ fontSize: 10.5, fontWeight: active ? 700 : 500, letterSpacing: 0.1 }}>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
