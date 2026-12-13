"use client";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { DEFAULT_TZ } from "@/config/site";
import { errorKey } from "@/i18n";
import { todayInTz } from "@/lib/time";
import { BookingSummary, type PublicBooking } from "./BookingSummary";
import { useI18n } from "./LanguageProvider";

type Creds = { token?: string; email?: string };
const CHANGEABLE = ["pending", "approved", "reschedule_requested"];

export function ManageView() {
  const { t } = useI18n();
  const [ref, setRef] = useState(useSearchParams().get("ref") ?? "");
  const [email, setEmail] = useState("");
  const [creds, setCreds] = useState<Creds>({});
  const [booking, setBooking] = useState<PublicBooking | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mode, setMode] = useState<"none" | "cancel" | "reschedule">("none");
  const [note, setNote] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState<{ time: string }[]>([]);

  const headers = (c: Creds): Record<string, string> => ({
    ...(c.token ? { "x-booking-token": c.token } : {}), ...(c.email ? { "x-booking-email": c.email } : {}),
  });

  const lookup = useCallback(async (r: string, c: Creds) => {
    setBusy(true); setError(null);
    try {
      const res = await fetch(`/api/bookings/lookup?ref=${encodeURIComponent(r.trim().toUpperCase())}`, { headers: headers(c), cache: "no-store" });
      const d = await res.json();
      if (res.ok && d.ok) { setBooking(d.booking); setCreds(c); }
      else { setBooking(null); setError(d.error === "validation" ? "not_found" : String(d.error ?? "generic")); }
    } catch { setError("generic"); } finally { setBusy(false); }
  }, []);

  useEffect(() => {
    const tok = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("t");
    if (ref && tok) lookup(ref, { token: tok });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mode !== "reschedule" || !date) { setSlots([]); return; }
    let live = true;
    fetch(`/api/slots?date=${date}`, { cache: "no-store" }).then((r) => r.json())
      .then((d) => { if (live) setSlots(d.ok ? d.slots : []); }).catch(() => live && setSlots([]));
    setTime("");
    return () => { live = false; };
  }, [date, mode]);

  function onLookup(e: FormEvent) {
    e.preventDefault(); setNotice(null);
    lookup(ref, { email: email.trim() });
  }

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!booking) return;
    setBusy(true); setError(null); setNotice(null);
    const isCancel = mode === "cancel";
    try {
      const res = await fetch(`/api/bookings/${isCancel ? "cancel" : "reschedule"}-request`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref: booking.reference, ...creds, note, ...(isCancel ? {} : { date, time }) }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.ok) {
        setNotice(t(isCancel ? "manage.cancelDone" : "manage.rescheduleDone"));
        setMode("none"); setNote("");
        await lookup(booking.reference, creds);
      } else setError(d.error === "validation" ? "invalid_slot" : String(d.error ?? "generic"));
    } catch { setError("generic"); } finally { setBusy(false); }
  }

  const canChange = booking && CHANGEABLE.includes(booking.status);

  return (
    <div className="container-x max-w-2xl py-12">
      <h1 className="text-3xl font-extrabold text-white">{t("manage.title")}</h1>
      <p className="mt-2 text-slate-300">{t("manage.sub")}</p>

      {!booking && (
        <form onSubmit={onLookup} className="card mt-6 space-y-4">
          <div><label htmlFor="ref" className="label">{t("manage.ref")}</label>
            <input id="ref" className="field font-mono" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="DC-XXXXXXXXXX" required /></div>
          <div><label htmlFor="mail" className="label">{t("f.email")}</label>
            <input id="mail" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></div>
          <button className="btn btn-primary" disabled={busy}>{busy ? t("common.loading") : t("manage.lookup")}</button>
        </form>
      )}

      {error && <p role="alert" className="mt-4 rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-200">{t(errorKey(error))}</p>}
      {notice && <p role="status" className="mt-4 rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3 text-sm text-emerald-200">{notice}</p>}

      {booking && (
        <div className="card mt-6">
          <BookingSummary b={booking} />
          {canChange && mode === "none" && (
            <div className="mt-4 flex flex-wrap gap-3">
              <button className="btn btn-ghost" onClick={() => setMode("reschedule")}>{t("manage.rescheduleBtn")}</button>
              <button className="btn btn-danger" onClick={() => setMode("cancel")}>{t("manage.cancelBtn")}</button>
            </div>
          )}
          {canChange && mode !== "none" && (
            <form onSubmit={send} className="mt-4 space-y-4 border-t border-white/10 pt-4">
              {mode === "reschedule" && (
                <>
                  <div><label htmlFor="nd" className="label">{t("manage.newDate")}</label>
                    <input id="nd" type="date" className="field" min={todayInTz(DEFAULT_TZ)} value={date} onChange={(e) => setDate(e.target.value)} required /></div>
                  {date && (
                    <div><label htmlFor="nt" className="label">{t("manage.newTime")}</label>
                      <select id="nt" className="field" value={time} onChange={(e) => setTime(e.target.value)} required>
                        <option value="">{t("admin.pickSlot")}</option>
                        {slots.map((s) => <option key={s.time} value={s.time}>{s.time}</option>)}
                      </select>
                      {slots.length === 0 && <p className="mt-1 text-xs text-slate-400">{t("f.noSlots")}</p>}
                    </div>
                  )}
                </>
              )}
              <div><label htmlFor="nn" className="label">{t("manage.note")}</label>
                <textarea id="nn" className="field" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></div>
              <div className="flex gap-3">
                <button className="btn btn-primary" disabled={busy || (mode === "reschedule" && !time)}>{t("manage.send")}</button>
                <button type="button" className="btn btn-ghost" onClick={() => setMode("none")}>{t("common.cancel")}</button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
