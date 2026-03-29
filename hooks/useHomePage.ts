"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/utils/supabase/client";
import { LS_KEY_AVATAR, LS_KEY_USER } from "@/app/home/constants";
import type { Lang, MoodKey, Post } from "@/lib/types";
import {
  clampText,
  pickThemeForToday,
  safeJsonParse,
  wordCount,
} from "@/app/home/utils";
import { useAuthGate } from "@/app/hooks/useAuthGate";
import { usePosts } from "@/hooks/usePosts";
import { useDuets } from "@/hooks/useDuets";
import { useRhymeEngine } from "@/hooks/useRhymeEngine";
import { useFeed } from "@/hooks/useFeed";
import { useInteractions } from "@/hooks/useInteractions";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { useSearch } from "@/hooks/useSearch";
import { useNotifications } from "@/hooks/useNotifications";

export function useHomePage() {
  const router = useRouter();
  const { authLoading, user } = useAuthGate();
  const [mounted, setMounted] = useState(false);

  const [username, setUsername] = useState("saber");
  const [draftUsername, setDraftUsername] = useState("saber");
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | undefined>(undefined);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [postLang, setPostLang] = useState<Lang>("en");
  const [mood, setMood] = useState<MoodKey>("neutral");
  const [slantMode, setSlantMode] = useState(true);

  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [status, setStatus] = useState<string>("");
  const [duetTarget, setDuetTarget] = useState<Post | null>(null);
  const [feedMode, setFeedMode] = useState<"list" | "focus">("list");
  const composerRef = useRef<HTMLDivElement | null>(null);

  const pageSize = 10;
  const postsApi = usePosts(pageSize);
  const { duets, setDuets, createDuet, deleteDuet } = useDuets();
  const feed = useFeed();
  const search = useSearch();
  const notificationsApi = useNotifications(user?.id);
  const setPostsSortMode = postsApi.setSortMode;

  useEffect(() => {
    setPostsSortMode(feed.sortMode);
  }, [feed.sortMode, setPostsSortMode]);

  const posts = postsApi.posts;
  const setPosts = postsApi.setPosts;
  const loadingPosts = postsApi.loading;
  const createPost = postsApi.createPost;
  const deletePost = postsApi.deletePost;
  const totalCount = postsApi.totalCount;
  const totalPages = postsApi.totalPages;
  const hasMorePosts = postsApi.hasMore;
  const loadMorePosts = postsApi.loadMore;
  const loadingMorePosts = postsApi.loadingMore;
  const notifications = notificationsApi.notifications;
  const notificationsLoading = notificationsApi.notificationsLoading;
  const refetchNotifications = notificationsApi.refetchNotifications;
  const sortMode = feed.sortMode;
  const setSortMode = feed.setSortMode;
  const { sentinelRef } = useInfiniteScroll({
    enabled: hasMorePosts && !loadingMorePosts,
    onLoadMore: loadMorePosts,
    rootMargin: "400px",
  });

  const duetsByParent = useMemo(() => {
    const map: Record<string, typeof duets> = {};
    for (const d of duets) {
      if (!map[d.parentId]) map[d.parentId] = [];
      map[d.parentId].push(d);
    }
    Object.values(map).forEach((list) => list.sort((a, b) => b.createdAt - a.createdAt));
    return map;
  }, [duets]);

  const visiblePosts = useMemo(() => {
    if (sortMode !== "most-liked") return posts;

    return [...posts].sort((a, b) => {
      if ((b.likes || 0) !== (a.likes || 0)) return (b.likes || 0) - (a.likes || 0);
      return b.createdAt - a.createdAt;
    });
  }, [posts, sortMode]);

  const {
    refreshKey,
    setRefreshKey,
    todayScore,
    todayAttempts,
    todayLeaders,
    validateLines,
    runCheck,
  } = useRhymeEngine(postLang, username, mounted);

  const {
    likedPostIds,
    likedDuetIds,
    hideDuetsFor,
    toggleLikePost,
    toggleLikeDuet,
    toggleHideDuets,
    handleDeletePost,
    handleDeleteDuet,
    clearAll,
  } = useInteractions({
    userId: user?.id,
    postLang,
    setStatus,
    setPosts,
    setDuets,
    duets,
    deletePost,
    deleteDuet,
  });

  useEffect(() => {
    setMounted(true);

    const u = safeJsonParse<{ username?: string }>(localStorage.getItem(LS_KEY_USER), {});
    const storedName = (u.username || "").trim();
    const finalName = storedName || "saber";
    setUsername(finalName);
    setDraftUsername(finalName);

    const av = localStorage.getItem(LS_KEY_AVATAR);
    if (av?.startsWith("data:")) {
      localStorage.removeItem(LS_KEY_AVATAR);
    } else if (av) {
      setAvatarDataUrl(av);
    }

  }, []);

  useEffect(() => {
    if (!user?.id) {
      setAvatarDataUrl(undefined);
      return;
    }

    let cancelled = false;

    const loadProfile = async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("username,display_name,avatar_url")
        .eq("id", user.id)
        .maybeSingle<{ username?: string | null; display_name?: string | null; avatar_url?: string | null }>();

      if (cancelled || error || !data) return;

      const resolvedName = data.username?.trim() || data.display_name?.trim();
      const resolvedAvatar = data.avatar_url?.trim();

      if (resolvedName) {
        setUsername(resolvedName);
        setDraftUsername(resolvedName);
        try {
          localStorage.setItem(LS_KEY_USER, JSON.stringify({ username: resolvedName }));
        } catch {}
      }

      if (resolvedAvatar && !resolvedAvatar.startsWith("data:")) {
        setAvatarDataUrl(resolvedAvatar);
        try {
          localStorage.setItem(LS_KEY_AVATAR, resolvedAvatar);
        } catch {}
      } else {
        setAvatarDataUrl(undefined);
        try {
          localStorage.removeItem(LS_KEY_AVATAR);
        } catch {}
      }
    };

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, [router, user?.id]);

  const ui = useMemo(() => {
    const isAR = postLang === "ar";
    return {
      appTitle: isAR ? "رايمِت" : "RyMit",
      arabicMode: "Arabic mode",
      englishMode: "English",
      profile: isAR ? "الملف" : "Profile",
      save: isAR ? "حفظ" : "Save",
      uploadAvatar: isAR ? "رفع صورة" : "Upload avatar",
      remove: isAR ? "إزالة" : "Remove",
      postLanguage: isAR ? "لغة النشر:" : "Post language:",
      mood: isAR ? "المزاج:" : "Mood:",
      slant: isAR ? "قافية مرنة" : "Slant rhyme mode (looser)",
      line1: isAR ? "السطر الأول (كلمتان+)" : "Line 1 (2+ words)",
      line2: isAR ? "السطر الثاني (كلمتان+)" : "Line 2 (2+ words)",
      check: isAR ? "تحقق من القافية" : "Check Rhyme",
      post: isAR ? "نشر" : "Post",
      recent: isAR ? "أحدث المنشورات" : "Recent Posts",
      clear: isAR ? "مسح" : "Clear",
      like: isAR ? "أعجبني" : "Like",
      liked: isAR ? "تم الإعجاب" : "Liked",
      delete: isAR ? "حذف" : "Delete",
      duet: isAR ? "دويتو" : "Duet",
      hideDuets: isAR ? "إخفاء الدويتوهات" : "Hide duets",
      showDuets: isAR ? "إظهار الدويتوهات" : "Show duets",
      deleteDuet: isAR ? "حذف الدويتو" : "Delete duet",
      daily: isAR ? "تحدي اليوم" : "Daily Challenge",
      softSuggestion: isAR ? "اقتراح لطيف:" : "Soft suggestion:",
      leaderboard: isAR ? "لوحة الصدارة" : "Leaderboard",
      refresh: isAR ? "تحديث" : "Refresh",
      attempts: isAR ? "محاولات اليوم:" : "Attempts today:",
      yourScore: isAR ? "نقاطك:" : "Your score:",
      scoring: isAR ? "التقييم:" : "Scoring:",
      scoreHint: isAR ? "مثالي=2، مرن=1" : "perfect=2, slant=1",
    };
  }, [postLang]);

  const theme = useMemo(() => pickThemeForToday(postLang), [postLang]);


  async function saveUsername() {
    try {
      setStatus("Saving...");

      if (!user) {
        setStatus("Not logged in. Please login again.");
        router.replace("/login");
        return;
      }

      const name = clampText(draftUsername, 18).replace(/\s+/g, "").trim().toLowerCase();
      if (!name) {
        setStatus("Username cannot be empty.");
        return;
      }
      if (!/^[a-z0-9_]{3,18}$/.test(name)) {
        setStatus("Username must be 3-18 chars: lowercase letters, numbers, underscore.");
        return;
      }

      const avatarUrl = avatarDataUrl?.startsWith("data:") ? null : (avatarDataUrl ?? null);

      const { error } = await supabase
        .from("profiles")
        .upsert(
          {
            id: user.id,
            username: name,
            display_name: name,
            language: postLang,
            mood,
            avatar_url: avatarUrl,
          },
          { onConflict: "id" }
        );

      if (error) {
        if (error.code === "23505") throw new Error("Username is already taken.");
        throw error;
      }

      setUsername(name);
      setDraftUsername(name);
      try {
        localStorage.setItem(LS_KEY_USER, JSON.stringify({ username: name }));
      } catch {}
      setStatus("✅ Saved to database");
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Unknown error";
      setStatus(`Error saving: ${message}`);
    }
  }

  const onPickAvatar = useCallback(async (pickedFile?: File | null) => {
    const file = pickedFile ?? avatarInputRef.current?.files?.[0];
    const userId = user?.id;

    try {
      if (!userId) {
        setStatus("Not logged in. Please login again.");
        router.replace("/login");
        return;
      }
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) {
        setStatus("Avatar too large (max 2MB).");
        return;
      }

      const ext = (file.name.split(".").pop() || file.type.split("/").pop() || "jpg").toLowerCase();
      const path = `${userId}/avatar.${ext}`;
      const cacheBuster = Date.now();

      // Remove common previous variants so there is only one active avatar path.
      await supabase.storage
        .from("avatars")
        .remove([
          `${userId}/avatar.jpg`,
          `${userId}/avatar.jpeg`,
          `${userId}/avatar.png`,
          `${userId}/avatar.webp`,
        ]);

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(path, file, {
          upsert: true,
          contentType: file.type,
          cacheControl: "0",
        });

      if (uploadError) {
        console.error(uploadError);
        setStatus("Upload failed.");
        return;
      }

      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      const publicUrl = `${data.publicUrl}?v=${cacheBuster}`;

      const { error: profileError } = await supabase
        .from("profiles")
        .upsert({ id: userId, avatar_url: publicUrl }, { onConflict: "id" });

      if (profileError) {
        console.error(profileError);
        setStatus("Could not save profile avatar.");
        return;
      }

      setAvatarDataUrl(publicUrl);
      try {
        localStorage.setItem(LS_KEY_AVATAR, publicUrl);
      } catch {}
      setStatus("Avatar updated ✅");
    } catch (e) {
      console.error(e);
      setStatus("Unexpected avatar error.");
    } finally {
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  }, [router, user?.id]);

  const removeAvatar = useCallback(async () => {
    if (!user?.id) return;

    const { error: storageError } = await supabase.storage
      .from("avatars")
      .remove([
        `${user.id}/avatar.jpg`,
        `${user.id}/avatar.jpeg`,
        `${user.id}/avatar.png`,
        `${user.id}/avatar.webp`,
      ]);

    if (storageError) {
      console.error(storageError);
    }

    const { error: profileError } = await supabase
      .from("profiles")
      .update({ avatar_url: null })
      .eq("id", user.id);

    if (profileError) {
      console.error(profileError);
      setStatus("Could not remove avatar.");
      return;
    }

    setAvatarDataUrl(undefined);
    try {
      localStorage.removeItem(LS_KEY_AVATAR);
    } catch {}
    if (avatarInputRef.current) avatarInputRef.current.value = "";
    setStatus("Avatar removed ✅");
  }, [user]);

  function handleCheck() {
    const outcome = runCheck(line1, line2, slantMode);
    setStatus(outcome.msg);
  }

  async function submitStandalonePost() {
    const l1 = clampText(line1, 160);
    const l2 = clampText(line2, 160);

    if (wordCount(l1) < 2 || wordCount(l2) < 2) {
      setStatus(postLang === "ar" ? "اكتب كلمتين على الأقل في كل سطر." : "Please use 2+ words in each line.");
      return;
    }

    const validation = validateLines(l1, l2, slantMode);
    if (!validation.ok) {
      setStatus(validation.msg);
      return;
    }

    try {
      setStatus(postLang === "ar" ? "جاري النشر..." : "Posting...");

      if (!user) {
        setStatus(postLang === "ar" ? "غير مسجل الدخول. أعد تسجيل الدخول." : "Not logged in. Please login again.");
        router.replace("/login");
        return;
      }

      await createPost({
        userId: user.id,
        username,
        avatarDataUrl,
        language: postLang,
        mood,
        line1: l1,
        line2: l2,
      });

      setLine1("");
      setLine2("");
      setStatus(postLang === "ar" ? "تم النشر ✅" : "Posted ✅");
      setRefreshKey((k) => k + 1);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e ?? "");
      setStatus(postLang === "ar" ? `خطأ في النشر: ${message}` : `Post failed: ${message}`);
    }
  }

  async function handlePost() {
    if (duetTarget) {
      await handleCreateDuet(duetTarget);
      return;
    }

    await submitStandalonePost();
  }

  function clearAllWithStatus() {
    clearAll();
    setStatus(postLang === "ar" ? "تم المسح." : "Cleared.");
  }

  function startDuet(post: Post) {
    setDuetTarget(post);
    setStatus(postLang === "ar" ? `اكتب دويتو على @${post.user}` : `Write your duet for @${post.user}`);
    composerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function cancelDuet() {
    setDuetTarget(null);
    setStatus("");
  }

  async function handleCreateDuet(parent: Post) {
    const l1 = clampText(line1, 160);
    const l2 = clampText(line2, 160);

    if (wordCount(l1) < 2 || wordCount(l2) < 2) {
      setStatus(postLang === "ar" ? "اكتب كلمتين على الأقل في كل سطر." : "Please use 2+ words in each line.");
      return;
    }

    const validation = validateLines(l1, l2, slantMode);
    if (!validation.ok) {
      setStatus(validation.msg);
      return;
    }

    if (!user) {
      setStatus(postLang === "ar" ? "غير مسجل الدخول. أعد تسجيل الدخول." : "Not logged in. Please login again.");
      router.replace("/login");
      return;
    }

    try {
      await createDuet({
        parentId: parent.id,
        userId: user.id,
        user: username,
        avatarDataUrl,
        lang: postLang,
        mood,
        line1: l1,
        line2: l2,
      });
      setLine1("");
      setLine2("");
      setDuetTarget(null);
      setStatus(postLang === "ar" ? "تم إنشاء دويتو ✅" : "Duet created ✅");
      setRefreshKey((k) => k + 1);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e ?? "");
      setStatus(postLang === "ar" ? `فشل الدويتو: ${message}` : `Duet failed: ${message}`);
    }
  }

  const stats = useMemo(() => {
    const myPosts = posts.filter((p) => p.user === username).length;
    const myDuets = duets.filter((d) => d.user === username).length;
    const myLikes =
      posts.reduce((acc, p) => acc + (p.user === username ? (p.likes || 0) : 0), 0) +
      duets.reduce((acc, d) => acc + (d.user === username ? (d.likes || 0) : 0), 0);
    return { myPosts, myDuets, myLikes };
  }, [posts, duets, username]);

  async function onLogout() {
    try {
      localStorage.removeItem(LS_KEY_AVATAR);
      localStorage.removeItem(LS_KEY_USER);
    } catch {}
    await supabase.auth.signOut();
    router.replace("/login");
  }

  return {
    authLoading,
    postLang,
    setPostLang,
    ui,
    theme,
    notifications,
    notificationsLoading,
    refetchNotifications,
    todayAttempts,
    todayScore,
    todayLeaders,
    refreshKey,
    setRefreshKey,
    username,
    avatarDataUrl,
    draftUsername,
    setDraftUsername,
    saveUsername,
    avatarInputRef,
    onPickAvatar,
    removeAvatar,
    mood,
    setMood,
    slantMode,
    setSlantMode,
    sortMode,
    setSortMode,
    stats,
    totalPages,
    loadingPosts,
    hasMorePosts,
    loadMorePosts,
    loadingMorePosts,
    sentinelRef,
    line1,
    line2,
    setLine1,
    setLine2,
    feedMode,
    setFeedMode,
    duetTarget,
    composerRef,
    searchQuery: search.query,
    setSearchQuery: search.setQuery,
    searchResults: search.results,
    searchLoading: search.loading,
    clearSearch: search.clearSearch,
    handleCheck,
    handlePost,
    status,
    clearAll: clearAllWithStatus,
    posts: visiblePosts,
    totalCount,
    likedPostIds,
    duetsByParent,
    hideDuetsFor,
    likedDuetIds,
    toggleLikePost,
    handleCreateDuet: startDuet,
    cancelDuet,
    toggleHideDuets,
    handleDeletePost,
    toggleLikeDuet,
    handleDeleteDuet,
    mounted,
    onLogout,
  };
}
