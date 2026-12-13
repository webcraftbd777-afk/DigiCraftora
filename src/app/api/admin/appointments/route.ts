import { NextResponse } from "next/server";
import { withAdmin } from "@/lib/admin-auth";
import { STATUSES } from "@/config/site";
import { sanitizeSearch } from "@/lib/booking-service";
import { getServiceClient } from "@/lib/supabase/admin";
import { isValidDateString } from "@/lib/time";

export const dynamic = "force-dynamic";
const SERVICE_SET = new Set(["web_design","ecommerce","salon_booking","logo_design","digital_marketing","seo","domain_hosting","other"]);

export const GET = withAdmin(async (req) => {
  const sp = req.nextUrl.searchParams;
  const db = getServiceClient();
  const status = sp.get("status") ?? "";
  const service = sp.get("service") ?? "";
  const date = sp.get("date") ?? "";
  const q = sanitizeSearch(sp.get("q") ?? "");
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  const pageSize = 25;

  let query = db.from("appointments").select(
    "id,booking_reference,customer_name,customer_email,customer_phone,service,appointment_date,start_time,end_time,timezone,meeting_method,project_description,status,change_request,change_request_note,requested_start_at,created_at",
    { count: "exact" },
  );
  if ((STATUSES as readonly string[]).includes(status)) query = query.eq("status", status);
  if (SERVICE_SET.has(service)) query = query.eq("service", service);
  if (isValidDateString(date)) query = query.eq("appointment_date", date);
  if (q) {
    const p = `%${q}%`;
    query = query.or(`booking_reference.ilike.${p},customer_name.ilike.${p},customer_email.ilike.${p},customer_phone.ilike.${p}`);
  }
  const { data, error, count } = await query
    .order("appointment_date", { ascending: false }).order("start_time", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);
  if (error) return NextResponse.json({ ok: false, error: "server_error" }, { status: 503 });

  const counts: Record<string, number> = {};
  const results = await Promise.all(STATUSES.map((s) =>
    db.from("appointments").select("id", { count: "exact", head: true }).eq("status", s)));
  STATUSES.forEach((s, i) => { counts[s] = results[i].count ?? 0; });

  return NextResponse.json({ ok: true, appointments: data ?? [], total: count ?? 0, page, pageSize, counts });
});
