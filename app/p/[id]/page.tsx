"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { formatDateLatn, initials } from "@/app/home/utils";
import type { MoodKey, Post } from "@/lib/types";
import { supabase } from "@/utils/supabase/client";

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

export default function PublicPostPage() {
  const params = useParams<{ id: string }>();
  const postId = decodeURIComponent(params.id || "").trim();

  const [loading, setLoading] = useState(Boolean(postId));
  const [notFound, setNotFound] = useState(!postId);
  const [post, setPost] = useState<Post | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadPost() {
      const { data, error } = await supabase
        .from("posts_with_profiles")
        .select("id,user_id,language,mood,line1,line2,created_at,likes_count,username,display_name,avatar_url")
        .eq("id", postId)
        .maybeSingle<PostRow>();

      if (cancelled) return;

      if (error || !data) {
        if (error) console.error("public post load error", error);
        setPost(null);
        setNotFound(true);
        setLoading(false);
        return;
      }

      const { data: likeRows, error: likeError } = await supabase
        .from("post_likes")
        .select("post_id")
        .eq("post_id", postId);

      if (cancelled) return;

      if (likeError) {
        console.error("public post like count error", likeError);
      }

      const likeCount = ((likeRows || []) as PostLikeRow[]).length;
      setPost(mapRowToPost({ ...data, likes_count: likeCount || data.likes_count || 0 }));
      setNotFound(false);
      setLoading(false);
    }

    if (!postId) return;
    void loadPost();

    return () => {
      cancelled = true;
    };
  }, [postId]);

  if (loading) {
    return (
      <main className="min-h-screen bg-black px-6 py-10 text-white">
        <div className="mx-auto max-w-3xl rounded-3xl border border-slate-800 bg-slate-950/50 p-6 text-slate-400">
          Loading post...
        </div>
      </main>
    );
  }

  if (notFound || !post) {
    return (
      <main className="min-h-screen bg-black px-6 py-10 text-white">
        <div className="mx-auto max-w-3xl rounded-3xl border border-slate-800 bg-slate-950/50 p-6">
          <div className="text-xl font-semibold text-slate-100">Post not found</div>
          <div className="mt-2 text-slate-400">We couldn&apos;t find that post.</div>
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

  const isRTL = post.lang === "ar";

  return (
    <main className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700"
          >
            Back to feed
          </Link>
          <Link
            href={`/u/${encodeURIComponent(post.user)}`}
            className="inline-flex rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700"
          >
            View @{post.user}
          </Link>
        </div>

        <div className="mt-6 rounded-3xl border border-slate-800 bg-slate-950/50 p-5 shadow-[0_18px_55px_rgba(0,0,0,0.24)] sm:p-6">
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
                <Link
                  href={`/u/${encodeURIComponent(post.user)}`}
                  className="block truncate text-sm font-semibold text-slate-100 transition hover:text-slate-300"
                >
                  @{post.user}
                </Link>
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
      </div>
    </main>
  );
}
