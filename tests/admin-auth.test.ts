import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/admin", () => ({
  getServiceClient: () => ({
    auth: { getUser: async (t: string) => (t === "good" ? { data: { user: { id: "u1", email: "a@b.c" } }, error: null } : { data: { user: null }, error: { message: "bad" } }) },
    from: () => ({ select: () => ({ eq: (_c: string, id: string) => ({ maybeSingle: async () => ({ data: id === "u1" ? { user_id: "u1" } : null, error: null }) }) }) }),
  }),
  getAnonClient: () => ({ auth: { refreshSession: async () => ({ data: { session: null, user: null }, error: { message: "bad" } }) } }),
}));

import { GET as me } from "@/app/api/admin/me/route";
import { PATCH as patchAppt } from "@/app/api/admin/appointments/[id]/route";
import { DELETE as delBlock } from "@/app/api/admin/blocked-slots/[id]/route";
import { GET as listAppts } from "@/app/api/admin/appointments/route";

const req = (url: string, init: RequestInit & { cookie?: string } = {}) =>
  new NextRequest(`http://localhost${url}`, { ...init, headers: { host: "localhost", ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.headers ?? {}) } });

describe("admin endpoints enforce authentication", () => {
  it("returns 401 with no session", async () => {
    expect((await me(req("/api/admin/me"), undefined as never)).status).toBe(401);
    expect((await listAppts(req("/api/admin/appointments"), undefined as never)).status).toBe(401);
    expect((await patchAppt(req("/api/admin/appointments/x", { method: "PATCH", body: "{}" }), { params: { id: "x" } })).status).toBe(401);
    expect((await delBlock(req("/api/admin/blocked-slots/x", { method: "DELETE" }), { params: { id: "x" } })).status).toBe(401);
  });
  it("returns 401 for an invalid or forged token", async () => {
    expect((await me(req("/api/admin/me", { cookie: "dc_at=forged" }), undefined as never)).status).toBe(401);
  });
  it("accepts a valid admin session", async () => {
    const res = await me(req("/api/admin/me", { cookie: "dc_at=good" }), undefined as never);
    expect(res.status).toBe(200);
  });
  it("rejects cross-origin state changes even with a valid session", async () => {
    const r = req("/api/admin/appointments/x", { method: "PATCH", cookie: "dc_at=good", body: "{}", headers: { origin: "https://evil.example" } });
    expect((await patchAppt(r, { params: { id: "x" } })).status).toBe(403);
  });
});
