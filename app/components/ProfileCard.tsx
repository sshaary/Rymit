"use client";

import type React from "react";
import { MOODS } from "@/app/home/constants";
import type { Lang, MoodKey } from "@/lib/types";

type ProfileCardProps = {
  username: string;
  avatarDataUrl?: string;
  draftUsername: string;
  setDraftUsername: (value: string) => void;
  saveUsername: () => Promise<void>;
  avatarInputRef: React.RefObject<HTMLInputElement | null>;
  onPickAvatar: (file?: File | null) => Promise<void>;
  removeAvatar: () => Promise<void>;
  postLang: Lang;
  setPostLang: (lang: Lang) => void;
  mood: MoodKey;
  setMood: (mood: MoodKey) => void;
  slantMode: boolean;
  setSlantMode: (enabled: boolean) => void;
  sortMode: "newest" | "oldest" | "most-liked";
  setSortMode: (mode: "newest" | "oldest" | "most-liked") => void;
  ui: {
    profile: string;
    save: string;
    uploadAvatar: string;
    remove: string;
    postLanguage: string;
    mood: string;
    slant: string;
  };
  stats: { myPosts: number; myDuets: number; myLikes: number };
  initials: (name: string) => string;
  onLogout: () => void;
};

export function ProfileCard({
  username,
  avatarDataUrl,
  draftUsername,
  setDraftUsername,
  saveUsername,
  avatarInputRef,
  onPickAvatar,
  removeAvatar,
  postLang,
  setPostLang,
  mood,
  setMood,
  slantMode,
  setSlantMode,
  sortMode,
  setSortMode,
  ui,
  stats,
  initials,
  onLogout,
}: ProfileCardProps) {
  return (
    <div className="mt-6 rounded-3xl border border-slate-800 bg-slate-950/50 p-5 shadow-[0_18px_60px_rgba(0,0,0,0.28)] sm:p-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          {avatarDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarDataUrl}
              alt="avatar"
              className="h-11 w-11 rounded-full object-cover border border-slate-700"
            />
          ) : (
            <div className="h-11 w-11 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-sm font-semibold">
              {initials(username)}
            </div>
          )}

          <div>
            <div className="text-sm text-slate-400">{ui.profile}</div>
            <div className="text-lg font-semibold">@{username}</div>
          </div>
        </div>

        <div className="flex items-center gap-3 text-sm text-slate-300">
          <div className="text-right">
            <div className="text-slate-400">Posts</div>
            <div className="font-semibold">{stats.myPosts}</div>
          </div>
          <div className="text-right">
            <div className="text-slate-400">Duets</div>
            <div className="font-semibold">{stats.myDuets}</div>
          </div>
          <div className="text-right">
            <div className="text-slate-400">Likes</div>
            <div className="font-semibold">{stats.myLikes}</div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-3 flex-wrap">
        <input
          value={draftUsername}
          onChange={(e) => setDraftUsername(e.target.value)}
          className="w-64 max-w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-white outline-none transition focus:border-slate-500"
          placeholder="username"
        />
        <button
          type="button"
          onClick={saveUsername}
          className="rounded-xl border border-blue-500/50 bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 active:scale-[0.99]"
        >
          {ui.save}
        </button>

        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            void onPickAvatar(e.target.files?.[0] || null);
          }}
        />

        <button
          type="button"
          onClick={() => avatarInputRef.current?.click()}
          className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm text-slate-200 transition hover:border-slate-600 hover:bg-slate-700 active:scale-[0.99]"
        >
          {ui.uploadAvatar}
        </button>

        <button
          type="button"
          onClick={() => {
            void removeAvatar();
          }}
          className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm text-slate-200 transition hover:border-slate-600 hover:bg-slate-700 active:scale-[0.99]"
        >
          {ui.remove}
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm text-slate-200 transition hover:border-slate-600 hover:bg-slate-700 active:scale-[0.99]"
        >
          Logout
        </button>
      </div>

      <div className="mt-4 flex items-center gap-4 flex-wrap text-sm">
        <div className="flex items-center gap-2">
          <span className="text-slate-400">{ui.postLanguage}</span>
          <select
            value={postLang}
            onChange={(e) => setPostLang(e.target.value as Lang)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5"
          >
            <option value="en">English</option>
            <option value="ar">Arabic</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-400">{ui.mood}</span>
          <select
            value={mood}
            onChange={(e) => setMood(e.target.value as MoodKey)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5"
          >
            {MOODS.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 select-none">
          <input
            type="checkbox"
            checked={slantMode}
            onChange={(e) => setSlantMode(e.target.checked)}
          />
          <span className="text-slate-200">{ui.slant}</span>
        </label>

        <div className="ml-auto flex items-center gap-2">
          <span className="text-slate-400">Sort:</span>
          <select
            value={sortMode}
            onChange={(e) =>
              setSortMode(
                e.target.value === "oldest"
                  ? "oldest"
                  : e.target.value === "most-liked"
                    ? "most-liked"
                    : "newest"
              )
            }
            className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="most-liked">Most liked</option>
          </select>
        </div>
      </div>
    </div>
  );
}
