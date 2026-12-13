"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { STATUSES, SERVICES, type Status } from "@/config/site";
import { errorKey } from "@/i18n";
import { formatDateOnly } from "@/lib/time";
import { useI18n } from "../LanguageProvider";
import { StatusBadge } from "../StatusBadge";
import { AppointmentModal, type Appt } from "./AppointmentModal";
import { SchedulePanel } from "./SchedulePanel";

type ListResponse = { ok: true; appointments: Appt[]; total: number; page: number; pageSize: number; counts: Record<string, number> };

export function AdminDashboard() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [authed, setAuthed] = useState<"checking" | "yes">("checking");
  const [tab, setTab] = useState<"appointments" | "schedule">("appointments");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [service, setService] = useState("");
  const [date, setDate] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Appt | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    const p = new URLSearchParams({ page: String(page) });
    if (q.trim()) p.set("q", q.trim());
    if (status) p.set("status", status);
    if (service) p.set("service", service);
    if (date) p.set("date", date);
    try {
      const res = await fetch(`/api/admin/appointments?${p}`, { cache: "no-store" });
      if (res.status === 401 || res.status === 403) { router.replace("/admin/login"); return; }
      const d = await res.json();
      if (!res.ok || !d.ok) throw new Error(d.error);
      setData(d); setAuthed("yes");
    } catch (e) { setError(String((e as Error).message || "generic")); setAuthed("yes"); }
    finally { setLoading(false); }
  }, [page, q, status, service, date, router]);

  useEffect(() => {
    const id = setTimeout(load, q ? 300 : 0); // debounce typing in the search box
    return () => clearTimeout(id);
  }, [load, q]);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    router.replace("/admin/login"); router.refresh();
  }

  if (authed === "checking" && !error) return <div className="container-x py-12 text-slate-300" role="status">{t("common.loading")}</div>;

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const stat = (s: Status) => data?.counts[s] ?? 0;

  return (
    <div className="container-x py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-white">{t("admin.title")}</h1>
        <button className="btn btn-ghost" onClick={logout}>{t("admin.logout")}</button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {(["pending", "approved", "cancelled", "completed"] as Status[]).map((s) => (
          <button key={s} onClick={() => { setStatus(s); setTab("appointments"); setPage(1); }} className="card text-left transition hover:border-cyan/40">
            <p className="text-xs uppercase tracking-wider text-slate-400">{t(`status.${s}` as const)}</p>
            <p className="mt-1 text-3xl font-extrabold text-white">{stat(s)}</p>
          </button>
        ))}
      </div>

      <div role="tablist" className="mt-8 flex gap-2">
        {(["appointments", "schedule"] as const).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`btn ${tab === k ? "btn-primary" : "btn-ghost"}`}>{t(`admin.tab.${k}` as const)}</button>
        ))}
      </div>

      {tab === "schedule" && <SchedulePanel />}

      {tab === "appointments" && (
        <div className="mt-4 space-y-4">
          <div className="card grid gap-3 md:grid-cols-4">
            <input className="field md:col-span-2" placeholder={t("admin.search")} aria-label={t("admin.search")} value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            <select className="field" aria-label={t("admin.filter.status")} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">{t("admin.filter.status")}: {t("common.all")}</option>
              {STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}` as const)}</option>)}
            </select>
            <select className="field" aria-label={t("admin.filter.service")} value={service} onChange={(e) => { setService(e.target.value); setPage(1); }}>
              <option value="">{t("admin.filter.service")}: {t("common.all")}</option>
              {SERVICES.map((s) => <option key={s} value={s}>{t(`svc.${s}` as const)}</option>)}
            </select>
            <input type="date" className="field" aria-label={t("admin.filter.date")} value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} />
          </div>

          {error && <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-200">
            {t(errorKey(error))} <button className="underline" onClick={load}>{t("common.retry")}</button></p>}
          {loading && <p role="status" className="text-sm text-slate-400">{t("common.loading")}</p>}

          {data && data.appointments.length === 0 && !loading && <p className="card text-slate-400">{t("common.empty")}</p>}

          <ul className="space-y-2">
            {data?.appointments.map((a) => (
              <li key={a.id}>
                <button onClick={() => setSelected(a)} className="card flex w-full flex-wrap items-center justify-between gap-3 py-4 text-left transition hover:border-cyan/40">
                  <span>
                    <span className="font-mono text-sm text-cyan">{a.booking_reference}</span>
                    <span className="ml-3 font-semibold text-white">{a.customer_name}</span>
                    <span className="mt-1 block text-xs text-slate-400">
                      {t(`svc.${a.service}` as never)} · {formatDateOnly(a.appointment_date, locale)} · {a.start_time.slice(0, 5)}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    {a.change_request && <span className="rounded-full border border-violet/50 px-2 py-0.5 text-xs text-violet-200">{t("admin.changeRequest")}</span>}
                    <StatusBadge status={a.status} />
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {data && (
            <div className="flex items-center justify-between text-sm text-slate-400">
              <span>{t("admin.total", { n: data.total })}</span>
              <span className="flex items-center gap-2">
                <button className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>←</button>
                {t("admin.page", { n: `${page}/${totalPages}` })}
                <button className="btn btn-ghost" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>→</button>
              </span>
            </div>
          )}
        </div>
      )}

      {selected && <AppointmentModal appt={selected} onClose={() => setSelected(null)} onChanged={() => { setSelected(null); load(); }} />}
    </div>
  );
}
