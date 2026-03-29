"use client";

import { useEffect, useState } from "react";
import { LS_KEY_DUETS, LS_KEY_HIDE_DUETS, LS_KEY_POSTS } from "@/app/home/constants";
import { safeJsonParse } from "@/app/home/utils";
import type { Duet, Lang, Post } from "@/lib/types";
import { useLikes } from "@/hooks/useLikes";
import { supabase } from "@/utils/supabase/client";

type UseInteractionsArgs = {
  userId: string | undefined;
  postLang: Lang;
  setStatus: (message: string) => void;
  setPosts: React.Dispatch<React.SetStateAction<Post[]>>;
  setDuets: React.Dispatch<React.SetStateAction<Duet[]>>;
  duets: Duet[];
  deletePost: (postId: string) => void;
  deleteDuet: (duetId: string) => Promise<void>;
};

export function useInteractions({
  userId,
  postLang,
  setStatus,
  setPosts,
  setDuets,
  duets,
  deletePost,
  deleteDuet,
}: UseInteractionsArgs) {
  const {
    likedPostIds,
    likedDuetIds,
    setLikedPostIds,
    setLikedDuetIds,
    toggleLikePost,
    toggleLikeDuet,
  } = useLikes({
    userId,
    postLang,
    setStatus,
    setPosts,
    setDuets,
  });

  const [hideDuetsFor, setHideDuetsFor] = useState<Record<string, boolean>>(() => {
    if (typeof window === "undefined") return {};
    return safeJsonParse<Record<string, boolean>>(localStorage.getItem(LS_KEY_HIDE_DUETS), {});
  });

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY_HIDE_DUETS, JSON.stringify(hideDuetsFor));
    } catch {
      // ignore
    }
  }, [hideDuetsFor]);

  function toggleHideDuets(postId: string) {
    setHideDuetsFor((prev) => ({ ...prev, [postId]: !prev[postId] }));
  }

  async function handleDeletePost(postId: string) {
    if (!userId) {
      setStatus("You must be logged in to delete posts.");
      return;
    }

    const { error } = await supabase
      .from("posts")
      .delete()
      .eq("id", postId);

    if (error) {
      console.error(error);
      setStatus("Could not delete post.");
      return;
    }

    const deletedDuetIds = duets.filter((d) => d.parentId === postId).map((d) => d.id);
    deletePost(postId);
    setDuets((prev) => prev.filter((d) => d.parentId !== postId));
    setLikedPostIds((prev) => {
      const next = new Set(prev);
      next.delete(postId);
      return next;
    });
    setLikedDuetIds((prev) => {
      const next = new Set(prev);
      for (const duetId of deletedDuetIds) next.delete(duetId);
      return next;
    });
    setHideDuetsFor((prev) => {
      const next = { ...prev };
      delete next[postId];
      return next;
    });
    setStatus("Post deleted.");
  }

  async function handleDeleteDuet(duetId: string) {
    try {
      await deleteDuet(duetId);
      setLikedDuetIds((prev) => {
        const next = new Set(prev);
        next.delete(duetId);
        return next;
      });
      setStatus("Duet deleted.");
    } catch (error) {
      console.error(error);
      setStatus("Could not delete duet.");
    }
  }

  function clearAll() {
    setPosts([]);
    setDuets([]);
    setLikedPostIds(new Set());
    setLikedDuetIds(new Set());
    setHideDuetsFor({});
    try {
      localStorage.removeItem(LS_KEY_POSTS);
      localStorage.removeItem(LS_KEY_DUETS);
      localStorage.removeItem(LS_KEY_HIDE_DUETS);
    } catch {}
  }

  return {
    likedPostIds,
    likedDuetIds,
    hideDuetsFor,
    toggleLikePost,
    toggleLikeDuet,
    toggleHideDuets,
    handleDeletePost,
    handleDeleteDuet,
    clearAll,
  };
}
