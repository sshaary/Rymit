"use client";

import { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";

function mask(value: string | null) {
  if (!value) return null;
  if (value.length <= 12) return value;
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function AuthCallbackDebugContent() {
  const searchParams = useSearchParams();

  const query = useMemo(() => {
    const entries: Array<[string, string]> = [];
    searchParams.forEach((value, key) => {
      entries.push([key, value]);
    });
    return entries;
  }, [searchParams]);

  const hashEntries = useMemo(() => {
    if (typeof window === "undefined") return [] as Array<[string, string]>;
    const hash = window.location.hash;
    if (!hash.startsWith("#")) return [] as Array<[string, string]>;
    const params = new URLSearchParams(hash.slice(1));
    const entries: Array<[string, string]> = [];
    params.forEach((value, key) => {
      entries.push([key, value]);
    });
    return entries;
  }, []);

  const important = {
    code: searchParams.get("code"),
    token_hash: searchParams.get("token_hash"),
    type: searchParams.get("type"),
    next: searchParams.get("next"),
    error: searchParams.get("error"),
  };

  return (
    <main style={{ maxWidth: 820, margin: "40px auto", padding: 16, fontFamily: "monospace" }}>
      <h1 style={{ fontFamily: "sans-serif", marginBottom: 12 }}>Auth Callback Debug</h1>
      <p style={{ fontFamily: "sans-serif" }}>
        Open your email link and replace <code>/auth/callback</code> with{" "}
        <code>/auth/callback/debug</code> to inspect params before running the real callback page.
      </p>

      <section style={{ marginTop: 20 }}>
        <h2 style={{ fontFamily: "sans-serif", fontSize: 18 }}>Important Params</h2>
        <pre style={{ background: "#111", color: "#ddd", padding: 12, borderRadius: 8 }}>
{JSON.stringify(
  {
    code: mask(important.code),
    token_hash: mask(important.token_hash),
    type: important.type,
    next: important.next,
    error: important.error,
  },
  null,
  2
)}
        </pre>
      </section>

      <section style={{ marginTop: 20 }}>
        <h2 style={{ fontFamily: "sans-serif", fontSize: 18 }}>All Query Params</h2>
        <pre style={{ background: "#111", color: "#ddd", padding: 12, borderRadius: 8 }}>
{JSON.stringify(
  query.map(([key, value]) => [key, key.includes("token") || key === "code" ? mask(value) : value]),
  null,
  2
)}
        </pre>
      </section>

      <section style={{ marginTop: 20 }}>
        <h2 style={{ fontFamily: "sans-serif", fontSize: 18 }}>Hash Params</h2>
        <pre style={{ background: "#111", color: "#ddd", padding: 12, borderRadius: 8 }}>
{JSON.stringify(
  hashEntries.map(([key, value]) => [key, key.includes("token") ? mask(value) : value]),
  null,
  2
)}
        </pre>
      </section>

      <section style={{ marginTop: 20, fontFamily: "sans-serif" }}>
        <a href="/login" style={{ color: "#2563eb" }}>
          Back to login
        </a>
      </section>
    </main>
  );
}

export default function AuthCallbackDebugPage() {
  return (
    <Suspense fallback={<main style={{ maxWidth: 820, margin: "40px auto", padding: 16 }}>Loading…</main>}>
      <AuthCallbackDebugContent />
    </Suspense>
  );
}
