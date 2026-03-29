import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

type PasswordLoginBody = {
  identifier?: string;
  password?: string;
};

function normalizeIdentifier(input: string) {
  const trimmed = input.trim();
  if (!trimmed) return "";

  if (trimmed.includes("@")) {
    return trimmed.toLowerCase();
  }

  return trimmed.replace(/\s+/g, "").toLowerCase();
}

async function resolveEmailForIdentifier(identifier: string): Promise<string> {
  if (identifier.includes("@")) return identifier;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const admin = createClient(supabaseUrl, serviceKey);

  const { data: profileRows, error: profileError } = await admin
    .from("profiles")
    .select("id")
    .eq("username", identifier)
    .limit(2);

  if (profileError) {
    throw new Error("Unable to resolve username.");
  }

  if (!profileRows || profileRows.length === 0) {
    throw new Error("Invalid username or password.");
  }

  if (profileRows.length > 1) {
    console.warn("Duplicate username rows detected for", identifier);
    throw new Error("Username is ambiguous. Please use email.");
  }

  const userId = String(profileRows[0].id ?? "");
  if (!userId) {
    throw new Error("Invalid username or password.");
  }

  const { data: authUserData, error: authUserError } = await admin.auth.admin.getUserById(userId);
  if (authUserError) {
    throw new Error("Unable to resolve username.");
  }

  const email = authUserData.user?.email?.trim().toLowerCase();
  if (!email) {
    throw new Error("This account does not have a login email.");
  }

  return email;
}

export async function POST(req: NextRequest) {
  let body: PasswordLoginBody;
  try {
    body = (await req.json()) as PasswordLoginBody;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }

  const identifier = normalizeIdentifier(body.identifier ?? "");
  const password = (body.password ?? "").trim();

  if (!identifier || !password) {
    return NextResponse.json(
      { ok: false, error: "Identifier and password are required." },
      { status: 400 }
    );
  }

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

  try {
    const email = await resolveEmailForIdentifier(identifier);
    const {
      data: { user },
      error,
    } = await supabase.auth.signInWithPassword({ email, password });

    if (error || !user) {
      return jsonWithCookies(
        { ok: false, error: "Invalid username/email or password." },
        { status: 401 }
      );
    }

    return jsonWithCookies(
      { ok: true, userId: user.id },
      undefined
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Login failed.";
    const status = message.includes("Invalid username or password") ? 401 : 400;
    return jsonWithCookies({ ok: false, error: message }, { status });
  }
}
