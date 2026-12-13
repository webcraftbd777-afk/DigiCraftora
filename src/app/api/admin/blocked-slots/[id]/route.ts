import { NextResponse } from "next/server";
import { z } from "zod";
import { withAdmin } from "@/lib/admin-auth";
import { getServiceClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export const DELETE = withAdmin<{ params: { id: string } }>(async (_req, _auth, ctx) => {
  const id = z.string().uuid().safeParse(ctx.params.id);
  if (!id.success) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  const { error } = await getServiceClient().from("blocked_slots").delete().eq("id", id.data);
  if (error) return NextResponse.json({ ok: false, error: "server_error" }, { status: 503 });
  return NextResponse.json({ ok: true });
}, { mutating: true });
