"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWedding } from "@/components/providers/wedding-provider";
import { createClient } from "@/lib/supabase/client";
import { type ActivityLogRow, timeAgo } from "@/lib/activity-log";
import { useT } from "@/lib/i18n/language-context";
import { TRANSLATIONS } from "@/lib/i18n/translations";
import { Page, PageHeader, Panel, Empty, Skeleton, Ico, JK } from "@/components/ui/jk";

const PAGE_SIZE = 20;

const ENTITY: Record<string, { tone: string; icon: keyof typeof Ico }> = {
  event:     { tone: "#7A1F1F", icon: "calendar" },
  guest:     { tone: "#1F5E7A", icon: "users" },
  checklist: { tone: "#1F6B3D", icon: "check" },
  budget:    { tone: "#9A7B2A", icon: "wallet" },
  vendor:    { tone: "#6B3A7A", icon: "store" },
  timetable: { tone: "#0F4C3A", icon: "clock" },
};

// Maps legacy Malay action strings (stored in existing rows) to i18n keys so
// previously-recorded activity still renders correctly after localisation.
const LEGACY_ACTION_MAP: Record<string, string> = {
  "Tambah majlis": "act.event.add",
  "Kemaskini majlis": "act.event.update",
  "Padam majlis": "act.event.delete",
  "Tambah tetamu": "act.guest.add",
  "Kemaskini tetamu": "act.guest.update",
  "Padam tetamu": "act.guest.delete",
  "Tambah tugasan": "act.checklist.add",
  "Padam tugasan": "act.checklist.delete",
  "Tambah kategori bajet": "act.budget.addCat",
  "Tambah dana tabung": "act.budget.addFund",
};

function resolveAction(raw: string, t: ReturnType<typeof useT>): string {
  if (!raw) return "";
  const maybeKey = raw.startsWith("act.") ? raw : `act.${raw}`;
  if (TRANSLATIONS.en[maybeKey] || TRANSLATIONS.ms[maybeKey]) {
    return t(maybeKey);
  }
  if (raw.startsWith("Tukar status →")) {
    const label = raw.replace("Tukar status →", "").trim();
    return t("act.checklist.statusTo", { label });
  }
  if (LEGACY_ACTION_MAP[raw]) return t(LEGACY_ACTION_MAP[raw]);
  return raw;
}

export default function ActivityPage() {
  const { weddingId, members, isLoading: weddingLoading } = useWedding();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const t = useT();

  const {
    data: activities = [],
    isLoading: activitiesLoading,
  } = useQuery({
    queryKey: ["activity_log", weddingId],
    enabled: !!weddingId,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("activity_log")
        .select("*")
        .eq("wedding_id", weddingId!)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as ActivityLogRow[];
    },
  });

  const visible = activities.slice(0, visibleCount);
  const hasMore = activities.length > visibleCount;

  const getMember = (userId: string) => members.find((m) => m.user_id === userId);

  if (weddingLoading || activitiesLoading) return <Skeleton rows={6} />;

  return (
    <Page>
      <PageHeader
        back="/dashboard"
        title={t("activity.title")}
        meta={activities.length ? `${activities.length} ${t("activity.totalActivity").toLowerCase()}` : t("activity.subtitle")}
      />

      <Panel>
        {activities.length === 0 ? (
          <Empty title={t("activity.emptyTitle")} body={t("activity.emptyBody")} />
        ) : (
          visible.map((activity) => {
            const member = getMember(activity.user_id);
            const name = member?.full_name ?? t("common.user");
            const ent = ENTITY[activity.entity_type] ?? { tone: JK.ink500, icon: "pulse" as const };
            const I = Ico[ent.icon];
            return (
              <div key={activity.id} className="jk-row" style={{ alignItems: "flex-start", paddingTop: 9, paddingBottom: 9 }}>
                <span className="relative flex-shrink-0" style={{ width: 30, height: 30 }}>
                  <span
                    className="flex items-center justify-center overflow-hidden rounded-full font-semibold"
                    style={{ width: 30, height: 30, background: JK.emeraldSoft, color: JK.emerald, fontSize: 12 }}
                  >
                    {member?.avatar_url
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={member.avatar_url} alt="" className="h-full w-full object-cover" />
                      : name.charAt(0).toUpperCase()}
                  </span>
                  <span
                    className="absolute flex items-center justify-center rounded-full"
                    style={{ right: -3, bottom: -3, width: 16, height: 16, background: ent.tone, color: JK.cream, boxShadow: "0 0 0 2px #FFFDF8" }}
                    aria-hidden
                  >
                    <I size={9} sw={2.4} />
                  </span>
                </span>
                <div className="flex-1 min-w-0" style={{ fontSize: 13, lineHeight: 1.4, color: "#3E3625" }}>
                  <span style={{ fontWeight: 600, color: JK.ink }}>{name}</span>{" "}
                  {resolveAction(activity.action, t)}
                  {activity.entity_name && <span style={{ fontWeight: 600, color: ent.tone }}> {activity.entity_name}</span>}
                </div>
                <span style={{ fontSize: 11, color: JK.ink300, whiteSpace: "nowrap", paddingTop: 2 }}>{timeAgo(activity.created_at, t)}</span>
              </div>
            );
          })
        )}
      </Panel>

      {hasMore && (
        <button className="jk-btn jk-btn-ghost jk-btn-block mt-2" onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}>
          <Ico.down size={15} />
          {t("activity.loadMore", { count: activities.length - visibleCount })}
        </button>
      )}
    </Page>
  );
}
