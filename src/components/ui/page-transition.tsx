"use client";

import { useRef } from "react";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { NAV_HREFS } from "@/components/ui/bottom-nav";

/** Index of the bottom-nav tab a path belongs to, or -1 for sub-pages (settings, notes…). */
function tabIndex(path: string) {
    if (path === "/dashboard") return NAV_HREFS.indexOf("/dashboard");
    return NAV_HREFS.findIndex((h) => h !== "/dashboard" && path.startsWith(h));
}

/**
 * Animates the page in whenever the route changes.
 * Tab → tab slides in from the side of the tab you tapped (like a pager);
 * anything else rises in gently. Enter-only, so App Router never has to keep
 * the old page alive.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const reduce = useReducedMotion();
    type Initial = { opacity: number; x?: number; y?: number };
    const state = useRef<{ path: string; tab: number; initial: Initial } | null>(null);

    // Work out the direction once per route change, during render, so the very
    // first frame is already offset (and StrictMode's double render agrees).
    if (state.current?.path !== pathname) {
        const tab = tabIndex(pathname);
        const from = state.current?.tab ?? -1;
        const initial: Initial =
            state.current && tab >= 0 && from >= 0 && tab !== from
                ? { opacity: 0, x: tab > from ? 28 : -28 }
                : { opacity: 0, y: 10 };
        state.current = { path: pathname, tab, initial };
    }
    const initial = state.current.initial;

    if (reduce) return <>{children}</>;

    return (
        <motion.div
            key={pathname}
            initial={initial}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
            {children}
        </motion.div>
    );
}
