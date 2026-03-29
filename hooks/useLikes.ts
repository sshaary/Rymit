"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/utils/supabase/client";
import type { Lang, Post, Duet } from "@/lib/types";

type UseLikesArgs = {
  userId: string | undefined;
  postLang: Lang;
  setStatus: (message: string) => void;
  setPosts: React.Dispatch<React.SetStateAction<Post[]>>;
  setDuets: React.Dispatch<React.SetStateAction<Duet[]>>;
};

export function useLikes({ userId, postLang, setStatus, setPosts, setDuets }: UseLikesArgs) {
  const [likedPostIds, setLikedPostIds] = useState<Set<string>>(new Set());
  const [likedDuetIds, setLikedDuetIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let active = true;

    async function loadMyPostLikes() {
      if (!userId) {
        if (active) setLikedPostIds(new Set());
        return;
      }

      const { data, error } = await supabase.from("post_likes").select("post_id").eq("user_id", userId);

      if (!active) return;
      if (error) {
        console.error("loadMyPostLikes error", error);
        return;
      }

      const ids = new Set((data || []).map((row: { post_id: string }) => String(row.post_id)));
      setLikedPostIds(ids);
    }

    loadMyPostLikes();
    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`my-post-likes-${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "post_likes", filter: `user_id=eq.${userId}` },
        (payload: { new: { post_id?: string | number } | null }) => {
          const postId =
            payload.new && typeof payload.new === "object" && "post_id" in payload.new
              ? String(payload.new.post_id ?? "")
              : "";
          if (!postId) return;
          setLikedPostIds((prev) => new Set(prev).add(postId));
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "post_likes", filter: `user_id=eq.${userId}` },
        (payload: { old: { post_id?: string | number } | null }) => {
          const postId =
            payload.old && typeof payload.old === "object" && "post_id" in payload.old
              ? String(payload.old.post_id ?? "")
              : "";
          if (!postId) return;
          setLikedPostIds((prev) => {
            const next = new Set(prev);
            next.delete(postId);
            return next;
          });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  useEffect(() => {
    let active = true;

    async function loadMyDuetLikes() {
      if (!userId) {
        if (active) setLikedDuetIds(new Set());
        return;
      }

      const { data, error } = await supabase.from("duet_likes").select("duet_id").eq("user_id", userId);

      if (!active) return;
      if (error) {
        console.error("loadMyDuetLikes error", error);
        return;
      }

      const ids = new Set((data || []).map((row: { duet_id: string }) => String(row.duet_id)));
      setLikedDuetIds(ids);
    }

    loadMyDuetLikes();
    return () => {
      active = false;
    };
  }, [userId]);

  const toggleLikePost = useCallback(
    async (postId: string) => {
      if (!userId) {
        setStatus(postLang === "ar" ? "سجّل الدخول أولاً" : "Please sign in first.");
        return;
      }

      const pid = String(postId);
      const wasLiked = likedPostIds.has(pid);

      setPosts((prev) =>
        prev.map((p) =>
          p.id === pid ? { ...p, likes: Math.max(0, (p.likes || 0) + (wasLiked ? -1 : 1)) } : p
        )
      );

      try {
        if (wasLiked) {
          const { error } = await supabase
            .from("post_likes")
            .delete()
            .eq("post_id", pid)
            .eq("user_id", userId);
          if (error) throw error;
          setLikedPostIds((prev) => {
            const next = new Set(prev);
            next.delete(pid);
            return next;
          });
        } else {
          const { error } = await supabase.from("post_likes").insert({ post_id: pid, user_id: userId });
          if (error && error.code !== "23505") throw error;

          const { data: ownerRow, error: ownerError } = await supabase
            .from("posts")
            .select("user_id")
            .eq("id", pid)
            .maybeSingle<{ user_id?: string | null }>();

          if (ownerError) {
            console.error("load post owner for notification error", ownerError);
          } else {
            const recipientUserId = ownerRow?.user_id ? String(ownerRow.user_id) : "";
            if (recipientUserId && recipientUserId !== userId) {
              const { error: notificationError } = await supabase.from("notifications").insert({
                recipient_user_id: recipientUserId,
                actor_user_id: userId,
                type: "post_like",
                post_id: pid,
              });

              if (notificationError) {
                console.error("insert post like notification error", notificationError);
              }
            }
          }

          setLikedPostIds((prev) => new Set(prev).add(pid));
        }
      } catch (e: unknown) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === pid ? { ...p, likes: Math.max(0, (p.likes || 0) + (wasLiked ? 1 : -1)) } : p
          )
        );
        const message = e instanceof Error ? e.message : "";
        setStatus(postLang === "ar" ? `فشل الإعجاب: ${message}` : `Like failed: ${message}`);
      }
    },
    [likedPostIds, postLang, setPosts, setStatus, userId]
  );

  const toggleLikeDuet = useCallback(
    async (duetId: string) => {
      if (!userId) {
        setStatus(postLang === "ar" ? "سجّل الدخول أولاً" : "Please sign in first.");
        return;
      }

      const did = String(duetId);
      const wasLiked = likedDuetIds.has(did);

      setDuets((prev) =>
        prev.map((d) =>
          d.id === did ? { ...d, likes: Math.max(0, (d.likes || 0) + (wasLiked ? -1 : 1)) } : d
        )
      );

      try {
        if (wasLiked) {
          const { error } = await supabase
            .from("duet_likes")
            .delete()
            .eq("duet_id", did)
            .eq("user_id", userId);
          if (error) throw error;
          setLikedDuetIds((prev) => {
            const next = new Set(prev);
            next.delete(did);
            return next;
          });
        } else {
          const { error } = await supabase.from("duet_likes").insert({ duet_id: did, user_id: userId });
          if (error && error.code !== "23505") throw error;
          setLikedDuetIds((prev) => new Set(prev).add(did));
        }
      } catch (e: unknown) {
        setDuets((prev) =>
          prev.map((d) =>
            d.id === did ? { ...d, likes: Math.max(0, (d.likes || 0) + (wasLiked ? 1 : -1)) } : d
          )
        );
        const message = e instanceof Error ? e.message : "";
        setStatus(postLang === "ar" ? `فشل الإعجاب: ${message}` : `Like failed: ${message}`);
      }
    },
    [likedDuetIds, postLang, setDuets, setStatus, userId]
  );

  return {
    likedPostIds,
    likedDuetIds,
    setLikedPostIds,
    setLikedDuetIds,
    toggleLikePost,
    toggleLikeDuet,
  };
}
