"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/components/providers/user-provider";
import { applyTrial } from "@/lib/trial";
import { isDemo } from "@/lib/demo/client";
import { INV_ORDER } from "@/components/features/invitation-art";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface WeddingMember {
  user_id: string;
  joined_at: string;
  full_name: string | null;
  avatar_url: string | null;
}

interface WeddingContextType {
  weddingId: string | null;
  inviteCode: string | null;
  /** True when the signed-in user owns the wedding on screen (only owners can regenerate the code). */
  isOwner: boolean;
  members: WeddingMember[];
  isLoading: boolean;
  refreshWedding: () => Promise<void>;
}

const WeddingContext = createContext<WeddingContextType | undefined>(undefined);

export function WeddingProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoading: userLoading } = useUser();
  const [weddingId, setWeddingId] = useState<string | null>(null);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [members, setMembers] = useState<WeddingMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchWedding = useCallback(async () => {
    if (!user) {
      setWeddingId(null);
      setInviteCode(null);
      setOwnerId(null);
      setMembers([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();

      // Get or create the user's wedding
      const { data: weddingRows, error: weddingErr } = await supabase.rpc(
        "get_or_create_wedding"
      );
      if (weddingErr) throw weddingErr;

      const wedding = Array.isArray(weddingRows) ? weddingRows[0] : weddingRows;
      if (!wedding) throw new Error("get_or_create_wedding returned no row");

      setWeddingId(wedding.id as string);
      setInviteCode(wedding.invite_code as string);
      setOwnerId((wedding.owner_id as string) ?? null);

      // A planner tried on the landing page before sign-up: copy it in once (src/lib/trial.ts).
      if (!isDemo()) void applyTrial(supabase as unknown as SupabaseClient, wedding.id as string, wedding.owner_id === user.id, INV_ORDER).catch(() => {});

      // Fetch members with user metadata
      const { data: memberRows, error: memberErr } = await supabase.rpc(
        "get_wedding_members",
        { p_wedding_id: wedding.id }
      );
      if (memberErr) {
        // Non-fatal — gracefully fall back to empty members
        console.warn("[WeddingProvider] get_wedding_members error:", memberErr.message);
        setMembers([]);
      } else {
        setMembers((memberRows as WeddingMember[]) ?? []);
      }
    } catch (err) {
      const detail =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null
            ? `code=${(err as Record<string, unknown>).code} message=${(err as Record<string, unknown>).message} details=${(err as Record<string, unknown>).details} hint=${(err as Record<string, unknown>).hint}`
            : String(err);
      console.error("[WeddingProvider] fetchWedding error:", detail);
      setWeddingId(null);
      setInviteCode(null);
      setOwnerId(null);
      setMembers([]);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!userLoading) {
      fetchWedding();
    }
  }, [userLoading, fetchWedding]);

  return (
    <WeddingContext.Provider
      value={{ weddingId, inviteCode, isOwner: !!user && ownerId === user.id, members, isLoading, refreshWedding: fetchWedding }}
    >
      {children}
    </WeddingContext.Provider>
  );
}

export function useWedding() {
  const context = useContext(WeddingContext);
  if (context === undefined) {
    throw new Error("useWedding must be used within a WeddingProvider");
  }
  return context;
}
