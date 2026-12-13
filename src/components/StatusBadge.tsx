"use client";
import type { Status } from "@/config/site";
import { useI18n } from "./LanguageProvider";

const COLORS: Record<Status, string> = {
  pending: "border-amber-400/40 bg-amber-400/10 text-amber-200",
  approved: "border-emerald-400/40 bg-emerald-400/10 text-emerald-200",
  rejected: "border-red-400/40 bg-red-400/10 text-red-200",
  cancelled: "border-slate-400/40 bg-slate-400/10 text-slate-300",
  reschedule_requested: "border-violet/50 bg-violet/10 text-violet-200",
  completed: "border-cyan/40 bg-cyan/10 text-cyan",
};

export function StatusBadge({ status }: { status: Status }) {
  const { t } = useI18n();
  return (
    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${COLORS[status]}`}>
      {t(`status.${status}` as const)}
    </span>
  );
}
