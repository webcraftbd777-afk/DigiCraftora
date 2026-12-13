import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookies } from "@/lib/admin-auth";
import { sameOrigin } from "@/lib/http";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  const res = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  clearSessionCookies(res);
  return res;
}
