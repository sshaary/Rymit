"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/utils/supabase/client";

export function useAuthGate() {
  const router = useRouter();
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    let isAuthSubscriptionActive = true;

    async function check() {
      const { data } = await supabase.auth.getSession();
      if (!isAuthSubscriptionActive) return;

      if (!data.session) {
        setUser(null);
        router.replace("/login");
        return;
      }

      setUser(data.session.user);
      setAuthLoading(false);
    }

    check();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setUser(null);
        router.replace("/login");
      } else {
        setUser(session.user);
      }
    });

    return () => {
      isAuthSubscriptionActive = false;
      sub.subscription.unsubscribe();
    };
  }, [router]);

  return { authLoading, user, router };
}
