"use client";
import type { Status } from "@/config/site";
import { formatDateOnly } from "@/lib/time";
import { useI18n } from "./LanguageProvider";
import { StatusBadge } from "./StatusBadge";

export type PublicBooking = {
  reference: string; name: string; service: string; date: string; startTime: string; endTime: string;
  timezone: string; method: string; status: Status; changeRequest: string | null;
};

export function BookingSummary({ b }: { b: PublicBooking }) {
  const { t, locale } = useI18n();
  const rows: [string, React.ReactNode][] = [
    [t("conf.reference"), <span key="r" className="font-mono text-lg font-bold text-cyan">{b.reference}</span>],
    [t("conf.name"), b.name], // customer-entered: never translated
    [t("conf.service"), t(`svc.${b.service}` as never)],
    [t("conf.datetime"), `${formatDateOnly(b.date, locale)}, ${b.startTime}–${b.endTime} (${b.timezone})`],
    [t("conf.method"), t(`method.${b.method}` as never)],
    [t("conf.status"), <StatusBadge key="s" status={b.status} />],
  ];
  return (
    <dl className="divide-y divide-white/10">
      {rows.map(([k, v], i) => (
        <div key={i} className="grid gap-1 py-3 sm:grid-cols-[11rem_1fr]">
          <dt className="text-sm text-slate-400">{k}</dt>
          <dd className="text-sm font-medium text-white">{v}</dd>
        </div>
      ))}
      {b.changeRequest && (
        <div className="py-3 text-sm text-violet-200">
          {b.changeRequest === "cancel" ? t("manage.cancelPending") : t("manage.reschedulePending")}
        </div>
      )}
    </dl>
  );
}
