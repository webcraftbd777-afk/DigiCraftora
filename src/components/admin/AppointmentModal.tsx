"use client";
import { useEffect, useState } from "react";
import { DEFAULT_TZ, type Status } from "@/config/site";
import { errorKey } from "@/i18n";
import { formatInTz, formatDateOnly, todayInTz } from "@/lib/time";
import { useI18n } from "../LanguageProvider";
import { StatusBadge } from "../StatusBadge";

export type Appt = {
  id: string; booking_reference: string; customer_name: string; customer_email: string; customer_phone: string;
  service: string; appointment_date: string; start_time: string; end_time: string; timezone: string;
  meeting_method: string; project_description: string | null; status: Status;
  change_request: string | null; change_request_note: string | null; requested_start_at: string | null;
};
type Action = "approve" | "reject" | "cancel" | "complete" | "reschedule";

const ALLOWED: Record<Status, Action[]> = {
  pending: ["approve", "reject", "reschedule", "cancel"],
  approved: ["complete", "reschedule", "cancel"],
  reschedule_requested: ["approve", "reschedule", "cancel"],
  rejected: [], cancelled: [], completed: [],
};

export function AppointmentModal({ appt, onClose, onChanged }: { appt: Appt; onClose: () => void; onChanged: () => void }) {
  const { t, locale } = useI18n();
  const [pending, setPending] = useState<Action | null>(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState<{ time: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (pending !== "reschedule" || !date) { setSlots([]); return; }
    let live = true;
    setTime("");
    fetch(`/api/slots?date=${date}`, { cache: "no-store" }).then((r) => r.json())
      .then((d) => live && setSlots(d.ok ? d.slots : [])).catch(() => live && setSlots([]));
    return () => { live = false; };
  }, [date, pending]);

  async function run() {
    if (!pending) return;
    setBusy(true); setError(null);
    try {
      const res = await fetch(`/api/admin/appointments/${appt.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: pending, confirm: true, ...(pending === "reschedule" ? { date, time } : {}) }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.ok) { onChanged(); return; }
      setError(t(errorKey(d.error === "invalid_status" ? "not_changeable" : String(d.error ?? "generic"))));
    } catch { setError(t("err.generic")); } finally { setBusy(false); }
  }

  const label = (a: Action) => t(`admin.${a}` as const);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="appt-title" onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-white/10 bg-deep p-6 shadow-glow sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="appt-title" className="font-mono text-lg font-bold text-cyan">{appt.booking_reference}</h2>
            <div className="mt-1"><StatusBadge status={appt.status} /></div>
          </div>
          <button className="btn btn-ghost" onClick={onClose} aria-label={t("common.close")}>✕</button>
        </div>

        <dl className="mt-4 space-y-3 text-sm">
          <Row k={t("admin.customer")}>
            {appt.customer_name}<br />
            <a className="text-cyan" href={`mailto:${appt.customer_email}`}>{appt.customer_email}</a><br />
            <a className="text-cyan" href={`tel:${appt.customer_phone}`}>{appt.customer_phone}</a>
          </Row>
          <Row k={t("conf.service")}>{t(`svc.${appt.service}` as never)}</Row>
          <Row k={t("admin.when")}>{formatDateOnly(appt.appointment_date, locale)}, {appt.start_time.slice(0, 5)}–{appt.end_time.slice(0, 5)} ({appt.timezone})</Row>
          <Row k={t("conf.method")}>{t(`method.${appt.meeting_method}` as never)}</Row>
          <Row k={t("admin.description")}>
            {appt.project_description ? <span className="whitespace-pre-wrap break-words">{appt.project_description}</span> : <span className="text-slate-500">{t("admin.noDescription")}</span>}
          </Row>
          {appt.change_request && (
            <Row k={t("admin.changeRequest")}>
              <span className="text-violet-200">{appt.change_request === "cancel" ? t("manage.cancelPending") : t("manage.reschedulePending")}</span>
              {appt.requested_start_at && <><br />{t("admin.requestedTime")}: {formatInTz(appt.requested_start_at, appt.timezone || DEFAULT_TZ, locale)}</>}
              {appt.change_request_note && <><br /><span className="whitespace-pre-wrap break-words">{appt.change_request_note}</span></>}
            </Row>
          )}
        </dl>

        {error && <p role="alert" className="mt-4 rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}

        {!pending && ALLOWED[appt.status].length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {ALLOWED[appt.status].map((a) => (
              <button key={a} className={`btn ${a === "cancel" || a === "reject" ? "btn-danger" : a === "approve" ? "btn-primary" : "btn-ghost"}`}
                onClick={() => { setPending(a); setError(null); }}>{label(a)}</button>
            ))}
          </div>
        )}

        {pending && (
          <div className="mt-5 space-y-3 rounded-xl border border-white/10 bg-white/5 p-4">
            {pending === "reschedule" && (
              <>
                <div><label className="label" htmlFor="rd">{t("admin.newDate")}</label>
                  <input id="rd" type="date" className="field" min={todayInTz(DEFAULT_TZ)} value={date} onChange={(e) => setDate(e.target.value)} /></div>
                {date && (
                  <div><label className="label" htmlFor="rt">{t("admin.newTime")}</label>
                    <select id="rt" className="field" value={time} onChange={(e) => setTime(e.target.value)}>
                      <option value="">{t("admin.pickSlot")}</option>
                      {slots.map((s) => <option key={s.time} value={s.time}>{s.time}</option>)}
                    </select>
                    {slots.length === 0 && <p className="mt-1 text-xs text-slate-400">{t("f.noSlots")}</p>}
                  </div>
                )}
              </>
            )}
            <p className="text-sm text-slate-200" role="alert">{t("admin.confirmAction", { action: label(pending).toLowerCase() })}</p>
            <div className="flex gap-2">
              <button className="btn btn-primary" disabled={busy || (pending === "reschedule" && !time)} onClick={run}>{busy ? t("common.loading") : t("common.confirm")}</button>
              <button className="btn btn-ghost" disabled={busy} onClick={() => setPending(null)}>{t("common.cancel")}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return <div className="grid gap-1 sm:grid-cols-[8rem_1fr]"><dt className="text-slate-400">{k}</dt><dd className="text-white">{children}</dd></div>;
}
