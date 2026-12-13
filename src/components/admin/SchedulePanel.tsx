"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { DEFAULT_TZ } from "@/config/site";
import { errorKey } from "@/i18n";
import { formatInTz, todayInTz } from "@/lib/time";
import { useI18n } from "../LanguageProvider";

type Settings = { slotMinutes: number; bufferMinutes: number; minNoticeHours: number; maxAdvanceDays: number; timezone: string };
type Hours = { weekday: number; isOpen: boolean; opening: string; closing: string };
type Blocked = { id: string; start_at: string; end_at: string; reason: string | null };

export function SchedulePanel() {
  const { t, locale } = useI18n();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [hours, setHours] = useState<Hours[]>([]);
  const [blocked, setBlocked] = useState<Blocked[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [kind, setKind] = useState<"date" | "range" | "period">("date");
  const [bd, setBd] = useState(todayInTz(DEFAULT_TZ));
  const [bd2, setBd2] = useState(todayInTz(DEFAULT_TZ));
  const [bs, setBs] = useState("10:00");
  const [be, setBe] = useState("12:00");
  const [reason, setReason] = useState("");

  const fail = (code: string) => setMsg({ ok: false, text: t(errorKey(code)) });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/schedule", { cache: "no-store" });
      const d = await res.json();
      if (!res.ok || !d.ok) throw new Error(d.error);
      setSettings(d.settings); setHours(d.hours); setBlocked(d.blocked);
    } catch { fail("generic"); } finally { setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { load(); }, [load]);

  async function saveSchedule(e: FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setMsg(null);
    const { timezone: _tz, ...rest } = settings; void _tz;
    const res = await fetch("/api/admin/schedule", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: rest, hours }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok && d.ok) setMsg({ ok: true, text: t("admin.saved") }); else fail(String(d.error ?? "generic"));
  }

  async function addBlock(e: FormEvent) {
    e.preventDefault(); setMsg(null);
    const body = kind === "date" ? { type: "date", date: bd, reason }
      : kind === "range" ? { type: "range", date: bd, startTime: bs, endTime: be, reason }
      : { type: "period", startDate: bd, endDate: bd2, reason };
    const res = await fetch("/api/admin/blocked-slots", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok && d.ok) { setReason(""); setMsg({ ok: true, text: t("admin.saved") }); load(); } else fail(String(d.error ?? "generic"));
  }

  async function removeBlock(id: string) {
    const res = await fetch(`/api/admin/blocked-slots/${id}`, { method: "DELETE" });
    if (res.ok) load(); else fail("generic");
  }

  if (loading) return <p className="mt-4 text-slate-300" role="status">{t("common.loading")}</p>;
  if (!settings) return <p role="alert" className="mt-4 text-red-200">{msg?.text}</p>;

  const num = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setSettings({ ...settings, [k]: Number(e.target.value) });
  const setHour = (i: number, patch: Partial<Hours>) => setHours(hours.map((h, j) => (j === i ? { ...h, ...patch } : h)));

  return (
    <div className="mt-4 space-y-6">
      {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-xl border p-3 text-sm ${msg.ok ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200" : "border-red-400/40 bg-red-500/10 text-red-200"}`}>{msg.text}</p>}

      <form onSubmit={saveSchedule} className="card space-y-6">
        <section>
          <h2 className="text-lg font-bold text-white">{t("admin.settings")}</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <NumField id="sm" label={t("admin.slotMinutes")} value={settings.slotMinutes} min={15} max={240} onChange={num("slotMinutes")} />
            <NumField id="bm" label={t("admin.bufferMinutes")} value={settings.bufferMinutes} min={0} max={120} onChange={num("bufferMinutes")} />
            <NumField id="mn" label={t("admin.minNotice")} value={settings.minNoticeHours} min={0} max={720} onChange={num("minNoticeHours")} />
            <NumField id="ma" label={t("admin.maxAdvance")} value={settings.maxAdvanceDays} min={1} max={365} onChange={num("maxAdvanceDays")} />
          </div>
          <p className="mt-2 text-xs text-slate-500">{settings.timezone}</p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-white">{t("admin.hours")}</h2>
          <div className="mt-3 space-y-2">
            {hours.map((h, i) => (
              <div key={h.weekday} className="grid grid-cols-[7rem_auto_1fr_1fr] items-center gap-3 text-sm">
                <span className="font-medium text-white">{t(`day.${h.weekday}` as never)}</span>
                <label className="flex items-center gap-2"><input type="checkbox" checked={h.isOpen} onChange={(e) => setHour(i, { isOpen: e.target.checked })} />{t("admin.open")}</label>
                <input type="time" className="field" aria-label={`${t("admin.opening")} ${t(`day.${h.weekday}` as never)}`} value={h.opening} disabled={!h.isOpen} onChange={(e) => setHour(i, { opening: e.target.value })} />
                <input type="time" className="field" aria-label={`${t("admin.closing")} ${t(`day.${h.weekday}` as never)}`} value={h.closing} disabled={!h.isOpen} onChange={(e) => setHour(i, { closing: e.target.value })} />
              </div>
            ))}
          </div>
        </section>
        <button className="btn btn-primary">{t("common.save")}</button>
      </form>

      <section className="card space-y-4">
        <h2 className="text-lg font-bold text-white">{t("admin.blocked")}</h2>
        <form onSubmit={addBlock} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select className="field" aria-label={t("admin.blocked")} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="date">{t("admin.blockDate")}</option>
            <option value="range">{t("admin.blockRange")}</option>
            <option value="period">{t("admin.blockPeriod")}</option>
          </select>
          <input type="date" className="field" aria-label={t("admin.from")} value={bd} onChange={(e) => setBd(e.target.value)} required />
          {kind === "period" && <input type="date" className="field" aria-label={t("admin.to")} min={bd} value={bd2} onChange={(e) => setBd2(e.target.value)} required />}
          {kind === "range" && (<>
            <input type="time" className="field" aria-label={t("admin.from")} value={bs} onChange={(e) => setBs(e.target.value)} required />
            <input type="time" className="field" aria-label={t("admin.to")} value={be} onChange={(e) => setBe(e.target.value)} required />
          </>)}
          <input className="field" placeholder={t("admin.reason")} aria-label={t("admin.reason")} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />
          <button className="btn btn-primary">{t("admin.add")}</button>
        </form>
        {blocked.length === 0 ? <p className="text-sm text-slate-400">{t("common.empty")}</p> : (
          <ul className="divide-y divide-white/10 text-sm">
            {blocked.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>{formatInTz(b.start_at, settings.timezone, locale)} → {formatInTz(b.end_at, settings.timezone, locale)}{b.reason ? ` · ${b.reason}` : ""}</span>
                <button className="btn btn-danger" onClick={() => removeBlock(b.id)}>{t("common.delete")}</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function NumField({ id, label, value, min, max, onChange }: { id: string; label: string; value: number; min: number; max: number; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) {
  return <div><label htmlFor={id} className="label">{label}</label><input id={id} type="number" className="field" value={value} min={min} max={max} onChange={onChange} required /></div>;
}
