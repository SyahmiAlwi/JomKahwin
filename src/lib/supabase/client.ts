import { createBrowserClient } from "@supabase/ssr";
import { createDemoClient, isDemo } from "@/lib/demo/client";

const createReal = () =>
    createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

type Client = ReturnType<typeof createReal>;
let demo: Client | null = null;

export const createClient = (): Client => {
    // Demo mode (src/lib/demo): sample data in this browser, no account, no database.
    if (isDemo()) return (demo ??= createDemoClient() as unknown as Client);
    return createReal();
};
