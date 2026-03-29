"use client";

import Link from "next/link";
import type { Duet } from "@/lib/types";

type DuetCardProps = {
  duet: Duet;
  mounted: boolean;
  username: string;
  dLiked: boolean;
  onToggleLike: (duetId: string) => void;
  onDelete: (duetId: string) => void;
  ui: { liked: string; like: string; deleteDuet: string };
  formatDateLatn: (ms: number) => string;
  initials: (name: string) => string;
};

export function DuetCard({
  duet,
  mounted,
  username,
  dLiked,
  onToggleLike,
  onDelete,
  ui,
  formatDateLatn,
  initials,
}: DuetCardProps) {
  const did = String(duet.id);
  const duetRTL = duet.lang === "ar";

  return (
    <div className="bg-slate-950/40 border border-slate-700/50 rounded-lg p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          {duet.avatarDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={duet.avatarDataUrl}
              alt="avatar"
              className="h-7 w-7 rounded-full object-cover border border-slate-700"
            />
          ) : (
            <div className="h-7 w-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-semibold">
              {initials(duet.user)}
            </div>
          )}

          <div className="text-sm text-slate-300">
            <Link
              href={`/u/${encodeURIComponent(duet.user)}`}
              className="font-semibold transition hover:text-slate-100"
            >
              @{duet.user}
            </Link>
            <span className="text-slate-500"> · {mounted ? formatDateLatn(duet.createdAt) : ""}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleLike(did)}
            className={`px-3 py-2 rounded-lg border text-sm ${
              dLiked
                ? "bg-pink-600/20 border-pink-500 text-pink-200"
                : "bg-slate-800 border-slate-700 hover:bg-slate-700 text-slate-200"
            }`}
          >
            ❤️ {dLiked ? ui.liked : ui.like} ({duet.likes || 0})
          </button>

          {duet.user === username && (
            <button
              type="button"
              onClick={() => onDelete(duet.id)}
              className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 hover:bg-slate-700 text-sm"
            >
              {ui.deleteDuet}
            </button>
          )}
        </div>
      </div>

      <div dir={duetRTL ? "rtl" : "ltr"} className={`mt-2 whitespace-pre-line ${duetRTL ? "text-right" : "text-left"}`}>
        <div>{duet.line1}</div>
        <div>{duet.line2}</div>
      </div>
    </div>
  );
}
