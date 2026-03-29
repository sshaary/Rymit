"use client";

import { useEffect, useState } from "react";
import { LS_KEY_ATTEMPTS, LS_KEY_SCORES } from "@/app/home/constants";
import { dateKeyToday, rhymeDecision, safeJsonParse, wordCount } from "@/app/home/utils";
import type { Lang } from "@/lib/types";
import { supabase } from "@/utils/supabase/client";

type UserCounts = Record<string, number>;
type LangCounts = Partial<Record<Lang, UserCounts>>;
type DailyCounts = Record<string, LangCounts>;

function getScoresObj() {
  return safeJsonParse<DailyCounts>(localStorage.getItem(LS_KEY_SCORES), {});
}

function getAttemptsObj() {
  return safeJsonParse<DailyCounts>(localStorage.getItem(LS_KEY_ATTEMPTS), {});
}

function bumpAttempt(lang: Lang, user: string) {
  const dk = dateKeyToday();
  const all = getAttemptsObj();
  all[dk] = all[dk] || {};
  all[dk][lang] = all[dk][lang] || {};
  all[dk][lang]![user] = (all[dk][lang]![user] || 0) + 1;
  try {
    localStorage.setItem(LS_KEY_ATTEMPTS, JSON.stringify(all));
  } catch {}
}

function addScore(lang: Lang, user: string, delta: number) {
  const dk = dateKeyToday();
  const all = getScoresObj();
  all[dk] = all[dk] || {};
  all[dk][lang] = all[dk][lang] || {};
  all[dk][lang]![user] = (all[dk][lang]![user] || 0) + delta;
  try {
    localStorage.setItem(LS_KEY_SCORES, JSON.stringify(all));
  } catch {}
}

function readTodayScore(lang: Lang, user: string) {
  const dk = dateKeyToday();
  const all = getScoresObj();
  return Number(all?.[dk]?.[lang]?.[user] || 0);
}

function readTodayAttempts(lang: Lang, user: string) {
  const dk = dateKeyToday();
  const all = getAttemptsObj();
  return Number(all?.[dk]?.[lang]?.[user] || 0);
}

export function useRhymeEngine(postLang: Lang, username: string, mounted: boolean) {
  const [refreshKey, setRefreshKey] = useState(0);
  const [todayLeaders, setTodayLeaders] = useState<{ user: string; score: number }[]>([]);

  const todayScore = mounted ? readTodayScore(postLang, username) : 0;
  const todayAttempts = mounted ? readTodayAttempts(postLang, username) : 0;

  useEffect(() => {
    if (!mounted) return;

    let active = true;

    async function loadLeaderboard() {
      const { data, error } = await supabase
        .from("leaderboard_total_likes")
        .select("username,total_likes")
        .order("total_likes", { ascending: false })
        .limit(10);

      if (!active) return;
      if (error) {
        console.error("loadLeaderboard error", error);
        setTodayLeaders([]);
        return;
      }

      console.log("leaderboard_total_likes", data);

      const leaders = ((data || []) as Array<{ username: string | null; total_likes: number | null }>).map((row) => ({
        user: row.username?.trim() || "unknown",
        score: Number(row.total_likes || 0),
      }));

      setTodayLeaders(leaders);
    }

    void loadLeaderboard();

    return () => {
      active = false;
    };
  }, [mounted, refreshKey]);

  function validateLines(line1: string, line2: string, slantMode: boolean) {
    const l1 = (line1 || "").trim();
    const l2 = (line2 || "").trim();

    if (wordCount(l1) < 2 || wordCount(l2) < 2) {
      return {
        ok: false,
        msg: postLang === "ar" ? "اكتب كلمتين على الأقل في كل سطر." : "Please use 2+ words in each line.",
      };
    }

    const res = rhymeDecision({ line1: l1, line2: l2, lang: postLang, slant: slantMode });
    if (!res.ok) {
      return {
        ok: false,
        msg:
          postLang === "ar"
            ? "جرّب تعديل آخر كلمة لتصبح قافية."
            : "Try changing the last word so it rhymes (or enable slant mode).",
      };
    }

    return { ok: true, msg: "" };
  }

  function runCheck(line1: string, line2: string, slantMode: boolean) {
    const l1 = (line1 || "").trim();
    const l2 = (line2 || "").trim();

    if (wordCount(l1) < 2 || wordCount(l2) < 2) {
      bumpAttempt(postLang, username);
      setRefreshKey((k) => k + 1);
      return {
        ok: false,
        msg: postLang === "ar" ? "اكتب كلمتين على الأقل في كل سطر." : "Please use 2+ words in each line.",
      };
    }

    bumpAttempt(postLang, username);

    const res = rhymeDecision({ line1: l1, line2: l2, lang: postLang, slant: slantMode });
    if (!res.ok) {
      setRefreshKey((k) => k + 1);
      return { ok: false, msg: postLang === "ar" ? "لا توجد قافية بعد." : "Not rhyming yet." };
    }

    if (res.kind === "perfect") {
      addScore(postLang, username, 2);
      const extra = res.detail ? ` (${res.detail})` : "";
      setRefreshKey((k) => k + 1);
      return { ok: true, msg: postLang === "ar" ? `قافية مثالية ✅${extra}` : `Perfect rhyme ✅${extra}` };
    }

    addScore(postLang, username, 1);
    const extra = res.detail ? ` (${res.detail})` : "";
    setRefreshKey((k) => k + 1);
    return { ok: true, msg: postLang === "ar" ? `قافية مرنة ✅${extra}` : `Slant rhyme ✅${extra}` };
  }

  return {
    refreshKey,
    setRefreshKey,
    todayScore,
    todayAttempts,
    todayLeaders,
    validateLines,
    runCheck,
  };
}
