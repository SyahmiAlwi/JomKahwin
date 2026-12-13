"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { DEMO_EVENT, isDemo } from "@/lib/demo/client";

export default function QueryProvider({ children }: { children: React.ReactNode }) {
    const [queryClient] = useState(() => new QueryClient());

    // Demo mode: the laptop and phone frames on the landing page share one sample plan,
    // so a change in one refreshes the other.
    useEffect(() => {
        if (!isDemo()) return;
        const refresh = () => void queryClient.invalidateQueries();
        window.addEventListener(DEMO_EVENT, refresh);
        return () => window.removeEventListener(DEMO_EVENT, refresh);
    }, [queryClient]);

    return (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
}
