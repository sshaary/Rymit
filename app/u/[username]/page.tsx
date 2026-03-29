"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { formatDateLatn, initials } from "@/app/home/utils";
import type { MoodKey, Post } from "@/lib/types";
import { supabase } from "@/utils/supabase/client";

type ProfileRow = {
  id: string;
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
};

type PostRow = {
  id: string;
  user_id: string;
  language: string;
  mood: string | null;
  line1: string | null;
  line2: string | null;
  created_at: string | null;
  likes_count: number | null;
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
};

type PostLikeRow = {
  post_id: string;
};

function mapRowToPost(row: PostRow): Post {
  return {
    id: String(row.id),
    user: row.username?.trim() || row.display_name?.trim() || String(row.user_id).slice(0, 8),
    avatarDataUrl: row.avatar_url?.trim() || undefined,
    lang: row.language === "ar" ? "ar" : "en",
    mood: (row.mood as MoodKey) || "neutral",
    line1: row.line1 || "",
    line2: row.line2 || "",
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    likes: typeof row.likes_count === "number" ? row.likes_count : 0,
    likedBy: [],
  };
}

export default function PublicProfilePage() {
  const params = useParams<{ username: string }>();
  const usernameParam = decodeURIComponent(params.username || "").trim().toLowerCase();

  const [loading, setLoading] = useState(Boolean(usernameParam));
  const [notFound, setNotFound] = useState(!usernameParam);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [duetCount, setDuetCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadProfilePage() {
      setLoading(true);
      setNotFound(false);

      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("id,username,display_name,avatar_url")
        .eq("username", usernameParam)
        .maybeSingle<ProfileRow>();

      if (cancelled) return;

      if (profileError || !profileData) {
        if (profileError) console.error("public profile load error", profileError);
        setProfile(null);
        setPosts([]);
        setDuetCount(0);
        setNotFound(true);
        setLoading(false);
        return;
      }

      const userId = String(profileData.id);

      const [{ data: postRows, error: postError }, { count: duetTotal, error: duetError }] = await Promise.all([
        supabase
          .from("posts_with_profiles")
          .select("id,user_id,language,mood,line1,line2,created_at,likes_count,username,display_name,avatar_url")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),
        supabase
          .from("duets")
          .select("*", { count: "exact", head: true })
          .eq("user_id", userId),
      ]);

      if (cancelled) return;

      if (postError) {
        console.error("public profile posts error", postError);
      }

      if (duetError) {
        console.error("public profile duets error", duetError);
      }

      const rawPosts = (postRows || []) as PostRow[];
      const postIds = rawPosts.map((row) => String(row.id));

      let likeCounts = new Map<string, number>();
      if (postIds.length > 0) {
        const { data: likeRows, error: likeError } = await supabase
          .from("post_likes")
          .select("post_id")
          .in("post_id", postIds);

        if (cancelled) return;

        if (likeError) {
          console.error("public profile like counts error", likeError);
        } else {
          likeCounts = new Map<string, number>();
          for (const row of (likeRows || []) as PostLikeRow[]) {
            const postId = String(row.post_id);
            likeCounts.set(postId, (likeCounts.get(postId) || 0) + 1);
          }
        }
      }

      setProfile(profileData);
      setPosts(
        rawPosts.map((row) =>
          mapRowToPost({
            ...row,
            likes_count: likeCounts.get(String(row.id)) ?? row.likes_count ?? 0,
          })
        )
      );
      setDuetCount(duetTotal || 0);
      setLoading(false);
    }

    if (!usernameParam) return;

    void loadProfilePage();

    return () => {
      cancelled = true;
    };
  }, [usernameParam]);

  const stats = useMemo(() => {
    const totalLikes = posts.reduce((acc, post) => acc + (post.likes || 0), 0);
    return {
      posts: posts.length,
      duets: duetCount,
      likes: totalLikes,
    };
  }, [duetCount, posts]);

  const displayName = profile?.username?.trim() || profile?.display_name?.trim() || usernameParam;
  const avatarUrl = profile?.avatar_url?.trim();

  if (loading) {
    return (
      <main className="min-h-screen bg-black px-6 py-10 text-white">
        <div className="mx-auto max-w-3xl rounded-3xl border border-slate-800 bg-slate-950/50 p-6 text-slate-400">
          Loading profile...
        </div>
      </main>
    );
  }

  if (notFound) {
    return (
      <main className="min-h-screen bg-black px-6 py-10 text-white">
        <div className="mx-auto max-w-3xl rounded-3xl border border-slate-800 bg-slate-950/50 p-6">
          <div className="text-xl font-semibold text-slate-100">Profile not found</div>
          <div className="mt-2 text-slate-400">We couldn&apos;t find @{usernameParam}.</div>
          <Link
            href="/"
            className="mt-5 inline-flex rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700"
          >
            Back to feed
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-3xl px-6 py-10">
        <Link
          href="/"
          className="inline-flex rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700"
        >
          Back to feed
        </Link>

        <div className="mt-6 rounded-3xl border border-slate-800 bg-slate-950/50 p-5 shadow-[0_18px_60px_rgba(0,0,0,0.28)] sm:p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt="avatar"
                  className="h-14 w-14 rounded-full border border-slate-700 object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-base font-semibold">
                  {initials(displayName)}
                </div>
              )}

              <div>
                <div className="text-sm text-slate-400">Public profile</div>
                <div className="text-2xl font-semibold text-slate-100">@{displayName}</div>
              </div>
            </div>

            <div className="flex items-center gap-4 text-sm text-slate-300">
              <div className="text-right">
                <div className="text-slate-400">Posts</div>
                <div className="font-semibold">{stats.posts}</div>
              </div>
              <div className="text-right">
                <div className="text-slate-400">Duets</div>
                <div className="font-semibold">{stats.duets}</div>
              </div>
              <div className="text-right">
                <div className="text-slate-400">Likes</div>
                <div className="font-semibold">{stats.likes}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10">
          <div className="text-xs font-medium uppercase tracking-[0.24em] text-slate-500">Posts</div>
          <h2 className="mt-2 text-2xl font-semibold text-slate-100">@{displayName}&apos;s posts</h2>
        </div>

        <div className="mt-5 space-y-5">
          {posts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-950/40 px-5 py-8 text-center text-slate-400">
              No posts yet.
            </div>
          ) : (
            posts.map((post) => {
              const isRTL = post.lang === "ar";

              return (
                <div
                  key={post.id}
                  className="rounded-3xl border border-slate-800 bg-slate-950/50 p-5 shadow-[0_18px_55px_rgba(0,0,0,0.24)] sm:p-6"
                >
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-3 min-w-0">
                      {post.avatarDataUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={post.avatarDataUrl}
                          alt="avatar"
                          className="h-10 w-10 rounded-full border border-slate-700 object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-sm font-semibold">
                          {initials(post.user)}
                        </div>
                      )}

                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-slate-100">@{post.user}</div>
                        <div className="mt-1 text-xs text-slate-500">
                          {formatDateLatn(post.createdAt)} · {post.likes || 0} likes
                        </div>
                      </div>
                    </div>
                  </div>

                  <div
                    dir={isRTL ? "rtl" : "ltr"}
                    className={`mt-5 rounded-2xl border border-slate-800/80 bg-slate-950/70 px-4 py-4 whitespace-pre-line ${isRTL ? "text-right" : "text-left"}`}
                  >
                    <div className="text-base leading-7 text-slate-100">{post.line1}</div>
                    <div className="mt-2 text-base leading-7 text-slate-300">{post.line2}</div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </main>
  );
}
