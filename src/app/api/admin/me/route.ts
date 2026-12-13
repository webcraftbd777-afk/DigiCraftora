import { NextResponse } from "next/server";
import { withAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";
export const GET = withAdmin(async (_req, auth) => NextResponse.json({ ok: true, email: auth.email ?? null }));
