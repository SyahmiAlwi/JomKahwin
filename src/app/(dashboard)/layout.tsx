"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { BottomNav } from "@/components/ui/bottom-nav";
import { PageTransition } from "@/components/ui/page-transition";
import { WeddingProvider } from "@/components/providers/wedding-provider";
import { useUser } from "@/components/providers/user-provider";
import Link from "next/link";

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
    const [mounted, setMounted] = useState(false);
    const router = useRouter();
    const { user } = useUser();

    const displayName =
        user?.user_metadata?.full_name ??
        user?.email?.split("@")[0] ??
        "?";
    const initials = displayName.charAt(0).toUpperCase();
    const avatarUrl = user?.user_metadata?.avatar_url;

    useEffect(() => {
        setMounted(true);
        const onboardingCompleted = localStorage.getItem("onboarding_completed");
        if (!onboardingCompleted) {
            router.push("/onboarding");
        }
    }, [router]);

    if (!mounted) return null;

    return (
        <div className="min-h-screen" style={{ background: "#FBF5E7" }}>
            {/* Slim top bar */}
            <header
                className="sticky top-0 z-40"
                style={{
                    background: "rgba(251,245,231,0.94)",
                    backdropFilter: "saturate(1.2) blur(10px)",
                    WebkitBackdropFilter: "saturate(1.2) blur(10px)",
                    borderBottom: "1px solid rgba(201,169,97,0.28)",
                    paddingTop: "env(safe-area-inset-top, 0px)",
                }}
            >
                <div className="mx-auto flex items-center justify-between px-4" style={{ maxWidth: "44rem", height: 48 }}>
                    <Link href="/dashboard" className="flex items-center gap-1.5 no-underline" aria-label="JomKahwin! Utama">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0F4C3A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                            <path d="M12 20s-7-4.5-9-9c-1.4-3 1-7 5-6 1.7.4 3 1.6 4 3 1-1.4 2.3-2.6 4-3 4-1 6.4 3 5 6-2 4.5-9 9-9 9z" />
                        </svg>
                        <span className="font-heading italic font-semibold" style={{ fontSize: 18, color: "#0F4C3A", letterSpacing: 0.2 }}>
                            JomKahwin!
                        </span>
                    </Link>

                    <Link
                        href="/dashboard/settings"
                        aria-label="Tetapan"
                        className="flex items-center justify-center overflow-hidden rounded-full font-heading font-semibold"
                        style={{
                            width: 32, height: 32, fontSize: 14,
                            border: "1.5px solid rgba(201,169,97,0.7)",
                            background: "#0F4C3A", color: "#FBF5E7",
                        }}
                    >
                        {avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                            initials
                        )}
                    </Link>
                </div>
            </header>

            <main style={{ paddingBottom: "calc(68px + env(safe-area-inset-bottom, 0px))" }}>
                <WeddingProvider>
                    <PageTransition>{children}</PageTransition>
                </WeddingProvider>
            </main>

            <BottomNav />
        </div>
    );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return <DashboardLayoutContent>{children}</DashboardLayoutContent>;
}
