"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/utils/supabase/client";

export function useLikes(userId?: string) {
  const [likedPostIds, setLikedPostIds] = useState<Set<string>>(new Set());
  const [likedDuetIds, setLikedDuetIds] = useState<Set<string>>(new Set());

  // load my post likes
  useEffect(() => {
    let active = true;

    async function loadMyPostLikes() {
      if (!userId) {
        if (active) setLikedPostIds(new Set());
        return;
      }

      const { data, error } = await supabase
        .from("post_likes")
        .select("post_id")
        .eq("user_id", userId);

      if (!active) return;
      if (error) {
        console.error("loadMyPostLikes error", error);
        return;
      }

      const ids = new Set((data ?? []).map((r: { post_id: string }) => String(r.post_id)));
      setLikedPostIds(ids);
    }

    loadMyPostLikes();
    return () => {
      active = false;
    };
  }, [userId]);

  // load my duet likes
  useEffect(() => {
    let active = true;

    async function loadMyDuetLikes() {
      if (!userId) {
        if (active) setLikedDuetIds(new Set());
        return;
      }

      const { data, error } = await supabase
        .from("duet_likes")
        .select("duet_id")
        .eq("user_id", userId);

      if (!active) return;
      if (error) {
        console.error("loadMyDuetLikes error", error);
        return;
      }

      const ids = new Set((data ?? []).map((r: { duet_id: string }) => String(r.duet_id)));
      setLikedDuetIds(ids);
    }

    loadMyDuetLikes();
    return () => {
      active = false;
    };
  }, [userId]);

  return { likedPostIds, setLikedPostIds, likedDuetIds, setLikedDuetIds };
}
