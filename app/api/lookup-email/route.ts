import { NextResponse } from "next/server";

export async function GET(req: Request) {
  void req;
  return NextResponse.json(
    { error: "Username lookup is disabled. Use email login." },
    { status: 403 }
  );
}
