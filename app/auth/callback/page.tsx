"use client";

import { Suspense, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/utils/supabase/client";
import type { EmailOtpType } from "@supabase/supabase-js";

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hasRunRef = useRef(false);

  useEffect(() => {
    if (hasRunRef.current) return;
    hasRunRef.current = true;

    async function run() {
      const rawNext = searchParams.get("next") || "/";
      const next = rawNext.startsWith("/") ? rawNext : "/";
      const loginErrorUrl = (message: string) =>
        `/login?next=${encodeURIComponent(next)}&error=${encodeURIComponent(message)}`;

      async function postLoginSync() {
        try {
          const res = await fetch("/api/auth/post-login-sync", { method: "POST" });
          if (!res.ok) {
            const data = (await res.json().catch(() => ({}))) as { error?: string };
            console.warn("post-login-sync failed", data.error || res.statusText);
          }
        } catch (e) {
          console.warn("post-login-sync request failed", e);
        }
      }

      async function finishSuccess() {
        await postLoginSync();
        router.replace(next);
      }

      // Supabase may redirect with explicit error params.
      const explicitError =
        searchParams.get("error_description") ||
        searchParams.get("error") ||
        searchParams.get("error_code");
      if (explicitError) {
        router.replace(loginErrorUrl(explicitError));
        return;
      }

      // PKCE flow: Supabase sends ?code=... to the callback route.
      const code = searchParams.get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
          await finishSuccess();
          return;
        }
        router.replace(loginErrorUrl(error.message));
        return;
      }

      // Email OTP / magic-link flow may send token_hash + type in query params.
      const tokenHash = searchParams.get("token_hash");
      const token = searchParams.get("token");
      const email = searchParams.get("email");
      const type = searchParams.get("type");
      if (tokenHash && type) {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: type as EmailOtpType,
        });

        if (!error) {
          await finishSuccess();
          return;
        }

        router.replace(loginErrorUrl(error.message));
        return;
      }

      // Some Supabase flows/custom templates may pass token instead of token_hash.
      if (token && type) {
        let errorMessage: string | null = null;

        if (email) {
          const { error } = await supabase.auth.verifyOtp({
            email,
            token,
            type: type as EmailOtpType,
          });

          if (!error) {
            await finishSuccess();
            return;
          }
          errorMessage = error.message;
        }

        if (!email) {
          // Compatibility fallback: some links pass token under "token" but value behaves like token_hash.
          const { error } = await supabase.auth.verifyOtp({
            token_hash: token,
            type: type as EmailOtpType,
          });

          if (!error) {
            await finishSuccess();
            return;
          }
          errorMessage = error.message;
        }

        router.replace(loginErrorUrl(errorMessage || "Unable to verify magic link."));
        return;
      }

      // Optional fallback for older hash-based links.
      const hash = typeof window !== "undefined" ? window.location.hash : "";
      if (hash && hash.startsWith("#")) {
        const params = new URLSearchParams(hash.slice(1));
        const access_token = params.get("access_token");
        const refresh_token = params.get("refresh_token");

        if (access_token && refresh_token) {
          const { error } = await supabase.auth.setSession({
            access_token,
            refresh_token,
          });

          if (!error) {
            await finishSuccess();
            return;
          }

          router.replace(loginErrorUrl(error.message));
          return;
        }
      }

      // If callback params were stripped but a session already exists, continue.
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session) {
        await finishSuccess();
        return;
      }

      router.replace(loginErrorUrl("missing_token"));
    }

    void run();
  }, [router, searchParams]);

  return (
    <div style={{ maxWidth: 520, margin: "80px auto", padding: 16 }}>
      <h2>Signing you in…</h2>
      <p>Please wait.</p>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div style={{ maxWidth: 520, margin: "80px auto", padding: 16 }}>
          <h2>Signing you in…</h2>
          <p>Please wait.</p>
        </div>
      }
    >
      <AuthCallbackContent />
    </Suspense>
  );
}
