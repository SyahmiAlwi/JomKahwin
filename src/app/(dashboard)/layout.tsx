"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { BottomNav, SideNav, GroupTabs } from "@/components/ui/bottom-nav";
import { BgPattern } from "@/components/ui/songket-strip";
import { PageTransition } from "@/components/ui/page-transition";
import { WeddingProvider } from "@/components/providers/wedding-provider";
import { useUser } from "@/components/providers/user-provider";
import { useCoupleNames } from "@/lib/supabase/queries/rsvp";
import { isDemo } from "@/lib/demo/client";
import { DemoBanner } from "@/components/demo-banner";

function Shell({ children }: { children: React.ReactNode }) {
    const { user } = useUser();
    const couple = useCoupleNames();
    const displayName = (user?.user_metadata?.full_name as string | undefined) ?? user?.email?.split("@")[0] ?? "?";
    const coupleName = couple ? `${couple.bride} & ${couple.groom}` : displayName;
    const initials = couple ? `${couple.bride[0] ?? ""}${couple.groom[0] ?? ""}`.toUpperCase() : displayName.charAt(0).toUpperCase();

    return (
        <div className="min-h-screen relative">
            <BgPattern opacity={0.1} />
            <SideNav coupleName={coupleName} initials={initials} />
            <div className="relative lg:pl-[248px]" style={{ zIndex: 1 }}>
                <main
                    className="pb-[calc(88px+env(safe-area-inset-bottom,0px))] lg:pb-6"
                    style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
                >
                    <DemoBanner />
                    <GroupTabs />
                    <PageTransition>{children}</PageTransition>
                </main>
            </div>
            <BottomNav />
        </div>
    );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const [mounted, setMounted] = useState(false);
    const router = useRouter();

    useEffect(() => {
        setMounted(true);
        if (!isDemo() && !localStorage.getItem("onboarding_completed")) router.push("/onboarding");
    }, [router]);

    if (!mounted) return null;

    return (
        <WeddingProvider>
            <Shell>{children}</Shell>
        </WeddingProvider>
    );
}
