"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/utils/supabase/client";

type UserResult = {
  type: "user";
  id: string;
  username: string;
  avatarUrl?: string;
};

type PostResult = {
  type: "post";
  id: string;
  username: string;
  avatarUrl?: string;
  line1: string;
  line2: string;
};

export type SearchResult = UserResult | PostResult;

type ProfileRow = {
  id: string;
  username?: string | null;
  avatar_url?: string | null;
};

type PostRow = {
  id: string;
  username?: string | null;
  avatar_url?: string | null;
  line1?: string | null;
  line2?: string | null;
};

export function useSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  const updateQuery = useCallback((value: string) => {
    setQuery(value);
    if (!value.trim()) {
      setResults([]);
      setLoading(false);
    }
  }, []);

  const runSearch = useCallback(async (rawQuery: string) => {
    const normalized = rawQuery.trim();

    if (!normalized) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const [usersResponse, postsResponse] = await Promise.all([
      supabase
        .from("profiles")
        .select("id,username,avatar_url")
        .ilike("username", `%${normalized}%`)
        .order("username", { ascending: true })
        .limit(5),
      supabase
        .from("posts_with_profiles")
        .select("id,username,avatar_url,line1,line2")
        .or(`line1.ilike.%${normalized}%,line2.ilike.%${normalized}%`)
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    if (usersResponse.error) {
      console.error("search users error", usersResponse.error);
    }

    if (postsResponse.error) {
      console.error("search posts error", postsResponse.error);
    }

    const userResults: UserResult[] = ((usersResponse.data || []) as ProfileRow[])
      .filter((row) => row.username?.trim())
      .map((row) => ({
        type: "user",
        id: String(row.id),
        username: row.username!.trim(),
        avatarUrl: row.avatar_url?.trim() || undefined,
      }));

    const postResults: PostResult[] = ((postsResponse.data || []) as PostRow[]).map((row) => ({
      type: "post",
      id: String(row.id),
      username: row.username?.trim() || "unknown",
      avatarUrl: row.avatar_url?.trim() || undefined,
      line1: row.line1 || "",
      line2: row.line2 || "",
    }));

    setResults([...userResults, ...postResults]);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!query.trim()) return;

    const timeoutId = window.setTimeout(() => {
      void runSearch(query);
    }, 200);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [query, runSearch]);

  const clearSearch = useCallback(() => {
    setQuery("");
    setResults([]);
    setLoading(false);
  }, []);

  return {
    query,
    setQuery: updateQuery,
    results,
    loading,
    clearSearch,
    runSearch,
  };
}
