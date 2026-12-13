import { NextRequest } from "next/server";
import { fail, guard, json, readJson, validationFail } from "@/lib/http";
import { getServiceClient } from "@/lib/supabase/admin";
import { requestCancel } from "@/lib/booking-service";
import { cancelRequestSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const blocked = guard(req, "cancel", 10, 10 * 60_000);
  if (blocked) return blocked;
  const body = await readJson(req);
  if (body === null) return fail("invalid_json", 400);
  const parsed = cancelRequestSchema.safeParse(body);
  if (!parsed.success) return validationFail(parsed.error);
  const d = parsed.data;
  const res = await requestCancel(getServiceClient(), d.ref, { token: d.token, email: d.email }, d.note);
  if (!res.ok) {
    const status = res.error === "not_found" ? 404 : res.error === "db_error" ? 503 : 422;
    return fail(res.error, status);
  }
  return json({ ok: true });
}
