"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/utils/supabase/client";

const LS_KEY_LAST_LOGIN_ID = "rymit-last-login-identifier";

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  const [identifier, setIdentifier] = useState(""); // email OR username
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"password" | "magic">("password");

  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const rawNext = searchParams.get("next") || "/";
  const next = rawNext.startsWith("/") ? rawNext : "/";
  const callbackError = searchParams.get("error");

  useEffect(() => {
    if (!callbackError) return;
    setStatus(`❌ ${callbackError}`);
  }, [callbackError]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const remembered = window.localStorage.getItem(LS_KEY_LAST_LOGIN_ID)?.trim() ?? "";
    if (!remembered) return;
    setIdentifier(remembered);
    passwordInputRef.current?.focus();
  }, []);

  function getErrorMessage(err: unknown) {
    if (err instanceof Error) return err.message;
    return "Unknown error";
  }

  function normalizeIdentifier(input: string) {
    const trimmed = input.trim();
    if (!trimmed) return "";
    if (trimmed.includes("@")) return trimmed.toLowerCase();
    return trimmed.replace(/\s+/g, "").toLowerCase();
  }

  function getMagicLinkEmail(input: string) {
    const normalized = normalizeIdentifier(input);
    if (!normalized.includes("@")) {
      throw new Error("Use your email address for setup/recovery links.");
    }
    return normalized;
  }

  function rememberIdentifier(value: string) {
    if (typeof window === "undefined") return;
    const normalized = normalizeIdentifier(value);
    if (!normalized) return;
    window.localStorage.setItem(LS_KEY_LAST_LOGIN_ID, normalized);
  }

  function forgetRememberedIdentifier() {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(LS_KEY_LAST_LOGIN_ID);
  }

  async function signInWithPassword() {
    setLoading(true);
    setStatus(null);

    try {
      const normalizedIdentifier = normalizeIdentifier(identifier);
      if (!normalizedIdentifier) throw new Error("Enter your username or email.");
      if (!password.trim()) throw new Error("Enter your password.");

      const res = await fetch("/api/auth/password-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: normalizedIdentifier, password }),
      });
      const raw = await res.text();
      let data: { ok?: boolean; error?: string } = {};
      if (raw) {
        try {
          data = JSON.parse(raw) as { ok?: boolean; error?: string };
        } catch {
          throw new Error(`Login endpoint returned non-JSON response (${res.status}).`);
        }
      }

      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Login failed.");
      }

      rememberIdentifier(normalizedIdentifier);
      router.replace(next);
    } catch (err: unknown) {
      setStatus("❌ " + getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function sendMagicLink() {
    setLoading(true);
    setStatus(null);

    try {
      const email = getMagicLinkEmail(identifier);
      const rememberedId = normalizeIdentifier(identifier);
      const setPasswordNext = `/set-password?next=${encodeURIComponent(next)}&login_id=${encodeURIComponent(
        rememberedId
      )}`;

      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo:
  typeof window !== "undefined"
    ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(setPasswordNext)}`
    : undefined,
        },
      });

      if (error) throw error;

      rememberIdentifier(rememberedId);
      setStatus("✅ Setup link sent. Check your email.");
    } catch (err: unknown) {
      setStatus("❌ " + getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 420, margin: "60px auto", padding: 16 }}>
        <h1 style={{ fontSize: 28, marginBottom: 12 }}>Login</h1>

      <input
        value={identifier}
        onChange={(e) => setIdentifier(e.target.value)}
        placeholder="Email or username"
        style={{ width: "100%", padding: 10, marginBottom: 12 }}
      />

      {mode === "password" && (
        <input
          ref={passwordInputRef}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          style={{ width: "100%", padding: 10, marginBottom: 12 }}
        />
      )}

      {mode === "password" ? (
        <button
          onClick={signInWithPassword}
          disabled={loading}
          style={{ width: "100%", padding: 10 }}
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      ) : (
        <button
          onClick={sendMagicLink}
          disabled={loading}
          style={{ width: "100%", padding: 10 }}
        >
          {loading ? "Sending..." : "Send setup link"}
        </button>
      )}

      <div style={{ marginTop: 12 }}>
        {identifier && (
          <button
            onClick={() => {
              setIdentifier("");
              forgetRememberedIdentifier();
              setStatus(null);
            }}
            style={{
              background: "none",
              border: "none",
              color: "#666",
              cursor: "pointer",
              marginRight: 8,
            }}
          >
            Use another account
          </button>
        )}
        <button
          onClick={() =>
            setMode(mode === "password" ? "magic" : "password")
          }
          style={{
            background: "none",
            border: "none",
            color: "#666",
            cursor: "pointer",
          }}
        >
          {mode === "password"
            ? "Use magic link to set password"
            : "Back to password login"}
        </button>
      </div>

      {status && (
        <p style={{ marginTop: 12 }}>
          {status}
        </p>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div style={{ maxWidth: 420, margin: "60px auto", padding: 16 }}>Loading...</div>}>
      <LoginPageContent />
    </Suspense>
  );
}
