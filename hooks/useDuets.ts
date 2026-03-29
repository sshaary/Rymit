"use client";

import { useCallback, useEffect, useState } from "react";
import { MAX_DUETS } from "@/app/home/constants";
import type { Duet, Lang, MoodKey } from "@/lib/types";
import { supabase } from "@/utils/supabase/client";

type CreateDuetParams = {
  parentId: string;
  userId: string;
  user: string;
  avatarDataUrl?: string;
  lang: Lang;
  mood: MoodKey;
  line1: string;
  line2: string;
};

type DuetRow = {
  id: string | number;
  user_id?: string | null;
  parent_id?: string | null;
  parent_post_id?: string | null;
  language?: string | null;
  lang?: string | null;
  mood?: string | null;
  line1?: string | null;
  line2?: string | null;
  created_at?: string | null;
};

type ProfileRow = {
  id: string;
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
};

type DuetLikeRow = {
  duet_id: string | number;
};

function resolveDuetParentId(row: DuetRow) {
  return String(row.parent_id ?? row.parent_post_id ?? "");
}

function resolveDuetUser(row: DuetRow, profile?: ProfileRow) {
  return profile?.username?.trim() || profile?.display_name?.trim() || String(row.user_id ?? "").slice(0, 8);
}

function mapRowToDuet(row: DuetRow, profileMap: Map<string, ProfileRow>, likeCounts: Map<string, number>): Duet {
  const userId = String(row.user_id ?? "");
  const profile = profileMap.get(userId);

  return {
    id: String(row.id),
    parentId: resolveDuetParentId(row),
    user: resolveDuetUser(row, profile),
    avatarDataUrl: profile?.avatar_url?.trim() || undefined,
    lang: row.language === "ar" || row.lang === "ar" ? "ar" : "en",
    mood: (row.mood as MoodKey) || "neutral",
    line1: row.line1 || "",
    line2: row.line2 || "",
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    likes: likeCounts.get(String(row.id)) || 0,
    likedBy: [],
  };
}

async function fetchProfiles(userIds: string[]) {
  if (userIds.length === 0) return new Map<string, ProfileRow>();

  const { data, error } = await supabase
    .from("profiles")
    .select("id,username,display_name,avatar_url")
    .in("id", userIds);

  if (error) {
    console.error("loadDuets profiles error", error);
    return new Map<string, ProfileRow>();
  }

  return new Map(((data || []) as ProfileRow[]).map((profile) => [String(profile.id), profile]));
}

async function fetchDuetLikeCounts(duetIds: string[]) {
  if (duetIds.length === 0) return new Map<string, number>();

  const { data, error } = await supabase
    .from("duet_likes")
    .select("duet_id")
    .in("duet_id", duetIds);

  if (error) {
    console.error("loadDuets like counts error", error);
    return new Map<string, number>();
  }

  const likeCounts = new Map<string, number>();
  for (const row of (data || []) as DuetLikeRow[]) {
    const duetId = String(row.duet_id);
    likeCounts.set(duetId, (likeCounts.get(duetId) || 0) + 1);
  }
  return likeCounts;
}

async function loadDuetRows() {
  let response = await supabase
    .from("duets")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(MAX_DUETS);

  if (!response.error) {
    return (response.data || []) as DuetRow[];
  }

  const message = response.error.message || "";
  const details = response.error.details || "";
  const createdAtMissing =
    message.includes("created_at") ||
    details.includes("created_at") ||
    message.includes("Could not find the 'created_at' column");

  if (!createdAtMissing) {
    console.error("loadDuets error", response.error);
    return [];
  }

  response = await supabase
    .from("duets")
    .select("*")
    .limit(MAX_DUETS);

  if (response.error) {
    console.error("loadDuets fallback error", response.error);
    return [];
  }

  return ((response.data || []) as DuetRow[]).sort((a, b) => {
    const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
    const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
    return bTime - aTime;
  });
}

async function insertDuetRow(params: CreateDuetParams) {
  const payloads = [
    {
      parent_id: params.parentId,
      user_id: params.userId,
      language: params.lang,
      mood: params.mood,
      line1: params.line1,
      line2: params.line2,
    },
    {
      parent_post_id: params.parentId,
      user_id: params.userId,
      language: params.lang,
      mood: params.mood,
      line1: params.line1,
      line2: params.line2,
    },
    {
      parent_id: params.parentId,
      user_id: params.userId,
      lang: params.lang,
      mood: params.mood,
      line1: params.line1,
      line2: params.line2,
    },
    {
      parent_post_id: params.parentId,
      user_id: params.userId,
      lang: params.lang,
      mood: params.mood,
      line1: params.line1,
      line2: params.line2,
    },
  ];

  let lastError: unknown = null;
  for (const payload of payloads) {
    const response = await supabase.from("duets").insert(payload).select("*").single<DuetRow>();
    if (!response.error) return response;
    lastError = response.error;
  }

  return {
    data: null,
    error: lastError as { message?: string } | null,
  };
}

async function insertDuetNotification(parentPostId: string, actorUserId: string, duetId: string) {
  const { data: ownerRow, error: ownerError } = await supabase
    .from("posts")
    .select("user_id")
    .eq("id", parentPostId)
    .maybeSingle<{ user_id?: string | null }>();

  if (ownerError) {
    console.error("load duet parent owner for notification error", ownerError);
    return;
  }

  const recipientUserId = ownerRow?.user_id ? String(ownerRow.user_id) : "";
  if (!recipientUserId || recipientUserId === actorUserId) return;

  const { error: notificationError } = await supabase.from("notifications").insert({
    recipient_user_id: recipientUserId,
    actor_user_id: actorUserId,
    type: "duet_created",
    post_id: parentPostId,
    duet_id: duetId,
  });

  if (notificationError) {
    console.error("insert duet notification error", notificationError);
  }
}

export function useDuets() {
  const [duets, setDuets] = useState<Duet[]>([]);

  const loadAllDuets = useCallback(async () => {
    const duetRows = await loadDuetRows();
    const userIds = [...new Set(duetRows.map((row) => String(row.user_id ?? "")).filter(Boolean))];
    const duetIds = duetRows.map((row) => String(row.id));

    const [profileMap, likeCounts] = await Promise.all([
      fetchProfiles(userIds),
      fetchDuetLikeCounts(duetIds),
    ]);

    setDuets(duetRows.map((row) => mapRowToDuet(row, profileMap, likeCounts)));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadAllDuets();
  }, [loadAllDuets]);

  const createDuet = useCallback(async (params: CreateDuetParams) => {
    const { data: inserted, error } = await insertDuetRow(params);

    if (error || !inserted) throw error ?? new Error("Could not create duet.");

    const created: Duet = {
      id: String(inserted.id),
      parentId: resolveDuetParentId(inserted) || params.parentId,
      user: params.user,
      avatarDataUrl: params.avatarDataUrl,
      lang: inserted.language === "ar" || inserted.lang === "ar" ? "ar" : params.lang,
      mood: (inserted.mood as MoodKey) || params.mood,
      line1: inserted.line1 || params.line1,
      line2: inserted.line2 || params.line2,
      createdAt: inserted.created_at ? new Date(inserted.created_at).getTime() : Date.now(),
      likes: 0,
      likedBy: [],
    };

    setDuets((prev) => {
      if (prev.some((duet) => duet.id === created.id)) return prev;
      return [created, ...prev].slice(0, MAX_DUETS);
    });

    await insertDuetNotification(params.parentId, params.userId, created.id);

    return created;
  }, []);

  const deleteDuet = useCallback(async (duetId: string) => {
    const { error } = await supabase
      .from("duets")
      .delete()
      .eq("id", duetId);

    if (error) throw error;

    setDuets((prev) => prev.filter((d) => d.id !== duetId));
  }, []);

  const deleteDuetsByParent = useCallback((postId: string) => {
    setDuets((prev) => prev.filter((d) => d.parentId !== postId));
  }, []);

  const loadDuets = useCallback(
    (postId: string) => duets.filter((d) => d.parentId === postId),
    [duets]
  );

  return {
    duets,
    setDuets,
    loadAllDuets,
    loadDuets,
    createDuet,
    deleteDuet,
    deleteDuetsByParent,
  };
}
