"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/utils/supabase/client";

export type NotificationItem = {
  id: string;
  type: "post_like" | "duet_created";
  actorUsername: string;
  actorAvatarUrl?: string;
  postId?: string;
  duetId?: string;
  createdAt: string;
};

type NotificationRow = {
  id: string;
  actor_user_id: string;
  type: "post_like" | "duet_created";
  post_id?: string | null;
  duet_id?: string | null;
  created_at: string;
};

type ProfileRow = {
  id: string;
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
};

export function useNotifications(userId: string | undefined) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (!userId) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const { data, error } = await supabase
      .from("notifications")
      .select("id,actor_user_id,type,post_id,duet_id,created_at")
      .eq("recipient_user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      console.error("load notifications error", error);
      setLoading(false);
      return;
    }

    const rows = (data || []) as NotificationRow[];
    const actorIds = [...new Set(rows.map((row) => String(row.actor_user_id)).filter(Boolean))];

    let actorMap = new Map<string, ProfileRow>();
    if (actorIds.length > 0) {
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id,username,display_name,avatar_url")
        .in("id", actorIds);

      if (profilesError) {
        console.error("load notifications profiles error", profilesError);
      } else {
        actorMap = new Map(
          ((profiles || []) as ProfileRow[]).map((profile) => [String(profile.id), profile])
        );
      }
    }

    setNotifications(
      rows.map((row) => {
        const actor = actorMap.get(String(row.actor_user_id));
        return {
          id: String(row.id),
          type: row.type,
          actorUsername:
            actor?.username?.trim() || actor?.display_name?.trim() || String(row.actor_user_id).slice(0, 8),
          actorAvatarUrl: actor?.avatar_url?.trim() || undefined,
          postId: row.post_id ? String(row.post_id) : undefined,
          duetId: row.duet_id ? String(row.duet_id) : undefined,
          createdAt: row.created_at,
        };
      })
    );
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadNotifications();
  }, [loadNotifications]);

  return {
    notifications,
    notificationsLoading: loading,
    refetchNotifications: loadNotifications,
  };
}
