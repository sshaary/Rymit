"use client";

import Link from "next/link";
import { MOODS } from "@/app/home/constants";
import type { Duet, Post } from "@/lib/types";
import { DuetCard } from "./DuetCard";

type PostCardProps = {
  post: Post;
  mounted: boolean;
  username: string;
  liked: boolean;
  duetsForPost: Duet[];
  hideDuets: boolean;
  likedDuetIds: Set<string>;
  onToggleLike: (postId: string) => void;
  onCreateDuet: (post: Post) => void;
  onToggleHideDuets: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onToggleLikeDuet: (duetId: string) => void;
  onDeleteDuet: (duetId: string) => void;
  ui: {
    liked: string;
    like: string;
    duet: string;
    hideDuets: string;
    showDuets: string;
    delete: string;
    deleteDuet: string;
  };
  formatDateLatn: (ms: number) => string;
  initials: (name: string) => string;
};

export function PostCard({
  post,
  mounted,
  username,
  liked,
  duetsForPost,
  hideDuets,
  likedDuetIds,
  onToggleLike,
  onCreateDuet,
  onToggleHideDuets,
  onDeletePost,
  onToggleLikeDuet,
  onDeleteDuet,
  ui,
  formatDateLatn,
  initials,
}: PostCardProps) {
  const isRTL = post.lang === "ar";

  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-950/50 p-5 shadow-[0_18px_55px_rgba(0,0,0,0.24)] transition hover:border-slate-700 sm:p-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          {post.avatarDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={post.avatarDataUrl}
              alt="avatar"
              className="h-10 w-10 rounded-full object-cover border border-slate-700 shadow-sm"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-sm font-semibold shadow-sm">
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
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span>{mounted ? formatDateLatn(post.createdAt) : ""}</span>
              <span className="hidden text-slate-700 sm:inline">•</span>
              <span className="rounded-full border border-slate-800 bg-slate-900/80 px-2 py-0.5 text-[11px] text-slate-400">
                {MOODS.find((m) => m.key === post.mood)?.label || "Neutral"}
              </span>
            </div>
          </div>
        </div> 

        <div className="flex items-center gap-2 flex-wrap justify-end">
          <button
            type="button"
            onClick={() => onToggleLike(post.id)}
            className={`rounded-xl border px-3.5 py-2 text-sm font-medium transition active:scale-[0.99] ${
              liked
                ? "border-pink-500/60 bg-pink-600/20 text-pink-100"
                : "border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-600 hover:bg-slate-700"
            }`}
          >
            ❤️ {liked ? ui.liked : ui.like} ({post.likes || 0})
          </button>

          <button
            type="button"
            onClick={() => onCreateDuet(post)}
            className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700 active:scale-[0.99]"
          >
            {ui.duet}
          </button>

          <button
            type="button"
            onClick={() => onToggleHideDuets(post.id)}
            className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700 active:scale-[0.99]"
          >
            {hideDuets ? ui.showDuets : ui.hideDuets} ({duetsForPost.length})
          </button>

          {post.user === username && (
            <button
              type="button"
              onClick={() => onDeletePost(post.id)}
              className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700 active:scale-[0.99]"
            >
              {ui.delete}
            </button>
          )}
        </div>
      </div>

      <div
        dir={isRTL ? "rtl" : "ltr"}
        className={`mt-5 rounded-2xl border border-slate-800/80 bg-slate-950/70 px-4 py-4 whitespace-pre-line ${isRTL ? "text-right" : "text-left"}`}
      >
        <div className="text-base leading-7 text-slate-100">{post.line1}</div>
        <div className="mt-2 text-base leading-7 text-slate-300">{post.line2}</div>
      </div>

      {!hideDuets && duetsForPost.length > 0 && (
        <div className="mt-5 border-t border-slate-700/60 pt-4 flex flex-col gap-2">
          {duetsForPost.map((duet) => (
            <DuetCard
              key={duet.id}
              duet={duet}
              mounted={mounted}
              username={username}
              dLiked={likedDuetIds.has(String(duet.id))}
              onToggleLike={onToggleLikeDuet}
              onDelete={onDeleteDuet}
              ui={{ liked: ui.liked, like: ui.like, deleteDuet: ui.deleteDuet }}
              formatDateLatn={formatDateLatn}
              initials={initials}
            />
          ))}
        </div>
      )}
    </div>
  );
}
