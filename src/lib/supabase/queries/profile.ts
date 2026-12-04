"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/components/providers/user-provider";

export type Gender = "lelaki" | "perempuan";

export interface Profile {
    full_name: string;
    gender: Gender | null;
    phone: string;
    birth_date: string; // yyyy-mm-dd or ""
    bio: string;
    avatar_url: string | null;
}

const str = (v: unknown) => (typeof v === "string" ? v : "");

/**
 * The signed-in user's profile. The `profiles` table (migration 003) is the
 * source of truth; auth `user_metadata` is the fallback, and also what
 * `get_wedding_members` reads, so saves write to both.
 */
export function useMyProfile() {
    const { user } = useUser();
    return useQuery({
        queryKey: ["my_profile", user?.id],
        enabled: !!user,
        queryFn: async (): Promise<Profile> => {
            const meta = user?.user_metadata ?? {};
            const { data } = await createClient()
                .from("profiles")
                .select("full_name, gender, phone, birth_date, bio, avatar_url")
                .eq("id", user!.id)
                .maybeSingle();
            const g = data?.gender ?? meta.gender;
            return {
                full_name: str(data?.full_name) || str(meta.full_name),
                gender: g === "lelaki" || g === "perempuan" ? g : null,
                phone: str(data?.phone) || str(meta.phone),
                birth_date: str(data?.birth_date) || str(meta.birth_date),
                bio: str(data?.bio) || str(meta.bio),
                avatar_url: str(meta.avatar_url) || str(data?.avatar_url) || null,
            };
        },
    });
}

export function useUpdateProfile() {
    const { user } = useUser();
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async (p: Partial<Profile>) => {
            const supabase = createClient();
            const clean = {
                ...p,
                ...(p.full_name !== undefined ? { full_name: p.full_name.trim() } : {}),
                ...(p.phone !== undefined ? { phone: p.phone.trim() || null } : {}),
                ...(p.bio !== undefined ? { bio: p.bio.trim() || null } : {}),
                ...(p.birth_date !== undefined ? { birth_date: p.birth_date || null } : {}),
            };
            const { error: metaErr } = await supabase.auth.updateUser({ data: clean });
            if (metaErr) throw metaErr;
            // Best effort: the table may not exist if migration 003 was never run.
            await supabase.from("profiles").upsert({ id: user!.id, ...clean });
        },
        onSuccess: () => qc.invalidateQueries({ queryKey: ["my_profile"] }),
    });
}
