"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/utils/supabase/client";

const LS_KEY_LAST_LOGIN_ID = "rymit-last-login-identifier";

function SetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const rawNext = searchParams.get("next") || "/";
  const next = rawNext.startsWith("/") ? rawNext : "/";
  const loginId = searchParams.get("login_id")?.trim() || "";

  // Make sure user has a session (they should arrive here after magic-link callback)
  useEffect(() => {
    let alive = true;

    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!alive) return;

      if (!data.session) {
        router.replace("/login");
      }
    })();

    return () => {
      alive = false;
    };
  }, [router]);

  async function savePassword() {
    setStatus(null);

    if (password.length < 8) {
      setStatus("Password must be at least 8 characters.");
      return;
    }
    if (password !== password2) {
      setStatus("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      // 1) Set password in Supabase Auth
      const { error: pwErr } = await supabase.auth.updateUser({ password });
      if (pwErr) throw pwErr;

      // 2) Mark profile as having a password (so next time you can use password login)
      const {
        data: { user },
        error: userErr,
      } = await supabase.auth.getUser();

      if (userErr) throw userErr;
      if (!user) throw new Error("No user session found.");

      const { error: profErr } = await supabase
        .from("profiles")
        .upsert({ id: user.id, has_password: true }, { onConflict: "id" });

      if (profErr) throw profErr;

      if (typeof window !== "undefined" && loginId) {
        window.localStorage.setItem(LS_KEY_LAST_LOGIN_ID, loginId.toLowerCase());
      }

      setStatus("✅ Password saved. Redirecting...");
      setTimeout(() => router.replace(next), 700);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Unknown error";
      setStatus(`❌ ${message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 420, margin: "60px auto", padding: 16 }}>
      <h1 style={{ fontSize: 28, marginBottom: 12 }}>Set your password</h1>
      <p style={{ opacity: 0.8, marginBottom: 16 }}>
        This is required only once after your first magic-link login.
      </p>

      <label style={{ display: "block", marginBottom: 6 }}>New password</label>
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="At least 8 characters"
        style={{ width: "100%", padding: 10, marginBottom: 12 }}
      />

      <label style={{ display: "block", marginBottom: 6 }}>Confirm password</label>
      <input
        type="password"
        value={password2}
        onChange={(e) => setPassword2(e.target.value)}
        placeholder="Repeat password"
        style={{ width: "100%", padding: 10, marginBottom: 12 }}
      />

      <button
        onClick={savePassword}
        disabled={loading}
        style={{
          width: "100%",
          padding: 10,
          cursor: "pointer",
          opacity: loading ? 0.7 : 1,
        }}
      >
        {loading ? "Saving..." : "Save password"}
      </button>

      {status && <p style={{ marginTop: 12 }}>{status}</p>}
    </div>
  );
}

export default function SetPasswordPage() {
  return (
    <Suspense fallback={<div style={{ maxWidth: 420, margin: "60px auto", padding: 16 }}>Loading...</div>}>
      <SetPasswordContent />
    </Suspense>
  );
}
