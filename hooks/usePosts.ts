"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/utils/supabase/client";
import type { Lang, MoodKey, Post } from "@/lib/types";

type SortMode = "newest" | "oldest" | "most-liked";
type Cursor = { createdAt: string; id: string } | null;

type CreatePostParams = {
  userId: string;
  username: string;
  avatarDataUrl?: string;
  language: Lang;
  mood: MoodKey;
  line1: string;
  line2: string;
};

type PostWithProfileRow = {
  id: string;
  user_id: string;
  language: string;
  mood: string;
  line1: string;
  line2: string;
  created_at: string | null;
  likes_count: number | null;
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
};

type PostLikeRow = {
  post_id: string;
};

type PostMutationPayload = {
  new: { id?: string | number } | Record<string, unknown> | null;
  old: { id?: string | number } | Record<string, unknown> | null;
};

type PostLikeMutationPayload = {
  new: { post_id?: string | number } | Record<string, unknown> | null;
  old: { post_id?: string | number } | Record<string, unknown> | null;
};

function logSupabaseError(label: string, error: unknown) {
  const e = error as { code?: string; message?: string; details?: string; hint?: string } | null;
  console.warn(label, {
    code: e?.code,
    message: e?.message,
    details: e?.details,
    hint: e?.hint,
    raw: error,
  });
}

function mapRowToPost(row: PostWithProfileRow): Post {
  const fallbackUser = String(row.user_id).slice(0, 8);
  const resolvedUser = row.username?.trim() || row.display_name?.trim() || fallbackUser;

  return {
    id: String(row.id),
    user: resolvedUser,
    avatarDataUrl: row.avatar_url || undefined,
    lang: row.language === "ar" ? "ar" : "en",
    mood: (row.mood as MoodKey) || "neutral",
    line1: row.line1 || "",
    line2: row.line2 || "",
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    likes: typeof row.likes_count === "number" ? row.likes_count : 0,
    likedBy: [],
  };
}

async function mergeLiveLikeCounts(rows: PostWithProfileRow[]) {
  if (rows.length === 0) return rows;

  const postIds = rows.map((row) => String(row.id));
  const { data, error } = await supabase
    .from("post_likes")
    .select("post_id")
    .in("post_id", postIds);

  if (error) {
    logSupabaseError("usePosts live like count error", error);
    return rows;
  }

  const likeCounts = new Map<string, number>();
  for (const row of (data || []) as PostLikeRow[]) {
    const postId = String(row.post_id);
    likeCounts.set(postId, (likeCounts.get(postId) || 0) + 1);
  }

  return rows.map((row) => ({
    ...row,
    likes_count: likeCounts.get(String(row.id)) || 0,
  }));
}

function insertPostByMode(prev: Post[], next: Post, sortMode: SortMode) {
  if (prev.some((post) => post.id === next.id)) return prev;

  if (sortMode === "oldest") return [...prev, next];
  if (sortMode === "newest") return [next, ...prev];

  const merged = [...prev, next];
  merged.sort((a, b) => {
    if ((b.likes || 0) !== (a.likes || 0)) return (b.likes || 0) - (a.likes || 0);
    return b.createdAt - a.createdAt;
  });
  return merged;
}

export function usePosts(pageSize: number) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [cursor, setCursor] = useState<Cursor>(null);
  const [hasMore, setHasMore] = useState(true);

  const [sortMode, setSortModeState] = useState<SortMode>("newest");
  const [refreshToken, setRefreshToken] = useState(0);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(totalCount / pageSize)),
    [totalCount, pageSize]
  );

  const resetFeed = useCallback(() => {
    setPosts([]);
    setCursor(null);
    setHasMore(true);
    setRefreshToken((t) => t + 1);
  }, []);

  const setSortMode = useCallback((mode: SortMode) => {
    setSortModeState(mode);
    resetFeed();
  }, [resetFeed]);

  const fetchFirstPage = useCallback(async () => {
    setLoading(true);

    const { data, error, count } = await supabase
      .from("posts_with_profiles")
      .select("id,user_id,language,mood,line1,line2,created_at,likes_count,username,display_name,avatar_url", { count: "exact" })
      .order("created_at", { ascending: sortMode === "oldest" })
      .order("id", { ascending: sortMode === "oldest" })
      .limit(pageSize);

    if (error) {
      logSupabaseError("usePosts first page error", error);
      setLoading(false);
      return;
    }

    const rows = await mergeLiveLikeCounts((data || []) as PostWithProfileRow[]);
    const normalized = rows.map(mapRowToPost);
    setPosts(normalized);
    setTotalCount(count ?? 0);
    setHasMore(rows.length === pageSize);

    const last = rows[rows.length - 1];
    setCursor(last?.created_at ? { createdAt: String(last.created_at), id: String(last.id) } : null);
    setLoading(false);
  }, [pageSize, sortMode]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchFirstPage();
  }, [fetchFirstPage, refreshToken, sortMode]);

  const loadMore = useCallback(async () => {
    if (loadingMore) return;
    if (!hasMore) return;

    setLoadingMore(true);

    const asc = sortMode === "oldest";

    let query = supabase
      .from("posts_with_profiles")
      .select("id,user_id,language,mood,line1,line2,created_at,likes_count,username,display_name,avatar_url", { count: "exact" })
      .order("created_at", { ascending: asc })
      .order("id", { ascending: asc })
      .limit(pageSize);

    if (cursor) {
      query = asc
        ? query.or(
            `created_at.gt.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.gt.${cursor.id})`
          )
        : query.or(
            `created_at.lt.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.lt.${cursor.id})`
          );
    }

    const { data, error, count } = await query;

    if (error) {
      logSupabaseError("usePosts loadMore error", error);
      setLoadingMore(false);
      return;
    }

    if (typeof count === "number") setTotalCount(count);

    const postRows = await mergeLiveLikeCounts((data || []) as PostWithProfileRow[]);
    const normalized = postRows.map(mapRowToPost);

    setPosts((prev) => {
      const seen = new Set(prev.map((p) => p.id));
      const merged = [...prev];
      for (const p of normalized) {
        if (!seen.has(p.id)) merged.push(p);
      }
      return merged;
    });

    const last = postRows[postRows.length - 1];
    if (last?.created_at) {
      setCursor({ createdAt: String(last.created_at), id: String(last.id) });
    }

    setHasMore(postRows.length === pageSize);
    setLoadingMore(false);
  }, [cursor, hasMore, loadingMore, pageSize, sortMode]);

  const createPost = useCallback(
    async (params: CreatePostParams) => {
      const { data: inserted, error } = await supabase
        .from("posts")
        .insert({
          user_id: params.userId,
          language: params.language,
          mood: params.mood,
          line1: params.line1,
          line2: params.line2,
        })
        .select("id,user_id,language,mood,line1,line2,created_at,likes_count")
        .single<PostWithProfileRow>();

      if (error) throw error;

      const created = mapRowToPost(inserted);
      created.user = params.username;
      created.avatarDataUrl = params.avatarDataUrl;

      if (sortMode === "newest") {
        setPosts((prev) => [created, ...prev]);
      }
      setTotalCount((prev) => prev + 1);

      return created;
    },
    [sortMode]
  );

  const deletePost = useCallback((postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    setTotalCount((prev) => Math.max(0, prev - 1));
  }, []);

  const refreshPostLikeCount = useCallback(async (postId: string) => {
    if (!postId) return;

    const { count, error } = await supabase
      .from("post_likes")
      .select("*", { count: "exact", head: true })
      .eq("post_id", postId);

    if (error) {
      logSupabaseError("usePosts refresh like count error", error);
      return;
    }

    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId ? { ...post, likes: typeof count === "number" ? count : 0 } : post
      )
    );
  }, []);

  const insertRealtimePost = useCallback(async (postId: string) => {
    const { data, error } = await supabase
      .from("posts_with_profiles")
      .select("id,user_id,language,mood,line1,line2,created_at,likes_count,username,display_name,avatar_url")
      .eq("id", postId)
      .maybeSingle<PostWithProfileRow>();

    if (error || !data) {
      if (error) logSupabaseError("usePosts realtime hydrate error", error);
      return;
    }

    const [hydrated] = await mergeLiveLikeCounts([data]);
    const next = mapRowToPost(hydrated);
    setPosts((prev) => insertPostByMode(prev, next, sortMode));
    setTotalCount((prev) => prev + 1);
  }, [sortMode]);

  useEffect(() => {
    const channel = supabase
      .channel("posts-feed-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "posts" },
        (payload: PostMutationPayload) => {
          const insertedId =
            payload.new && typeof payload.new === "object" && "id" in payload.new
              ? String((payload.new as { id?: string | number }).id ?? "")
              : "";
          if (!insertedId) return;
          void insertRealtimePost(insertedId);
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "posts" },
        (payload: PostMutationPayload) => {
          const deletedId =
            payload.old && typeof payload.old === "object" && "id" in payload.old
              ? String((payload.old as { id?: string | number }).id ?? "")
              : "";
          if (!deletedId) return;
          deletePost(deletedId);
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "post_likes" },
        (payload: PostLikeMutationPayload) => {
          const postId =
            payload.new && typeof payload.new === "object" && "post_id" in payload.new
              ? String((payload.new as { post_id?: string | number }).post_id ?? "")
              : "";
          if (!postId) return;
          void refreshPostLikeCount(postId);
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "post_likes" },
        (payload: PostLikeMutationPayload) => {
          const postId =
            payload.old && typeof payload.old === "object" && "post_id" in payload.old
              ? String((payload.old as { post_id?: string | number }).post_id ?? "")
              : "";
          if (!postId) return;
          void refreshPostLikeCount(postId);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [deletePost, insertRealtimePost, refreshPostLikeCount]);

  return {
    posts,
    setPosts,
    loading,
    sortMode,
    setSortMode,
    totalCount,
    totalPages,
    loadingMore,
    hasMore,
    loadMore,
    refetchPosts: () => {
      resetFeed();
    },
    createPost,
    deletePost,
    insertRealtimePost,
  };
}
