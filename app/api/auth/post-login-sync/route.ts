import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function POST(req: NextRequest) {
  const cookiesToApply: Array<{ name: string; value: string; options?: Parameters<NextResponse["cookies"]["set"]>[2] }> = [];

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookiesToApply.push({ name, value, options });
          });
        },
      },
    }
  );

  const jsonWithCookies = (body: unknown, init?: ResponseInit) => {
    const response = NextResponse.json(body, init);
    cookiesToApply.forEach(({ name, value, options }) => {
      response.cookies.set(name, value, options);
    });
    return response;
  };

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return jsonWithCookies(
      { ok: false, error: "No authenticated user session." },
      { status: 401 }
    );
  }

  const { data: existingProfile, error: selectError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (selectError) {
    return jsonWithCookies(
      { ok: false, error: `Profile lookup failed: ${selectError.message}` },
      { status: 400 }
    );
  }

  if (existingProfile?.id) {
    return jsonWithCookies(
      { ok: true, userId: user.id, profileCreated: false },
      undefined
    );
  }

  const { error: insertError } = await supabase.from("profiles").insert({ id: user.id });
  if (insertError) {
    return jsonWithCookies(
      {
        ok: false,
        error: `Profile create failed: ${insertError.message}`,
      },
      { status: 400 }
    );
  }

  return jsonWithCookies(
    { ok: true, userId: user.id, profileCreated: true },
    undefined
  );
}
