/** Minimal in-memory stand-in for the Supabase client, enough for booking-service. */
type Row = Record<string, unknown>;
export type FakeData = {
  settings?: Row; hours?: Row[]; appointments?: Row[]; blocked?: Row[];
  rpc?: (name: string, args: Row) => { data: unknown; error: unknown };
  failTables?: string[];
};

export const DEFAULT_SETTINGS = {
  id: 1, timezone: "Asia/Kolkata", slot_minutes: 30, buffer_minutes: 0, min_notice_hours: 0, max_advance_days: 60,
};
export const DEFAULT_HOURS = [0, 1, 2, 3, 4, 5, 6].map((d) => ({
  weekday: d, is_open: d !== 0, opening_time: "10:00:00", closing_time: "18:00:00",
}));

export function makeDb(data: FakeData = {}) {
  const calls: { rpc: { name: string; args: Row }[]; updates: { table: string; patch: Row }[]; inserts: { table: string; row: Row }[] } =
    { rpc: [], updates: [], inserts: [] };
  const tables: Record<string, Row[]> = {
    booking_settings: [data.settings ?? DEFAULT_SETTINGS],
    business_hours: data.hours ?? DEFAULT_HOURS,
    appointments: data.appointments ?? [],
    blocked_slots: data.blocked ?? [],
    appointment_events: [],
  };

  function builder(table: string) {
    let rows = [...(tables[table] ?? [])];
    let mode: "select" | "update" = "select";
    let patch: Row = {};
    let single: "single" | "maybe" | null = null;
    const b: Record<string, unknown> = {
      select: () => b,
      insert: (row: Row) => { calls.inserts.push({ table, row }); return Promise.resolve({ data: null, error: null }); },
      update: (p: Row) => { mode = "update"; patch = p; return b; },
      eq: (c: string, v: unknown) => { rows = rows.filter((r) => r[c] === v); return b; },
      in: (c: string, vs: unknown[]) => { rows = rows.filter((r) => vs.includes(r[c])); return b; },
      lt: (c: string, v: string) => { rows = rows.filter((r) => String(r[c]) < v); return b; },
      gt: (c: string, v: string) => { rows = rows.filter((r) => String(r[c]) > v); return b; },
      order: () => b,
      single: () => { single = "single"; return b; },
      maybeSingle: () => { single = "maybe"; return b; },
      then: (resolve: (v: unknown) => unknown) => {
        if (data.failTables?.includes(table)) return resolve({ data: null, error: { message: "db down" } });
        if (mode === "update") { calls.updates.push({ table, patch }); rows.forEach((r) => Object.assign(r, patch)); return resolve({ data: rows, error: null }); }
        if (single === "single") return resolve(rows[0] ? { data: rows[0], error: null } : { data: null, error: { message: "none" } });
        if (single === "maybe") return resolve({ data: rows[0] ?? null, error: null });
        return resolve({ data: rows, error: null });
      },
    };
    return b;
  }

  const db = {
    from: (t: string) => builder(t),
    rpc: (name: string, args: Row) => {
      calls.rpc.push({ name, args });
      return Promise.resolve(data.rpc ? data.rpc(name, args) : { data: { ok: true }, error: null });
    },
  };
  return { db: db as never, calls, tables };
}

/** Next Monday-to-Saturday date at least `days` ahead, as YYYY-MM-DD (UTC calendar math). */
export function futureOpenDate(days = 3): string {
  const d = new Date(Date.now() + days * 86400_000);
  while (d.getUTCDay() === 0) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
