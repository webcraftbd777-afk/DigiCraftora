"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { DEFAULT_TZ, METHODS, SERVICES } from "@/config/site";
import { errorKey as errKey } from "@/i18n";
import { todayInTz } from "@/lib/time";
import { useI18n } from "./LanguageProvider";

type Slot = { time: string; end: string };
type SlotsState = "idle" | "loading" | "error" | "ready";

export function BookingForm() {
  const { t } = useI18n();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "", service: "", method: "whatsapp", date: "", time: "", description: "", website: "" });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotsState, setSlotsState] = useState<SlotsState>("idle");
  const reqId = useRef(0);
  const minDate = todayInTz(DEFAULT_TZ);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function loadSlots(date: string) {
    const id = ++reqId.current;
    setSlots([]); setSlotsState("loading");
    try {
      const res = await fetch(`/api/slots?date=${encodeURIComponent(date)}`, { cache: "no-store" });
      const data = await res.json();
      if (id !== reqId.current) return; // a newer request superseded this one
      if (!res.ok || !data.ok) throw new Error("slots");
      setSlots(data.slots); setSlotsState("ready");
    } catch {
      if (id === reqId.current) setSlotsState("error");
    }
  }

  useEffect(() => {
    if (form.date) { set("time", ""); loadSlots(form.date); } else { setSlots([]); setSlotsState("idle"); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.date]);

  function localValidate(): Record<string, string> {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = "required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = "invalid_email";
    if (!/^\+?\d{7,15}$/.test(form.phone.replace(/[\s\-().]/g, ""))) e.phone = "invalid_phone";
    if (!form.service) e.service = "required";
    if (!form.date) e.date = "invalid_date"; else if (form.date < minDate) e.date = "invalid_date";
    if (!form.time) e.time = "invalid_time";
    if (form.description.length > 1000) e.description = "too_long";
    return e;
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    setFormError(null);
    const local = localValidate();
    setFields(local);
    if (Object.keys(local).length) { setFormError(t("f.fixErrors")); return; }
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name, email: form.email, phone: form.phone, service: form.service,
          method: form.method, date: form.date, time: form.time, description: form.description, website: form.website }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        // Success is shown only because the server confirmed the database save.
        router.push(`/booking/confirmation?ref=${encodeURIComponent(data.reference)}#t=${encodeURIComponent(data.token)}`);
        return;
      }
      if (data.error === "validation" && data.fields) { setFields(data.fields); setFormError(t("f.fixErrors")); }
      else {
        setFormError(t(errKey(String(data.error))));
        if (data.error === "slot_taken" || data.error === "invalid_slot") { set("time", ""); loadSlots(form.date); }
      }
    } catch {
      setFormError(t("err.booking_failed"));
    } finally {
      setSubmitting(false);
    }
  }

  const fe = (k: string) => (fields[k] ? t(errKey(fields[k])) : null);

  return (
    <div className="container-x max-w-3xl py-12">
      <h1 className="text-3xl font-extrabold text-white md:text-4xl">{t("book.title")}</h1>
      <p className="mt-2 text-slate-300">{t("book.sub")}</p>

      <form onSubmit={onSubmit} noValidate className="card mt-8 space-y-6" aria-describedby={formError ? "form-error" : undefined}>
        {formError && <div id="form-error" role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-200">{formError}</div>}

        <div className="grid gap-5 md:grid-cols-2">
          <Field id="name" label={t("f.name")} error={fe("name")}>
            <input id="name" className="field" autoComplete="name" maxLength={100} value={form.name}
              aria-invalid={!!fields.name} onChange={(e) => set("name", e.target.value)} required />
          </Field>
          <Field id="email" label={t("f.email")} error={fe("email")}>
            <input id="email" type="email" className="field" autoComplete="email" maxLength={254} value={form.email}
              aria-invalid={!!fields.email} onChange={(e) => set("email", e.target.value)} required />
          </Field>
          <Field id="phone" label={t("f.phone")} error={fe("phone")}>
            <input id="phone" type="tel" className="field" autoComplete="tel" inputMode="tel" maxLength={25} value={form.phone}
              aria-invalid={!!fields.phone} onChange={(e) => set("phone", e.target.value)} required />
          </Field>
          <Field id="service" label={t("f.service")} error={fe("service")}>
            <select id="service" className="field" value={form.service} aria-invalid={!!fields.service}
              onChange={(e) => set("service", e.target.value)} required>
              <option value="">{t("f.selectService")}</option>
              {SERVICES.map((s) => <option key={s} value={s}>{t(`svc.${s}` as const)}</option>)}
            </select>
          </Field>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <Field id="date" label={t("f.date")} error={fe("date")}>
            <input id="date" type="date" className="field" min={minDate} value={form.date}
              aria-invalid={!!fields.date} onChange={(e) => set("date", e.target.value)} required />
          </Field>
          <Field id="method" label={t("f.method")}>
            <select id="method" className="field" value={form.method} onChange={(e) => set("method", e.target.value)}>
              {METHODS.map((m) => <option key={m} value={m}>{t(`method.${m}` as const)}</option>)}
            </select>
          </Field>
        </div>

        <fieldset aria-describedby="slots-status">
          <legend className="label">{t("f.time")}</legend>
          <div id="slots-status" aria-live="polite" className="text-sm text-slate-400">
            {slotsState === "idle" && t("f.selectDateFirst")}
            {slotsState === "loading" && t("f.loadingSlots")}
            {slotsState === "error" && (
              <span className="text-red-300">{t("f.slotsError")}{" "}
                <button type="button" className="underline" onClick={() => loadSlots(form.date)}>{t("common.retry")}</button></span>
            )}
            {slotsState === "ready" && slots.length === 0 && t("f.noSlots")}
          </div>
          {slots.length > 0 && (
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6" role="radiogroup" aria-label={t("f.time")}>
              {slots.map((s) => (
                <label key={s.time} className={`cursor-pointer rounded-xl border px-2 py-2 text-center text-sm font-medium transition has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-cyan ${form.time === s.time ? "border-cyan bg-cyan/15 text-white shadow-glow" : "border-white/15 bg-white/5 text-slate-200 hover:border-cyan/50"}`}>
                  <input type="radio" name="time" value={s.time} checked={form.time === s.time} onChange={() => set("time", s.time)} className="sr-only" />
                  {s.time}
                </label>
              ))}
            </div>
          )}
          {fe("time") && <p className="err" role="alert">{fe("time")}</p>}
          <p className="mt-2 text-xs text-slate-500">{t("f.timezone", { tz: DEFAULT_TZ })}</p>
        </fieldset>

        <Field id="description" label={t("f.description")} error={fe("description")} hint={`${t("f.descHint")} (${form.description.length}/1000)`}>
          <textarea id="description" className="field min-h-28" maxLength={1000} value={form.description}
            onChange={(e) => set("description", e.target.value)} />
        </Field>

        {/* Honeypot: hidden from people and assistive tech; bots tend to fill it in. */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set("website", e.target.value)} /></label>
        </div>

        <button type="submit" className="btn btn-primary w-full md:w-auto" disabled={submitting}>
          {submitting ? t("f.submitting") : t("f.submit")}
        </button>
      </form>
    </div>
  );
}

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string | null; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && <p className="err" role="alert">{error}</p>}
    </div>
  );
}
